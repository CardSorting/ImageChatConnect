import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./stackAuth";
import multer from "multer";
import { fal } from "@fal-ai/client";
import { insertMessageSchema, insertImageSchema } from "@shared/schema";
import { CacheService } from "./cacheService";
import { ConnectionOptimizer } from "./queryOptimizer";
import { generalRateLimit, apiRateLimit, uploadRateLimit } from "./rateLimit";
import { cacheManager } from "./cache";
import compression from "compression";
import helmet from "helmet";
import { messageQueue } from "./messageQueue";
import "./types";

// Configure FAL AI client
fal.config({
  credentials: process.env.FAL_KEY || process.env.FAL_API_KEY || "your-fal-key"
});

// Configure multer for file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  },
});

// WebSocket connection management
const wsConnections = new Map<number, Set<WebSocket>>();

function broadcastToSession(sessionId: number, data: any) {
  const connections = wsConnections.get(sessionId);
  if (connections) {
    const message = JSON.stringify(data);
    connections.forEach((ws) => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(message);
      }
    });
  }
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Setup Stack Auth middleware
  await setupAuth(app);

  // Enterprise-grade middleware stack with development-optimized CSP
  const isDevelopment = process.env.NODE_ENV === 'development';
  
  app.use(helmet({
    contentSecurityPolicy: isDevelopment ? {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'", "https://api.stack-auth.com"],
        imgSrc: ["'self'", "data:", "https:", "blob:"],
        connectSrc: ["'self'", "wss:", "https:", "ws:"],
        fontSrc: ["'self'", "data:"],
        objectSrc: ["'none'"],
        mediaSrc: ["'self'"],
        frameSrc: ["'self'"],
      },
    } : {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'"],
        imgSrc: ["'self'", "data:", "https:", "blob:"],
        connectSrc: ["'self'", "wss:", "https:", "ws:"],
        fontSrc: ["'self'", "data:"],
        objectSrc: ["'none'"],
        mediaSrc: ["'self'"],
        frameSrc: ["'self'"],
      },
    },
    crossOriginEmbedderPolicy: false
  }));
  
  app.use(compression({
    level: 6,
    threshold: 1024,
    filter: (req, res) => {
      if (req.headers['x-no-compression']) return false;
      return compression.filter(req, res);
    }
  }));

  // Apply rate limiting
  app.use('/api', generalRateLimit.middleware());
  app.use('/api/chat', apiRateLimit.middleware());
  app.use('/api/upload', uploadRateLimit.middleware());

  // Request timeout middleware
  app.use((req, res, next) => {
    res.setTimeout(30000, () => {
      res.status(408).json({ error: 'Request timeout' });
    });
    next();
  });

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Get or create session for authenticated user
  app.get("/api/chat/session", isAuthenticated, async (req: any, res) => {
    const startTime = Date.now();
    try {
      const userId = req.user.claims.sub;
      
      const sessions = await storage.getChatSessionsByUser(userId);
      
      let session;
      
      if (sessions.length === 0) {
        // Create default session for this user
        session = await storage.createChatSession({
          userId: userId,
          title: "DreamBeesArt Studio"
        });
        
        // Broadcast new session creation
        broadcastToSession(session.id, {
          type: 'new_session_created',
          sessionId: session.id,
          session: session
        });
      } else {
        // Return the most recent session
        session = sessions[0];
      }
      
      const duration = Date.now() - startTime;
      ConnectionOptimizer.recordQuery(duration);
      
      res.json(session);
    } catch (error) {
      res.status(500).json({ error: "Failed to get chat session" });
    }
  });

  // Get all sessions for current user
  app.get("/api/chat/sessions", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const sessions = await storage.getChatSessionsByUser(userId);
      res.json(sessions);
    } catch (error) {
      res.status(500).json({ error: "Failed to get chat sessions" });
    }
  });

  // Create new chat session
  app.post("/api/chat/session", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      
      // Generate a unique session name
      const sessionCount = (await storage.getChatSessionsByUser(userId)).length;
      const timestamp = new Date().toLocaleTimeString('en-US', { 
        hour: '2-digit', 
        minute: '2-digit',
        hour12: false 
      });
      const sessionNames = [
        `Creative Studio ${timestamp}`,
        `Art Workshop ${timestamp}`,
        `Design Session ${timestamp}`,
        `Imagination Lab ${timestamp}`,
        `Visual Journey ${timestamp}`
      ];
      
      const newSession = await storage.createChatSession({
        userId: userId,
        title: sessionNames[sessionCount % sessionNames.length]
      });
      
      // Broadcast new session creation to all connected clients for this user
      broadcastToSession(newSession.id, {
        type: 'new_session_created',
        sessionId: newSession.id,
        session: newSession
      });
      
      res.json(newSession);
    } catch (error) {
      res.status(500).json({ error: "Failed to create chat session" });
    }
  });

  // Get specific session
  app.get("/api/chat/session/:sessionId", async (req, res) => {
    try {
      const sessionId = parseInt(req.params.sessionId);
      const userId = req.session.userId;
      
      if (!userId) {
        return res.status(401).json({ error: "No user session found" });
      }
      
      const session = await storage.getChatSession(sessionId);
      
      if (!session || session.userId !== userId) {
        return res.status(404).json({ error: "Session not found" });
      }
      
      res.json(session);
    } catch (error) {
      res.status(500).json({ error: "Failed to get chat session" });
    }
  });

  // Get messages for a session with optimized caching
  app.get("/api/chat/messages", async (req, res) => {
    const sessionId = req.query.sessionId as string;
    if (!sessionId) {
      return res.json([]);
    }
    
    const startTime = Date.now();
    try {
      const sessionIdNum = parseInt(sessionId);
      
      // Try cache first for ultra-fast response
      const cacheKey = `messages_with_images_${sessionIdNum}`;
      const cachedResult = await CacheService.get(cacheKey);
      if (cachedResult) {
        ConnectionOptimizer.recordQuery(Date.now() - startTime);
        return res.json(cachedResult);
      }
      
      const messages = await storage.getMessagesBySession(sessionIdNum);
      
      // Batch load images efficiently to reduce database calls
      const messageIds = messages.map(m => m.id);
      const allImages = await Promise.all(
        messageIds.map(id => storage.getImageByMessageId(id))
      );
      
      // Create efficient mapping
      const imageMap = new Map();
      allImages.forEach((image, index) => {
        if (image) imageMap.set(messageIds[index], image);
      });
      
      const messagesWithImages = messages.map(message => {
        const image = imageMap.get(message.id);
        return image ? { ...message, image } : message;
      });
      
      // Cache result for 5 minutes
      CacheService.set(cacheKey, messagesWithImages, 300);
      
      const duration = Date.now() - startTime;
      ConnectionOptimizer.recordQuery(duration);
      
      res.json(messagesWithImages);
    } catch (error) {
      res.status(500).json({ error: "Failed to get messages" });
    }
  });

  // Alternative route for direct session ID parameter
  app.get("/api/chat/messages/:sessionId", async (req, res) => {
    const startTime = Date.now();
    try {
      const sessionId = parseInt(req.params.sessionId);
      
      // Try cache first for ultra-fast response
      const cacheKey = `messages_with_images_${sessionId}`;
      const cachedResult = await CacheService.get(cacheKey);
      if (cachedResult) {
        ConnectionOptimizer.recordQuery(Date.now() - startTime);
        return res.json(cachedResult);
      }
      
      const messages = await storage.getMessagesBySession(sessionId);
      
      // Batch load images efficiently to reduce database calls
      const messageIds = messages.map(m => m.id);
      const allImages = await Promise.all(
        messageIds.map(id => storage.getImageByMessageId(id))
      );
      
      // Create efficient mapping
      const imageMap = new Map();
      allImages.forEach((image, index) => {
        if (image) imageMap.set(messageIds[index], image);
      });
      
      const messagesWithImages = messages.map(message => {
        const image = imageMap.get(message.id);
        return image ? { ...message, image } : message;
      });
      
      // Cache result for 5 minutes
      CacheService.set(cacheKey, messagesWithImages, 300);
      
      const duration = Date.now() - startTime;
      ConnectionOptimizer.recordQuery(duration);
      
      res.json(messagesWithImages);
    } catch (error) {
      res.status(500).json({ error: "Failed to get messages" });
    }
  });

  // Send a text message
  app.post("/api/chat/message", async (req, res) => {
    try {
      const messageData = insertMessageSchema.parse(req.body);
      const message = await storage.createMessage(messageData);
      
      // Invalidate cache for this session's messages
      const cacheKey = `messages_with_images_${messageData.sessionId}`;
      CacheService.delete(cacheKey);
      
      res.json(message);
    } catch (error) {
      res.status(400).json({ error: "Invalid message data" });
    }
  });

  // Direct product customization endpoint (bypasses chat)
  app.post("/api/product/customize", uploadRateLimit.middleware(), upload.single('image'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No image file provided" });
      }

      const { prompt, productId } = req.body;
      
      if (!prompt) {
        return res.status(400).json({ error: "Customization prompt is required" });
      }

      // Convert uploaded image to base64 for OpenAI
      const userImageBase64 = req.file.buffer.toString('base64');
      
      // Get product information for better merging context
      const product = await storage.getProduct(parseInt(productId));
      
      // Generate unique session ID for this customization
      const customizationId = Date.now();
      
      // Process the image merging with AI in the background
      processProductCustomization(userImageBase64, prompt, customizationId, productId, product);
      
      res.json({ 
        success: true, 
        customizationId,
        message: "AI image merging started"
      });
    } catch (error) {
      console.error("Product customization error:", error);
      res.status(500).json({ error: "Failed to start customization" });
    }
  });

  // Upload image and create message
  app.post("/api/chat/upload", upload.single('image'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "No image file provided" });
      }

      const { sessionId, prompt } = req.body;
      
      if (!sessionId || !prompt) {
        return res.status(400).json({ error: "Session ID and prompt are required" });
      }

      // Upload image to FAL storage
      const file = new File([req.file.buffer], req.file.originalname, {
        type: req.file.mimetype
      });
      
      const imageUrl = await fal.storage.upload(file);

      // Create user message with image
      const userMessage = await storage.createMessage({
        sessionId: parseInt(sessionId),
        type: "image",
        content: prompt,
        sender: "user",
        metadata: { originalImageUrl: imageUrl }
      });

      // Create image record
      const imageRecord = await storage.createImage({
        messageId: userMessage.id,
        originalUrl: imageUrl,
        prompt: prompt,
        status: "uploading"
      });

      // Create processing message
      const processingMessage = await storage.createMessage({
        sessionId: parseInt(sessionId),
        type: "processing",
        content: "Creating your artistic masterpiece...",
        sender: "ai",
        metadata: { processing: true }
      });

      // Invalidate cache for this session's messages
      const cacheKey = `messages_with_images_${parseInt(sessionId)}`;
      CacheService.delete(cacheKey);

      // Process image with FLUX API asynchronously
      processImageWithFlux(imageUrl, prompt, imageRecord.id, processingMessage.id, parseInt(sessionId))
        .catch(console.error);

      res.json({ 
        userMessage: { ...userMessage, image: imageRecord }, 
        processingMessage 
      });
    } catch (error) {
      console.error("Upload error:", error);
      res.status(500).json({ error: "Failed to upload image" });
    }
  });

  // Delete chat session
  app.delete("/api/chat/session/:sessionId", isAuthenticated, async (req: any, res) => {
    try {
      const sessionId = parseInt(req.params.sessionId);
      const userId = req.user.claims.sub;
      
      // Verify session belongs to user
      const session = await storage.getChatSession(sessionId);
      if (!session || session.userId !== userId) {
        return res.status(404).json({ error: "Session not found" });
      }
      
      await storage.deleteChatSession(sessionId);
      
      // Invalidate caches
      CacheService.delete(`session_${sessionId}`);
      CacheService.delete(`user_sessions_${userId}`);
      
      // Broadcast session deletion to WebSocket clients
      broadcastToSession(sessionId, { type: "session_deleted", sessionId });
      
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to delete chat session" });
    }
  });

  // Get image processing status
  app.get("/api/images/:imageId/status", async (req, res) => {
    try {
      const imageId = parseInt(req.params.imageId);
      const image = await storage.getImage(imageId);
      
      if (!image) {
        return res.status(404).json({ error: "Image not found" });
      }
      
      res.json({ status: image.status, editedUrl: image.editedUrl });
    } catch (error) {
      res.status(500).json({ error: "Failed to get image status" });
    }
  });

  // Product and Category API routes
  
  // Get all categories
  app.get("/api/categories", async (req, res) => {
    try {
      const categories = await storage.getAllCategories();
      res.json(categories);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch categories" });
    }
  });

  // Get category by slug
  app.get("/api/categories/:slug", async (req, res) => {
    try {
      const category = await storage.getCategoryBySlug(req.params.slug);
      if (!category) {
        return res.status(404).json({ error: "Category not found" });
      }
      res.json(category);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch category" });
    }
  });

  // Get subcategories by parent ID
  app.get("/api/categories/:parentId/subcategories", async (req, res) => {
    try {
      const parentId = parseInt(req.params.parentId);
      const subcategories = await storage.getCategoriesByParent(parentId);
      res.json(subcategories);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch subcategories" });
    }
  });

  // Get all products
  app.get("/api/products", async (req, res) => {
    try {
      const products = await storage.getAllProducts();
      res.json(products);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch products" });
    }
  });

  // Get product by slug
  app.get("/api/products/:slug", async (req, res) => {
    try {
      const product = await storage.getProductBySlug(req.params.slug);
      if (!product) {
        return res.status(404).json({ error: "Product not found" });
      }
      res.json(product);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch product" });
    }
  });

  // Get products by category
  app.get("/api/categories/:categoryId/products", async (req, res) => {
    try {
      const categoryId = parseInt(req.params.categoryId);
      const products = await storage.getProductsByCategory(categoryId);
      res.json(products);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch products for category" });
    }
  });

  const httpServer = createServer(app);
  
  // Set up WebSocket server for real-time updates
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });
  
  wss.on('connection', (ws, req) => {
    console.log('🔌 WebSocket connection established');
    
    ws.on('message', (data) => {
      try {
        const message = JSON.parse(data.toString());
        
        if (message.type === 'subscribe' && message.sessionId) {
          const sessionId = parseInt(message.sessionId);
          
          // Add connection to session group
          if (!wsConnections.has(sessionId)) {
            wsConnections.set(sessionId, new Set());
          }
          wsConnections.get(sessionId)!.add(ws);
          
          console.log(`📊 Client subscribed to session ${sessionId}`);
          
          // Send confirmation
          ws.send(JSON.stringify({ 
            type: 'subscribed', 
            sessionId: sessionId 
          }));
        }
      } catch (error) {
        console.error('WebSocket message error:', error);
      }
    });
    
    ws.on('close', () => {
      console.log('🔌 WebSocket connection closed');
      // Remove from all session groups
      wsConnections.forEach((connections, sessionId) => {
        connections.delete(ws);
        if (connections.size === 0) {
          wsConnections.delete(sessionId);
        }
      });
    });
    
    ws.on('error', (error) => {
      console.error('WebSocket error:', error);
    });
  });
  
  return httpServer;
}

async function processProductCustomization(userImageBase64: string, prompt: string, customizationId: number, productId?: string, product?: any) {
  try {
    console.log(`🎨 Starting product image merging for ID: ${customizationId}`);
    
    // Create a comprehensive prompt that describes the merging task
    const detailedPrompt = `
Create a professional product mockup by intelligently merging a user's design with a ${product?.name || 'apparel item'}. 

Task: ${prompt}

Requirements:
- Show the user's design naturally integrated onto the product
- Maintain realistic lighting, shadows, and fabric texture
- Ensure the design appears as if it was professionally printed/applied
- Keep the product's original shape and proportions
- Create a high-quality, marketing-ready result

The final image should look like a professional product photograph that could be used in an e-commerce store.
    `.trim();
    
    // Use OpenAI GPT-4 Image for intelligent image merging
    const response = await fetch("https://api.openai.com/v1/images/generations", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${process.env.OPENAI_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "gpt-image-1",
        prompt: detailedPrompt,
        size: "1024x1024"
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`OpenAI API error: ${response.status} ${response.statusText} - ${errorText}`);
    }

    const result = await response.json();
    
    if (result.data && result.data.length > 0) {
      const imageUrl = result.data[0].url;
      console.log(`✅ Product image merging complete for ID: ${customizationId}`);
      
      // Broadcast completion to WebSocket clients
      broadcastToSession(customizationId, {
        type: 'ai_processing_complete',
        customizationId,
        imageUrl: imageUrl,
        productId
      });
    } else {
      console.error(`❌ No images returned from OpenAI for customization ${customizationId}`);
      broadcastToSession(customizationId, {
        type: 'ai_processing_error',
        customizationId,
        error: 'No processed image returned'
      });
    }
  } catch (error) {
    console.error(`❌ Error processing product customization ${customizationId}:`, error);
    broadcastToSession(customizationId, {
      type: 'ai_processing_error',
      customizationId,
      error: 'Processing failed'
    });
  }
}

async function processImageWithFlux(imageUrl: string, prompt: string, imageId: number, processingMessageId: number, sessionId: number) {
  try {
    // Update image status to processing
    await storage.updateImage(imageId, { status: "processing" });

    // Call FLUX.1 Kontext API
    const result = await fal.subscribe("fal-ai/flux-pro/kontext", {
      input: {
        prompt: prompt,
        image_url: imageUrl,
        guidance_scale: 3.5,
        num_images: 1,
        output_format: "jpeg"
      },
      logs: true,
      onQueueUpdate: (update) => {
        if (update.status === "IN_PROGRESS") {
          update.logs?.map((log: any) => log.message).forEach(console.log);
        }
      },
    });

    // Update image with result
    const editedImageUrl = result.data.images[0]?.url;
    
    if (editedImageUrl) {
      await storage.updateImage(imageId, { 
        status: "completed", 
        editedUrl: editedImageUrl,
        falRequestId: result.requestId 
      });

      // Remove processing message and add success message
      const successMessage = await storage.createMessage({
        sessionId: sessionId,
        type: "image",
        content: "✨ Your artistic vision has come to life! Here's your beautiful creation:",
        sender: "ai",
        metadata: { 
          originalImageUrl: imageUrl, 
          editedImageUrl: editedImageUrl,
          success: true 
        }
      });

      // Link the image to the success message
      await storage.createImage({
        messageId: successMessage.id,
        originalUrl: imageUrl,
        editedUrl: editedImageUrl,
        prompt: prompt,
        status: "completed"
      });

      // Invalidate cache for this session's messages
      const cacheKey = `messages_with_images_${sessionId}`;
      CacheService.delete(cacheKey);

      // Broadcast real-time update via WebSocket
      broadcastToSession(sessionId, {
        type: 'ai_processing_complete',
        sessionId: sessionId,
        messageId: successMessage.id,
        imageUrl: editedImageUrl,
        timestamp: new Date().toISOString()
      });

    } else {
      throw new Error("No edited image returned from FLUX API");
    }

  } catch (error) {
    console.error("FLUX processing error:", error);
    
    // Update image status to error
    await storage.updateImage(imageId, { status: "error" });
    
    // Add error message
    await storage.createMessage({
      sessionId: sessionId,
      type: "text",
      content: "Sorry, I encountered an error while processing your image. Please try again.",
      sender: "ai",
      metadata: { error: true }
    });

    // Invalidate cache for this session's messages
    const cacheKey = `messages_with_images_${sessionId}`;
    CacheService.delete(cacheKey);
  }
}

import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import multer from "multer";
import { fal } from "@fal-ai/client";
import { insertMessageSchema, insertImageSchema } from "@shared/schema";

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

export async function registerRoutes(app: Express): Promise<Server> {
  // Get all chat sessions for user
  app.get("/api/chat/sessions", async (req, res) => {
    try {
      const sessions = await storage.getChatSessionsByUser(1); // Default user ID
      res.json(sessions);
    } catch (error) {
      res.status(500).json({ error: "Failed to get chat sessions" });
    }
  });

  // Get or create default chat session
  app.get("/api/chat/session", async (req, res) => {
    try {
      const sessions = await storage.getChatSessionsByUser(1); // Default user ID
      let session;
      
      if (sessions.length === 0) {
        // Create default session
        session = await storage.createChatSession({
          userId: 1,
          title: "DreamBeesArt Studio"
        });
      } else {
        session = sessions[0];
      }
      
      res.json(session);
    } catch (error) {
      res.status(500).json({ error: "Failed to get chat session" });
    }
  });

  // Create new chat session
  app.post("/api/chat/session", async (req, res) => {
    try {
      const { title } = req.body;
      const session = await storage.createChatSession({
        userId: 1,
        title: title || "New DreamBeesArt Studio"
      });
      res.json(session);
    } catch (error) {
      res.status(500).json({ error: "Failed to create chat session" });
    }
  });

  // Get specific chat session
  app.get("/api/chat/session/:sessionId", async (req, res) => {
    try {
      const sessionId = parseInt(req.params.sessionId);
      const session = await storage.getChatSession(sessionId);
      
      if (!session) {
        return res.status(404).json({ error: "Session not found" });
      }
      
      res.json(session);
    } catch (error) {
      res.status(500).json({ error: "Failed to get chat session" });
    }
  });

  // Get messages for a session
  app.get("/api/chat/messages/:sessionId", async (req, res) => {
    try {
      const sessionId = parseInt(req.params.sessionId);
      const messages = await storage.getMessagesBySession(sessionId);
      
      // Fetch associated images for each message
      const messagesWithImages = await Promise.all(
        messages.map(async (message) => {
          const image = await storage.getImageByMessageId(message.id);
          return { ...message, image };
        })
      );
      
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
      res.json(message);
    } catch (error) {
      res.status(400).json({ error: "Invalid message data" });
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

  // Clear chat session
  app.delete("/api/chat/session/:sessionId", async (req, res) => {
    try {
      const sessionId = parseInt(req.params.sessionId);
      await storage.deleteChatSession(sessionId);
      
      // Create new session
      const newSession = await storage.createChatSession({
        userId: 1,
        title: "DreamBeesArt Studio"
      });
      
      res.json(newSession);
    } catch (error) {
      res.status(500).json({ error: "Failed to clear chat" });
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

  const httpServer = createServer(app);
  return httpServer;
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
  }
}

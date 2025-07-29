import 'dotenv/config';
import express, { type Request, Response, NextFunction } from "express";
import compression from "compression";
import helmet from "helmet";
import session from "express-session";
import ConnectPgSimple from "connect-pg-simple";
import { pool, closePool, getPoolStats } from "./db";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";
import { getCacheHealth, warmCache } from "./cache";
import { generalRateLimit, apiRateLimit } from "./rateLimit";
import { CacheService } from "./cacheService";
import { ConnectionOptimizer } from "./queryOptimizer";
import "./types";

const app = express();

// Enterprise-grade security middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'", "https://replit.com"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:", "https:", "blob:"],
      connectSrc: ["'self'", "wss:", "https:", "ws:"],
      fontSrc: ["'self'", "data:"],
      objectSrc: ["'none'"],
      mediaSrc: ["'self'"],
      frameSrc: ["'self'"],
      baseUri: ["'self'"],
      formAction: ["'self'"],
      frameAncestors: ["'self'"],
      scriptSrcAttr: ["'none'"],
      upgradeInsecureRequests: [],
    },
  },
  crossOriginEmbedderPolicy: false
}));

// High-performance compression with aggressive settings
app.use(compression({
  level: 6, // Good balance between speed and compression
  threshold: 1024, // Only compress responses > 1KB
  filter: (req, res) => {
    if (req.headers['x-no-compression']) {
      return false;
    }
    return compression.filter(req, res);
  }
}));

// Apply rate limiting before parsing
app.use('/api/', apiRateLimit.middleware());
app.use(generalRateLimit.middleware());

// Optimized JSON parsing with size limits
app.use(express.json({ 
  limit: '50mb', // Increased for image uploads
  type: ['application/json', 'text/plain']
}));
app.use(express.urlencoded({ 
  extended: false, 
  limit: '50mb',
  parameterLimit: 1000
}));

// Session configuration
const PgSession = ConnectPgSimple(session);
app.use(session({
  store: new PgSession({
    pool: pool,
    tableName: 'session',
    createTableIfMissing: true,
    pruneSessionInterval: 60 * 15, // Prune expired sessions every 15 minutes
    errorLog: process.env.NODE_ENV === 'development' ? console.error : () => {},
  }),
  secret: process.env.SESSION_SECRET || 'dreambeesart-secret-key',
  resave: false,
  saveUninitialized: true,
  rolling: true, // Reset expiration on activity
  name: 'dreambeesart.sid', // Custom session cookie name
  cookie: {
    secure: false, // Set to true in production with HTTPS
    httpOnly: true,
    maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
    sameSite: 'lax',
  }
}));

// Enhanced performance monitoring and logging middleware
app.use((req, res, next) => {
  const start = process.hrtime.bigint();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  // Add cache control headers for API responses
  if (path.startsWith('/api/')) {
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
  }

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const end = process.hrtime.bigint();
    const duration = Number(end - start) / 1000000; // Convert to milliseconds
    
    // Record performance metrics in optimizer
    ConnectionOptimizer.recordQuery(duration);
    
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration.toFixed(0)}ms`;
      
      // Tighter monitoring threshold for aggressive optimization
      if (duration > 75) {
        logLine = `🐌 SLOW: ${logLine}`;
      }
      
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }

      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "…";
      }

      log(logLine);
    }
  });

  // Set response time header before response is sent
  res.setHeader('X-Response-Time', '0ms');

  next();
});

(async () => {
  // Initialize advanced cache warming and performance systems
  await Promise.all([
    warmCache(),
    CacheService.warmCriticalData()
  ]);

  const server = await registerRoutes(app);

  // Advanced health check endpoint with comprehensive metrics
  app.get('/health', async (req, res) => {
    try {
      const [poolStats, cacheHealth, connectionMetrics, cacheAnalytics] = await Promise.all([
        getPoolStats(),
        getCacheHealth(),
        Promise.resolve(ConnectionOptimizer.getMetrics()),
        Promise.resolve(CacheService.getAnalytics())
      ]);

      res.json({
        status: 'healthy',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        memory: process.memoryUsage(),
        database: {
          pool: poolStats,
          connected: true,
          performance: connectionMetrics
        },
        cache: {
          ...cacheHealth,
          analytics: cacheAnalytics
        },
        performance: {
          pid: process.pid,
          version: process.version,
          platform: process.platform,
          avgResponseTime: connectionMetrics.avgResponseTime,
          slowQueryRatio: connectionMetrics.slowQueryRatio
        }
      });
    } catch (error) {
      res.status(503).json({
        status: 'unhealthy',
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // Enterprise-grade error handler
  app.use((err: any, req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    // Log detailed error information for monitoring
    console.error(`Error ${status} on ${req.method} ${req.path}:`, {
      error: err.message,
      stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
      timestamp: new Date().toISOString(),
      userAgent: req.get('User-Agent'),
      ip: req.ip
    });

    res.status(status).json({ 
      message,
      ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
    });
  });

  // Setup Vite or static serving
  if (app.get("env") === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  // Enterprise-grade graceful shutdown with cache cleanup
  const gracefulShutdown = async (signal: string) => {
    console.log(`Received ${signal}. Starting graceful shutdown...`);
    
    server.close(async () => {
      console.log('HTTP server closed.');
      
      try {
        // Clear caches and cleanup before closing
        CacheService.clearExpired();
        ConnectionOptimizer.resetMetrics();
        
        await closePool();
        console.log('Database connections closed.');
        console.log('Cache cleared and metrics reset.');
        process.exit(0);
      } catch (error) {
        console.error('Error during shutdown:', error);
        process.exit(1);
      }
    });

    // Force exit after 15 seconds for faster recovery
    setTimeout(() => {
      console.error('Could not close connections in time, forcefully shutting down');
      process.exit(1);
    }, 15000);
  };

  process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
  process.on('SIGINT', () => gracefulShutdown('SIGINT'));

  const port = process.env.PORT ? parseInt(process.env.PORT) : 3001;
  server.listen({
    port,
    host: "localhost",
  }, () => {
    log(`🚀 DreamBeesArt server running on port ${port}`);
    log(`📊 Health check available at http://localhost:${port}/health`);
    log(`🔧 Environment: ${process.env.NODE_ENV || 'development'}`);
  });
})();

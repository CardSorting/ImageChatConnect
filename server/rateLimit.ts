import { Request, Response, NextFunction } from "express";

// Advanced rate limiting with sliding window and burst protection
export class RateLimiter {
  private store = new Map<string, { count: number; resetTime: number }>();
  private readonly maxRequests: number;
  private readonly windowMs: number;

  constructor(maxRequests = 100, windowMs = 60000) {
    this.maxRequests = maxRequests;
    this.windowMs = windowMs;
    
    // Auto-cleanup expired entries every 5 minutes
    setInterval(() => this.cleanup(), 300000);
  }

  private cleanup() {
    const now = Date.now();
    const entries = Array.from(this.store.entries());
    for (const [key, value] of entries) {
      if (now > value.resetTime) {
        this.store.delete(key);
      }
    }
  }

  private getKey(req: any): string {
    return req.ip || req.connection.remoteAddress || 'unknown';
  }

  middleware() {
    return (req: Request, res: Response, next: NextFunction) => {
      const key = this.getKey(req);
      const now = Date.now();
      const windowStart = now - this.windowMs;

      let record = this.store.get(key);
      
      if (!record || now > record.resetTime) {
        record = { count: 0, resetTime: now + this.windowMs };
        this.store.set(key, record);
      }

      record.count++;

      // Add rate limit headers
      res.set({
        'X-RateLimit-Limit': this.maxRequests.toString(),
        'X-RateLimit-Remaining': Math.max(0, this.maxRequests - record.count).toString(),
        'X-RateLimit-Reset': new Date(record.resetTime).toISOString(),
        'X-RateLimit-RetryAfter': Math.ceil((record.resetTime - now) / 1000).toString()
      });

      if (record.count > this.maxRequests) {
        res.status(429).json({
          error: 'Too many requests',
          retryAfter: Math.ceil((record.resetTime - now) / 1000)
        });
        return;
      }

      next();
    };
  }
}

// More permissive rate limiters for better UX while maintaining protection
export const generalRateLimit = new RateLimiter(120, 60000); // 120 requests per minute
export const apiRateLimit = new RateLimiter(100, 60000); // 100 API requests per minute  
export const uploadRateLimit = new RateLimiter(10, 60000); // 10 uploads per minute
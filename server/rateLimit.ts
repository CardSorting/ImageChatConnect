// Enterprise-grade rate limiting middleware
export class RateLimiter {
  private store = new Map<string, { count: number; resetTime: number }>();
  private readonly maxRequests: number;
  private readonly windowMs: number;

  constructor(maxRequests = 100, windowMs = 60000) {
    this.maxRequests = maxRequests;
    this.windowMs = windowMs;
    
    // Clean up expired entries every 5 minutes
    setInterval(() => this.cleanup(), 5 * 60 * 1000);
  }

  private cleanup() {
    const now = Date.now();
    const keysToDelete: string[] = [];
    
    this.store.forEach((value, key) => {
      if (now > value.resetTime) {
        keysToDelete.push(key);
      }
    });
    
    keysToDelete.forEach(key => this.store.delete(key));
  }

  private getKey(req: any): string {
    // Combine IP and session for better rate limiting
    const ip = req.ip || req.connection.remoteAddress || 'unknown';
    const sessionId = req.session?.id || 'no-session';
    return `${ip}:${sessionId}`;
  }

  middleware() {
    return (req: any, res: any, next: any) => {
      const key = this.getKey(req);
      const now = Date.now();
      
      let entry = this.store.get(key);
      
      if (!entry || now > entry.resetTime) {
        entry = { count: 0, resetTime: now + this.windowMs };
        this.store.set(key, entry);
      }
      
      entry.count++;
      
      // Set rate limit headers
      res.setHeader('X-RateLimit-Limit', this.maxRequests);
      res.setHeader('X-RateLimit-Remaining', Math.max(0, this.maxRequests - entry.count));
      res.setHeader('X-RateLimit-Reset', new Date(entry.resetTime).toISOString());
      
      if (entry.count > this.maxRequests) {
        res.status(429).json({
          error: 'Too Many Requests',
          message: 'Rate limit exceeded. Please try again later.',
          retryAfter: Math.ceil((entry.resetTime - now) / 1000)
        });
        return;
      }
      
      next();
    };
  }
}

// Different rate limits for different endpoints
export const generalRateLimit = new RateLimiter(60, 60000); // 60 requests per minute
export const apiRateLimit = new RateLimiter(30, 60000); // 30 API requests per minute
export const uploadRateLimit = new RateLimiter(5, 60000); // 5 uploads per minute
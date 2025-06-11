import NodeCache from "node-cache";

// Enterprise-grade in-memory cache configuration
const cache = new NodeCache({
  stdTTL: 300, // 5 minutes default TTL
  checkperiod: 60, // Check for expired keys every 60 seconds
  useClones: false, // Disable cloning for better performance
  deleteOnExpire: true,
  maxKeys: 10000, // Maximum number of keys to store
});

// Cache keys enum for type safety and consistency
export const CACHE_KEYS = {
  USER_SESSION: (userId: number) => `user:${userId}:session`,
  CHAT_MESSAGES: (sessionId: number) => `chat:${sessionId}:messages`,
  USER_PROFILE: (userId: number) => `user:${userId}:profile`,
  SESSION_DATA: (sessionId: number) => `session:${sessionId}:data`,
  IMAGE_METADATA: (imageId: number) => `image:${imageId}:metadata`,
} as const;

// Cache TTL constants (in seconds)
export const CACHE_TTL = {
  SHORT: 60,        // 1 minute
  MEDIUM: 300,      // 5 minutes
  LONG: 1800,       // 30 minutes
  EXTENDED: 3600,   // 1 hour
} as const;

export class CacheManager {
  private cache: NodeCache;

  constructor() {
    this.cache = cache;
  }

  // Get value from cache with type safety
  get<T>(key: string): T | undefined {
    const value = this.cache.get<T>(key);
    return value;
  }

  // Set value in cache with optional TTL
  set<T>(key: string, value: T, ttl?: number): boolean {
    return this.cache.set(key, value, ttl || CACHE_TTL.MEDIUM);
  }

  // Delete specific key
  del(key: string): number {
    return this.cache.del(key);
  }

  // Delete multiple keys by pattern
  delPattern(pattern: string): number {
    const keys = this.cache.keys().filter(key => key.includes(pattern));
    return this.cache.del(keys);
  }

  // Check if key exists
  has(key: string): boolean {
    return this.cache.has(key);
  }

  // Get cache statistics
  getStats() {
    return this.cache.getStats();
  }

  // Clear all cache
  flush(): void {
    this.cache.flushAll();
  }

  // Get or set pattern - if not in cache, execute function and cache result
  async getOrSet<T>(
    key: string, 
    fn: () => Promise<T>, 
    ttl?: number
  ): Promise<T> {
    const cached = this.get<T>(key);
    if (cached !== undefined) {
      return cached;
    }

    const result = await fn();
    this.set(key, result, ttl);
    return result;
  }

  // Invalidate cache entries related to a user
  invalidateUserCache(userId: number): void {
    this.delPattern(`user:${userId}`);
  }

  // Invalidate cache entries related to a session
  invalidateSessionCache(sessionId: number): void {
    this.delPattern(`session:${sessionId}`);
    this.delPattern(`chat:${sessionId}`);
  }
}

// Global cache instance
export const cacheManager = new CacheManager();

// Cache warming functions for frequently accessed data
export async function warmCache() {
  // Implementation would go here for pre-loading frequently accessed data
  console.log('Cache warming initiated...');
}

// Health check for cache
export function getCacheHealth() {
  const stats = cacheManager.getStats();
  return {
    keys: stats.keys,
    hits: stats.hits,
    misses: stats.misses,
    hitRate: stats.hits / (stats.hits + stats.misses) || 0,
    memory: process.memoryUsage()
  };
}
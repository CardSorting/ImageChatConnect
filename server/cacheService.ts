import NodeCache from "node-cache";
import { cacheManager, CACHE_KEYS, CACHE_TTL } from "./cache";

// Advanced multi-tier caching service
export class CacheService {
  private static l1Cache = new NodeCache({ 
    stdTTL: 60, 
    checkperiod: 10,
    useClones: false,
    maxKeys: 5000 
  }); // Hot cache - 1 minute TTL
  
  private static l2Cache = new NodeCache({ 
    stdTTL: 300, 
    checkperiod: 30,
    useClones: false,
    maxKeys: 10000 
  }); // Warm cache - 5 minutes TTL

  // L1 Cache (Hot) - Ultra-fast access for frequently used data
  static getL1<T>(key: string): T | undefined {
    return this.l1Cache.get<T>(key);
  }

  static setL1<T>(key: string, value: T, ttl?: number): boolean {
    return this.l1Cache.set(key, value, ttl || 60);
  }

  // L2 Cache (Warm) - Medium-term storage
  static getL2<T>(key: string): T | undefined {
    return this.l2Cache.get<T>(key);
  }

  static setL2<T>(key: string, value: T, ttl?: number): boolean {
    return this.l2Cache.set(key, value, ttl || 300);
  }

  // Multi-tier get with automatic promotion
  static async get<T>(key: string): Promise<T | undefined> {
    // Try L1 first (fastest)
    let value = this.getL1<T>(key);
    if (value !== undefined) {
      return value;
    }

    // Try L2 (medium speed)
    value = this.getL2<T>(key);
    if (value !== undefined) {
      // Promote to L1 for faster future access
      this.setL1(key, value);
      return value;
    }

    // Try L3 (main cache)
    value = cacheManager.get<T>(key);
    if (value !== undefined) {
      // Promote to L2 and L1
      this.setL2(key, value);
      this.setL1(key, value);
      return value;
    }

    return undefined;
  }

  // Multi-tier set with cascading
  static set<T>(key: string, value: T, ttl?: number): void {
    this.setL1(key, value, Math.min(ttl || 60, 60));
    this.setL2(key, value, Math.min(ttl || 300, 300));
    cacheManager.set(key, value, ttl);
  }

  // Multi-tier delete with cascading
  static delete(key: string): void {
    this.l1Cache.del(key);
    this.l2Cache.del(key);
    cacheManager.del(key);
  }

  // Intelligent cache warming for critical queries
  static async warmCriticalData() {
    const criticalQueries = [
      { key: 'active_sessions', query: () => this.getActiveSessions() },
      { key: 'user_stats', query: () => this.getUserStats() },
    ];

    const promises = criticalQueries.map(async ({ key, query }) => {
      try {
        const data = await query();
        this.set(key, data, CACHE_TTL.MEDIUM);
      } catch (error) {
        console.error(`Failed to warm cache for ${key}:`, error);
      }
    });

    await Promise.allSettled(promises);
  }

  private static async getActiveSessions() {
    // Placeholder for active sessions query
    return { count: 0, sessions: [] };
  }

  private static async getUserStats() {
    // Placeholder for user statistics
    return { totalUsers: 0, activeUsers: 0 };
  }

  // Cache analytics
  static getAnalytics() {
    return {
      l1: {
        keys: this.l1Cache.keys().length,
        stats: this.l1Cache.getStats()
      },
      l2: {
        keys: this.l2Cache.keys().length,
        stats: this.l2Cache.getStats()
      },
      l3: cacheManager.getStats()
    };
  }

  // Aggressive cache clearing for memory optimization
  static clearExpired() {
    // Force garbage collection on all cache tiers
    this.l1Cache.flushAll();
    this.l2Cache.flushAll();
    
    // Trigger V8 garbage collection if available
    if (global.gc) {
      global.gc();
    }
  }
}

// Redis-like operations for complex data structures
export class AdvancedCacheOps {
  // Hash operations
  static hset(hash: string, field: string, value: any): void {
    const key = `hash:${hash}`;
    const hashData = cacheManager.get<Record<string, any>>(key) || {};
    hashData[field] = value;
    cacheManager.set(key, hashData);
  }

  static hget(hash: string, field: string): any {
    const key = `hash:${hash}`;
    const hashData = cacheManager.get<Record<string, any>>(key);
    return hashData?.[field];
  }

  // List operations
  static lpush(list: string, ...values: any[]): void {
    const key = `list:${list}`;
    const listData = cacheManager.get<any[]>(key) || [];
    listData.unshift(...values);
    cacheManager.set(key, listData);
  }

  static lrange(list: string, start: number, stop: number): any[] {
    const key = `list:${list}`;
    const listData = cacheManager.get<any[]>(key) || [];
    return listData.slice(start, stop + 1);
  }

  // Set operations  
  static sadd(set: string, ...members: any[]): void {
    const key = `set:${set}`;
    const setData = new Set(cacheManager.get<any[]>(key) || []);
    members.forEach(member => setData.add(member));
    cacheManager.set(key, Array.from(setData));
  }

  static smembers(set: string): any[] {
    const key = `set:${set}`;
    return cacheManager.get<any[]>(key) || [];
  }
}
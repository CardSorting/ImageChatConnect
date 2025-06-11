import { sql } from "drizzle-orm";
import { db } from "./db";

// Query optimization utilities for enterprise performance
export class QueryOptimizer {
  // Prepare frequently used queries
  private static preparedQueries = new Map<string, any>();

  // Get messages with optimized join query
  static async getMessagesWithImages(sessionId: number) {
    const cacheKey = `messages_with_images_${sessionId}`;
    
    if (!this.preparedQueries.has(cacheKey)) {
      // Optimized single query with LEFT JOIN instead of separate queries
      this.preparedQueries.set(cacheKey, db.execute(sql`
        SELECT 
          m.id,
          m.session_id,
          m.type,
          m.content,
          m.sender,
          m.metadata,
          m.created_at,
          i.id as image_id,
          i.original_url,
          i.edited_url,
          i.prompt,
          i.status as image_status
        FROM messages m
        LEFT JOIN images i ON m.id = i.message_id
        WHERE m.session_id = ${sessionId}
        ORDER BY m.created_at ASC
      `));
    }

    return this.preparedQueries.get(cacheKey);
  }

  // Batch insert optimization
  static async batchInsertMessages(messages: any[]) {
    if (messages.length === 0) return [];
    
    const values = messages.map(msg => 
      `(${msg.sessionId}, '${msg.type}', '${msg.content}', '${msg.sender}', '${JSON.stringify(msg.metadata || {})}')`
    ).join(',');

    return db.execute(sql`
      INSERT INTO messages (session_id, type, content, sender, metadata)
      VALUES ${sql.raw(values)}
      RETURNING *
    `);
  }

  // Optimized user session lookup with prepared statement
  static async getUserSessionOptimized(userId: number) {
    const query = db.execute(sql`
      SELECT 
        cs.id,
        cs.user_id,
        cs.title,
        cs.created_at,
        COUNT(m.id) as message_count,
        MAX(m.created_at) as last_activity
      FROM chat_sessions cs
      LEFT JOIN messages m ON cs.id = m.session_id
      WHERE cs.user_id = ${userId}
      GROUP BY cs.id, cs.user_id, cs.title, cs.created_at
      ORDER BY last_activity DESC NULLS LAST
      LIMIT 1
    `);

    return query;
  }

  // Database health and performance monitoring
  static async getDbPerformanceStats() {
    const stats = await db.execute(sql`
      SELECT 
        schemaname,
        tablename,
        attname,
        n_distinct,
        correlation
      FROM pg_stats 
      WHERE schemaname = 'public'
      AND tablename IN ('users', 'chat_sessions', 'messages', 'images')
    `);

    const indexUsage = await db.execute(sql`
      SELECT 
        schemaname,
        tablename,
        indexname,
        idx_scan,
        idx_tup_read,
        idx_tup_fetch
      FROM pg_stat_user_indexes
      WHERE schemaname = 'public'
    `);

    return { stats, indexUsage };
  }

  // Clear prepared query cache
  static clearCache() {
    this.preparedQueries.clear();
  }
}

// Connection pool monitoring and optimization
export class ConnectionOptimizer {
  private static connectionMetrics = {
    totalQueries: 0,
    slowQueries: 0,
    avgResponseTime: 0,
    lastReset: Date.now()
  };

  static recordQuery(duration: number) {
    this.connectionMetrics.totalQueries++;
    if (duration > 100) {
      this.connectionMetrics.slowQueries++;
    }
    
    // Calculate rolling average
    this.connectionMetrics.avgResponseTime = 
      (this.connectionMetrics.avgResponseTime * 0.9) + (duration * 0.1);
  }

  static getMetrics() {
    return {
      ...this.connectionMetrics,
      slowQueryRatio: this.connectionMetrics.slowQueries / this.connectionMetrics.totalQueries || 0,
      uptime: Date.now() - this.connectionMetrics.lastReset
    };
  }

  static resetMetrics() {
    this.connectionMetrics = {
      totalQueries: 0,
      slowQueries: 0,
      avgResponseTime: 0,
      lastReset: Date.now()
    };
  }
}
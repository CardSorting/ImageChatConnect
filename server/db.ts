import { Pool, neonConfig } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-serverless';
import ws from "ws";
import * as schema from "@shared/schema";

neonConfig.webSocketConstructor = ws;
neonConfig.poolQueryViaFetch = true;
neonConfig.useSecureWebSocket = true;

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?",
  );
}

// Ultra-aggressive enterprise connection pool configuration
export const pool = new Pool({ 
  connectionString: process.env.DATABASE_URL,
  max: 50, // Increased maximum connections for high concurrency
  min: 10, // Higher minimum to reduce connection overhead
  idleTimeoutMillis: 15000, // Faster cleanup of idle connections
  connectionTimeoutMillis: 5000, // Faster timeout for new connections
  maxUses: 10000, // Increased connection reuse
  allowExitOnIdle: true,
  keepAlive: true, // Keep TCP connections alive
  application_name: 'dreambeesart_app'
});

export const db = drizzle({ 
  client: pool, 
  schema,
  logger: process.env.NODE_ENV === 'development' ? true : false // Query logging in dev only
});

// Connection pool monitoring and health checks
export async function getPoolStats() {
  return {
    totalCount: pool.totalCount,
    idleCount: pool.idleCount,
    waitingCount: pool.waitingCount
  };
}

// Graceful shutdown handler
export async function closePool() {
  await pool.end();
}
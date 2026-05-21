import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import "dotenv/config";

// 1. Clean the connection string to prevent parameter conflicts with the pg driver
const rawUrl = process.env.DATABASE_URL || "";
const cleanUrl = rawUrl.split('?')[0]; // Strips ?sslmode=require if it exists

declare global {
  var globalPgPool: Pool | undefined;
  var globalPrismaClient: PrismaClient | undefined;
}

// 2. Initialize or reuse the native PG Connection Pool
const pool = globalThis.globalPgPool ?? new Pool({
  connectionString: cleanUrl,
  ssl: {
    rejectUnauthorized: false
  },
  max: 4, // Keeps the pool lightweight for Render's free tier connection limits
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

if (process.env.NODE_ENV !== 'production') {
  globalThis.globalPgPool = pool;
}

// 3. Initialize or reuse the Prisma Client
const adapter = new PrismaPg(pool);
const prisma = globalThis.globalPrismaClient ?? new PrismaClient({ adapter });

if (process.env.NODE_ENV !== 'production') {
  globalThis.globalPrismaClient = prisma;
}

export default prisma;
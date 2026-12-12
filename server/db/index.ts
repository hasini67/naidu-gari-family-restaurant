import fs from 'node:fs';
import path from 'node:path';
import { Pool } from 'pg';
import { PGlite } from '@electric-sql/pglite';
import { drizzle as drizzlePg, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { drizzle as drizzlePglite, type PgliteDatabase } from 'drizzle-orm/pglite';
import * as schema from './schema.js';

export type AppDatabase =
  | NodePgDatabase<typeof schema>
  | PgliteDatabase<typeof schema>;

let dbInstance: AppDatabase | null = null;
let rawExecutor: { query: (sql: string, params?: unknown[]) => Promise<unknown> } | null = null;
let dbMode: 'postgres' | 'pglite' = 'pglite';

export function getDbMode(): 'postgres' | 'pglite' {
  return dbMode;
}

export async function initDbConnection(): Promise<AppDatabase> {
  if (dbInstance) return dbInstance;

  const databaseUrl = process.env.DATABASE_URL?.trim();

  if (databaseUrl) {
    const pool = new Pool({
      connectionString: databaseUrl,
      ssl:
        databaseUrl.includes('localhost') || databaseUrl.includes('127.0.0.1')
          ? false
          : { rejectUnauthorized: false },
    });
    await pool.query('SELECT 1');
    dbInstance = drizzlePg(pool, { schema });
    rawExecutor = {
      query: (sql: string, params?: unknown[]) => pool.query(sql, params),
    };
    dbMode = 'postgres';
    console.log('[db] Connected to PostgreSQL via DATABASE_URL');
    return dbInstance;
  }

  const defaultBase = process.env.VERCEL ? '/tmp' : process.cwd();
  if (process.env.VERCEL) {
    console.warn(
      '[db] WARNING: DATABASE_URL is not set on Vercel. Using ephemeral /tmp/pgdata; set DATABASE_URL (Neon/Supabase/Vercel Postgres) for persistent storage.',
    );
  }
  const dataDir = path.resolve(
    defaultBase,
    process.env.PGLITE_DATA_DIR || path.join('data', 'pgdata'),
  );
  fs.mkdirSync(dataDir, { recursive: true });
  const client = new PGlite(dataDir);
  await client.waitReady;
  dbInstance = drizzlePglite(client, { schema });
  rawExecutor = {
    query: (sql: string, params?: unknown[]) => client.query(sql, params),
  };
  dbMode = 'pglite';
  console.log(`[db] Connected to embedded PGlite PostgreSQL at ${dataDir}`);
  return dbInstance;
}

export function getDb(): AppDatabase {
  if (!dbInstance) {
    throw new Error('Database not initialized. Call initDbConnection() first.');
  }
  return dbInstance;
}

export async function execRawSql(sql: string, params?: unknown[]): Promise<void> {
  if (!rawExecutor) {
    throw new Error('Database not initialized.');
  }
  await rawExecutor.query(sql, params);
}

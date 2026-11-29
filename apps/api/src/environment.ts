import { config } from 'dotenv';
import { resolve } from 'node:path';

// All package scripts execute from apps/api, including compiled start.
config({ path: resolve(process.cwd(), '../../.env'), quiet: true });

export function databaseUrl(): string {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is required. Copy the root .env.example to .env.');
  return url;
}

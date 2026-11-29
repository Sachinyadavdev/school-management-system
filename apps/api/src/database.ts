import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from './generated/prisma/client';
import { databaseUrl } from './environment';

export function createDatabase() {
  return new PrismaClient({ adapter: new PrismaPg({
    connectionString: databaseUrl(), connectionTimeoutMillis: 2000,
    query_timeout: 2000, statement_timeout: 2000,
  }) });
}

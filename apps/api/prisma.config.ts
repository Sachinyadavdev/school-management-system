import './src/environment';
import { defineConfig } from 'prisma/config';
import { databaseUrl } from './src/environment';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations', seed: 'tsx prisma/seed.ts' },
  datasource: { url: databaseUrl() },
});

import assert from 'node:assert/strict';
import { createDatabase } from '../src/database';

async function check() {
  const database = createDatabase();
  try {
    const result = await database.$transaction(async (tx) => {
      await tx.$executeRaw`SET TRANSACTION READ ONLY`;
      const rows = await tx.$queryRaw<Array<{ value: number }>>`SELECT 1 AS value`;
      assert.equal(rows[0]?.value, 1);
      const tables = await tx.$queryRaw<Array<{ migrations: string | null }>>`
        SELECT to_regclass('public._prisma_migrations')::text AS migrations
      `;
      const migrations = tables[0]?.migrations
        ? await tx.$queryRaw<Array<{ migration: string; applied: boolean; rolledBack: boolean }>>`
            SELECT migration_name AS migration, finished_at IS NOT NULL AS applied,
                   rolled_back_at IS NOT NULL AS "rolledBack"
            FROM public._prisma_migrations ORDER BY started_at
          `
        : null;
      return { connectivity: 'verified', query: 'SELECT 1', readOnly: true, migrations };
    });
    // Only connection success and migration metadata; no URL, records, or errors.
    console.log(JSON.stringify(result, null, 2));
  } finally {
    await database.$disconnect();
  }
}

check().catch(() => {
  console.error('Database check failed. Confirm the existing DATABASE_URL and PostgreSQL availability locally. Credentials and database errors are suppressed.');
  process.exitCode = 1;
});

import { createDatabase } from '../src/database';
import { seedDemo } from './seed-demo';

async function seed() {
  const database = createDatabase();
  try {
    await database.$transaction((tx) => seedDemo(tx));
    console.log('Ensured demo school and college with MAIN campuses; existing records preserved.');
  } finally {
    await database.$disconnect();
  }
}
seed().catch(() => { console.error('Seed failed. Check the local database configuration.'); process.exitCode = 1; });

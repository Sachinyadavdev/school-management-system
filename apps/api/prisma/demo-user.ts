import { createDatabase } from '../src/database';
import { hashPassword } from '../src/auth/password';

async function main() {
  const database = createDatabase();
  try {
    const email = process.env.DEMO_USER_EMAIL?.trim().toLowerCase();
    const password = process.env.DEMO_USER_PASSWORD;
    if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !password) {
      throw new Error('Provide private demo credentials through environment variables.');
    }
    // create, not upsert: existing users and passwords must never be overwritten.
    await database.user.create({ data: {
      email, name: 'Demo User', passwordHash: await hashPassword(password),
    } });
    console.log('Demo user created. Existing users were not modified.');
  } finally { await database.$disconnect(); }
}
main().catch(() => {
  console.error('Demo user not created. Check private DEMO_USER_EMAIL / DEMO_USER_PASSWORD (12–128 characters), migrations, and whether the email already exists.');
  process.exitCode = 1;
});

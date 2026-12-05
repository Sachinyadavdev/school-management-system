import { createHash, randomBytes } from 'node:crypto';
import { HttpException, UnauthorizedException } from '@nestjs/common';
import type { createDatabase } from '../database';
import { dummyHash, verifyPassword } from './password';

export const sessionLifetimeSeconds = 8 * 60 * 60;
export const tokenHash = (token: string) => createHash('sha256').update(token).digest('hex');
const publicUser = { id: true, email: true, name: true } as const;

export class AuthService {
  private attempts = new Map<string, { count: number; until: number }>();
  constructor(private readonly database: ReturnType<typeof createDatabase>) {}

  private throttle(key: string, limit: number) {
    const now = Date.now();
    for (const [entry, value] of this.attempts) if (value.until <= now) this.attempts.delete(entry);
    const attempt = this.attempts.get(key) ?? { count: 0, until: now + 5 * 60_000 };
    if (attempt.count >= limit || (!this.attempts.has(key) && this.attempts.size >= 2000)) {
      throw new HttpException('Too many sign-in attempts. Try again later.', 429);
    }
    attempt.count += 1;
    this.attempts.set(key, attempt);
  }

  async login(body: unknown, ip: string) {
    this.throttle(`ip:${ip}`, 100);
    if (!body || typeof body !== 'object' || !('email' in body) || !('password' in body)
      || typeof body.email !== 'string' || typeof body.password !== 'string') {
      throw new UnauthorizedException('Invalid email or password.');
    }
    const email = body.email.trim().toLowerCase();
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
      || body.password.length < 1 || body.password.length > 128) {
      throw new UnauthorizedException('Invalid email or password.');
    }
    this.throttle(`email:${email}`, 10);
    const user = await this.database.user.findUnique({ where: { email } });
    const valid = await verifyPassword(body.password, user?.passwordHash ?? dummyHash);
    if (!user || !valid) throw new UnauthorizedException('Invalid email or password.');
    const token = randomBytes(32).toString('hex');
    await this.database.session.create({ data: {
      tokenHash: tokenHash(token), userId: user.id,
      expiresAt: new Date(Date.now() + sessionLifetimeSeconds * 1000),
    } });
    return { token, expiresIn: sessionLifetimeSeconds };
  }

  private token(authorization?: string) {
    const match = /^Bearer ([a-f0-9]{64})$/.exec(authorization ?? '');
    return match?.[1];
  }

  async session(authorization?: string) {
    const token = this.token(authorization);
    if (!token) throw new UnauthorizedException();
    const session = await this.database.session.findUnique({
      where: { tokenHash: tokenHash(token) }, include: { user: { select: publicUser } },
    });
    if (!session || session.expiresAt <= new Date()) throw new UnauthorizedException();
    return session;
  }

  async account(authorization?: string) {
    // Identity is derived only from the session, never a caller-supplied user ID.
    return (await this.session(authorization)).user;
  }

  async logout(authorization?: string) {
    const token = this.token(authorization);
    if (token) await this.database.session.deleteMany({ where: { tokenHash: tokenHash(token) } });
  }
}

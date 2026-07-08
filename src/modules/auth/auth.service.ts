import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';
import { randomBytes, createHash } from 'crypto';
import { FastifyInstance } from 'fastify';

const SALT_ROUNDS = 12;
const REFRESH_TOKEN_TTL_DAYS = 30;

interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

export class AuthService {
  private loginAttempts = new Map<string, { count: number; expiresAt: number }>();

  constructor(
    private prisma: PrismaClient,
    private fastify: FastifyInstance
  ) {}

  private async checkAccountLockout(email: string): Promise<void> {
    const now = Date.now();
    const existing = this.loginAttempts.get(email);

    if (existing && existing.expiresAt > now) {
      if (existing.count >= 10) {
        throw new Error('ACCOUNT_TEMPORARILY_LOCKED');
      }

      this.loginAttempts.set(email, {
        count: existing.count + 1,
        expiresAt: existing.expiresAt,
      });
      return;
    }

    this.loginAttempts.set(email, { count: 1, expiresAt: now + 15 * 60 * 1000 });
  }

  async register(email: string, password: string, name?: string) {
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new Error('EMAIL_ALREADY_EXISTS');
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

    const user = await this.prisma.user.create({
      data: { email, passwordHash, name },
    });

    const tokens = await this.issueTokenPair(user.id);
    return { user: this.sanitizeUser(user), ...tokens };
  }

  async login(email: string, password: string) {
     await this.checkAccountLockout(email);
    const user = await this.prisma.user.findUnique({ where: { email } });

    // Mensaje idéntico para "no existe" y "password incorrecta":
    // evita que un atacante pueda enumerar emails registrados probando este endpoint.
    if (!user) {
      throw new Error('INVALID_CREDENTIALS');
    }

    const isValid = await bcrypt.compare(password, user.passwordHash);
    if (!isValid) {
      throw new Error('INVALID_CREDENTIALS');
    }

    const tokens = await this.issueTokenPair(user.id);
    return { user: this.sanitizeUser(user), ...tokens };
  }

  async refresh(rawRefreshToken: string) {
    const tokenHash = this.hashToken(rawRefreshToken);

    const stored = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
    });

    if (!stored || stored.revoked || stored.expiresAt < new Date()) {
      throw new Error('INVALID_REFRESH_TOKEN');
    }

    // Rotación: invalidamos el token usado antes de emitir uno nuevo.
    await this.prisma.refreshToken.update({
      where: { id: stored.id },
      data: { revoked: true },
    });

    const tokens = await this.issueTokenPair(stored.userId);
    return tokens;
  }

  async logout(rawRefreshToken: string) {
    const tokenHash = this.hashToken(rawRefreshToken);
    await this.prisma.refreshToken.updateMany({
      where: { tokenHash },
      data: { revoked: true },
    });
  }

  private async issueTokenPair(userId: string): Promise<TokenPair> {
    const accessToken = this.fastify.jwt.sign({ userId }, { expiresIn: '15m' });

    const rawRefreshToken = randomBytes(40).toString('hex');
    const tokenHash = this.hashToken(rawRefreshToken);

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + REFRESH_TOKEN_TTL_DAYS);

    await this.prisma.refreshToken.create({
      data: { userId, tokenHash, expiresAt },
    });

    return { accessToken, refreshToken: rawRefreshToken };
  }

  /**
   * Nunca guardamos el refresh token en texto plano en la DB.
   * Si la base de datos se filtra, un hash SHA-256 no es reutilizable directamente.
   */
  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  private sanitizeUser(user: { id: string; email: string; name: string | null }) {
    return { id: user.id, email: user.email, name: user.name };
  }
}
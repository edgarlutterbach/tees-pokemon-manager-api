import { createHash } from 'node:crypto';
import { RefreshToken as RefreshTokenModel } from '@prisma/client';
import {
  RefreshTokenData,
  TokenRepositoryContract,
} from '@domain/repositories/token-repository-contract';
import { prisma } from './client';

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export class PrismaTokenRepository implements TokenRepositoryContract {
  // Blacklist em memória: token -> instante (ms) da expiração natural do JWT.
  // Em produção com várias instâncias, substituir por Redis com TTL.
  private readonly blacklist = new Map<string, number>();

  async createRefreshToken(
    trainerId: string,
    token: string,
    expiresIn: Date,
  ): Promise<RefreshTokenData> {
    // Uma sessão ativa por treinador: o token anterior é queimado (rotação)
    const [, row] = await prisma.$transaction([
      prisma.refreshToken.deleteMany({ where: { trainerId } }),
      prisma.refreshToken.create({
        data: { trainerId, token: hashToken(token), expiresIn },
      }),
    ]);

    return this.toData(row, token);
  }

  async findRefreshToken(token: string): Promise<RefreshTokenData | null> {
    const row = await prisma.refreshToken.findUnique({
      where: { token: hashToken(token) },
    });

    return row ? this.toData(row, token) : null;
  }

  async deleteRefreshTokensByTrainerId(trainerId: string): Promise<void> {
    await prisma.refreshToken.deleteMany({ where: { trainerId } });
  }

  async invalidateToken(token: string, ttlInSeconds: number): Promise<void> {
    this.purgeExpired();

    if (ttlInSeconds <= 0) {
      return;
    }

    this.blacklist.set(token, Date.now() + ttlInSeconds * 1000);
  }

  async isTokenInvalidated(token: string): Promise<boolean> {
    const expiresAt = this.blacklist.get(token);

    if (expiresAt === undefined) {
      return false;
    }

    if (expiresAt <= Date.now()) {
      this.blacklist.delete(token);
      return false;
    }

    return true;
  }

  private purgeExpired(): void {
    const now = Date.now();

    for (const [token, expiresAt] of this.blacklist) {
      if (expiresAt <= now) {
        this.blacklist.delete(token);
      }
    }
  }

  private toData(row: RefreshTokenModel, token: string): RefreshTokenData {
    return {
      id: row.id,
      trainerId: row.trainerId,
      token,
      expiresIn: row.expiresIn,
    };
  }
}

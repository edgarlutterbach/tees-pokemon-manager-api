import { randomUUID } from 'node:crypto';
import {
  RefreshTokenData,
  TokenRepositoryContract,
} from '@domain/repositories/token-repository-contract';

export class InMemoryTokenRepository implements TokenRepositoryContract {
  public refreshTokens: RefreshTokenData[] = [];
  // token -> TTL recebido, para permitir asserções sobre o tempo de revogação
  public blacklist = new Map<string, number>();

  async createRefreshToken(
    trainerId: string,
    token: string,
    expiresIn: Date,
  ): Promise<RefreshTokenData> {
    await this.deleteRefreshTokensByTrainerId(trainerId);

    const record: RefreshTokenData = {
      id: randomUUID(),
      trainerId,
      token,
      expiresIn,
    };

    this.refreshTokens.push(record);

    return record;
  }

  async findRefreshToken(token: string): Promise<RefreshTokenData | null> {
    return this.refreshTokens.find((item) => item.token === token) ?? null;
  }

  async deleteRefreshTokensByTrainerId(trainerId: string): Promise<void> {
    this.refreshTokens = this.refreshTokens.filter(
      (item) => item.trainerId !== trainerId,
    );
  }

  async invalidateToken(token: string, ttlInSeconds: number): Promise<void> {
    this.blacklist.set(token, ttlInSeconds);
  }

  async isTokenInvalidated(token: string): Promise<boolean> {
    return this.blacklist.has(token);
  }
}

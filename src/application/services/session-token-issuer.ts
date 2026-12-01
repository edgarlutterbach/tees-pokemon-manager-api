import { randomUUID } from 'node:crypto';
import { Trainer } from '@domain/entities/trainer';
import { TokenProvider } from '@domain/providers/token-provider';
import { TokenRepositoryContract } from '@domain/repositories/token-repository-contract';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export interface SessionTokens {
  token: string;
  refreshToken: string;
  refreshTokenExpiresAt: Date;
}

export class SessionTokenIssuer {
  private tokenProvider: TokenProvider;
  private tokenRepository: TokenRepositoryContract;
  private refreshTokenTtlDays: number;

  constructor(
    tokenProvider: TokenProvider,
    tokenRepository: TokenRepositoryContract,
    refreshTokenTtlDays: number,
  ) {
    this.tokenProvider = tokenProvider;
    this.tokenRepository = tokenRepository;
    this.refreshTokenTtlDays = refreshTokenTtlDays;
  }

  async issue(trainer: Trainer): Promise<SessionTokens> {
    const token = this.tokenProvider.generate({
      subject: trainer.id,
      role: trainer.role,
    });

    const refreshToken = randomUUID();
    const refreshTokenExpiresAt = new Date(
      Date.now() + this.refreshTokenTtlDays * MS_PER_DAY,
    );

    await this.tokenRepository.createRefreshToken(
      trainer.id,
      refreshToken,
      refreshTokenExpiresAt,
    );

    return { token, refreshToken, refreshTokenExpiresAt };
  }
}

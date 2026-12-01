export interface RefreshTokenData {
  id: string;
  trainerId: string;
  token: string;
  expiresIn: Date;
}

export interface TokenRepositoryContract {
  // Refresh Tokens (persistidos)
  createRefreshToken(
    trainerId: string,
    token: string,
    expiresIn: Date,
  ): Promise<RefreshTokenData>;
  findRefreshToken(token: string): Promise<RefreshTokenData | null>;
  deleteRefreshTokensByTrainerId(trainerId: string): Promise<void>;

  // Blacklist de Access Tokens revogados
  invalidateToken(token: string, ttlInSeconds: number): Promise<void>;
  isTokenInvalidated(token: string): Promise<boolean>;
}

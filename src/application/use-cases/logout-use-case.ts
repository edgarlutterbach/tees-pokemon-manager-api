import { TokenProvider } from '@domain/providers/token-provider';
import { TokenRepositoryContract } from '@domain/repositories/token-repository-contract';
import { LogoutDTO } from '@application/dtos/logout-dto';

export class LogoutUseCase {
  private tokenRepository: TokenRepositoryContract;
  private tokenProvider: TokenProvider;

  constructor(
    tokenRepository: TokenRepositoryContract,
    tokenProvider: TokenProvider,
  ) {
    this.tokenRepository = tokenRepository;
    this.tokenProvider = tokenProvider;
  }

  async execute({ trainerId, accessToken }: LogoutDTO): Promise<void> {
    const { expiresAt } = this.tokenProvider.verify(accessToken);
    const ttlInSeconds = Math.ceil((expiresAt.getTime() - Date.now()) / 1000);

    // Revoga o Access Token atual apenas pelo tempo que ele ainda teria de vida
    await this.tokenRepository.invalidateToken(accessToken, ttlInSeconds);

    // Encerra a sessão por completo: o Refresh Token deixa de existir
    await this.tokenRepository.deleteRefreshTokensByTrainerId(trainerId);
  }
}

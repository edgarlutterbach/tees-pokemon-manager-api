import { UnauthorizedError } from '@domain/errors/unauthorized-error';
import { TokenRepositoryContract } from '@domain/repositories/token-repository-contract';
import { TrainerRepositoryContract } from '@domain/repositories/trainer-repository-contract';
import { RefreshTokenDTO } from '@application/dtos/refresh-token-dto';
import {
  SessionTokenIssuer,
  SessionTokens,
} from '@application/services/session-token-issuer';

export class RefreshTokenUseCase {
  private tokenRepository: TokenRepositoryContract;
  private trainerRepository: TrainerRepositoryContract;
  private sessionTokenIssuer: SessionTokenIssuer;

  constructor(
    tokenRepository: TokenRepositoryContract,
    trainerRepository: TrainerRepositoryContract,
    sessionTokenIssuer: SessionTokenIssuer,
  ) {
    this.tokenRepository = tokenRepository;
    this.trainerRepository = trainerRepository;
    this.sessionTokenIssuer = sessionTokenIssuer;
  }

  async execute({ refreshToken }: RefreshTokenDTO): Promise<SessionTokens> {
    const storedToken =
      await this.tokenRepository.findRefreshToken(refreshToken);

    if (!storedToken) {
      throw new UnauthorizedError('Refresh Token inválido');
    }

    if (storedToken.expiresIn.getTime() <= Date.now()) {
      await this.tokenRepository.deleteRefreshTokensByTrainerId(
        storedToken.trainerId,
      );
      throw new UnauthorizedError(
        'Refresh Token expirado. Faça login novamente.',
      );
    }

    const trainer = await this.trainerRepository.findById(
      storedToken.trainerId,
    );

    if (!trainer) {
      throw new UnauthorizedError('Treinador não encontrado');
    }

    // Rotação: emitir um novo par queima o Refresh Token utilizado
    return this.sessionTokenIssuer.issue(trainer);
  }
}

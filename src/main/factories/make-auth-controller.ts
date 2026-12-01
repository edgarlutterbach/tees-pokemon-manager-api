import { tokenRepository, trainerRepository } from './repositories';
import { hashProvider, tokenProvider } from './providers';
import { env } from '@infrastructure/config/env';
import { SessionTokenIssuer } from '@application/services/session-token-issuer';
import { CreateTrainerUseCase } from '@application/use-cases/create-trainer-use-case';
import { AuthenticateTrainerUseCase } from '@application/use-cases/authenticate-trainer-use-case';
import { RefreshTokenUseCase } from '@application/use-cases/refresh-token-use-case';
import { GetCurrentTrainerUseCase } from '@application/use-cases/get-current-trainer-use-case';
import { LogoutUseCase } from '@application/use-cases/logout-use-case';
import { AuthController } from '@infrastructure/http/controllers/auth-controller';

export function makeAuthController(): AuthController {
  const sessionTokenIssuer = new SessionTokenIssuer(
    tokenProvider,
    tokenRepository,
    env.REFRESH_TOKEN_EXPIRES_IN_DAYS,
  );

  const createTrainerUseCase = new CreateTrainerUseCase(
    trainerRepository,
    hashProvider,
  );
  const authenticateUseCase = new AuthenticateTrainerUseCase(
    trainerRepository,
    hashProvider,
    sessionTokenIssuer,
  );
  const refreshTokenUseCase = new RefreshTokenUseCase(
    tokenRepository,
    trainerRepository,
    sessionTokenIssuer,
  );
  const getCurrentTrainerUseCase = new GetCurrentTrainerUseCase(
    trainerRepository,
  );
  const logoutUseCase = new LogoutUseCase(tokenRepository, tokenProvider);

  return new AuthController(
    createTrainerUseCase,
    authenticateUseCase,
    refreshTokenUseCase,
    getCurrentTrainerUseCase,
    logoutUseCase,
  );
}

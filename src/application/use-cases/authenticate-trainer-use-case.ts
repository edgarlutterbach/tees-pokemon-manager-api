import { Trainer } from '@domain/entities/trainer';
import { UnauthorizedError } from '@domain/errors/unauthorized-error';
import { HashProvider } from '@domain/providers/hash-provider';
import { TrainerRepositoryContract } from '@domain/repositories/trainer-repository-contract';
import { AuthenticateTrainerDTO } from '@application/dtos/authenticate-trainer-dto';
import {
  SessionTokenIssuer,
  SessionTokens,
} from '@application/services/session-token-issuer';

export interface AuthenticateTrainerResult extends SessionTokens {
  trainer: Trainer;
}

const INVALID_CREDENTIALS_MESSAGE = 'E-mail ou senha inválidos';

export class AuthenticateTrainerUseCase {
  private trainerRepository: TrainerRepositoryContract;
  private hashProvider: HashProvider;
  private sessionTokenIssuer: SessionTokenIssuer;

  constructor(
    trainerRepository: TrainerRepositoryContract,
    hashProvider: HashProvider,
    sessionTokenIssuer: SessionTokenIssuer,
  ) {
    this.trainerRepository = trainerRepository;
    this.hashProvider = hashProvider;
    this.sessionTokenIssuer = sessionTokenIssuer;
  }

  async execute({
    email,
    password,
  }: AuthenticateTrainerDTO): Promise<AuthenticateTrainerResult> {
    const trainer = await this.trainerRepository.findByEmail(email);

    if (!trainer) {
      throw new UnauthorizedError(INVALID_CREDENTIALS_MESSAGE);
    }

    const passwordMatches = await this.hashProvider.compareHash(
      password,
      trainer.password,
    );

    if (!passwordMatches) {
      throw new UnauthorizedError(INVALID_CREDENTIALS_MESSAGE);
    }

    const tokens = await this.sessionTokenIssuer.issue(trainer);

    return { trainer, ...tokens };
  }
}

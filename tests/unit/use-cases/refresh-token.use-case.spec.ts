import { RefreshTokenUseCase } from '@application/use-cases/refresh-token-use-case';
import { SessionTokenIssuer } from '@application/services/session-token-issuer';
import { Trainer } from '@domain/entities/trainer';
import { TrainerRole } from '@domain/entities/trainer-role';
import { UnauthorizedError } from '@domain/errors/unauthorized-error';
import { InMemoryTrainerRepository } from '@infrastructure/database/in-memory-trainer-repository';
import { FakeTokenProvider } from '@tests/mocks/fake-token-provider';
import { InMemoryTokenRepository } from '@tests/mocks/in-memory-token-repository';
import { fromNow, makeTrainer } from '@tests/mocks/factories';

const ONE_MINUTE_MS = 60 * 1000;

describe('RefreshTokenUseCase (Unit)', () => {
  let trainerRepository: InMemoryTrainerRepository;
  let tokenRepository: InMemoryTokenRepository;
  let tokenProvider: FakeTokenProvider;
  let sut: RefreshTokenUseCase;
  let trainer: Trainer;

  beforeEach(async () => {
    trainerRepository = new InMemoryTrainerRepository();
    tokenRepository = new InMemoryTokenRepository();
    tokenProvider = new FakeTokenProvider();
    const issuer = new SessionTokenIssuer(tokenProvider, tokenRepository, 7);

    sut = new RefreshTokenUseCase(tokenRepository, trainerRepository, issuer);

    trainer = makeTrainer();
    await trainerRepository.create(trainer);
  });

  it('deve emitir um novo par e rotacionar o Refresh Token (fronteira válida: 1 minuto restante)', async () => {
    // Arrange
    await tokenRepository.createRefreshToken(
      trainer.id,
      'valid-refresh-token',
      fromNow(ONE_MINUTE_MS),
    );

    // Act
    const result = await sut.execute({ refreshToken: 'valid-refresh-token' });

    // Assert
    expect(tokenProvider.verify(result.token).subject).toBe(trainer.id);
    expect(result.refreshToken).not.toBe('valid-refresh-token');
    expect(tokenRepository.refreshTokens).toHaveLength(1);
    expect(tokenRepository.refreshTokens[0].token).toBe(result.refreshToken);
  });

  it('deve rejeitar o reuso de um Refresh Token já rotacionado', async () => {
    await tokenRepository.createRefreshToken(
      trainer.id,
      'used-token',
      fromNow(ONE_MINUTE_MS),
    );
    await sut.execute({ refreshToken: 'used-token' });

    await expect(
      sut.execute({ refreshToken: 'used-token' }),
    ).rejects.toBeInstanceOf(UnauthorizedError);
  });

  it('deve lançar UnauthorizedError quando o Refresh Token não existir', async () => {
    await expect(
      sut.execute({ refreshToken: 'non-existent-token' }),
    ).rejects.toBeInstanceOf(UnauthorizedError);
  });

  it('deve lançar UnauthorizedError e expurgar o token expirado há 1 segundo', async () => {
    await tokenRepository.createRefreshToken(
      trainer.id,
      'expired-token',
      fromNow(-1000),
    );

    await expect(
      sut.execute({ refreshToken: 'expired-token' }),
    ).rejects.toBeInstanceOf(UnauthorizedError);
    expect(tokenRepository.refreshTokens).toHaveLength(0);
  });

  it('deve lançar UnauthorizedError quando o treinador do token não existir mais', async () => {
    await tokenRepository.createRefreshToken(
      'deleted-trainer',
      'orphan-token',
      fromNow(ONE_MINUTE_MS),
    );

    await expect(
      sut.execute({ refreshToken: 'orphan-token' }),
    ).rejects.toBeInstanceOf(UnauthorizedError);
  });

  it('deve emitir o novo Access Token com o papel atual do treinador', async () => {
    await trainerRepository.update(trainer.withRole(TrainerRole.ADMIN));
    await tokenRepository.createRefreshToken(
      trainer.id,
      'promotion-token',
      fromNow(ONE_MINUTE_MS),
    );

    const result = await sut.execute({ refreshToken: 'promotion-token' });

    expect(tokenProvider.verify(result.token).role).toBe(TrainerRole.ADMIN);
  });
});

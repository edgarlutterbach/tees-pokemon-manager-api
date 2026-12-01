import { AuthenticateTrainerUseCase } from '@application/use-cases/authenticate-trainer-use-case';
import { SessionTokenIssuer } from '@application/services/session-token-issuer';
import { Trainer } from '@domain/entities/trainer';
import { UnauthorizedError } from '@domain/errors/unauthorized-error';
import { InMemoryTrainerRepository } from '@infrastructure/database/in-memory-trainer-repository';
import { FakeHashProvider } from '@tests/mocks/fake-hash-provider';
import { FakeTokenProvider } from '@tests/mocks/fake-token-provider';
import { InMemoryTokenRepository } from '@tests/mocks/in-memory-token-repository';
import { makeTrainer } from '@tests/mocks/factories';

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

describe('AuthenticateTrainerUseCase (Unit)', () => {
  let trainerRepository: InMemoryTrainerRepository;
  let tokenRepository: InMemoryTokenRepository;
  let tokenProvider: FakeTokenProvider;
  let sut: AuthenticateTrainerUseCase;
  let trainer: Trainer;

  beforeEach(async () => {
    trainerRepository = new InMemoryTrainerRepository();
    tokenRepository = new InMemoryTokenRepository();
    tokenProvider = new FakeTokenProvider();
    const hashProvider = new FakeHashProvider();
    const issuer = new SessionTokenIssuer(tokenProvider, tokenRepository, 7);

    sut = new AuthenticateTrainerUseCase(
      trainerRepository,
      hashProvider,
      issuer,
    );

    trainer = makeTrainer({
      email: 'ash@kanto.com',
      password: await hashProvider.generateHash('pikachu123'),
    });
    await trainerRepository.create(trainer);
  });

  it('deve autenticar e emitir Access Token e Refresh Token persistido', async () => {
    const result = await sut.execute({
      email: 'ash@kanto.com',
      password: 'pikachu123',
    });

    expect(tokenProvider.verify(result.token).subject).toBe(trainer.id);
    expect(tokenRepository.refreshTokens).toHaveLength(1);
    expect(tokenRepository.refreshTokens[0]).toMatchObject({
      trainerId: trainer.id,
      token: result.refreshToken,
    });
    expect(JSON.parse(JSON.stringify(result.trainer))).not.toHaveProperty(
      'password',
    );
  });

  it('deve definir a validade do Refresh Token em 7 dias', async () => {
    const before = Date.now();

    const { refreshTokenExpiresAt } = await sut.execute({
      email: 'ash@kanto.com',
      password: 'pikachu123',
    });

    const ttl = refreshTokenExpiresAt.getTime() - before;
    expect(ttl).toBeGreaterThanOrEqual(SEVEN_DAYS_MS);
    expect(ttl).toBeLessThan(SEVEN_DAYS_MS + 1000);
  });

  it('deve manter apenas uma sessão ativa por treinador', async () => {
    const credentials = { email: 'ash@kanto.com', password: 'pikachu123' };

    await sut.execute(credentials);
    const second = await sut.execute(credentials);

    expect(tokenRepository.refreshTokens).toHaveLength(1);
    expect(tokenRepository.refreshTokens[0].token).toBe(second.refreshToken);
  });

  it('deve lançar UnauthorizedError com a mesma mensagem para e-mail inexistente e senha incorreta', async () => {
    const unknownEmail = sut.execute({
      email: 'misty@cerulean.com',
      password: 'pikachu123',
    });
    const wrongPassword = sut.execute({
      email: 'ash@kanto.com',
      password: 'senhaErrada',
    });

    await expect(unknownEmail).rejects.toBeInstanceOf(UnauthorizedError);
    await expect(wrongPassword).rejects.toBeInstanceOf(UnauthorizedError);

    const [first, second] = await Promise.allSettled([
      unknownEmail,
      wrongPassword,
    ]);
    expect((first as PromiseRejectedResult).reason.message).toBe(
      (second as PromiseRejectedResult).reason.message,
    );
    expect(tokenRepository.refreshTokens).toHaveLength(0);
  });
});

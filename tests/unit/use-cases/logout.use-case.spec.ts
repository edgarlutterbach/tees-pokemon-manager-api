import { LogoutUseCase } from '@application/use-cases/logout-use-case';
import { TrainerRole } from '@domain/entities/trainer-role';
import { UnauthorizedError } from '@domain/errors/unauthorized-error';
import { FakeTokenProvider } from '@tests/mocks/fake-token-provider';
import { InMemoryTokenRepository } from '@tests/mocks/in-memory-token-repository';
import { fromNow } from '@tests/mocks/factories';

describe('LogoutUseCase (Unit)', () => {
  let tokenRepository: InMemoryTokenRepository;
  let tokenProvider: FakeTokenProvider;
  let sut: LogoutUseCase;

  beforeEach(() => {
    tokenRepository = new InMemoryTokenRepository();
    tokenProvider = new FakeTokenProvider();
    sut = new LogoutUseCase(tokenRepository, tokenProvider);
  });

  it('deve revogar o Access Token pelo tempo restante e remover o Refresh Token', async () => {
    const accessToken = tokenProvider.generate({
      subject: 'trainer-1',
      role: TrainerRole.USER,
    });
    await tokenRepository.createRefreshToken(
      'trainer-1',
      'refresh-token',
      fromNow(60_000),
    );

    await sut.execute({ trainerId: 'trainer-1', accessToken });

    const ttl = tokenRepository.blacklist.get(accessToken);
    expect(await tokenRepository.isTokenInvalidated(accessToken)).toBe(true);
    expect(ttl).toBeGreaterThan(890);
    expect(ttl).toBeLessThanOrEqual(900);
    expect(tokenRepository.refreshTokens).toHaveLength(0);
  });

  it('deve lançar UnauthorizedError para um Access Token inválido', async () => {
    await expect(
      sut.execute({ trainerId: 'trainer-1', accessToken: 'token-forjado' }),
    ).rejects.toBeInstanceOf(UnauthorizedError);
    expect(tokenRepository.blacklist.size).toBe(0);
  });
});

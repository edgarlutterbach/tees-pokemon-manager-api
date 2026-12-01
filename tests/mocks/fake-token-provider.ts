import { UnauthorizedError } from '@domain/errors/unauthorized-error';
import {
  TokenPayload,
  TokenProvider,
  VerifiedToken,
} from '@domain/providers/token-provider';

// Emite tokens previsíveis e guarda o payload para o verify
export class FakeTokenProvider implements TokenProvider {
  static readonly TTL_MS = 15 * 60 * 1000;

  private counter = 0;
  private readonly issued = new Map<string, VerifiedToken>();

  generate({ subject, role }: TokenPayload): string {
    this.counter += 1;
    const token = `fake-token-${subject}-${this.counter}`;

    this.issued.set(token, {
      subject,
      role,
      expiresAt: new Date(Date.now() + FakeTokenProvider.TTL_MS),
    });

    return token;
  }

  verify(token: string): VerifiedToken {
    const payload = this.issued.get(token);

    if (!payload) {
      throw new UnauthorizedError('Token JWT inválido ou expirado');
    }

    return payload;
  }
}

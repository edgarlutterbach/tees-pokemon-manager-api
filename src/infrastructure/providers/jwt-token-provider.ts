import { randomUUID } from 'node:crypto';
import { JwtPayload, SignOptions, sign, verify } from 'jsonwebtoken';
import { TrainerRole } from '@domain/entities/trainer-role';
import { UnauthorizedError } from '@domain/errors/unauthorized-error';
import {
  TokenPayload,
  TokenProvider,
  VerifiedToken,
} from '@domain/providers/token-provider';

const ROLES: readonly string[] = Object.values(TrainerRole);

export class JwtTokenProvider implements TokenProvider {
  static readonly ALGORITHM = 'HS256';
  static readonly DEFAULT_EXPIRES_IN = '15m';
  static readonly MIN_SECRET_LENGTH = 32;

  private readonly secret: string;
  private readonly expiresIn: SignOptions['expiresIn'];

  constructor(
    secret: string,
    expiresIn: string = JwtTokenProvider.DEFAULT_EXPIRES_IN,
  ) {
    if (secret.length < JwtTokenProvider.MIN_SECRET_LENGTH) {
      throw new Error(
        `JWT_SECRET deve ter no mínimo ${JwtTokenProvider.MIN_SECRET_LENGTH} caracteres`,
      );
    }

    this.secret = secret;
    this.expiresIn = expiresIn as SignOptions['expiresIn'];
  }

  generate({ subject, role }: TokenPayload): string {
    return sign({ role }, this.secret, {
      subject,
      jwtid: randomUUID(),
      algorithm: JwtTokenProvider.ALGORITHM,
      expiresIn: this.expiresIn,
    });
  }

  verify(token: string): VerifiedToken {
    let decoded: string | JwtPayload;

    try {
      decoded = verify(token, this.secret, {
        algorithms: [JwtTokenProvider.ALGORITHM],
      });
    } catch {
      throw new UnauthorizedError('Token JWT inválido ou expirado');
    }

    if (
      typeof decoded === 'string' ||
      typeof decoded.sub !== 'string' ||
      typeof decoded.role !== 'string' ||
      typeof decoded.exp !== 'number' ||
      !ROLES.includes(decoded.role)
    ) {
      throw new UnauthorizedError('Token JWT inválido ou expirado');
    }

    return {
      subject: decoded.sub,
      role: decoded.role as TrainerRole,
      expiresAt: new Date(decoded.exp * 1000),
    };
  }
}

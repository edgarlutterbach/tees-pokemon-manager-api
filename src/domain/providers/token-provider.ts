import { TrainerRole } from '@domain/entities/trainer-role';

export interface TokenPayload {
  subject: string;
  role: TrainerRole;
}

export interface VerifiedToken extends TokenPayload {
  expiresAt: Date;
}

export interface TokenProvider {
  generate(payload: TokenPayload): string;
  verify(token: string): VerifiedToken;
}

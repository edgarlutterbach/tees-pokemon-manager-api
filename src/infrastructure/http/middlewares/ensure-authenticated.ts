import { NextFunction, Request, RequestHandler, Response } from 'express';
import { UnauthorizedError } from '@domain/errors/unauthorized-error';
import { TokenProvider } from '@domain/providers/token-provider';
import { TokenRepositoryContract } from '@domain/repositories/token-repository-contract';

const BEARER_PATTERN = /^Bearer\s+(\S+)$/i;

export function makeEnsureAuthenticated(
  tokenProvider: TokenProvider,
  tokenRepository: TokenRepositoryContract,
): RequestHandler {
  return async (req: Request, _res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      return next(new UnauthorizedError('Token JWT não fornecido'));
    }

    const match = BEARER_PATTERN.exec(authHeader.trim());

    if (!match) {
      return next(
        new UnauthorizedError('Formato do token inválido. Use: Bearer <token>'),
      );
    }

    const token = match[1];

    try {
      // 1. Revogação (blacklist) antes da verificação criptográfica
      if (await tokenRepository.isTokenInvalidated(token)) {
        return next(
          new UnauthorizedError('Sessão encerrada. Faça login novamente.'),
        );
      }

      // 2. Assinatura e expiração
      const { subject, role } = tokenProvider.verify(token);

      req.user = { id: subject, role };
      req.accessToken = token;

      return next();
    } catch (error) {
      return next(error);
    }
  };
}

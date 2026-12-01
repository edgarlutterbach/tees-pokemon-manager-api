import { CookieOptions } from 'express';
import { env } from '@infrastructure/config/env';

export const REFRESH_TOKEN_COOKIE = 'refreshToken';

const baseOptions: CookieOptions = {
  httpOnly: true, // inacessível via JavaScript (XSS)
  secure: env.NODE_ENV === 'production', // apenas HTTPS em produção
  sameSite: 'strict', // não enviado em requisições de outros sites (CSRF)
  path: '/api/v1/auth', // enviado apenas para as rotas de autenticação
};

export function refreshTokenCookieOptions(expiresAt: Date): CookieOptions {
  return { ...baseOptions, expires: expiresAt };
}

export const clearRefreshTokenCookieOptions: CookieOptions = baseOptions;

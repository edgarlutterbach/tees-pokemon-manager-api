import rateLimit from 'express-rate-limit';

const FIFTEEN_MINUTES = 15 * 60 * 1000;
const FIVE_MINUTES = 5 * 60 * 1000;

function tooManyRequests(message: string) {
  return { status: 'error', statusCode: 429, message };
}

// Limitador global: 100 requisições por IP a cada 15 minutos
export const apiRateLimiter = rateLimit({
  windowMs: FIFTEEN_MINUTES,
  limit: 100,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: tooManyRequests(
    'Muitas requisições originadas deste IP. Tente novamente em 15 minutos.',
  ),
});

// Limitador estrito para login e renovação: 5 tentativas falhas a cada 5 minutos
export const authRateLimiter = rateLimit({
  windowMs: FIVE_MINUTES,
  limit: 5,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: tooManyRequests(
    'Muitas tentativas de autenticação. Tente novamente em 5 minutos.',
  ),
});

import { HelmetOptions } from 'helmet';
import { env } from '@infrastructure/config/env';

const isProduction = env.NODE_ENV === 'production';

export const helmetOptions: HelmetOptions = {
  // HSTS só faz sentido sob HTTPS (produção)
  strictTransportSecurity: isProduction
    ? { maxAge: 31_536_000, includeSubDomains: true, preload: true }
    : false,

  // Anti-clickjacking
  xFrameOptions: { action: 'deny' },

  // Bloqueia MIME sniffing
  xContentTypeOptions: true,

  // CSP flexibilizado para o Swagger UI
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", 'data:', 'https:'],
      upgradeInsecureRequests: null,
    },
  },
};

import { CorsOptions } from 'cors';
import { env } from '@infrastructure/config/env';

const allowedOrigins = new Set<string>([env.FRONTEND_URL]);

export const corsOptions: CorsOptions = {
  // Sem Origin (curl, Postman, mesma origem em GET) ou presente na whitelist.
  // Origens fora da lista apenas não recebem os cabeçalhos CORS: o navegador bloqueia.
  origin: (origin, callback) => {
    callback(null, origin === undefined || allowedOrigins.has(origin));
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
  maxAge: 600,
};

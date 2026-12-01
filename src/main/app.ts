import express, { NextFunction, Request, Response } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { env } from '@infrastructure/config/env';
import { helmetOptions } from '@infrastructure/http/config/helmet-options';
import { corsOptions } from '@infrastructure/http/config/cors-options';
import {
  apiRateLimiter,
  authRateLimiter,
} from '@infrastructure/http/middlewares/rate-limiter';
import { sanitizeRequest } from '@infrastructure/http/middlewares/sanitize-request';
import { errorHandler } from '@infrastructure/http/middlewares/error-handler';
import { authRoutes } from '@infrastructure/http/routes/auth-routes';
import { meRoutes } from '@infrastructure/http/routes/me-routes';
import { pokemonRoutes } from '@infrastructure/http/routes/pokemon-routes';
import { trainerRoutes } from '@infrastructure/http/routes/trainer-routes';
import { pokedexRoutes } from '@infrastructure/http/routes/pokedex-routes';
import { swaggerUi, swaggerDocument } from './config/swagger';

const app = express();

// No Render/Railway a requisição chega por um proxy reverso
if (env.NODE_ENV === 'production') {
  app.set('trust proxy', 1);
}

// 1. Headers defensivos (também nas respostas 429 e de erro)
app.use(helmet(helmetOptions));

// 2. Isolamento de origem
app.use(cors(corsOptions));

if (env.NODE_ENV !== 'test') {
  app.use((req: Request, _res: Response, next: NextFunction) => {
    console.log(
      `[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`,
    );
    next();
  });
}

// A raiz não tem recurso próprio: leva à documentação interativa
app.get('/', (_req: Request, res: Response) => {
  res.redirect('/api/docs');
});

// 3. Rate limit global antes do parse do body
app.use('/api/v1', apiRateLimiter);

// Body parsers com limite de carga e leitura de cookies (Refresh Token)
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));
app.use(cookieParser());

// 4. Sanitização de body e query
app.use(sanitizeRequest);

app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));

// 3.B Rate limit estrito nos endpoints de autenticação
app.use(['/api/v1/auth/login', '/api/v1/auth/refresh-token'], authRateLimiter);

app.use(authRoutes);
app.use(meRoutes);
app.use(pokemonRoutes);
app.use(trainerRoutes);
app.use(pokedexRoutes);

app.use(errorHandler);

export { app };

import { tokenProvider } from './providers';
import { tokenRepository } from './repositories';
import { makeEnsureAuthenticated } from '@infrastructure/http/middlewares/ensure-authenticated';

const ensureAuthenticated = makeEnsureAuthenticated(
  tokenProvider,
  tokenRepository,
);

export { ensureAuthenticated };

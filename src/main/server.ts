import { env } from '@infrastructure/config/env';
import { app } from './app';

app.listen(env.PORT, () => {
  console.log(`[server]: API rodando em http://localhost:${env.PORT}`);
  console.log(`[docs]: Documentação em http://localhost:${env.PORT}/api/docs`);
});

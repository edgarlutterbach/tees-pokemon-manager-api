import { prisma } from '@infrastructure/database/prisma/client';
import { env } from '@infrastructure/config/env';

export async function resetDatabase(): Promise<void> {
  // Trava de segurança: nunca apagar dados fora do banco de testes
  if (env.NODE_ENV !== 'test' || !env.DATABASE_URL.includes('_test')) {
    throw new Error(
      'resetDatabase só pode rodar com NODE_ENV=test e um DATABASE_URL de testes (_test)',
    );
  }

  await prisma.$transaction([
    prisma.refreshToken.deleteMany(),
    prisma.pokemon.deleteMany(),
    prisma.trainer.deleteMany(),
  ]);
}

export { prisma };

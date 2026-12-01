import { randomUUID } from 'node:crypto';
import request, { Response } from 'supertest';
import { hash } from 'bcryptjs';
import { Role } from '@prisma/client';
import { app } from '@main/app';
import { prisma } from '@infrastructure/database/prisma/client';

export const DEFAULT_PASSWORD = 'pikachuMaster123';

export interface AuthenticatedTrainer {
  id: string;
  email: string;
  token: string;
  refreshCookie: string;
}

export function getSetCookies(response: Response): string[] {
  const raw: unknown = response.headers['set-cookie'];

  if (Array.isArray(raw)) {
    return raw as string[];
  }

  return typeof raw === 'string' ? [raw] : [];
}

// Retorna apenas o par nome=valor, pronto para o cabeçalho Cookie
export function extractRefreshCookie(response: Response): string {
  const cookie = getSetCookies(response).find((item) =>
    item.startsWith('refreshToken='),
  );

  if (!cookie) {
    throw new Error('Cookie refreshToken ausente na resposta');
  }

  return cookie.split(';')[0];
}

export async function login(
  email: string,
  password = DEFAULT_PASSWORD,
): Promise<AuthenticatedTrainer> {
  const response = await request(app)
    .post('/api/v1/auth/login')
    .send({ email, password });

  if (response.status !== 200) {
    throw new Error(
      `Login falhou (${response.status}): ${JSON.stringify(response.body)}`,
    );
  }

  return {
    id: response.body.data.trainer.id,
    email,
    token: response.body.data.token,
    refreshCookie: extractRefreshCookie(response),
  };
}

export async function registerAndLogin(
  name = 'Ash Ketchum',
): Promise<AuthenticatedTrainer> {
  const email = `trainer-${randomUUID()}@pokemanager.test`;

  const response = await request(app).post('/api/v1/auth/register').send({
    name,
    email,
    age: 18,
    city: 'Pallet Town',
    password: DEFAULT_PASSWORD,
  });

  if (response.status !== 201) {
    throw new Error(
      `Cadastro falhou (${response.status}): ${JSON.stringify(response.body)}`,
    );
  }

  return login(email);
}

// O papel ADMIN não pode ser obtido pela API: é criado direto no banco
export async function createAdminAndLogin(): Promise<AuthenticatedTrainer> {
  const email = `admin-${randomUUID()}@pokemanager.test`;

  await prisma.trainer.create({
    data: {
      name: 'Professor Carvalho',
      email,
      age: 50,
      city: 'Pallet Town',
      password: await hash(DEFAULT_PASSWORD, 8),
      role: Role.ADMIN,
    },
  });

  return login(email);
}

import request from 'supertest';
import { app } from '@main/app';
import { prisma, resetDatabase } from '@tests/helpers/reset-db';
import {
  createAdminAndLogin,
  login,
  registerAndLogin,
} from '@tests/helpers/auth';

describe('Controle de Acesso Baseado em Papéis - RBAC (Integration)', () => {
  const changeRole = (token: string, trainerId: string, role: string) =>
    request(app)
      .patch(`/api/v1/trainers/${trainerId}/role`)
      .set('Authorization', `Bearer ${token}`)
      .send({ role });

  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await resetDatabase();
    await prisma.$disconnect();
  });

  it('deve bloquear USER (403) e liberar ADMIN (200) na alteração de papel', async () => {
    const user = await registerAndLogin('Brock');
    const target = await registerAndLogin('Misty');
    const admin = await createAdminAndLogin();

    const forbidden = await changeRole(user.token, target.id, 'ADMIN');
    expect(forbidden.status).toBe(403);

    const allowed = await changeRole(admin.token, target.id, 'ADMIN');
    expect(allowed.status).toBe(200);
    expect(allowed.body.data.role).toBe('ADMIN');

    const stored = await prisma.trainer.findUnique({
      where: { id: target.id },
    });
    expect(stored?.role).toBe('ADMIN');
  });

  it('deve impedir que o ADMIN altere o próprio papel (403)', async () => {
    const admin = await createAdminAndLogin();

    const response = await changeRole(admin.token, admin.id, 'USER');

    expect(response.status).toBe(403);
  });

  it('deve aplicar o novo papel apenas nos tokens emitidos após a promoção', async () => {
    const promoted = await registerAndLogin('Lance');
    const other = await registerAndLogin('Clair');
    const admin = await createAdminAndLogin();

    await changeRole(admin.token, promoted.id, 'ADMIN');

    const withOldToken = await changeRole(promoted.token, other.id, 'ADMIN');
    expect(withOldToken.status).toBe(403);

    const renewed = await login(promoted.email);
    const withNewToken = await changeRole(renewed.token, other.id, 'ADMIN');
    expect(withNewToken.status).toBe(200);
  });

  it('deve exigir ADMIN para cadastrar Pokémon no catálogo (403)', async () => {
    const user = await registerAndLogin('Red');

    const response = await request(app)
      .post('/api/v1/pokemons')
      .set('Authorization', `Bearer ${user.token}`)
      .send({});

    expect(response.status).toBe(403);
  });
});

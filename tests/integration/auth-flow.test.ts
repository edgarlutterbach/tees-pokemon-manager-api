import request from 'supertest';
import { app } from '@main/app';
import { prisma, resetDatabase } from '@tests/helpers/reset-db';
import {
  DEFAULT_PASSWORD,
  extractRefreshCookie,
  getSetCookies,
} from '@tests/helpers/auth';

describe('Ciclo de vida da sessão (Integration)', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await resetDatabase();
    await prisma.$disconnect();
  });

  it('deve cadastrar, autenticar, acessar /me, renovar e encerrar a sessão (201 -> 200 -> 200 -> 200 -> 401)', async () => {
    // 1. Cadastro com senha criptografada
    const register = await request(app).post('/api/v1/auth/register').send({
      name: 'Cynthia Champion',
      email: 'cynthia@sinnoh.com',
      age: 25,
      city: 'Celestic Town',
      password: DEFAULT_PASSWORD,
    });

    expect(register.status).toBe(201);
    expect(register.body.data).toHaveProperty('id');
    expect(register.body.data).not.toHaveProperty('password');
    expect(register.body.data.role).toBe('USER');

    const stored = await prisma.trainer.findUnique({
      where: { email: 'cynthia@sinnoh.com' },
    });
    expect(stored?.password).toMatch(/^\$2[aby]\$/);

    // 2. Login: Access Token no corpo, Refresh Token apenas no cookie HttpOnly
    const loginResponse = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'cynthia@sinnoh.com', password: DEFAULT_PASSWORD });

    expect(loginResponse.status).toBe(200);
    expect(loginResponse.body.data.token).toEqual(expect.any(String));
    expect(loginResponse.body.data).not.toHaveProperty('refreshToken');
    expect(loginResponse.body.data.trainer).not.toHaveProperty('password');

    const loginCookieHeader = getSetCookies(loginResponse).join(';');
    expect(loginCookieHeader).toContain('HttpOnly');
    expect(loginCookieHeader).toContain('SameSite=Strict');
    expect(loginCookieHeader).toContain('Path=/api/v1/auth');

    const firstCookie = extractRefreshCookie(loginResponse);
    const storedRefresh = await prisma.refreshToken.findFirst();
    expect(storedRefresh?.token).toHaveLength(64); // hash SHA-256
    expect(storedRefresh?.token).not.toBe(firstCookie.split('=')[1]);

    // 3. Rota protegida
    const me = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${loginResponse.body.data.token}`);

    expect(me.status).toBe(200);
    expect(me.body.data.email).toBe('cynthia@sinnoh.com');
    expect(me.body.data).not.toHaveProperty('password');

    // 4. Renovação com rotação
    const refresh = await request(app)
      .post('/api/v1/auth/refresh-token')
      .set('Cookie', firstCookie);

    expect(refresh.status).toBe(200);
    const rotatedCookie = extractRefreshCookie(refresh);
    expect(rotatedCookie).not.toBe(firstCookie);
    const newToken: string = refresh.body.data.token;

    // 5. Reuso do Refresh Token antigo
    const reuse = await request(app)
      .post('/api/v1/auth/refresh-token')
      .set('Cookie', firstCookie);

    expect(reuse.status).toBe(401);

    // 6. Logout: blacklist do Access Token e cookie apagado
    const logout = await request(app)
      .post('/api/v1/auth/logout')
      .set('Authorization', `Bearer ${newToken}`);

    expect(logout.status).toBe(200);
    expect(
      getSetCookies(logout).some((cookie) =>
        cookie.startsWith('refreshToken=;'),
      ),
    ).toBe(true);

    // 7. Access Token revogado
    const blocked = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${newToken}`);

    expect(blocked.status).toBe(401);
    expect(blocked.body.message).toBe(
      'Sessão encerrada. Faça login novamente.',
    );

    // 8. Refresh Token removido pelo logout
    const afterLogout = await request(app)
      .post('/api/v1/auth/refresh-token')
      .set('Cookie', rotatedCookie);

    expect(afterLogout.status).toBe(401);
  });

  it('deve responder 401 com a mesma mensagem para senha incorreta e e-mail inexistente', async () => {
    await request(app).post('/api/v1/auth/register').send({
      name: 'Brock Harrison',
      email: 'brock@pewter.com',
      age: 15,
      city: 'Pewter City',
      password: DEFAULT_PASSWORD,
    });

    const wrongPassword = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'brock@pewter.com', password: 'senhaErrada' });
    const unknownEmail = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'ninguem@pewter.com', password: DEFAULT_PASSWORD });

    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(wrongPassword.body.message).toBe(unknownEmail.body.message);
  });

  it('deve responder 409 para e-mail já cadastrado', async () => {
    const payload = {
      name: 'Misty Waterflower',
      email: 'misty@cerulean.com',
      age: 12,
      city: 'Cerulean City',
      password: DEFAULT_PASSWORD,
    };

    await request(app).post('/api/v1/auth/register').send(payload);
    const duplicated = await request(app)
      .post('/api/v1/auth/register')
      .send({ ...payload, email: 'MISTY@cerulean.com' });

    expect(duplicated.status).toBe(409);
  });

  it('deve responder 401 em /auth/me sem token ou com formato inválido', async () => {
    const missing = await request(app).get('/api/v1/auth/me');
    const malformed = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', 'Token abc');

    expect(missing.status).toBe(401);
    expect(malformed.status).toBe(401);
  });
});

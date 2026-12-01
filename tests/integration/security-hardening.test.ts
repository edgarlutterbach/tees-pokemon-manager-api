import request from 'supertest';
import { app } from '@main/app';
import { prisma, resetDatabase } from '@tests/helpers/reset-db';
import { DEFAULT_PASSWORD } from '@tests/helpers/auth';

describe('Segurança de Borda - OWASP (Integration)', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await resetDatabase();
    await prisma.$disconnect();
  });

  it('deve aplicar os headers defensivos do Helmet e ocultar X-Powered-By', async () => {
    const response = await request(app).get('/api/v1/pokemons');

    expect(response.status).toBe(200);
    expect(response.headers['x-powered-by']).toBeUndefined();
    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect(response.headers['x-frame-options']).toBe('DENY');
    expect(response.headers['content-security-policy']).toBeDefined();
  });

  it('deve liberar CORS apenas para a origem da whitelist', async () => {
    const allowed = await request(app)
      .get('/api/v1/pokemons')
      .set('Origin', 'http://localhost:3000');
    const blocked = await request(app)
      .get('/api/v1/pokemons')
      .set('Origin', 'https://site-malicioso.com');

    expect(allowed.headers['access-control-allow-origin']).toBe(
      'http://localhost:3000',
    );
    expect(allowed.headers['access-control-allow-credentials']).toBe('true');
    expect(blocked.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('deve remover tags maliciosas (XSS) antes de persistir', async () => {
    const response = await request(app).post('/api/v1/auth/register').send({
      name: '<script>alert("xss")</script>Red Trainer',
      email: 'red@kanto.com',
      age: 11,
      city: 'Pallet Town',
      password: DEFAULT_PASSWORD,
    });

    expect(response.status).toBe(201);
    expect(response.body.data.name).toBe('Red Trainer');

    const stored = await prisma.trainer.findUnique({
      where: { email: 'red@kanto.com' },
    });
    expect(stored?.name).toBe('Red Trainer');
  });

  it('deve rejeitar payload malformado com 400 e detalhes por campo (Zod)', async () => {
    const response = await request(app).post('/api/v1/auth/register').send({
      name: 'A',
      email: 'email-invalido',
      age: -1,
      city: 'X',
      password: '123',
    });

    expect(response.status).toBe(400);
    const fields = (response.body.details as { field: string }[]).map(
      (issue) => issue.field,
    );
    expect(fields).toEqual(
      expect.arrayContaining(['name', 'email', 'age', 'city', 'password']),
    );
  });

  it('deve rejeitar corpo acima de 10kb com 413', async () => {
    const response = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'a'.repeat(11 * 1024) });

    expect(response.status).toBe(413);
  });

  it('deve responder 401 em /auth/refresh-token sem o cookie', async () => {
    const response = await request(app).post('/api/v1/auth/refresh-token');

    expect(response.status).toBe(401);
  });

  // Mantido por último: após o bloqueio, nenhum login funciona neste arquivo
  it('deve bloquear com 429 após 5 tentativas falhas de login', async () => {
    for (let attempt = 0; attempt < 5; attempt++) {
      await request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'ataque@hacker.com', password: 'senhaErrada' });
    }

    const blocked = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'ataque@hacker.com', password: 'senhaErrada' });

    expect(blocked.status).toBe(429);
    expect(blocked.body.statusCode).toBe(429);
  });
});

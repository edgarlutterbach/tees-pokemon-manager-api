import request from 'supertest';
import { app } from '@main/app';
import { prisma, resetDatabase } from '@tests/helpers/reset-db';
import { AuthenticatedTrainer, registerAndLogin } from '@tests/helpers/auth';
import {
  blockExternalNetwork,
  mockCharmanderCapture,
  mockPokemonNotFound,
  restoreNetwork,
} from '@tests/helpers/poke-api-mock';
import nock from 'nock';

describe('Time do treinador autenticado - /me/team (Integration)', () => {
  let ash: AuthenticatedTrainer;

  const catchPokemon = (trainer: AuthenticatedTrainer, name = 'charmander') =>
    request(app)
      .post('/api/v1/me/team/catch')
      .set('Authorization', `Bearer ${trainer.token}`)
      .send({ name });

  beforeAll(() => {
    blockExternalNetwork();
  });

  beforeEach(async () => {
    await resetDatabase();
    nock.cleanAll();
    ash = await registerAndLogin('Ash Ketchum');
  });

  afterAll(async () => {
    restoreNetwork();
    await resetDatabase();
    await prisma.$disconnect();
  });

  it('deve capturar usando o ID do token e listar o time (201 -> 200)', async () => {
    mockCharmanderCapture();

    const captured = await catchPokemon(ash);

    expect(captured.status).toBe(201);
    expect(captured.body.data).toMatchObject({
      name: 'Charmander',
      type: 'FIRE',
      rarity: 'RARE',
      level: 1,
      trainerId: ash.id,
    });

    const team = await request(app)
      .get('/api/v1/me/team')
      .set('Authorization', `Bearer ${ash.token}`);

    expect(team.status).toBe(200);
    expect(team.body.meta).toMatchObject({ trainerId: ash.id, total: 1 });
    expect(nock.isDone()).toBe(true);
  });

  it('deve aceitar a 6ª captura e rejeitar a 7ª com 409', async () => {
    mockCharmanderCapture(6);

    for (let i = 0; i < 6; i++) {
      expect((await catchPokemon(ash)).status).toBe(201);
    }

    const seventh = await catchPokemon(ash);

    expect(seventh.status).toBe(409);
    expect(await prisma.pokemon.count({ where: { trainerId: ash.id } })).toBe(
      6,
    );
  });

  it('deve soltar o próprio Pokémon (200) e esvaziar o time', async () => {
    mockCharmanderCapture();
    const captured = await catchPokemon(ash);

    const released = await request(app)
      .delete(`/api/v1/me/team/${captured.body.data.id}`)
      .set('Authorization', `Bearer ${ash.token}`);

    expect(released.status).toBe(200);
    expect(released.body.data.trainerId).toBeNull();
    expect(await prisma.pokemon.count({ where: { trainerId: ash.id } })).toBe(
      0,
    );
  });

  it('deve impedir que o treinador solte o Pokémon de outro (403)', async () => {
    const gary = await registerAndLogin('Gary Oak');
    mockCharmanderCapture();
    const garyPokemon = await catchPokemon(gary);

    const attempt = await request(app)
      .delete(`/api/v1/me/team/${garyPokemon.body.data.id}`)
      .set('Authorization', `Bearer ${ash.token}`);

    expect(attempt.status).toBe(403);
    expect(await prisma.pokemon.count({ where: { trainerId: gary.id } })).toBe(
      1,
    );
  });

  it('deve responder 404 quando o nome não existir na PokéAPI', async () => {
    mockPokemonNotFound('agumon');

    const response = await catchPokemon(ash, 'agumon');

    expect(response.status).toBe(404);
  });

  it('deve responder 401 sem token', async () => {
    const response = await request(app)
      .post('/api/v1/me/team/catch')
      .send({ name: 'charmander' });

    expect(response.status).toBe(401);
  });
});

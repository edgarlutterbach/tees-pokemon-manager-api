import request from 'supertest';
import nock from 'nock';
import { app } from '@main/app';
import { prisma } from '@tests/helpers/reset-db';
import {
  blockExternalNetwork,
  mockCharmanderDetails,
  mockPokeApiUnavailable,
  mockPokemonNotFound,
  restoreNetwork,
} from '@tests/helpers/poke-api-mock';

describe('Integração PokéAPI - Teste Hermético com nock (Integration)', () => {
  beforeAll(() => {
    blockExternalNetwork();
  });

  beforeEach(() => {
    nock.cleanAll();
  });

  afterAll(async () => {
    restoreNetwork();
    await prisma.$disconnect();
  });

  it('deve retornar o DTO formatado (200) a partir da resposta da PokéAPI', async () => {
    mockCharmanderDetails();

    const response = await request(app)
      .get('/api/v1/pokedex/search')
      .query({ name: 'Charmander' });

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      pokedexNumber: 4,
      name: 'charmander',
      types: ['FIRE'],
      stats: { hp: 39, attack: 52, defense: 43 },
    });
    expect(nock.isDone()).toBe(true);
  });

  it('deve retornar 404 quando a PokéAPI não conhecer o nome', async () => {
    mockPokemonNotFound('agumon');

    const response = await request(app)
      .get('/api/v1/pokedex/search')
      .query({ name: 'agumon' });

    expect(response.status).toBe(404);
  });

  it('deve retornar 503 quando a PokéAPI estiver indisponível', async () => {
    mockPokeApiUnavailable('pikachu');

    const response = await request(app)
      .get('/api/v1/pokedex/search')
      .query({ name: 'pikachu' });

    expect(response.status).toBe(503);
  });

  it('deve retornar 400 quando o parâmetro name não for enviado', async () => {
    const response = await request(app).get('/api/v1/pokedex/search');

    expect(response.status).toBe(400);
  });
});

import nock from 'nock';

const POKE_API = 'https://pokeapi.co';
const ARTWORK_URL =
  'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork';

const charmanderResponse = {
  id: 4,
  name: 'charmander',
  base_experience: 62,
  height: 6,
  weight: 85,
  species: { name: 'charmander' },
  types: [{ slot: 1, type: { name: 'fire' } }],
  stats: [
    { base_stat: 39, stat: { name: 'hp' } },
    { base_stat: 52, stat: { name: 'attack' } },
    { base_stat: 43, stat: { name: 'defense' } },
  ],
  sprites: {
    other: { 'official-artwork': { front_default: `${ARTWORK_URL}/4.png` } },
  },
};

const charmanderSpecies = {
  is_legendary: false,
  is_mythical: false,
  capture_rate: 45,
};

// Bloqueia qualquer saída real para a internet, liberando apenas o Supertest
export function blockExternalNetwork(): void {
  nock.disableNetConnect();
  nock.enableNetConnect(/127\.0\.0\.1|localhost|\[::1\]/);
}

export function restoreNetwork(): void {
  nock.cleanAll();
  nock.enableNetConnect();
}

export function mockCharmanderDetails(times = 1): void {
  nock(POKE_API)
    .get('/api/v2/pokemon/charmander')
    .times(times)
    .reply(200, charmanderResponse);
}

export function mockCharmanderCapture(times = 1): void {
  mockCharmanderDetails(times);
  nock(POKE_API)
    .get('/api/v2/pokemon-species/charmander')
    .times(times)
    .reply(200, charmanderSpecies);
}

export function mockPokemonNotFound(name: string): void {
  nock(POKE_API).get(`/api/v2/pokemon/${name}`).reply(404, 'Not Found');
}

export function mockPokeApiUnavailable(name: string): void {
  nock(POKE_API)
    .get(`/api/v2/pokemon/${name}`)
    .replyWithError({ code: 'ECONNRESET', message: 'socket hang up' });
}

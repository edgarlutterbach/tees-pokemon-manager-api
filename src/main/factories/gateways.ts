import { PokemonExternalGateway } from '@domain/gateways/pokemon-external-gateway';
import { PokeApiAxiosGateway } from '@infrastructure/gateways/poke-api-axios-gateway';
import { InMemoryPokemonGateway } from '@infrastructure/gateways/in-memory-pokemon-gateway';
import { env } from '@infrastructure/config/env';

function log(message: string): void {
  if (env.NODE_ENV !== 'test') {
    console.log(message);
  }
}

function makePokemonExternalGateway(): PokemonExternalGateway {
  if (!env.USE_EXTERNAL_API) {
    log('[gateway]: PokéAPI simulada em memória (modo offline)');
    return new InMemoryPokemonGateway();
  }

  log('[gateway]: PokéAPI oficial (modo integrado)');
  return new PokeApiAxiosGateway();
}

const pokemonExternalGateway = makePokemonExternalGateway();

export { pokemonExternalGateway };

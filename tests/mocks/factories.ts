import { randomUUID } from 'node:crypto';
import { Trainer } from '@domain/entities/trainer';
import { TrainerRole } from '@domain/entities/trainer-role';
import { Pokemon } from '@domain/entities/pokemon';
import { PokemonType } from '@domain/entities/pokemon-type';
import { PokemonRarity } from '@domain/entities/pokemon-rarity';

type TrainerProps = ConstructorParameters<typeof Trainer>[0];
type PokemonProps = ConstructorParameters<typeof Pokemon>[0];

export function makeTrainer(overrides: Partial<TrainerProps> = {}): Trainer {
  return new Trainer({
    name: 'Ash Ketchum',
    email: `ash-${randomUUID()}@pallet.com`,
    age: 10,
    city: 'Pallet Town',
    password: 'hashed_pikachu123',
    role: TrainerRole.USER,
    ...overrides,
  });
}

export function makePokemon(overrides: Partial<PokemonProps> = {}): Pokemon {
  return new Pokemon({
    id: randomUUID(),
    name: 'Pikachu',
    type: PokemonType.ELECTRIC,
    rarity: PokemonRarity.COMMON,
    hp: 35,
    attack: 55,
    defense: 40,
    ...overrides,
  });
}

export function fromNow(milliseconds: number): Date {
  return new Date(Date.now() + milliseconds);
}

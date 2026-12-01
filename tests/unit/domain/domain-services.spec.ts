import { PokemonRarity } from '@domain/entities/pokemon-rarity';
import { TrainerRole } from '@domain/entities/trainer-role';
import {
  RARE_CAPTURE_RATE_LIMIT,
  classifyPokemonRarity,
} from '@domain/services/classify-pokemon-rarity';
import { canActOnTrainer } from '@domain/services/trainer-ownership-policy';

describe('classifyPokemonRarity (Unit)', () => {
  const base = { isLegendary: false, isMythical: false, captureRate: 190 };

  it('deve classificar lendários e míticos como LEGENDARY', () => {
    expect(classifyPokemonRarity({ ...base, isLegendary: true })).toBe(
      PokemonRarity.LEGENDARY,
    );
    expect(classifyPokemonRarity({ ...base, isMythical: true })).toBe(
      PokemonRarity.LEGENDARY,
    );
  });

  it('deve classificar como RARE exatamente na fronteira do capture_rate', () => {
    expect(
      classifyPokemonRarity({ ...base, captureRate: RARE_CAPTURE_RATE_LIMIT }),
    ).toBe(PokemonRarity.RARE);
  });

  it('deve classificar como COMMON logo acima da fronteira', () => {
    expect(
      classifyPokemonRarity({
        ...base,
        captureRate: RARE_CAPTURE_RATE_LIMIT + 1,
      }),
    ).toBe(PokemonRarity.COMMON);
  });
});

describe('canActOnTrainer (Unit)', () => {
  it('deve permitir que ADMIN atue sobre qualquer treinador', () => {
    expect(
      canActOnTrainer({ id: 'admin', role: TrainerRole.ADMIN }, 'other'),
    ).toBe(true);
  });

  it('deve permitir que USER atue apenas sobre si mesmo', () => {
    const user = { id: 'user-1', role: TrainerRole.USER };

    expect(canActOnTrainer(user, 'user-1')).toBe(true);
    expect(canActOnTrainer(user, 'user-2')).toBe(false);
    expect(canActOnTrainer(user, undefined)).toBe(false);
  });
});

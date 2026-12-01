import { Pokemon } from '@domain/entities/pokemon';
import { ValidationError } from '@domain/errors/validation-error';
import { makePokemon } from '@tests/mocks/factories';

describe('Pokemon Entity (Unit)', () => {
  it('deve assumir o nível mínimo quando o nível não for informado', () => {
    expect(makePokemon().level).toBe(Pokemon.MIN_LEVEL);
  });

  it('deve rejeitar hp, attack ou defense menores ou iguais a zero', () => {
    expect(() => makePokemon({ hp: 0 })).toThrow(ValidationError);
    expect(() => makePokemon({ attack: 0 })).toThrow(ValidationError);
    expect(() => makePokemon({ defense: -1 })).toThrow(ValidationError);
  });

  it.each([Pokemon.MIN_LEVEL, Pokemon.MAX_LEVEL])(
    'deve aceitar o nível de fronteira %p',
    (level) => {
      expect(makePokemon({ level }).level).toBe(level);
    },
  );

  it.each([0, 101, 1.5])('deve rejeitar o nível inválido %p', (level) => {
    expect(() => makePokemon({ level })).toThrow(ValidationError);
  });

  it('deve alterar o nível sem modificar a instância original', () => {
    const pokemon = makePokemon({ level: 10 });

    const evolved = pokemon.withLevel(16);

    expect(evolved.level).toBe(16);
    expect(pokemon.level).toBe(10);
    expect(evolved.id).toBe(pokemon.id);
  });

  it('deve soltar o Pokémon removendo apenas o vínculo com o treinador', () => {
    const pokemon = makePokemon({ trainerId: 'trainer-1', level: 20 });

    const released = pokemon.release();

    expect(released.trainerId).toBeUndefined();
    expect(released.level).toBe(20);
    expect(pokemon.trainerId).toBe('trainer-1');
  });

  it('deve serializar campos opcionais ausentes como null', () => {
    const json = makePokemon().toJSON();

    expect(json.trainerId).toBeNull();
    expect(json.spriteUrl).toBeNull();
    expect(json.height).toBeNull();
  });
});

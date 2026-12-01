import { CapturePokemonUseCase } from '@application/use-cases/capture-pokemon-use-case';
import { Trainer } from '@domain/entities/trainer';
import { TrainerRole } from '@domain/entities/trainer-role';
import { PokemonType } from '@domain/entities/pokemon-type';
import { PokemonRarity } from '@domain/entities/pokemon-rarity';
import { ConflictError } from '@domain/errors/conflict-error';
import { ForbiddenError } from '@domain/errors/forbidden-error';
import { NotFoundError } from '@domain/errors/not-found-error';
import {
  ExternalSpeciesDetails,
  PokemonExternalGateway,
} from '@domain/gateways/pokemon-external-gateway';
import { InMemoryTrainerRepository } from '@infrastructure/database/in-memory-trainer-repository';
import { InMemoryPokemonRepository } from '@infrastructure/database/in-memory-pokemon-repository';
import { InMemoryPokemonGateway } from '@infrastructure/gateways/in-memory-pokemon-gateway';
import { makeTrainer } from '@tests/mocks/factories';

function stubGateway(
  types: string[],
  species: ExternalSpeciesDetails | null,
): PokemonExternalGateway {
  return {
    findByName: async () => ({
      pokedexNumber: 0,
      name: 'missingno',
      speciesName: 'missingno',
      types,
      hp: 33,
      attack: 136,
      defense: 10,
      spriteUrl: null,
      baseExperience: null,
      height: 10,
      weight: 100,
    }),
    findSpeciesByName: async () => species,
  };
}

describe('CapturePokemonUseCase (Unit)', () => {
  let trainerRepository: InMemoryTrainerRepository;
  let pokemonRepository: InMemoryPokemonRepository;
  let sut: CapturePokemonUseCase;
  let ash: Trainer;

  const captureAs = (trainer: Trainer, name = 'charmander') => ({
    trainerId: trainer.id,
    name,
    currentUserId: trainer.id,
    currentUserRole: trainer.role,
  });

  beforeEach(async () => {
    trainerRepository = new InMemoryTrainerRepository();
    pokemonRepository = new InMemoryPokemonRepository();
    sut = new CapturePokemonUseCase(
      trainerRepository,
      pokemonRepository,
      new InMemoryPokemonGateway(),
    );

    ash = makeTrainer();
    await trainerRepository.create(ash);
  });

  it('deve capturar com dados da PokéAPI, nível 1 e vínculo com o treinador', async () => {
    const pokemon = await sut.execute({
      ...captureAs(ash),
      nickname: 'Chama',
    });

    expect(pokemon.name).toBe('Charmander');
    expect(pokemon.type).toBe(PokemonType.FIRE);
    expect(pokemon.rarity).toBe(PokemonRarity.RARE); // capture_rate 45
    expect(pokemon.level).toBe(1);
    expect(pokemon.nickname).toBe('Chama');
    expect(pokemon.trainerId).toBe(ash.id);
    expect(await pokemonRepository.findByTrainerId(ash.id)).toHaveLength(1);
  });

  it('deve usar o tipo principal (slot 1) e classificar capture_rate alto como COMMON', async () => {
    const bulbasaur = await sut.execute(captureAs(ash, 'bulbasaur'));
    const pikachu = await sut.execute(captureAs(ash, 'pikachu'));

    expect(bulbasaur.type).toBe(PokemonType.GRASS);
    expect(pikachu.rarity).toBe(PokemonRarity.COMMON);
  });

  it('deve aceitar a 6ª captura e rejeitar a 7ª com ConflictError (limite do time)', async () => {
    for (let i = 0; i < Trainer.MAX_TEAM_SIZE; i++) {
      await sut.execute(captureAs(ash));
    }

    await expect(sut.execute(captureAs(ash))).rejects.toBeInstanceOf(
      ConflictError,
    );
    expect(await pokemonRepository.countByTrainerId(ash.id)).toBe(
      Trainer.MAX_TEAM_SIZE,
    );
  });

  it('deve impedir que USER capture para o time de outro treinador', async () => {
    const gary = makeTrainer();
    await trainerRepository.create(gary);

    await expect(
      sut.execute({ ...captureAs(ash), trainerId: gary.id }),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });

  it('deve permitir que ADMIN capture para qualquer treinador', async () => {
    const admin = makeTrainer({ role: TrainerRole.ADMIN });

    const pokemon = await sut.execute({
      ...captureAs(admin),
      trainerId: ash.id,
    });

    expect(pokemon.trainerId).toBe(ash.id);
  });

  it('deve lançar NotFoundError quando o treinador não existir', async () => {
    const admin = makeTrainer({ role: TrainerRole.ADMIN });

    await expect(
      sut.execute({ ...captureAs(admin), trainerId: 'inexistente' }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it('deve lançar NotFoundError quando o nome não existir na PokéAPI', async () => {
    await expect(sut.execute(captureAs(ash, 'agumon'))).rejects.toBeInstanceOf(
      NotFoundError,
    );
  });

  it('deve lançar NotFoundError quando a espécie não existir na PokéAPI', async () => {
    sut = new CapturePokemonUseCase(
      trainerRepository,
      pokemonRepository,
      stubGateway(['NORMAL'], null),
    );

    await expect(sut.execute(captureAs(ash))).rejects.toBeInstanceOf(
      NotFoundError,
    );
  });

  it('deve rejeitar um tipo retornado pela PokéAPI que não é suportado', async () => {
    sut = new CapturePokemonUseCase(
      trainerRepository,
      pokemonRepository,
      stubGateway(['SHADOW'], {
        isLegendary: false,
        isMythical: false,
        captureRate: 3,
      }),
    );

    await expect(sut.execute(captureAs(ash))).rejects.toThrow(
      'não é suportado',
    );
  });
});

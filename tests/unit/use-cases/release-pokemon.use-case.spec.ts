import { ReleasePokemonUseCase } from '@application/use-cases/release-pokemon-use-case';
import { TrainerRole } from '@domain/entities/trainer-role';
import { ConflictError } from '@domain/errors/conflict-error';
import { ForbiddenError } from '@domain/errors/forbidden-error';
import { NotFoundError } from '@domain/errors/not-found-error';
import { InMemoryPokemonRepository } from '@infrastructure/database/in-memory-pokemon-repository';
import { makePokemon } from '@tests/mocks/factories';

describe('ReleasePokemonUseCase (Unit)', () => {
  let pokemonRepository: InMemoryPokemonRepository;
  let sut: ReleasePokemonUseCase;

  const owned = makePokemon({ id: 'owned', trainerId: 'ash' });
  const wild = makePokemon({ id: 'wild' });

  beforeEach(() => {
    pokemonRepository = new InMemoryPokemonRepository();
    pokemonRepository.seed([owned, wild]);
    sut = new ReleasePokemonUseCase(pokemonRepository);
  });

  it('deve soltar o Pokémon quando o solicitante é o dono', async () => {
    const released = await sut.execute({
      pokemonId: 'owned',
      currentUserId: 'ash',
      currentUserRole: TrainerRole.USER,
    });

    expect(released.trainerId).toBeUndefined();
    expect(
      (await pokemonRepository.findById('owned'))?.trainerId,
    ).toBeUndefined();
  });

  it('deve impedir que USER solte o Pokémon de outro treinador', async () => {
    await expect(
      sut.execute({
        pokemonId: 'owned',
        currentUserId: 'gary',
        currentUserRole: TrainerRole.USER,
      }),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });

  it('deve lançar ConflictError quando ADMIN tenta soltar um Pokémon já livre', async () => {
    await expect(
      sut.execute({
        pokemonId: 'wild',
        currentUserId: 'admin',
        currentUserRole: TrainerRole.ADMIN,
      }),
    ).rejects.toBeInstanceOf(ConflictError);
  });

  it('deve lançar NotFoundError quando o Pokémon não existir', async () => {
    await expect(
      sut.execute({
        pokemonId: 'inexistente',
        currentUserId: 'ash',
        currentUserRole: TrainerRole.USER,
      }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });
});

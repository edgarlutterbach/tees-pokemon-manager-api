import { CreatePokemonUseCase } from '@application/use-cases/create-pokemon-use-case';
import { UpdatePokemonUseCase } from '@application/use-cases/update-pokemon-use-case';
import { DeletePokemonUseCase } from '@application/use-cases/delete-pokemon-use-case';
import { UpdatePokemonLevelUseCase } from '@application/use-cases/update-pokemon-level-use-case';
import { GetPokemonByIdUseCase } from '@application/use-cases/get-pokemon-by-id-use-case';
import { ListPokemonsUseCase } from '@application/use-cases/list-pokemons-use-case';
import { GetPokemonStatsUseCase } from '@application/use-cases/get-pokemon-stats-use-case';
import { SearchPokemonsByNameUseCase } from '@application/use-cases/search-pokemons-by-name-use-case';
import { FindPokemonInCatalogUseCase } from '@application/use-cases/find-pokemon-in-catalog-use-case';
import { SearchPokedexUseCase } from '@application/use-cases/search-pokedex-use-case';
import { Trainer } from '@domain/entities/trainer';
import { PokemonType } from '@domain/entities/pokemon-type';
import { PokemonRarity } from '@domain/entities/pokemon-rarity';
import { ConflictError } from '@domain/errors/conflict-error';
import { NotFoundError } from '@domain/errors/not-found-error';
import { ValidationError } from '@domain/errors/validation-error';
import { InMemoryPokemonRepository } from '@infrastructure/database/in-memory-pokemon-repository';
import { InMemoryPokemonGateway } from '@infrastructure/gateways/in-memory-pokemon-gateway';
import { makePokemon } from '@tests/mocks/factories';

describe('Catálogo de Pokémons (Unit)', () => {
  let repository: InMemoryPokemonRepository;
  let gateway: InMemoryPokemonGateway;

  const pikachu = makePokemon({
    id: '25',
    name: 'Pikachu',
    level: 10,
    spriteUrl: 'custom-sprite',
    trainerId: 'ash',
  });
  const charmander = makePokemon({
    id: '4',
    name: 'Charmander',
    type: PokemonType.FIRE,
    level: 5,
  });
  const raichu = makePokemon({ id: '26', name: 'Raichu', level: 30 });

  beforeEach(() => {
    repository = new InMemoryPokemonRepository();
    repository.seed([pikachu, charmander, raichu]);
    gateway = new InMemoryPokemonGateway();
  });

  describe('CreatePokemonUseCase', () => {
    const input = {
      id: '1',
      name: 'Bulbasaur',
      type: PokemonType.GRASS,
      rarity: PokemonRarity.RARE,
      hp: 45,
      attack: 49,
      defense: 49,
    };

    it('deve cadastrar enriquecendo com os dados da PokéAPI', async () => {
      const sut = new CreatePokemonUseCase(repository, gateway);

      const created = await sut.execute(input);

      expect(created.spriteUrl).toContain('/1.png');
      expect(created.height).toBe(7);
      expect(await repository.findById('1')).not.toBeNull();
    });

    it('deve lançar ConflictError para ID já cadastrado', async () => {
      const sut = new CreatePokemonUseCase(repository, gateway);

      await expect(sut.execute({ ...input, id: '25' })).rejects.toBeInstanceOf(
        ConflictError,
      );
    });

    it('deve lançar ConflictError quando o time do treinador já estiver completo', async () => {
      repository.seed(
        Array.from({ length: Trainer.MAX_TEAM_SIZE }, () =>
          makePokemon({ trainerId: 'full-team' }),
        ),
      );
      const sut = new CreatePokemonUseCase(repository, gateway);

      await expect(
        sut.execute({ ...input, trainerId: 'full-team' }),
      ).rejects.toBeInstanceOf(ConflictError);
    });

    it('deve lançar NotFoundError para nome inexistente na PokéAPI', async () => {
      const sut = new CreatePokemonUseCase(repository, gateway);

      await expect(
        sut.execute({ ...input, name: 'Agumon' }),
      ).rejects.toBeInstanceOf(NotFoundError);
    });
  });

  describe('UpdatePokemonUseCase', () => {
    it('deve manter os dados externos quando o nome não muda (sem diferenciar maiúsculas)', async () => {
      const sut = new UpdatePokemonUseCase(repository, gateway);

      const updated = await sut.execute('25', { name: 'PIKACHU', hp: 50 });

      expect(updated.spriteUrl).toBe('custom-sprite');
      expect(updated.hp).toBe(50);
      expect(updated.level).toBe(10);
      expect(updated.trainerId).toBe('ash');
    });

    it('deve buscar novos dados na PokéAPI quando o nome muda', async () => {
      const sut = new UpdatePokemonUseCase(repository, gateway);

      const updated = await sut.execute('25', { name: 'Raichu' });

      expect(updated.spriteUrl).toContain('/26.png');
      expect(updated.weight).toBe(300);
    });

    it('deve lançar NotFoundError para Pokémon inexistente ou novo nome inexistente', async () => {
      const sut = new UpdatePokemonUseCase(repository, gateway);

      await expect(sut.execute('999', { hp: 10 })).rejects.toBeInstanceOf(
        NotFoundError,
      );
      await expect(
        sut.execute('25', { name: 'Agumon' }),
      ).rejects.toBeInstanceOf(NotFoundError);
    });
  });

  describe('DeletePokemonUseCase', () => {
    it('deve remover o Pokémon do catálogo', async () => {
      const sut = new DeletePokemonUseCase(repository);

      await sut.execute('4');

      expect(await repository.findById('4')).toBeNull();
    });

    it('deve lançar NotFoundError para Pokémon inexistente', async () => {
      const sut = new DeletePokemonUseCase(repository);

      await expect(sut.execute('999')).rejects.toBeInstanceOf(NotFoundError);
    });
  });

  describe('UpdatePokemonLevelUseCase', () => {
    it('deve atualizar o nível e persistir', async () => {
      const sut = new UpdatePokemonLevelUseCase(repository);

      const updated = await sut.execute('25', 50);

      expect(updated.level).toBe(50);
      expect((await repository.findById('25'))?.level).toBe(50);
    });

    it('deve rejeitar nível fora do intervalo e Pokémon inexistente', async () => {
      const sut = new UpdatePokemonLevelUseCase(repository);

      await expect(sut.execute('25', 101)).rejects.toBeInstanceOf(
        ValidationError,
      );
      await expect(sut.execute('999', 10)).rejects.toBeInstanceOf(
        NotFoundError,
      );
    });
  });

  describe('Consultas', () => {
    it('ListPokemonsUseCase deve filtrar por tipo e paginar ordenando por nome', async () => {
      const sut = new ListPokemonsUseCase(repository);

      const result = await sut.execute({
        page: 1,
        limit: 1,
        type: PokemonType.ELECTRIC,
      });

      expect(result.data.map((p) => p.name)).toEqual(['Pikachu']);
      expect(result.meta).toEqual({ page: 1, limit: 1, total: 2 });
    });

    it('ListPokemonsUseCase deve filtrar por faixa de nível', async () => {
      const sut = new ListPokemonsUseCase(repository);

      const result = await sut.execute({
        page: 1,
        limit: 10,
        minLevel: 6,
        maxLevel: 30,
      });

      expect(result.meta.total).toBe(2);
    });

    it('GetPokemonStatsUseCase deve contar o total e a quantidade por tipo', async () => {
      const sut = new GetPokemonStatsUseCase(repository);

      const stats = await sut.execute();

      expect(stats).toEqual({
        totalPokemons: 3,
        typesCount: { ELECTRIC: 2, FIRE: 1 },
      });
    });

    it('SearchPokemonsByNameUseCase deve buscar por trecho do nome', async () => {
      const sut = new SearchPokemonsByNameUseCase(repository);

      const result = await sut.execute(' chu ');

      expect(result.term).toBe('chu');
      expect(result.totalMatches).toBe(2);
      expect(result.totalCatalog).toBe(3);
    });

    it('SearchPokemonsByNameUseCase deve rejeitar termo vazio', async () => {
      const sut = new SearchPokemonsByNameUseCase(repository);

      await expect(sut.execute('   ')).rejects.toBeInstanceOf(ValidationError);
    });

    it('GetPokemonByIdUseCase deve retornar o Pokémon ou lançar NotFoundError', async () => {
      const sut = new GetPokemonByIdUseCase(repository);

      expect((await sut.execute('25')).id).toBe('25');
      await expect(sut.execute('999')).rejects.toBeInstanceOf(NotFoundError);
    });

    it('FindPokemonInCatalogUseCase deve buscar por número ou por nome', async () => {
      const sut = new FindPokemonInCatalogUseCase(repository);

      expect((await sut.execute(25))?.name).toBe('Pikachu');
      expect((await sut.execute('charmander'))?.id).toBe('4');
      expect(await sut.execute('Mewtwo')).toBeNull();
    });
  });

  describe('SearchPokedexUseCase', () => {
    it('deve retornar o DTO formatado da PokéAPI', async () => {
      const sut = new SearchPokedexUseCase(gateway);

      const entry = await sut.execute('Pikachu');

      expect(entry).toMatchObject({
        pokedexNumber: 25,
        types: ['ELECTRIC'],
        stats: { hp: 35, attack: 55, defense: 40 },
      });
    });

    it('deve lançar NotFoundError para nome inexistente', async () => {
      const sut = new SearchPokedexUseCase(gateway);

      await expect(sut.execute('agumon')).rejects.toBeInstanceOf(NotFoundError);
    });
  });
});

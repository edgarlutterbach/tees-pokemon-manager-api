import { DeleteTrainerUseCase } from '@application/use-cases/delete-trainer-use-case';
import { UpdateTrainerRoleUseCase } from '@application/use-cases/update-trainer-role-use-case';
import { ListTrainerTeamUseCase } from '@application/use-cases/list-trainer-team-use-case';
import { Trainer } from '@domain/entities/trainer';
import { TrainerRole } from '@domain/entities/trainer-role';
import { ForbiddenError } from '@domain/errors/forbidden-error';
import { NotFoundError } from '@domain/errors/not-found-error';
import { InMemoryTrainerRepository } from '@infrastructure/database/in-memory-trainer-repository';
import { InMemoryPokemonRepository } from '@infrastructure/database/in-memory-pokemon-repository';
import { makePokemon, makeTrainer } from '@tests/mocks/factories';

describe('Gestão de Treinadores (Unit)', () => {
  let trainerRepository: InMemoryTrainerRepository;
  let ash: Trainer;

  beforeEach(async () => {
    trainerRepository = new InMemoryTrainerRepository();
    ash = makeTrainer();
    await trainerRepository.create(ash);
  });

  describe('DeleteTrainerUseCase', () => {
    it('deve remover o treinador informado', async () => {
      const sut = new DeleteTrainerUseCase(trainerRepository);

      await sut.execute(ash.id, 'admin-id');

      expect(await trainerRepository.findById(ash.id)).toBeNull();
    });

    it('deve impedir que o administrador exclua a própria conta', async () => {
      const sut = new DeleteTrainerUseCase(trainerRepository);

      await expect(sut.execute(ash.id, ash.id)).rejects.toBeInstanceOf(
        ForbiddenError,
      );
    });
  });

  describe('UpdateTrainerRoleUseCase', () => {
    it('deve promover o treinador e persistir o novo papel', async () => {
      const sut = new UpdateTrainerRoleUseCase(trainerRepository);

      const updated = await sut.execute({
        trainerId: ash.id,
        role: TrainerRole.ADMIN,
        requesterId: 'admin-id',
      });

      expect(updated.role).toBe(TrainerRole.ADMIN);
      expect((await trainerRepository.findById(ash.id))?.role).toBe(
        TrainerRole.ADMIN,
      );
    });

    it('deve retornar o treinador sem alterações quando o papel já é o mesmo', async () => {
      const sut = new UpdateTrainerRoleUseCase(trainerRepository);

      const result = await sut.execute({
        trainerId: ash.id,
        role: TrainerRole.USER,
        requesterId: 'admin-id',
      });

      expect(result).toBe(ash);
    });

    it('deve impedir a alteração do próprio papel', async () => {
      const sut = new UpdateTrainerRoleUseCase(trainerRepository);

      await expect(
        sut.execute({
          trainerId: ash.id,
          role: TrainerRole.ADMIN,
          requesterId: ash.id,
        }),
      ).rejects.toBeInstanceOf(ForbiddenError);
    });

    it('deve lançar NotFoundError para treinador inexistente', async () => {
      const sut = new UpdateTrainerRoleUseCase(trainerRepository);

      await expect(
        sut.execute({
          trainerId: 'inexistente',
          role: TrainerRole.ADMIN,
          requesterId: 'admin-id',
        }),
      ).rejects.toBeInstanceOf(NotFoundError);
    });
  });

  describe('ListTrainerTeamUseCase', () => {
    it('deve listar o time com os metadados de tamanho', async () => {
      const pokemonRepository = new InMemoryPokemonRepository();
      pokemonRepository.seed([
        makePokemon({ trainerId: ash.id }),
        makePokemon({ trainerId: ash.id }),
        makePokemon({ trainerId: 'outro' }),
      ]);
      const sut = new ListTrainerTeamUseCase(
        trainerRepository,
        pokemonRepository,
      );

      const result = await sut.execute(ash.id);

      expect(result.data).toHaveLength(2);
      expect(result.meta).toEqual({
        trainerId: ash.id,
        total: 2,
        maxSize: Trainer.MAX_TEAM_SIZE,
      });
    });

    it('deve lançar NotFoundError para treinador inexistente', async () => {
      const sut = new ListTrainerTeamUseCase(
        trainerRepository,
        new InMemoryPokemonRepository(),
      );

      await expect(sut.execute('inexistente')).rejects.toBeInstanceOf(
        NotFoundError,
      );
    });
  });
});

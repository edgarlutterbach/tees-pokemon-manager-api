import { GetCurrentTrainerUseCase } from '@application/use-cases/get-current-trainer-use-case';
import { NotFoundError } from '@domain/errors/not-found-error';
import { InMemoryTrainerRepository } from '@infrastructure/database/in-memory-trainer-repository';
import { makeTrainer } from '@tests/mocks/factories';

describe('GetCurrentTrainerUseCase (Unit)', () => {
  let trainerRepository: InMemoryTrainerRepository;
  let sut: GetCurrentTrainerUseCase;

  beforeEach(() => {
    trainerRepository = new InMemoryTrainerRepository();
    sut = new GetCurrentTrainerUseCase(trainerRepository);
  });

  it('deve retornar os dados públicos do treinador sem o campo password', async () => {
    const trainer = makeTrainer({ email: 'may@hoenn.com' });
    await trainerRepository.create(trainer);

    const profile = await sut.execute(trainer.id);

    expect(profile.id).toBe(trainer.id);
    expect(profile.email).toBe('may@hoenn.com');
    expect(profile).not.toHaveProperty('password');
  });

  it('deve lançar NotFoundError quando o treinador não existir', async () => {
    await expect(sut.execute('id-inexistente')).rejects.toBeInstanceOf(
      NotFoundError,
    );
  });
});

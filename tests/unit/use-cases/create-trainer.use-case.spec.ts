import { CreateTrainerUseCase } from '@application/use-cases/create-trainer-use-case';
import { InMemoryTrainerRepository } from '@infrastructure/database/in-memory-trainer-repository';
import { TrainerRole } from '@domain/entities/trainer-role';
import { ConflictError } from '@domain/errors/conflict-error';
import { FakeHashProvider } from '@tests/mocks/fake-hash-provider';

describe('CreateTrainerUseCase (Unit)', () => {
  let trainerRepository: InMemoryTrainerRepository;
  let hashProvider: FakeHashProvider;
  let sut: CreateTrainerUseCase; // System Under Test

  const input = {
    name: 'Ash Ketchum',
    email: 'ash@pallet.com',
    age: 10,
    city: 'Pallet Town',
    password: 'pikachu123',
  };

  beforeEach(() => {
    trainerRepository = new InMemoryTrainerRepository();
    hashProvider = new FakeHashProvider();
    sut = new CreateTrainerUseCase(trainerRepository, hashProvider);
  });

  it('deve cadastrar um treinador com senha hasheada e papel USER por padrão', async () => {
    // Act
    const trainer = await sut.execute(input);

    // Assert
    expect(trainer.id).toEqual(expect.any(String));
    expect(trainer.email).toBe(input.email);
    expect(trainer.password).toBe('hashed_pikachu123');
    expect(trainer.role).toBe(TrainerRole.USER);
    expect(await trainerRepository.findByEmail(input.email)).toBe(trainer);
  });

  it('não deve expor o hash da senha na serialização JSON', async () => {
    const trainer = await sut.execute(input);

    const json = JSON.parse(JSON.stringify(trainer));

    expect(json).not.toHaveProperty('password');
    expect(json.email).toBe(input.email);
  });

  it('deve lançar ConflictError quando o e-mail já estiver cadastrado, ignorando maiúsculas', async () => {
    // Arrange
    await sut.execute(input);

    // Act & Assert
    await expect(
      sut.execute({ ...input, name: 'Ash Clone', email: 'ASH@pallet.com' }),
    ).rejects.toBeInstanceOf(ConflictError);
  });
});

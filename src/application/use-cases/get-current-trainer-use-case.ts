import { Trainer } from '@domain/entities/trainer';
import { NotFoundError } from '@domain/errors/not-found-error';
import { TrainerRepositoryContract } from '@domain/repositories/trainer-repository-contract';

export type TrainerProfile = ReturnType<Trainer['toJSON']>;

export class GetCurrentTrainerUseCase {
  private repository: TrainerRepositoryContract;

  constructor(repository: TrainerRepositoryContract) {
    this.repository = repository;
  }

  async execute(trainerId: string): Promise<TrainerProfile> {
    const trainer = await this.repository.findById(trainerId);

    if (!trainer) {
      throw new NotFoundError('Treinador não encontrado no banco de dados');
    }

    // DTO sem o hash da senha
    return trainer.toJSON();
  }
}

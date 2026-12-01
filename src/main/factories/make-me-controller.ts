import { pokemonRepository, trainerRepository } from './repositories';
import { pokemonExternalGateway } from './gateways';
import { ListTrainerTeamUseCase } from '@application/use-cases/list-trainer-team-use-case';
import { CapturePokemonUseCase } from '@application/use-cases/capture-pokemon-use-case';
import { ReleasePokemonUseCase } from '@application/use-cases/release-pokemon-use-case';
import { MeController } from '@infrastructure/http/controllers/me-controller';

export function makeMeController(): MeController {
  const listTeamUseCase = new ListTrainerTeamUseCase(
    trainerRepository,
    pokemonRepository,
  );
  const captureUseCase = new CapturePokemonUseCase(
    trainerRepository,
    pokemonRepository,
    pokemonExternalGateway,
  );
  const releaseUseCase = new ReleasePokemonUseCase(pokemonRepository);

  return new MeController(listTeamUseCase, captureUseCase, releaseUseCase);
}

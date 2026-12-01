import { Request, Response } from 'express';
import { ListTrainerTeamUseCase } from '@application/use-cases/list-trainer-team-use-case';
import { CapturePokemonUseCase } from '@application/use-cases/capture-pokemon-use-case';
import { ReleasePokemonUseCase } from '@application/use-cases/release-pokemon-use-case';
import { TrainerRole } from '@domain/entities/trainer-role';
import { UnauthorizedError } from '@domain/errors/unauthorized-error';
import { CapturePokemonInput } from '@infrastructure/http/schemas/trainer-schemas';

export class MeController {
  private listTeamUseCase: ListTrainerTeamUseCase;
  private captureUseCase: CapturePokemonUseCase;
  private releaseUseCase: ReleasePokemonUseCase;

  constructor(
    listTeamUseCase: ListTrainerTeamUseCase,
    captureUseCase: CapturePokemonUseCase,
    releaseUseCase: ReleasePokemonUseCase,
  ) {
    this.listTeamUseCase = listTeamUseCase;
    this.captureUseCase = captureUseCase;
    this.releaseUseCase = releaseUseCase;
  }

  // GET /me/team
  async team(req: Request, res: Response): Promise<Response> {
    const user = this.requireUser(req);
    const result = await this.listTeamUseCase.execute(user.id);

    return res.status(200).json(result);
  }

  // POST /me/team/catch
  async catchPokemon(req: Request, res: Response): Promise<Response> {
    const user = this.requireUser(req);
    const { name, nickname } = req.body as CapturePokemonInput;

    // O treinador alvo é sempre o dono do token JWT
    const pokemon = await this.captureUseCase.execute({
      trainerId: user.id,
      name,
      nickname,
      currentUserId: user.id,
      currentUserRole: user.role,
    });

    return res.status(201).json({
      message: 'Pokémon capturado com sucesso!',
      data: pokemon,
    });
  }

  // DELETE /me/team/:captureId
  async release(req: Request, res: Response): Promise<Response> {
    const user = this.requireUser(req);

    // Na rota /me, apenas o próprio dono solta o Pokémon, inclusive para ADMIN
    const pokemon = await this.releaseUseCase.execute({
      pokemonId: String(req.params.captureId),
      currentUserId: user.id,
      currentUserRole: TrainerRole.USER,
    });

    return res.status(200).json({
      message: 'Pokémon solto com sucesso!',
      data: pokemon,
    });
  }

  private requireUser(req: Request): NonNullable<Request['user']> {
    if (!req.user) {
      throw new UnauthorizedError('Usuário não autenticado');
    }

    return req.user;
  }
}

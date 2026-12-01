import { Request, Response } from 'express';
import { CreateTrainerUseCase } from '@application/use-cases/create-trainer-use-case';
import { AuthenticateTrainerUseCase } from '@application/use-cases/authenticate-trainer-use-case';
import { RefreshTokenUseCase } from '@application/use-cases/refresh-token-use-case';
import { GetCurrentTrainerUseCase } from '@application/use-cases/get-current-trainer-use-case';
import { LogoutUseCase } from '@application/use-cases/logout-use-case';
import { CreateTrainerDTO } from '@application/dtos/create-trainer-dto';
import { AuthenticateTrainerDTO } from '@application/dtos/authenticate-trainer-dto';
import { UnauthorizedError } from '@domain/errors/unauthorized-error';
import {
  REFRESH_TOKEN_COOKIE,
  clearRefreshTokenCookieOptions,
  refreshTokenCookieOptions,
} from '@infrastructure/http/config/refresh-token-cookie';

export class AuthController {
  private createTrainerUseCase: CreateTrainerUseCase;
  private authenticateUseCase: AuthenticateTrainerUseCase;
  private refreshTokenUseCase: RefreshTokenUseCase;
  private getCurrentTrainerUseCase: GetCurrentTrainerUseCase;
  private logoutUseCase: LogoutUseCase;

  constructor(
    createTrainerUseCase: CreateTrainerUseCase,
    authenticateUseCase: AuthenticateTrainerUseCase,
    refreshTokenUseCase: RefreshTokenUseCase,
    getCurrentTrainerUseCase: GetCurrentTrainerUseCase,
    logoutUseCase: LogoutUseCase,
  ) {
    this.createTrainerUseCase = createTrainerUseCase;
    this.authenticateUseCase = authenticateUseCase;
    this.refreshTokenUseCase = refreshTokenUseCase;
    this.getCurrentTrainerUseCase = getCurrentTrainerUseCase;
    this.logoutUseCase = logoutUseCase;
  }

  // POST /auth/register
  async register(
    req: Request<Request['params'], unknown, CreateTrainerDTO>,
    res: Response,
  ): Promise<Response> {
    const trainer = await this.createTrainerUseCase.execute(req.body);

    return res.status(201).json({
      message: 'Treinador cadastrado com sucesso!',
      data: trainer,
    });
  }

  // POST /auth/login
  async login(
    req: Request<Request['params'], unknown, AuthenticateTrainerDTO>,
    res: Response,
  ): Promise<Response> {
    const { trainer, token, refreshToken, refreshTokenExpiresAt } =
      await this.authenticateUseCase.execute(req.body);

    res.cookie(
      REFRESH_TOKEN_COOKIE,
      refreshToken,
      refreshTokenCookieOptions(refreshTokenExpiresAt),
    );

    return res.status(200).json({
      message: 'Login realizado com sucesso!',
      data: { trainer, token },
    });
  }

  // POST /auth/refresh-token (lê o Refresh Token do cookie HttpOnly)
  async refreshToken(req: Request, res: Response): Promise<Response> {
    const cookies = req.cookies as Record<string, unknown> | undefined;
    const currentRefreshToken = cookies?.[REFRESH_TOKEN_COOKIE];

    if (
      typeof currentRefreshToken !== 'string' ||
      currentRefreshToken.length === 0
    ) {
      throw new UnauthorizedError('Refresh Token não informado');
    }

    const { token, refreshToken, refreshTokenExpiresAt } =
      await this.refreshTokenUseCase.execute({
        refreshToken: currentRefreshToken,
      });

    res.cookie(
      REFRESH_TOKEN_COOKIE,
      refreshToken,
      refreshTokenCookieOptions(refreshTokenExpiresAt),
    );

    return res.status(200).json({
      message: 'Sessão renovada com sucesso!',
      data: { token },
    });
  }

  // GET /auth/me
  async me(req: Request, res: Response): Promise<Response> {
    if (!req.user) {
      throw new UnauthorizedError('Usuário não autenticado');
    }

    const profile = await this.getCurrentTrainerUseCase.execute(req.user.id);

    return res.status(200).json({ data: profile });
  }

  // POST /auth/logout
  async logout(req: Request, res: Response): Promise<Response> {
    if (!req.user || !req.accessToken) {
      throw new UnauthorizedError('Usuário não autenticado');
    }

    await this.logoutUseCase.execute({
      trainerId: req.user.id,
      accessToken: req.accessToken,
    });

    res.clearCookie(REFRESH_TOKEN_COOKIE, clearRefreshTokenCookieOptions);

    return res.status(200).json({ message: 'Sessão encerrada com sucesso!' });
  }
}

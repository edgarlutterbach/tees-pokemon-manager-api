import { Router } from 'express';
import { makeAuthController } from '@main/factories/make-auth-controller';
import { ensureAuthenticated } from '@main/factories/middlewares';
import { validateRequest } from '@infrastructure/http/middlewares/validate-request';
import { authenticateTrainerSchema } from '@infrastructure/http/schemas/auth-schemas';
import { createTrainerSchema } from '@infrastructure/http/schemas/trainer-schemas';

const router = Router();
const controller = makeAuthController();

router.post(
  '/api/v1/auth/register',
  validateRequest({ body: createTrainerSchema }),
  (req, res) => {
    /*
      #swagger.tags = ['Auth']
      #swagger.summary = 'Cadastra um novo Treinador com senha criptografada'
      #swagger.description = 'A senha é armazenada com bcrypt e nunca é retornada. Todo cadastro recebe o papel USER. O e-mail é único: cadastros repetidos retornam 409.'
      #swagger.requestBody = {
        required: true,
        content: { 'application/json': { schema: { $ref: '#/definitions/CreateTrainerDto' } } }
      }
      #swagger.responses[201] = {
        description: 'Treinador cadastrado com sucesso',
        content: { 'application/json': { schema: { $ref: '#/definitions/RegisteredTrainer' } } }
      }
      #swagger.responses[400] = {
        description: 'Dados de entrada inválidos',
        content: { 'application/json': { schema: { $ref: '#/definitions/CreateTrainerValidationError' } } }
      }
      #swagger.responses[409] = {
        description: 'Já existe um Treinador cadastrado com este e-mail',
        content: { 'application/json': { schema: { $ref: '#/definitions/TrainerConflictError' } } }
      }
    */
    return controller.register(req, res);
  },
);

router.post(
  '/api/v1/auth/login',
  validateRequest({ body: authenticateTrainerSchema }),
  (req, res) => {
    /*
      #swagger.tags = ['Auth']
      #swagger.summary = 'Autentica um Treinador e emite Access Token e Refresh Token'
      #swagger.description = 'O Access Token (JWT, 15 minutos) volta no corpo e deve ser enviado como Bearer <token>. O Refresh Token (7 dias) é gravado no cookie HttpOnly refreshToken, restrito às rotas /api/v1/auth. Limite de 5 tentativas falhas a cada 5 minutos por IP.'
      #swagger.requestBody = {
        required: true,
        content: { 'application/json': { schema: { $ref: '#/definitions/AuthenticateTrainerDto' } } }
      }
      #swagger.responses[200] = {
        description: 'Login realizado com sucesso',
        content: { 'application/json': { schema: { $ref: '#/definitions/LoginResponse' } } }
      }
      #swagger.responses[400] = {
        description: 'Dados de entrada inválidos',
        content: { 'application/json': { schema: { $ref: '#/definitions/LoginValidationError' } } }
      }
      #swagger.responses[401] = {
        description: 'E-mail ou senha inválidos',
        content: { 'application/json': { schema: { $ref: '#/definitions/InvalidCredentialsError' } } }
      }
      #swagger.responses[429] = {
        description: 'Limite de tentativas de autenticação excedido',
        content: { 'application/json': { schema: { $ref: '#/definitions/TooManyRequestsError' } } }
      }
    */
    return controller.login(req, res);
  },
);

router.post('/api/v1/auth/refresh-token', (req, res) => {
  /*
    #swagger.tags = ['Auth']
    #swagger.summary = 'Renova a sessão a partir do Refresh Token do cookie HttpOnly'
    #swagger.description = 'Lê o cookie refreshToken, invalida o token utilizado e emite um novo par (rotação): novo Access Token no corpo e novo Refresh Token no cookie. No Swagger, o cookie gravado pelo login é enviado automaticamente pelo navegador.'
    #swagger.responses[200] = {
      description: 'Sessão renovada com sucesso',
      content: { 'application/json': { schema: { $ref: '#/definitions/RefreshedSession' } } }
    }
    #swagger.responses[401] = {
      description: 'Refresh Token ausente, inválido, já utilizado ou expirado',
      content: { 'application/json': { schema: { $ref: '#/definitions/RefreshTokenUnauthorizedError' } } }
    }
    #swagger.responses[429] = {
      description: 'Limite de tentativas de autenticação excedido',
      content: { 'application/json': { schema: { $ref: '#/definitions/TooManyRequestsError' } } }
    }
  */
  return controller.refreshToken(req, res);
});

router.get('/api/v1/auth/me', ensureAuthenticated, (req, res) => {
  /*
    #swagger.tags = ['Auth']
    #swagger.summary = 'Retorna o perfil do Treinador autenticado'
    #swagger.security = [{ "bearerAuth": [] }]
    #swagger.responses[200] = {
      description: 'Perfil recuperado com sucesso, sem dados sensíveis',
      content: { 'application/json': { schema: { $ref: '#/definitions/TrainerProfile' } } }
    }
    #swagger.responses[401] = {
      description: 'Token ausente, inválido, expirado ou revogado por logout',
      content: { 'application/json': { schema: { $ref: '#/definitions/UnauthorizedError' } } }
    }
    #swagger.responses[404] = {
      description: 'Treinador do token não existe mais',
      content: { 'application/json': { schema: { $ref: '#/definitions/TrainerNotFoundError' } } }
    }
  */
  return controller.me(req, res);
});

router.post('/api/v1/auth/logout', ensureAuthenticated, (req, res) => {
  /*
    #swagger.tags = ['Auth']
    #swagger.summary = 'Encerra a sessão e revoga o Access Token atual'
    #swagger.description = 'O Access Token entra na blacklist até a sua expiração natural, o Refresh Token é removido do banco e o cookie é apagado.'
    #swagger.security = [{ "bearerAuth": [] }]
    #swagger.responses[200] = {
      description: 'Sessão encerrada com sucesso',
      content: { 'application/json': { schema: { $ref: '#/definitions/LogoutResponse' } } }
    }
    #swagger.responses[401] = {
      description: 'Token ausente, inválido, expirado ou já revogado',
      content: { 'application/json': { schema: { $ref: '#/definitions/UnauthorizedError' } } }
    }
  */
  return controller.logout(req, res);
});

export { router as authRoutes };

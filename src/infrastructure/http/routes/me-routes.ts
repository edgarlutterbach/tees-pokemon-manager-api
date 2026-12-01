import { Router } from 'express';
import { makeMeController } from '@main/factories/make-me-controller';
import { ensureAuthenticated } from '@main/factories/middlewares';
import { validateRequest } from '@infrastructure/http/middlewares/validate-request';
import { capturePokemonSchema } from '@infrastructure/http/schemas/trainer-schemas';
import { captureIdParamsSchema } from '@infrastructure/http/schemas/me-schemas';

const router = Router();
const controller = makeMeController();

router.get('/api/v1/me/team', ensureAuthenticated, (req, res) => {
  /*
    #swagger.tags = ['Me']
    #swagger.summary = 'Lista o time do Treinador autenticado'
    #swagger.description = 'O ID do treinador é extraído do token JWT.'
    #swagger.security = [{ "bearerAuth": [] }]
    #swagger.responses[200] = {
      description: 'Time do treinador, que pode estar vazio',
      content: { 'application/json': { schema: { $ref: '#/definitions/TrainerTeam' } } }
    }
    #swagger.responses[401] = {
      description: 'Token ausente, inválido, expirado ou revogado',
      content: { 'application/json': { schema: { $ref: '#/definitions/UnauthorizedError' } } }
    }
    #swagger.responses[404] = {
      description: 'Treinador do token não existe mais',
      content: { 'application/json': { schema: { $ref: '#/definitions/TrainerNotFoundError' } } }
    }
  */
  return controller.team(req, res);
});

router.post(
  '/api/v1/me/team/catch',
  ensureAuthenticated,
  validateRequest({ body: capturePokemonSchema }),
  (req, res) => {
    /*
      #swagger.tags = ['Me']
      #swagger.summary = 'Captura um Pokémon para o próprio time'
      #swagger.description = 'O ID do treinador é extraído do token JWT. A PokéAPI fornece tipo principal, atributos base, imagem e raridade. O time tem no máximo 6 Pokémons.'
      #swagger.security = [{ "bearerAuth": [] }]
      #swagger.requestBody = {
        required: true,
        content: { 'application/json': { schema: { $ref: '#/definitions/CapturePokemonDto' } } }
      }
      #swagger.responses[201] = {
        description: 'Pokémon capturado e adicionado ao time',
        content: { 'application/json': { schema: { $ref: '#/definitions/CapturedPokemon' } } }
      }
      #swagger.responses[400] = {
        description: 'Corpo da requisição inválido',
        content: { 'application/json': { schema: { $ref: '#/definitions/CapturePokemonValidationError' } } }
      }
      #swagger.responses[401] = {
        description: 'Token ausente, inválido, expirado ou revogado',
        content: { 'application/json': { schema: { $ref: '#/definitions/UnauthorizedError' } } }
      }
      #swagger.responses[404] = {
        description: 'Nome inexistente na PokéAPI',
        content: { 'application/json': { schema: { $ref: '#/definitions/PokeApiNotFoundError' } } }
      }
      #swagger.responses[409] = {
        description: 'Time já possui 6 Pokémons',
        content: { 'application/json': { schema: { $ref: '#/definitions/TeamFullError' } } }
      }
      #swagger.responses[503] = {
        description: 'PokéAPI indisponível ou sem resposta em 3 segundos',
        content: { 'application/json': { schema: { $ref: '#/definitions/ServiceUnavailableError' } } }
      }
    */
    return controller.catchPokemon(req, res);
  },
);

router.delete(
  '/api/v1/me/team/:captureId',
  ensureAuthenticated,
  validateRequest({ params: captureIdParamsSchema }),
  (req, res) => {
    /*
      #swagger.tags = ['Me']
      #swagger.summary = 'Solta um Pokémon do próprio time'
      #swagger.description = 'Apenas o dono autenticado pode soltar o Pokémon, inclusive quando o papel é ADMIN. O Pokémon continua no catálogo, sem treinador.'
      #swagger.security = [{ "bearerAuth": [] }]
      #swagger.parameters['captureId'] = { description: 'ID da captura (ID do Pokémon)' }
      #swagger.responses[200] = {
        description: 'Pokémon solto com sucesso',
        content: { 'application/json': { schema: { $ref: '#/definitions/ReleasedPokemon' } } }
      }
      #swagger.responses[400] = {
        description: 'captureId vazio ou com mais de 50 caracteres',
        content: { 'application/json': { schema: { $ref: '#/definitions/CaptureIdValidationError' } } }
      }
      #swagger.responses[401] = {
        description: 'Token ausente, inválido, expirado ou revogado',
        content: { 'application/json': { schema: { $ref: '#/definitions/UnauthorizedError' } } }
      }
      #swagger.responses[403] = {
        description: 'O Pokémon não pertence ao treinador autenticado',
        content: { 'application/json': { schema: { $ref: '#/definitions/ReleaseForbiddenError' } } }
      }
      #swagger.responses[404] = {
        description: 'Pokémon não encontrado',
        content: { 'application/json': { schema: { $ref: '#/definitions/NotFoundError' } } }
      }
    */
    return controller.release(req, res);
  },
);

export { router as meRoutes };

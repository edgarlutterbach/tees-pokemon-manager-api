# PokéManager API

![CI](https://github.com/edgarlutterbach/tees-pokemon-manager-api/actions/workflows/ci.yml/badge.svg)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-blue)
![Node.js](https://img.shields.io/badge/Node.js-24%2B-green)

API RESTful para gerenciamento de Treinadores e Pokémons, desenvolvida na disciplina de **Tópicos Especiais em Engenharia de Software (Desenvolvimento de APIs Modernas)** da Universidade Federal Fluminense.

- **URL de Produção:** https://pokemanager-api-k7em.onrender.com
- **Documentação Swagger:** https://pokemanager-api-k7em.onrender.com/api/docs

> O plano gratuito do Render hiberna o serviço após 15 minutos sem acesso. A primeira requisição depois disso pode levar até 1 minuto.

---

## Tecnologias

| Área | Ferramentas |
|---|---|
| Linguagem e runtime | Node.js, TypeScript (strict) |
| HTTP | Express 5 |
| Arquitetura | Clean Architecture (Domain, Application, Infrastructure, Main) |
| Persistência | PostgreSQL, Prisma ORM |
| Validação | Zod (payloads e variáveis de ambiente) |
| Integração externa | PokéAPI via Axios |
| Segurança | JWT (Access + Refresh Token), bcrypt, Helmet, CORS, Rate Limiting, sanitização |
| Testes | Jest, ts-jest, Supertest, nock |
| DevOps | Docker (multi-stage), Docker Compose, GitHub Actions, Render, Neon |

---

## Arquitetura

```
src/
├── domain/                 # Regras de negócio puras, sem dependências externas
│   ├── entities/           # Pokemon, Trainer, tipos, raridades e papéis
│   ├── errors/             # AppError e exceções de domínio
│   ├── gateways/           # Contrato de acesso à PokéAPI
│   ├── providers/          # Contratos de hash e token
│   ├── repositories/       # Contratos de persistência (Pokémon, Treinador, Token)
│   └── services/           # Raridade e política de dono
│
├── application/
│   ├── dtos/               # Objetos de transferência de dados
│   ├── services/           # Emissão do par de tokens de sessão
│   └── use-cases/          # Um caso de uso por operação
│
├── infrastructure/
│   ├── config/             # Validação fail-fast do ambiente (Zod)
│   ├── database/           # Repositórios in-memory e Prisma
│   ├── gateways/           # PokéAPI via Axios e versão simulada
│   ├── providers/          # bcrypt e JWT
│   └── http/
│       ├── config/         # Helmet, CORS e cookie do Refresh Token
│       ├── controllers/
│       ├── middlewares/    # Autenticação, RBAC, rate limit, sanitização, validação, erros
│       ├── routes/
│       └── schemas/        # Schemas Zod das requisições
│
└── main/
    ├── config/             # Swagger
    ├── factories/          # Injeção de dependências
    ├── app.ts              # Montagem do Express (importado pelos testes)
    └── server.ts           # Ponto de entrada (listen)

tests/
├── helpers/                # Limpeza do banco, autenticação e mocks da PokéAPI
├── mocks/                  # Dublês: tokens, hash e fábricas de entidades
├── unit/                   # Entidades, serviços e casos de uso (sem I/O)
└── integration/            # Rotas HTTP com banco real (Supertest)
```

Os casos de uso dependem apenas dos contratos do Domínio. As implementações são injetadas pelas factories em `src/main/factories`:

| Contrato | Implementação em produção | Implementação nos testes unitários |
|---|---|---|
| `PokemonRepositoryContract` | `PrismaPokemonRepository` | `InMemoryPokemonRepository` |
| `TrainerRepositoryContract` | `PrismaTrainerRepository` | `InMemoryTrainerRepository` |
| `TokenRepositoryContract` | `PrismaTokenRepository` | `InMemoryTokenRepository` |
| `PokemonExternalGateway` | `PokeApiAxiosGateway` | `InMemoryPokemonGateway` |
| `HashProvider` | `BcryptHashProvider` | `FakeHashProvider` |
| `TokenProvider` | `JwtTokenProvider` | `FakeTokenProvider` |

---

## Endpoints

Todas as rotas têm o prefixo `/api/v1`. A documentação completa, com exemplos e respostas de erro, está em `/api/docs`.

### Autenticação

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| `POST` | `/auth/register` | Público | Cadastra um treinador com senha criptografada (papel `USER`) |
| `POST` | `/auth/login` | Público | Emite o Access Token (corpo) e o Refresh Token (cookie HttpOnly) |
| `POST` | `/auth/refresh-token` | Cookie | Renova a sessão com rotação do Refresh Token |
| `GET` | `/auth/me` | Autenticado | Perfil do treinador autenticado |
| `POST` | `/auth/logout` | Autenticado | Revoga o Access Token e remove o Refresh Token |

### Time do treinador autenticado

| Método | Rota | Descrição |
|---|---|---|
| `GET` | `/me/team` | Lista o próprio time |
| `POST` | `/me/team/catch` | Captura um Pokémon para o próprio time (ID extraído do JWT) |
| `DELETE` | `/me/team/:captureId` | Solta um Pokémon do próprio time (apenas o dono) |

### Treinadores

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| `POST` | `/trainers` | Público | Cadastra um treinador |
| `GET` | `/trainers/:trainerId/team` | Público | Lista o time de um treinador |
| `POST` | `/trainers/:trainerId/captures` | Dono ou ADMIN | Captura um Pokémon para o time do treinador |
| `PATCH` | `/trainers/:id/role` | ADMIN | Altera o papel de um treinador |
| `DELETE` | `/trainers/:id` | ADMIN | Remove um treinador |

### Pokémons e Pokédex

| Método | Rota | Acesso | Descrição |
|---|---|---|---|
| `GET` | `/pokemons` | Público | Lista paginada com filtros por tipo e nível |
| `GET` | `/pokemons/stats` | Público | Total e contagem por tipo |
| `GET` | `/pokemons/:id` | Público | Busca por ID |
| `POST` | `/pokemons` | ADMIN | Cadastro manual enriquecido pela PokéAPI |
| `PUT` | `/pokemons/:id` | ADMIN | Atualiza os dados |
| `PATCH` | `/pokemons/:id/level` | ADMIN | Atualiza o nível |
| `DELETE` | `/pokemons/:id` | ADMIN | Remove do catálogo |
| `DELETE` | `/pokemons/:id/trainer` | Dono ou ADMIN | Solta o Pokémon |
| `GET` | `/pokedex/search?name=` | Público | Consulta direta à PokéAPI |

---

## Regras de negócio

- **Limite do time:** no máximo **6 Pokémons** por treinador. A 7ª captura retorna `409`.
- **Captura:** os dados vêm da PokéAPI. O tipo é o principal (`slot` 1) e o Pokémon começa no nível 1.
- **Raridade:** `LEGENDARY` para lendários e míticos, `RARE` para `capture_rate` até 45 e `COMMON` acima disso.
- **Nível:** inteiro entre 1 e 100.
- **E-mail:** normalizado para minúsculas e único.
- **Papéis:** todo cadastro recebe `USER`. Apenas `ADMIN` altera papéis, e nunca o próprio. O novo papel vale a partir do próximo token emitido.

---

## Segurança

| Camada | Implementação |
|---|---|
| Senhas | bcrypt (10 rounds). O hash nunca aparece nas respostas |
| Access Token | JWT HS256 com 15 minutos de validade e `jti` único |
| Refresh Token | UUID em cookie `HttpOnly`, `SameSite=Strict`, `Secure` em produção, restrito a `/api/v1/auth`. Armazenado como hash SHA-256, com rotação a cada uso |
| Logout | Blacklist do Access Token até a sua expiração natural |
| Headers | Helmet: HSTS em produção, `X-Frame-Options: DENY`, `nosniff`, CSP e sem `X-Powered-By` |
| CORS | Whitelist via `FRONTEND_URL` |
| Rate limiting | 100 requisições a cada 15 minutos por IP. Login e renovação: 5 tentativas falhas a cada 5 minutos |
| Entrada | Body limitado a 10kb, sanitização contra XSS e injeção de operadores, validação Zod em body, query e params |
| Ambiente | `.env` validado com Zod na inicialização (fail-fast) |

---

## Como executar

### Pré-requisitos

- Node.js 24 ou superior
- Docker e Docker Compose

### Variáveis de ambiente

```bash
cp .env.example .env
```

| Variável | Descrição |
|---|---|
| `NODE_ENV` | `development`, `test` ou `production` |
| `PORT` | Porta HTTP (padrão `3333`) |
| `DATABASE_URL` | String de conexão do PostgreSQL |
| `JWT_SECRET` | Chave de assinatura do JWT (mínimo de 32 caracteres) |
| `JWT_EXPIRES_IN` | Validade do Access Token (padrão `15m`) |
| `REFRESH_TOKEN_EXPIRES_IN_DAYS` | Validade do Refresh Token em dias (padrão `7`) |
| `USE_EXTERNAL_API` | `true` usa a PokéAPI oficial. `false` usa a versão simulada em memória |
| `FRONTEND_URL` | Origem liberada no CORS |
| `POSTGRES_*` | Credenciais do contêiner do banco |
| `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` | Administrador criado pelo seed |

### Opção 1: aplicação completa via Docker

```bash
git clone https://github.com/edgarlutterbach/tees-pokemon-manager-api.git
cd tees-pokemon-manager-api
cp .env.example .env
docker compose up -d --build
```

O contêiner aplica as migrations antes de iniciar. Para popular o catálogo e criar o administrador, rode `npm install` e `npx prisma db seed` a partir da máquina local.

### Opção 2: desenvolvimento com hot reload

```bash
npm install
docker compose up -d db
npx prisma migrate deploy
npx prisma db seed
npm run dev
```

| Serviço | Endereço |
|---|---|
| API | `http://localhost:3333` |
| Swagger | `http://localhost:3333/api/docs` |
| Adminer | `http://localhost:8080` (servidor `db`) |

---

## Testes

| Comando | O que executa |
|---|---|
| `npm run test:unit` | Testes unitários em memória, sem banco ou rede |
| `npm run test:integration` | Testes HTTP com Supertest contra o banco `pokemanager_test` |
| `npm test` | Unitários e integração em sequência |
| `npm run test:coverage` | Cobertura dos unitários (mínimo de 80%) |

Antes da primeira execução dos testes de integração, crie o banco de testes:

```bash
docker compose up -d db
docker compose exec db createdb -U pokemanager pokemanager_test
```

- **Unitários:** entidades, serviços de domínio e todos os casos de uso, incluindo o limite de 6 Pokémons, a rotação do Refresh Token e as regras de RBAC. Usam análise de valor limite.
- **Integração:** ciclo de sessão completo (register, login, me, refresh, logout), `/me/team` (catch, list, release), RBAC, segurança de borda (Helmet, CORS, XSS, Zod, 413, 429) e PokéAPI interceptada com `nock` (200, 404, 503).

---

## Integração contínua

O workflow `.github/workflows/ci.yml` roda a cada push e Pull Request para `main` e `develop`:

1. `npm ci` e `prisma generate`
2. ESLint (`--max-warnings=0`) e `tsc --noEmit`
3. Migrations em um PostgreSQL 17 efêmero
4. Testes unitários e de integração com cobertura mínima de 80%
5. Build da aplicação
6. Build da imagem Docker de produção

A branch `main` é protegida: o merge exige Pull Request com a pipeline aprovada.

---

## Deploy

- **API:** Render (Web Service com runtime Docker), com deploy automático após a aprovação do CI.
- **Banco de dados:** Neon (PostgreSQL serverless).
- As migrations são aplicadas automaticamente na inicialização do contêiner.
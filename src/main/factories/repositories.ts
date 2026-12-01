import { PrismaPokemonRepository } from '@infrastructure/database/prisma/prisma-pokemon-repository';
import { PrismaTrainerRepository } from '@infrastructure/database/prisma/prisma-trainer-repository';
import { PrismaTokenRepository } from '@infrastructure/database/prisma/prisma-token-repository';

const pokemonRepository = new PrismaPokemonRepository();
const trainerRepository = new PrismaTrainerRepository();
// Instância única: a blacklist em memória precisa ser compartilhada
const tokenRepository = new PrismaTokenRepository();

export { pokemonRepository, trainerRepository, tokenRepository };

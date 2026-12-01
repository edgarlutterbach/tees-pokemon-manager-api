import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
  PORT: z.coerce.number().int().positive().default(3333),
  DATABASE_URL: z.url('DATABASE_URL deve ser uma URL de conexão válida'),
  JWT_SECRET: z
    .string('JWT_SECRET é obrigatória')
    .min(32, 'JWT_SECRET deve ter no mínimo 32 caracteres'),
  JWT_EXPIRES_IN: z
    .string()
    .regex(
      /^\d+[smhd]$/,
      'JWT_EXPIRES_IN deve seguir o formato <número><s|m|h|d>, ex: 15m',
    )
    .default('15m'),
  REFRESH_TOKEN_EXPIRES_IN_DAYS: z.coerce.number().int().positive().default(7),
  USE_EXTERNAL_API: z
    .enum(['true', 'false'])
    .default('true')
    .transform((value) => value === 'true'),
  FRONTEND_URL: z
    .url('FRONTEND_URL deve ser uma URL válida')
    .default('http://localhost:3000'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('[env]: Variáveis de ambiente inválidas ou ausentes:');

  for (const issue of parsed.error.issues) {
    console.error(`  - ${issue.path.join('.')}: ${issue.message}`);
  }

  process.exit(1);
}

export const env = Object.freeze(parsed.data);

export type Env = typeof env;

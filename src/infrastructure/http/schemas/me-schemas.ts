import { z } from 'zod';

export const captureIdParamsSchema = z.object({
  captureId: z
    .string()
    .trim()
    .min(1, 'O parâmetro captureId não pode ser vazio')
    .max(50, 'O parâmetro captureId deve ter no máximo 50 caracteres'),
});

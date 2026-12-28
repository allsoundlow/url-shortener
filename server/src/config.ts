import { z } from 'zod';

const envSchema = z.object({
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  DB_POOL_SIZE: z.coerce.number().int().positive(),
  BASE_URL: z.url({ protocol: /^https?$/ }),
  PORT: z.coerce.number().int().positive(),
  METRICS_PORT: z.coerce.number().int().positive(),
  WORKERS: z.coerce.number().int().positive(),
  SHORT_CODE_LENGTH: z.coerce.number().int().positive().default(7),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']),
});

const env = envSchema.parse(process.env);

export const config = {
  http: { port: env.PORT, baseUrl: env.BASE_URL },
  metrics: { port: env.METRICS_PORT },
  db: { url: env.DATABASE_URL, poolSize: env.DB_POOL_SIZE },
  cluster: { workers: env.WORKERS },
  shortCode: { length: env.SHORT_CODE_LENGTH },
  log: { level: env.LOG_LEVEL },
};

export type Config = typeof config;

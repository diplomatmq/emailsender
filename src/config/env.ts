import { z } from 'zod';
import dotenvFlow from 'dotenv-flow';

dotenvFlow.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.string().transform(Number).default('3000'),
  LOG_LEVEL: z.enum(['trace', 'debug', 'info', 'warn', 'error', 'fatal']).default('info'),
  ENABLE_SWAGGER: z.string().transform(val => val === 'true').default('true'),
  API_BASE_URL: z.string().default('http://localhost:3000'),

  DATABASE_URL: z.string().url(),
  REDIS_URL: z.string().url(),

  SMTP_HOST: z.string(),
  SMTP_PORT: z.string().transform(Number),
  SMTP_SECURE: z.string().transform(val => val === 'true'),
  SMTP_EMAIL: z.string().email(),
  SMTP_PASSWORD: z.string(),
  SENDER_NAME: z.string(),
  SENDER_ADDRESS: z.string(),

  PDF_STORAGE_PATH: z.string(),
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
  console.error('❌ Invalid environment variables:', parsedEnv.error.flatten().fieldErrors);
  process.exit(1);
}

export const config = {
  nodeEnv: parsedEnv.data.NODE_ENV,
  port: parsedEnv.data.PORT,
  logLevel: parsedEnv.data.LOG_LEVEL,
  enableSwagger: parsedEnv.data.ENABLE_SWAGGER,
  apiBaseUrl: parsedEnv.data.API_BASE_URL,

  databaseUrl: parsedEnv.data.DATABASE_URL,
  redisUrl: parsedEnv.data.REDIS_URL,

  smtp: {
    host: parsedEnv.data.SMTP_HOST,
    port: parsedEnv.data.SMTP_PORT,
    secure: parsedEnv.data.SMTP_SECURE,
    email: parsedEnv.data.SMTP_EMAIL,
    password: parsedEnv.data.SMTP_PASSWORD,
  },
  senderName: parsedEnv.data.SENDER_NAME,
  senderAddress: parsedEnv.data.SENDER_ADDRESS,

  pdfStoragePath: parsedEnv.data.PDF_STORAGE_PATH,

  queue: {
    maxAttempts: 3,
    backoffDelayMs: 1000,
  },
};

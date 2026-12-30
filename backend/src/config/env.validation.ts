import * as Joi from 'joi';
import { NodeEnv } from '../common/enums';

export const envValidationSchema = Joi.object({
  NODE_ENV: Joi.string()
    .valid(NodeEnv.DEVELOPMENT, NodeEnv.PRODUCTION, NodeEnv.TEST)
    .default(NodeEnv.DEVELOPMENT),
  PORT: Joi.number().port().default(3000),

  // Database (PostgreSQL default, SQLite optional for local dev without Docker)
  DB_TYPE: Joi.string().valid('postgres', 'sqlite').default('sqlite'),
  DB_HOST: Joi.string().default('localhost'),
  DB_PORT: Joi.number().port().default(5432),
  DB_USERNAME: Joi.string().default('splitmate'),
  DB_PASSWORD: Joi.string().allow('').default('splitmate_secret'),
  DB_NAME: Joi.string().default('splitmate'),
  DB_SQLITE_PATH: Joi.string().default('data/splitmate.sqlite'),
  DB_SYNCHRONIZE: Joi.boolean().default(true),
  DB_LOGGING: Joi.boolean().default(false),

  // Auth & Sessions
  JWT_SECRET: Joi.string()
    .min(16)
    .when('NODE_ENV', {
      is: NodeEnv.PRODUCTION,
      then: Joi.required(),
      otherwise: Joi.string().min(16).default('dev-only-jwt-secret-do-not-use-in-prod'),
    }),
  JWT_EXPIRES_IN: Joi.string().default('7d'),
  SESSION_TTL_SECONDS: Joi.number().integer().min(60).default(7 * 24 * 60 * 60),
  COOKIE_SECURE: Joi.boolean().default(false),

  // CORS
  CORS_ORIGINS: Joi.string().default('http://localhost:5173,http://localhost:3000,http://localhost'),

  // Redis
  REDIS_ENABLED: Joi.boolean().default(false),
  REDIS_HOST: Joi.string().default('localhost'),
  REDIS_PORT: Joi.number().port().default(6379),
  REDIS_PASSWORD: Joi.string().allow('').default(''),
  CACHE_TTL_SECONDS: Joi.number().integer().min(5).default(120),

  // RabbitMQ
  RABBITMQ_ENABLED: Joi.boolean().default(false),
  RABBITMQ_URL: Joi.string().default('amqp://guest:guest@localhost:5672'),
  RABBITMQ_QUEUE: Joi.string().default('splitmate_notifications'),

  // Rate Limiting
  THROTTLE_TTL_SECONDS: Joi.number().integer().min(1).default(60),
  THROTTLE_LIMIT: Joi.number().integer().min(5).default(100),

  // Email / SMTP
  SMTP_HOST: Joi.string().allow('').default(''),
  SMTP_PORT: Joi.number().port().default(587),
  SMTP_USER: Joi.string().allow('').default(''),
  SMTP_PASS: Joi.string().allow('').default(''),
  SMTP_FROM: Joi.string().default('SplitMate <noreply@splitmate.local>'),

  // Robot Checking (Google reCAPTCHA / Cloudflare Turnstile / Built-in Challenge)
  BOT_CHECK_ENABLED: Joi.boolean().default(true),
  RECAPTCHA_SECRET_KEY: Joi.string().allow('').default(''),
  TURNSTILE_SECRET_KEY: Joi.string().allow('').default(''),
});

export default () => ({
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '3000', 10),
  db: {
    type: (process.env.DB_TYPE || 'sqlite') as 'postgres' | 'sqlite',
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432', 10),
    username: process.env.DB_USERNAME || 'splitmate',
    password: process.env.DB_PASSWORD || 'splitmate_secret',
    database: process.env.DB_NAME || 'splitmate',
    sqlitePath: process.env.DB_SQLITE_PATH || 'data/splitmate.sqlite',
    synchronize: process.env.DB_SYNCHRONIZE !== 'false',
    logging: process.env.DB_LOGGING === 'true',
  },
  auth: {
    jwtSecret: process.env.JWT_SECRET || 'dev-super-secret-jwt-key-change-in-prod',
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
    sessionTtlSeconds: parseInt(process.env.SESSION_TTL_SECONDS || '604800', 10),
    cookieSecure: process.env.COOKIE_SECURE === 'true',
  },
  cors: {
    origins: (process.env.CORS_ORIGINS || 'http://localhost:5173,http://localhost:3000,http://localhost')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  },
  redis: {
    enabled: process.env.REDIS_ENABLED === 'true',
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379', 10),
    password: process.env.REDIS_PASSWORD || undefined,
    cacheTtlSeconds: parseInt(process.env.CACHE_TTL_SECONDS || '120', 10),
  },
  rabbitmq: {
    enabled: process.env.RABBITMQ_ENABLED === 'true',
    url: process.env.RABBITMQ_URL || 'amqp://guest:guest@localhost:5672',
    queue: process.env.RABBITMQ_QUEUE || 'splitmate_notifications',
  },
  throttle: {
    ttl: parseInt(process.env.THROTTLE_TTL_SECONDS || '60', 10) * 1000,
    limit: parseInt(process.env.THROTTLE_LIMIT || '100', 10),
  },
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: parseInt(process.env.SMTP_PORT || '587', 10),
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.SMTP_FROM || 'SplitMate <noreply@splitmate.local>',
  },
  botCheck: {
    enabled: process.env.BOT_CHECK_ENABLED !== 'false',
    recaptchaSecret: process.env.RECAPTCHA_SECRET_KEY || '',
    turnstileSecret: process.env.TURNSTILE_SECRET_KEY || '',
  },
});

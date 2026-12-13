import { createApp } from './app.js';
import { readConfig } from './config.js';
import { createPool } from './db.js';
import { createShutdown } from './lifecycle.js';
import { createLogger } from './logger.js';
import { createPostgresStore } from './store.js';

let pool;
let server;
let logger;
let closing = false;

try {
  const cfg = readConfig();
  logger = createLogger({ level: cfg.logLevel });
  pool = createPool(cfg.connectionString);
  const store = createPostgresStore(pool);
  await store.ping();

  const app = createApp({
    store,
    enableDebugReset: cfg.enableDebugReset,
    releaseVersion: cfg.releaseVersion,
    logger,
    isShuttingDown: () => closing,
  });

  server = app.listen(cfg.port, cfg.host, () => {
    logger.info('server_started', {
      host: cfg.host,
      port: cfg.port,
      environment: cfg.environment,
      releaseVersion: cfg.releaseVersion,
    });
  });

  server.on('error', (err) => {
    logger.error('server_error', {
      code: err.code ?? 'SERVER_ERROR',
      message: err.code === 'EADDRINUSE' ? `Порт ${cfg.port} уже занят.` : err.message,
    });
    process.exitCode = 1;
  });

  const shutdown = createShutdown({
    server,
    pool,
    logger,
    onStart: () => {
      closing = true;
    },
  });

  for (const sig of ['SIGINT', 'SIGTERM']) {
    process.once(sig, () => {
      shutdown(sig)
        .then(() => {
          process.exitCode = 0;
        })
        .catch(() => {
          process.exitCode = 1;
        });
    });
  }
} catch (err) {
  const outLog = logger ?? createLogger({ level: 'error' });
  outLog.error('startup_failed', {
    code: err.code ?? 'STARTUP_ERROR',
    message: 'Сервер не запущен. Проверьте настройки и PostgreSQL.',
  });
  if (pool) {
    await pool.end().catch(() => {});
  }
  process.exitCode = 1;
}

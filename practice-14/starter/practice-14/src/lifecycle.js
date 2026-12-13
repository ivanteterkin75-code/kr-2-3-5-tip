function stopHttpServer(server) {
  if (!server) {
    return Promise.resolve();
  }
  return new Promise((resolve, reject) => {
    server.close((err) => {
      if (err) {
        reject(err);
      } else {
        resolve();
      }
    });
  });
}

export function createShutdown({ server, pool, logger, timeoutMs = 10000, onStart } = {}) {
  let activePromise = null;

  return function shutdown(signal = 'SIGTERM') {
    if (activePromise) {
      return activePromise;
    }

    if (typeof onStart === 'function') {
      onStart(signal);
    }

    if (logger) {
      logger.info('shutdown_started', { signal });
    }

    let timer;
    const limitPromise = new Promise((_, reject) => {
      timer = setTimeout(() => {
        if (logger) {
          logger.error('shutdown_timeout', { signal, timeoutMs });
        }
        reject(new Error(`Превышен таймаут остановки ${timeoutMs} мс.`));
      }, timeoutMs);
    });

    const workPromise = (async () => {
      await stopHttpServer(server);
      if (pool) {
        await pool.end();
      }
      if (logger) {
        logger.info('shutdown_completed', { signal });
      }
    })();

    activePromise = Promise.race([workPromise, limitPromise]).finally(() => {
      clearTimeout(timer);
    });

    return activePromise;
  };
}

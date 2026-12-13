import { randomUUID } from 'node:crypto';
import { performance } from 'node:perf_hooks';

const LEVEL_ORDER = {
  debug: 1,
  info: 2,
  warn: 3,
  error: 4,
};

const HIDDEN_KEYS = new Set(['password', 'authorization', 'cookie', 'connectionstring']);

function hideSecrets(value) {
  if (Array.isArray(value)) {
    const out = [];
    for (const item of value) {
      out.push(hideSecrets(item));
    }
    return out;
  }

  if (value !== null && typeof value === 'object') {
    const out = {};
    for (const [key, val] of Object.entries(value)) {
      if (HIDDEN_KEYS.has(key.toLowerCase())) {
        out[key] = '[REDACTED]';
      } else {
        out[key] = hideSecrets(val);
      }
    }
    return out;
  }

  return value;
}

export function createLogger({
  level = 'info',
  output = process.stdout,
  clock = () => new Date().toISOString(),
} = {}) {
  if (!Object.hasOwn(LEVEL_ORDER, level)) {
    throw new Error(`Неизвестный LOG_LEVEL: ${level}`);
  }
  const minRank = LEVEL_ORDER[level];

  function writeLog(entryLevel, event, fields = {}) {
    if (LEVEL_ORDER[entryLevel] < minRank) {
      return;
    }
    const clean = hideSecrets(fields);
    const lineObj = {
      timestamp: clock(),
      level: entryLevel,
      event,
      ...clean,
    };
    output.write(`${JSON.stringify(lineObj)}\n`);
  }

  return {
    debug: (event, fields) => writeLog('debug', event, fields),
    info: (event, fields) => writeLog('info', event, fields),
    warn: (event, fields) => writeLog('warn', event, fields),
    error: (event, fields) => writeLog('error', event, fields),
  };
}

export function requestLogger({
  logger,
  createRequestId = () => randomUUID(),
  clock = () => performance.now(),
} = {}) {
  return (req, res, next) => {
    const requestId = createRequestId();
    const startTime = clock();
    req.requestId = requestId;
    res.setHeader('X-Request-Id', requestId);

    res.on('finish', () => {
      const durationMs = Number((clock() - startTime).toFixed(2));
      const fullUrl = req.originalUrl || req.url || '/';
      const path = fullUrl.split('?')[0];

      logger.info('http_request', {
        requestId,
        method: req.method,
        path,
        status: res.statusCode,
        durationMs,
      });
    });

    next();
  };
}

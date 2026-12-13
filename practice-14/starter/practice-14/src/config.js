const ALLOWED_ENVS = new Set(['development', 'test', 'production']);
const ALLOWED_LOGS = new Set(['debug', 'info', 'warn', 'error']);

function checkHost(raw) {
  if (raw === undefined) {
    return '127.0.0.1';
  }
  if (typeof raw !== 'string' || raw.length === 0 || raw.length > 255 || /\s/.test(raw)) {
    throw new Error('API_HOST должен быть непустой строкой без пробелов до 255 символов.');
  }
  return raw;
}

function checkPort(raw) {
  const str = raw === undefined ? '5505' : raw;
  if (!/^\d+$/.test(str)) {
    throw new Error('API_PORT должен быть целым числом 1024..65535.');
  }
  const num = Number(str);
  if (!Number.isInteger(num) || num < 1024 || num > 65535) {
    throw new Error('API_PORT должен быть целым числом 1024..65535.');
  }
  return num;
}

function checkBool(raw, name) {
  if (raw === undefined || raw === 'false') {
    return false;
  }
  if (raw === 'true') {
    return true;
  }
  throw new Error(`${name} должен быть true или false.`);
}

export function readConfig(env = process.env) {
  const connectionString = env.DATABASE_URL?.trim();
  if (!connectionString) {
    throw new Error('Не задан DATABASE_URL.');
  }

  const host = checkHost(env.API_HOST);
  const port = checkPort(env.API_PORT);
  const enableDebugReset = checkBool(env.ENABLE_DEBUG_RESET, 'ENABLE_DEBUG_RESET');

  const environment = env.NODE_ENV === undefined ? 'development' : env.NODE_ENV;
  if (!ALLOWED_ENVS.has(environment)) {
    throw new Error('NODE_ENV должен быть development, test или production.');
  }

  const logLevel = env.LOG_LEVEL === undefined ? 'info' : env.LOG_LEVEL;
  if (!ALLOWED_LOGS.has(logLevel)) {
    throw new Error('LOG_LEVEL должен быть debug, info, warn или error.');
  }

  const releaseVersion = env.RELEASE_VERSION === undefined ? '0.0.0-local' : env.RELEASE_VERSION;
  if (typeof releaseVersion !== 'string' || !/^[A-Za-z0-9._-]{1,64}$/.test(releaseVersion)) {
    throw new Error('RELEASE_VERSION должен состоять из 1..64 символов [A-Za-z0-9._-].');
  }

  if (environment === 'production' && enableDebugReset) {
    throw new Error('В production запрещено включать ENABLE_DEBUG_RESET=true.');
  }

  return {
    host,
    port,
    connectionString,
    enableDebugReset,
    environment,
    logLevel,
    releaseVersion,
  };
}

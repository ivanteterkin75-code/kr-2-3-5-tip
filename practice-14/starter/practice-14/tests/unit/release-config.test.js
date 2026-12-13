import assert from 'node:assert/strict';
import test from 'node:test';
import { readConfig } from '../../src/config.js';

const validEnv = { DATABASE_URL: 'postgresql://tip_app@127.0.0.1:5432/tip_tasks_test' };

test('readConfig читает API_HOST и отклоняет пробельное значение', () => {
  const cfg = readConfig({ ...validEnv, API_HOST: '0.0.0.0' });
  assert.equal(cfg.host, '0.0.0.0');

  for (const badHost of ['', '   ', '127.0.0.1 80', 'h'.repeat(256)]) {
    assert.throws(() => readConfig({ ...validEnv, API_HOST: badHost }), /API_HOST/);
  }
});

test('readConfig применяет безопасные значения NODE_ENV, LOG_LEVEL и RELEASE_VERSION', () => {
  const defaults = readConfig(validEnv);
  assert.equal(defaults.host, '127.0.0.1');
  assert.equal(defaults.environment, 'development');
  assert.equal(defaults.logLevel, 'info');
  assert.equal(defaults.releaseVersion, '0.0.0-local');

  const prod = readConfig({
    ...validEnv,
    NODE_ENV: 'production',
    LOG_LEVEL: 'warn',
    RELEASE_VERSION: '1.0.0',
  });
  assert.equal(prod.environment, 'production');
  assert.equal(prod.logLevel, 'warn');
  assert.equal(prod.releaseVersion, '1.0.0');
});

test('readConfig отклоняет неизвестные environment, log level и release version', () => {
  assert.throws(() => readConfig({ ...validEnv, NODE_ENV: 'stage' }), /NODE_ENV/);
  assert.throws(() => readConfig({ ...validEnv, LOG_LEVEL: 'trace' }), /LOG_LEVEL/);
  assert.throws(() => readConfig({ ...validEnv, RELEASE_VERSION: '1.0 beta' }), /RELEASE_VERSION/);
});

test('readConfig запрещает ENABLE_DEBUG_RESET=true в production', () => {
  assert.throws(
    () =>
      readConfig({
        ...validEnv,
        NODE_ENV: 'production',
        ENABLE_DEBUG_RESET: 'true',
      }),
    /ENABLE_DEBUG_RESET/,
  );
});

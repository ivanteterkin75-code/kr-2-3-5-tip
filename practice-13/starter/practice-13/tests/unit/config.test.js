import assert from 'node:assert/strict';
import test from 'node:test';
import { readConfig } from '../../src/config.js';

test('readConfig читает полную корректную конфигурацию', () => {
  const cfg = readConfig({
    API_PORT: '5513',
    DATABASE_URL: 'postgresql://user:password@127.0.0.1:5432/test',
    ENABLE_DEBUG_RESET: 'true',
  });
  assert.deepEqual(cfg, {
    port: 5513,
    connectionString: 'postgresql://user:password@127.0.0.1:5432/test',
    enableDebugReset: true,
  });
});

test('readConfig использует безопасные значения по умолчанию', () => {
  const cfg = readConfig({ DATABASE_URL: 'postgresql://example' });
  assert.equal(cfg.port, 5505);
  assert.equal(cfg.enableDebugReset, false);
});

test('readConfig отклоняет отсутствие DATABASE_URL и строку из пробелов', () => {
  assert.throws(() => readConfig({}), /DATABASE_URL/);
  assert.throws(() => readConfig({ DATABASE_URL: '   ' }), /DATABASE_URL/);
});

test('readConfig отклоняет порт вне диапазона и нечисловой порт', () => {
  const invalidPorts = ['abc', '1.5', '1023', '65536'];
  for (const portText of invalidPorts) {
    assert.throws(
      () => readConfig({ DATABASE_URL: 'postgresql://example', API_PORT: portText }),
      /API_PORT/,
    );
  }
});

test('readConfig принимает только true или false для ENABLE_DEBUG_RESET', () => {
  const cfg = readConfig({
    DATABASE_URL: 'postgresql://example',
    ENABLE_DEBUG_RESET: 'false',
  });
  assert.equal(cfg.enableDebugReset, false);
  assert.throws(
    () => readConfig({ DATABASE_URL: 'postgresql://example', ENABLE_DEBUG_RESET: '1' }),
    /ENABLE_DEBUG_RESET/,
  );
});

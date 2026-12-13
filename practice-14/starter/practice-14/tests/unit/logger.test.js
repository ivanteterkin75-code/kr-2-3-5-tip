import assert from 'node:assert/strict';
import test from 'node:test';
import { createApp } from '../../src/app.js';
import { createLogger } from '../../src/logger.js';
import { createFakeStore } from '../support/fake-store.js';
import { request, startServer } from '../support/http.js';

function fakeOutput() {
  const rows = [];
  return {
    rows,
    write(line) {
      rows.push(line);
    },
  };
}

test('logger пишет одну JSON-запись с обязательными полями', () => {
  const output = fakeOutput();
  const logger = createLogger({
    level: 'info',
    output,
    clock: () => '2026-12-13T12:00:00.000Z',
  });

  logger.info('server_started', { port: 5505 });

  assert.equal(output.rows.length, 1);
  assert.equal(output.rows[0].endsWith('\n'), true);
  assert.deepEqual(JSON.parse(output.rows[0]), {
    timestamp: '2026-12-13T12:00:00.000Z',
    level: 'info',
    event: 'server_started',
    port: 5505,
  });
});

test('logger отбрасывает события ниже настроенного уровня', () => {
  const output = fakeOutput();
  const logger = createLogger({
    level: 'warn',
    output,
    clock: () => '2026-12-13T12:00:00.000Z',
  });

  logger.debug('dbg');
  logger.info('inf');
  logger.warn('wrn');
  logger.error('err');

  assert.equal(output.rows.length, 2);
  assert.equal(JSON.parse(output.rows[0]).level, 'warn');
  assert.equal(JSON.parse(output.rows[1]).level, 'error');
});

test('logger скрывает password, authorization, cookie и connectionString', () => {
  const output = fakeOutput();
  const logger = createLogger({
    level: 'debug',
    output,
    clock: () => '2026-12-13T12:00:00.000Z',
  });

  logger.info('cfg', {
    password: '123',
    Authorization: 'Bearer abc',
    nested: {
      Cookie: 'sid=1',
      connectionString: 'postgresql://user:pass@localhost/db',
      okField: 'ok',
    },
    arr: [{ PASSWORD: '456' }],
  });

  const parsed = JSON.parse(output.rows[0]);
  assert.equal(parsed.password, '[REDACTED]');
  assert.equal(parsed.Authorization, '[REDACTED]');
  assert.equal(parsed.nested.Cookie, '[REDACTED]');
  assert.equal(parsed.nested.connectionString, '[REDACTED]');
  assert.equal(parsed.nested.okField, 'ok');
  assert.equal(parsed.arr[0].PASSWORD, '[REDACTED]');
});

test('requestLogger возвращает X-Request-Id и фиксирует метод, путь, статус и durationMs', async () => {
  const output = fakeOutput();
  const logger = createLogger({
    level: 'info',
    output,
    clock: () => '2026-12-13T12:00:00.000Z',
  });

  const app = createApp({ store: createFakeStore(), logger });
  const srv = await startServer(app);

  try {
    const res = await request(srv.origin, '/api/tasks?q=test');
    assert.equal(res.response.status, 200);
    const reqId = res.response.headers.get('x-request-id');
    assert.ok(reqId);

    assert.equal(output.rows.length, 1);
    const entry = JSON.parse(output.rows[0]);
    assert.equal(entry.event, 'http_request');
    assert.equal(entry.requestId, reqId);
    assert.equal(entry.method, 'GET');
    assert.equal(entry.path, '/api/tasks');
    assert.equal(entry.status, 200);
    assert.equal(typeof entry.durationMs, 'number');
  } finally {
    await srv.close();
  }
});

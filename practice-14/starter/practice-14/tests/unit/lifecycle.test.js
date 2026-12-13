import assert from 'node:assert/strict';
import test from 'node:test';
import { createShutdown } from '../../src/lifecycle.js';

function fakeLogger() {
  const list = [];
  return {
    list,
    info: (event, data) => list.push({ level: 'info', event, ...data }),
    error: (event, data) => list.push({ level: 'error', event, ...data }),
  };
}

test('shutdown прекращает приём запросов, закрывает pool и пишет итоговый лог', async () => {
  const steps = [];
  const logger = fakeLogger();
  const server = {
    close(cb) {
      steps.push('server');
      cb();
    },
  };
  const pool = {
    async end() {
      steps.push('pool');
    },
  };

  const shutdown = createShutdown({ server, pool, logger, timeoutMs: 1000 });
  await shutdown('SIGTERM');

  assert.deepEqual(steps, ['server', 'pool']);
  assert.ok(logger.list.some((item) => item.event === 'shutdown_completed'));
});

test('повторный shutdown возвращает тот же promise и не закрывает ресурсы дважды', async () => {
  let closeCalls = 0;
  let endCalls = 0;
  const server = {
    close(cb) {
      closeCalls += 1;
      setTimeout(cb, 10);
    },
  };
  const pool = {
    async end() {
      endCalls += 1;
    },
  };

  const shutdown = createShutdown({ server, pool, logger: fakeLogger(), timeoutMs: 1000 });
  const p1 = shutdown('SIGINT');
  const p2 = shutdown('SIGTERM');

  assert.equal(p1, p2);
  await Promise.all([p1, p2]);
  assert.equal(closeCalls, 1);
  assert.equal(endCalls, 1);
});

test('shutdown завершается ошибкой после ограниченного таймаута', async () => {
  const logger = fakeLogger();
  const server = { close() {} };
  const pool = { async end() {} };
  const shutdown = createShutdown({ server, pool, logger, timeoutMs: 25 });

  await assert.rejects(() => shutdown('SIGTERM'), /таймаут/i);
  assert.ok(logger.list.some((item) => item.event === 'shutdown_timeout'));
});

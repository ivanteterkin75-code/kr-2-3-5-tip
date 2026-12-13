import assert from 'node:assert/strict';
import test from 'node:test';
import { createApp } from '../../src/app.js';
import { createShutdown } from '../../src/lifecycle.js';
import { createFakeStore } from '../support/fake-store.js';
import { request, startServer } from '../support/http.js';

test('GET /health/live отвечает 200 без обращения к PostgreSQL', async () => {
  const badStore = {
    async ping() {
      throw new Error('БД недоступна');
    },
  };
  const srv = await startServer(createApp({ store: badStore, releaseVersion: '1.0.0' }));
  try {
    const res = await request(srv.origin, '/health/live');
    assert.equal(res.response.status, 200);
    assert.deepEqual(res.body, { status: 'ok' });
  } finally {
    await srv.close();
  }
});

test('GET /health/ready отвечает 200 и сообщает версию при доступной базе', async () => {
  const srv = await startServer(createApp({ store: createFakeStore(), releaseVersion: '1.0.0' }));
  try {
    const res = await request(srv.origin, '/health/ready');
    assert.equal(res.response.status, 200);
    assert.deepEqual(res.body, { status: 'ready', version: '1.0.0' });
  } finally {
    await srv.close();
  }
});

test('GET /health/ready отвечает 503 без внутренних деталей при отказе базы', async () => {
  const store = createFakeStore();
  store.ping = async () => {
    const err = new Error('password failed at 10.0.0.5');
    err.code = '28P01';
    throw err;
  };
  const srv = await startServer(createApp({ store, releaseVersion: '1.0.0' }));
  try {
    const res = await request(srv.origin, '/health/ready');
    assert.equal(res.response.status, 503);
    assert.deepEqual(res.body, { status: 'not_ready', version: '1.0.0' });
    assert.doesNotMatch(JSON.stringify(res.body), /28P01|password|10\.0\.0\.5/i);
  } finally {
    await srv.close();
  }
});

test('вариант 4: GET /health/ready переходит в 503 с начала shutdown до закрытия HTTP-сервера', async () => {
  let shuttingDown = false;
  let finishClose;
  const fakeServer = {
    close(cb) {
      finishClose = cb;
    },
  };
  const fakePool = { async end() {} };

  const srv = await startServer(
    createApp({
      store: createFakeStore(),
      releaseVersion: '1.0.0',
      isShuttingDown: () => shuttingDown,
    }),
  );

  try {
    const before = await request(srv.origin, '/health/ready');
    assert.equal(before.response.status, 200);

    const shutdown = createShutdown({
      server: fakeServer,
      pool: fakePool,
      timeoutMs: 2000,
      onStart: () => {
        shuttingDown = true;
      },
    });

    const pending = shutdown('SIGTERM');

    const readyDuring = await request(srv.origin, '/health/ready');
    assert.equal(readyDuring.response.status, 503);
    assert.deepEqual(readyDuring.body, { status: 'not_ready', version: '1.0.0' });

    const liveDuring = await request(srv.origin, '/health/live');
    assert.equal(liveDuring.response.status, 200);

    finishClose();
    await pending;
  } finally {
    await srv.close();
  }
});

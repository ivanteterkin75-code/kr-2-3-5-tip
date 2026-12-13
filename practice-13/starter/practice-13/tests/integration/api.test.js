import assert from 'node:assert/strict';
import test from 'node:test';
import { createApp } from '../../src/app.js';
import { createFakeStore } from '../support/fake-store.js';
import { request, startServer } from '../support/http.js';

async function withServer(options, fn) {
  const srv = await startServer(createApp(options));
  try {
    await fn(srv.origin);
  } finally {
    await srv.close();
  }
}

function jsonBody(data, method = 'POST') {
  return {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  };
}

test('health подтверждает БД и не раскрывает Express', async () => {
  await withServer({ store: createFakeStore() }, async (origin) => {
    const res = await request(origin, '/api/health');
    assert.equal(res.response.status, 200);
    assert.deepEqual(res.body, { data: { status: 'ok', database: 'connected' } });
    assert.equal(res.response.headers.get('x-powered-by'), null);
    assert.equal(res.response.headers.get('cache-control'), 'no-store');
  });
});

test('GET списка применяет четыре фильтра', async () => {
  await withServer({ store: createFakeStore() }, async (origin) => {
    const res = await request(
      origin,
      '/api/tasks?completed=false&priority=high&categoryId=2&q=%D0%BC%D0%BE%D0%B4%D0%B5%D0%BB%D1%8C',
    );
    assert.equal(res.response.status, 200);
    assert.equal(res.body.data.length, 1);
    assert.equal(res.body.data[0].id, 4);
  });
});

test('GET по id различает неверный, отсутствующий и существующий id', async () => {
  await withServer({ store: createFakeStore() }, async (origin) => {
    assert.equal((await request(origin, '/api/tasks/0')).response.status, 400);
    assert.equal((await request(origin, '/api/tasks/999')).response.status, 404);
    const ok = await request(origin, '/api/tasks/4');
    assert.equal(ok.response.status, 200);
    assert.equal(ok.body.data.id, 4);
  });
});

test('POST → PATCH → DELETE сохраняет контракт', async () => {
  await withServer({ store: createFakeStore() }, async (origin) => {
    const created = await request(
      origin,
      '/api/tasks',
      jsonBody({ title: '  Новая запись  ', priority: 'high', categoryId: 2 }),
    );
    assert.equal(created.response.status, 201);
    assert.equal(created.body.data.title, 'Новая запись');
    assert.equal(created.response.headers.get('location'), `/api/tasks/${created.body.data.id}`);

    const patched = await request(
      origin,
      `/api/tasks/${created.body.data.id}`,
      jsonBody({ completed: true }, 'PATCH'),
    );
    assert.equal(patched.response.status, 200);
    assert.equal(patched.body.data.completed, true);

    const deleted = await request(origin, `/api/tasks/${created.body.data.id}`, {
      method: 'DELETE',
    });
    assert.equal(deleted.response.status, 204);
    assert.equal(deleted.body, null);
  });
});

test('debug reset доступен только при явном включении', async () => {
  await withServer({ store: createFakeStore() }, async (origin) => {
    const off = await request(origin, '/api/debug/reset', { method: 'POST' });
    assert.equal(off.response.status, 404);
  });

  await withServer({ store: createFakeStore(), enableDebugReset: true }, async (origin) => {
    const on = await request(origin, '/api/debug/reset', { method: 'POST' });
    assert.equal(on.response.status, 200);
    assert.deepEqual(on.body, { data: { reset: true, total: 3 } });
  });
});

test('POST отклоняет неверный media type, пустой и сломанный JSON', async () => {
  await withServer({ store: createFakeStore() }, async (origin) => {
    const textRes = await request(origin, '/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: '{"title":"A","priority":"low","categoryId":1}',
    });
    assert.equal(textRes.response.status, 415);

    const emptyRes = await request(origin, '/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '',
    });
    assert.equal(emptyRes.response.status, 400);
    assert.equal(emptyRes.body.error.code, 'INVALID_JSON');

    const badJsonRes = await request(origin, '/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"title":',
    });
    assert.equal(badJsonRes.response.status, 400);
    assert.equal(badJsonRes.body.error.code, 'INVALID_JSON');
  });
});

test('валидация отклоняет неизвестное поле и несуществующую категорию без изменения данных', async () => {
  await withServer({ store: createFakeStore() }, async (origin) => {
    const before = await request(origin, '/api/tasks');
    const bad = await request(
      origin,
      '/api/tasks',
      jsonBody({ title: 'Тест', priority: 'low', categoryId: 500, extra: 1 }),
    );
    assert.equal(bad.response.status, 400);
    assert.equal(bad.body.error.code, 'VALIDATION_ERROR');

    const after = await request(origin, '/api/tasks');
    assert.deepEqual(after.body.data, before.body.data);
  });
});

test('405 содержит Allow, а OPTIONS возвращает CORS-заголовки', async () => {
  await withServer({ store: createFakeStore() }, async (origin) => {
    const res405 = await request(origin, '/api/tasks', { method: 'DELETE' });
    assert.equal(res405.response.status, 405);
    assert.match(res405.response.headers.get('allow') ?? '', /GET/);

    const cors = await request(origin, '/api/tasks', { method: 'OPTIONS' });
    assert.equal(cors.response.status, 204);
    assert.equal(cors.response.headers.get('access-control-allow-origin'), '*');
  });
});

test('SQLSTATE внешнего ключа и соединения переводятся в безопасные ошибки API', async () => {
  const fkStore = createFakeStore();
  fkStore.createTask = async () => {
    const err = new Error('foreign key violation');
    err.code = '23503';
    throw err;
  };
  await withServer({ store: fkStore }, async (origin) => {
    const res = await request(
      origin,
      '/api/tasks',
      jsonBody({ title: 'Задача', priority: 'medium', categoryId: 1 }),
    );
    assert.equal(res.response.status, 400);
    assert.equal(res.body.error.code, 'VALIDATION_ERROR');
  });

  const downStore = createFakeStore();
  downStore.listTasks = async () => {
    const err = new Error('db connection failed');
    err.code = '08006';
    throw err;
  };
  await withServer({ store: downStore }, async (origin) => {
    const res = await request(origin, '/api/tasks');
    assert.equal(res.response.status, 503);
    assert.equal(res.body.error.code, 'DATABASE_UNAVAILABLE');
  });
});

test('гонка удаления между requireTask и PATCH возвращает 404', async () => {
  const store = createFakeStore();
  store.updateTask = async () => null;

  await withServer({ store }, async (origin) => {
    const res = await request(origin, '/api/tasks/4', jsonBody({ completed: true }, 'PATCH'));
    assert.equal(res.response.status, 404);
    assert.equal(res.body.error.code, 'TASK_NOT_FOUND');
  });
});

test('вариант 4: PATCH с completed: false сохраняет сброс статуса', async () => {
  await withServer({ store: createFakeStore() }, async (origin) => {
    const before = await request(origin, '/api/tasks/1');
    assert.equal(before.body.data.completed, true);

    const updated = await request(origin, '/api/tasks/1', jsonBody({ completed: false }, 'PATCH'));
    assert.equal(updated.response.status, 200);
    assert.equal(updated.body.data.completed, false);
    assert.equal(updated.body.data.title, before.body.data.title);
  });
});

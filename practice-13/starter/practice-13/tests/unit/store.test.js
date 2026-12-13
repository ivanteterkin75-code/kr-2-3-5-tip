import assert from 'node:assert/strict';
import test from 'node:test';
import { createPostgresStore } from '../../src/store.js';

function makeRows(rows = [], rowCount = rows.length) {
  return { rows, rowCount };
}

function makePool(answers = []) {
  const calls = [];
  return {
    calls,
    async query(sql, values) {
      calls.push(typeof sql === 'string' ? { text: sql, values } : sql);
      const item = answers.shift();
      if (item instanceof Error) {
        throw item;
      }
      return item ?? makeRows();
    },
  };
}

test('createPostgresStore требует объект с query', () => {
  assert.throws(() => createPostgresStore(), TypeError);
  assert.throws(() => createPostgresStore({}), TypeError);
});

test('ping и список категорий возвращают строки драйвера', async () => {
  const cats = [{ id: 1, name: 'Учёба' }];
  const pool = makePool([makeRows([{ ok: 1 }]), makeRows(cats)]);
  const store = createPostgresStore(pool);

  assert.equal(await store.ping(), true);
  assert.deepEqual(await store.listCategories(), cats);
  assert.match(pool.calls[1].text, /ORDER BY id/i);
});

test('getTask возвращает строку или null и параметризует id', async () => {
  const row = { id: 4, title: 'Тест', completed: false, priority: 'high', categoryId: 2 };
  const pool = makePool([makeRows([row]), makeRows([])]);
  const store = createPostgresStore(pool);

  assert.deepEqual(await store.getTask(4), row);
  assert.equal(await store.getTask(999), null);
  assert.deepEqual(pool.calls[0].values, [4]);
});

test('createTask оставляет completed базе и возвращает RETURNING', async () => {
  const row = { id: 35, title: 'Новая', completed: false, priority: 'low', categoryId: 1 };
  const pool = makePool([makeRows([row])]);
  const store = createPostgresStore(pool);

  const created = await store.createTask({ title: 'Новая', priority: 'low', categoryId: 1 });
  assert.deepEqual(created, row);
  assert.match(pool.calls[0].text, /RETURNING/i);
});

test('updateTask и deleteTask обрабатывают отсутствующую строку', async () => {
  const pool = makePool([makeRows([]), makeRows([], 0), makeRows([], 1)]);
  const store = createPostgresStore(pool);

  assert.equal(await store.updateTask(4, { title: 'Обновлено' }), null);
  assert.equal(await store.deleteTask(4), false);
  assert.equal(await store.deleteTask(7), true);
});

test('reset выполняет COMMIT одним client и освобождает его', async () => {
  const log = [];
  let releaseCount = 0;
  const client = {
    async query(text) {
      log.push(text);
      return makeRows();
    },
    release() {
      releaseCount += 1;
    },
  };
  const pool = { query: async () => makeRows(), connect: async () => client };
  const res = await createPostgresStore(pool).reset();

  assert.deepEqual(res, { reset: true, total: 12 });
  assert.equal(log[0], 'BEGIN');
  assert.equal(log.at(-1), 'COMMIT');
  assert.equal(releaseCount, 1);
});

test('reset при ошибке выполняет ROLLBACK, release и пробрасывает исходную ошибку', async () => {
  const log = [];
  let releaseCount = 0;
  const failErr = new Error('Ошибка вставки');

  const client = {
    async query(text) {
      log.push(text);
      if (/INSERT INTO public\.tasks/i.test(text)) {
        throw failErr;
      }
      return makeRows();
    },
    release() {
      releaseCount += 1;
    },
  };

  const pool = { query: async () => makeRows(), connect: async () => client };
  await assert.rejects(
    () => createPostgresStore(pool).reset(),
    (err) => err === failErr,
  );
  assert.equal(log[0], 'BEGIN');
  assert.equal(log.at(-1), 'ROLLBACK');
  assert.equal(releaseCount, 1);
});

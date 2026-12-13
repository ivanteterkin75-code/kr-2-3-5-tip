import assert from 'node:assert/strict';
import test from 'node:test';
import { ApiError } from '../../src/errors.js';
import { validateTaskInput } from '../../src/task-validation.js';
import { parseFilters, parsePositiveId } from '../../src/validation.js';

const cats = new Set([1, 2, 3]);

test('parsePositiveId принимает диапазон integer PostgreSQL', () => {
  assert.equal(parsePositiveId('1'), 1);
  assert.equal(parsePositiveId('2147483647'), 2147483647);
});

test('parsePositiveId отклоняет неоднозначные и недопустимые значения', () => {
  for (const item of ['0', '-1', '+1', '01', '1.0', ' 1', '2147483648', 'abc']) {
    assert.equal(parsePositiveId(item), null);
  }
});

test('parseFilters разбирает полный набор фильтров', () => {
  const params = new URLSearchParams({
    completed: 'false',
    priority: 'high',
    categoryId: '2',
    q: '  ПРОВЕР  ',
  });
  assert.deepEqual(parseFilters(params), {
    completed: false,
    priority: 'high',
    categoryId: 2,
    q: 'ПРОВЕР',
  });
});

test('parseFilters возвращает нейтральные значения без query', () => {
  assert.deepEqual(parseFilters(new URLSearchParams()), {
    completed: null,
    priority: null,
    categoryId: null,
    q: '',
  });
});

test('parseFilters отклоняет неизвестный и повторённый параметр', () => {
  assert.throws(
    () => parseFilters(new URLSearchParams('page=1')),
    (err) => err instanceof ApiError && err.code === 'INVALID_QUERY',
  );
  assert.throws(
    () => parseFilters(new URLSearchParams('q=a&q=b')),
    (err) => err instanceof ApiError && err.code === 'INVALID_QUERY',
  );
});

test('validateTaskInput нормализует POST без изменения исходного объекта', () => {
  const input = { title: '  Новая задача  ', priority: 'medium', categoryId: 2 };
  const out = validateTaskInput(input, { categoryIds: cats });
  assert.deepEqual(out, { title: 'Новая задача', priority: 'medium', categoryId: 2 });
  assert.equal(input.title, '  Новая задача  ');
});

test('validateTaskInput сохраняет false при частичном обновлении', () => {
  const out = validateTaskInput({ completed: false }, { partial: true, categoryIds: cats });
  assert.deepEqual(out, { completed: false });
});

test('validateTaskInput отклоняет не-объект, массив и null', () => {
  for (const bad of [null, [], 'текст', 10]) {
    assert.throws(
      () => validateTaskInput(bad, { categoryIds: cats }),
      (err) => err instanceof ApiError && err.code === 'VALIDATION_ERROR',
    );
  }
});

test('validateTaskInput сообщает обязательные и неизвестные поля POST', () => {
  assert.throws(
    () => validateTaskInput({ extraField: 1 }, { categoryIds: cats }),
    (err) =>
      err instanceof ApiError &&
      Boolean(err.details.title) &&
      Boolean(err.details.priority) &&
      Boolean(err.details.categoryId) &&
      Boolean(err.details.extraField),
  );
});

test('validateTaskInput отклоняет пустой PATCH и несуществующую категорию', () => {
  assert.throws(
    () => validateTaskInput({}, { partial: true, categoryIds: cats }),
    (err) => err instanceof ApiError && Boolean(err.details.body),
  );
  assert.throws(
    () => validateTaskInput({ categoryId: 999 }, { partial: true, categoryIds: cats }),
    (err) => err instanceof ApiError && Boolean(err.details.categoryId),
  );
});

test('validateTaskInput проверяет границы title, priority и тип completed', () => {
  assert.throws(
    () =>
      validateTaskInput({ title: '   ', priority: 'none', categoryId: 0 }, { categoryIds: cats }),
    (err) =>
      err instanceof ApiError &&
      Boolean(err.details.title) &&
      Boolean(err.details.priority) &&
      Boolean(err.details.categoryId),
  );

  assert.throws(
    () =>
      validateTaskInput(
        { title: 'а'.repeat(101), completed: 'yes' },
        { partial: true, categoryIds: cats },
      ),
    (err) =>
      err instanceof ApiError && Boolean(err.details.title) && Boolean(err.details.completed),
  );

  assert.throws(
    () => validateTaskInput({ title: 123 }, { partial: true, categoryIds: cats }),
    (err) => err instanceof ApiError && Boolean(err.details.title),
  );
});

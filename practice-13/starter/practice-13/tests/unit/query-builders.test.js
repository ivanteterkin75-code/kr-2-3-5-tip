import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildListTasksQuery,
  buildUpdateTaskQuery,
  escapeLikePattern,
} from '../../src/query-builders.js';

const cleanSql = (text) => text.replace(/\s+/g, ' ').trim();
const noFilters = { completed: null, priority: null, categoryId: null, q: '' };

test('escapeLikePattern не изменяет обычный текст', () => {
  assert.equal(escapeLikePattern('простая строка'), 'простая строка');
});

test('SELECT без фильтров не содержит WHERE и имеет порядок', () => {
  const q = buildListTasksQuery(noFilters);
  assert.deepEqual(q.values, []);
  assert.doesNotMatch(q.text, /\bWHERE\b/i);
  assert.match(cleanSql(q.text), /FROM public\.tasks ORDER BY id$/i);
});

test('SELECT нумерует все параметры в фиксированном порядке', () => {
  const q = buildListTasksQuery({
    completed: false,
    priority: 'high',
    categoryId: 2,
    q: 'api',
  });
  assert.deepEqual(q.values, [false, 'high', 2, '%api%']);
  assert.match(cleanSql(q.text), /completed = \$1.*priority = \$2.*category_id = \$3/i);
  assert.match(cleanSql(q.text), /title ILIKE \$4 ESCAPE '\\'/i);
});

test('UPDATE использует фиксированный порядок независимо от JSON', () => {
  const q = buildUpdateTaskQuery(34, {
    categoryId: 3,
    priority: 'low',
    title: 'Готово',
  });
  assert.deepEqual(q.values, ['Готово', 'low', 3, 34]);
  assert.match(
    cleanSql(q.text),
    /SET title = \$1, priority = \$2, category_id = \$3 WHERE id = \$4/i,
  );
});

test('escapeLikePattern экранирует %, _ и обратную косую черту', () => {
  assert.equal(escapeLikePattern('50%_\\a'), '50\\%\\_\\\\a');
});

test('SELECT не помещает пользовательский q в SQL-текст', () => {
  const q = buildListTasksQuery({ ...noFilters, q: "x%' OR 1=1 --" });
  assert.doesNotMatch(q.text, /OR 1=1/i);
  assert.deepEqual(q.values, ["%x\\%' OR 1=1 --%"]);
});

test('UPDATE одного completed сохраняет значение false', () => {
  const q = buildUpdateTaskQuery(1, { completed: false });
  assert.deepEqual(q.values, [false, 1]);
  assert.match(cleanSql(q.text), /SET completed = \$1 WHERE id = \$2/i);
});

test('UPDATE отклоняет пустой и неизвестный набор изменений', () => {
  assert.throws(() => buildUpdateTaskQuery(1, {}), TypeError);
  assert.throws(() => buildUpdateTaskQuery(1, { badField: true }), TypeError);
});

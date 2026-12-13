import { ApiError } from './errors.js';

export function parsePositiveId(raw) {
  if (typeof raw !== 'string' || !/^[1-9]\d*$/.test(raw)) {
    return null;
  }
  const num = Number(raw);
  if (!Number.isSafeInteger(num)) {
    return null;
  }
  return num;
}

export function parseFilters(searchParams) {
  const allowed = new Set(['q', 'completed', 'priority', 'categoryId']);
  const seen = new Set();

  for (const key of searchParams.keys()) {
    if (!allowed.has(key)) {
      throw new ApiError(400, 'INVALID_QUERY', `Неизвестный параметр: ${key}`);
    }
    if (seen.has(key)) {
      throw new ApiError(400, 'INVALID_QUERY', `Повторяющийся параметр: ${key}`);
    }
    seen.add(key);
  }

  let completed = null;
  let priority = null;
  let categoryId = null;
  let q = '';

  if (searchParams.has('completed')) {
    const val = searchParams.get('completed');
    if (val === 'true') {
      completed = true;
    } else if (val === 'false') {
      completed = false;
    } else {
      throw new ApiError(400, 'INVALID_QUERY', 'completed должен быть true или false');
    }
  }

  if (searchParams.has('priority')) {
    const val = searchParams.get('priority');
    if (val === 'low' || val === 'medium' || val === 'high') {
      priority = val;
    } else {
      throw new ApiError(400, 'INVALID_QUERY', 'Некорректный priority');
    }
  }

  if (searchParams.has('categoryId')) {
    const parsed = parsePositiveId(searchParams.get('categoryId'));
    if (parsed === null) {
      throw new ApiError(400, 'INVALID_QUERY', 'Некорректный categoryId');
    }
    categoryId = parsed;
  }

  if (searchParams.has('q')) {
    const text = searchParams.get('q').trim();
    if (text.length > 100) {
      throw new ApiError(400, 'INVALID_QUERY', 'Параметр q не должен быть длиннее 100 символов');
    }
    q = text;
  }

  return { completed, priority, categoryId, q };
}

export function validateTaskDraft(draft) {
  const errors = {};

  if (!draft || typeof draft.title !== 'string') {
    errors.title = 'Название обязательно и должно быть строкой';
  } else {
    const clean = draft.title.trim();
    if (clean.length === 0) {
      errors.title = 'Название не может быть пустым';
    } else if (clean.length > 100) {
      errors.title = 'Название не длиннее 100 символов';
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export const STORAGE_VERSION = 1;

function cloneList(tasks) {
  const copy = [];
  for (const item of tasks) {
    copy.push({
      id: item.id,
      title: item.title,
      completed: item.completed,
      priority: item.priority,
    });
  }
  return copy;
}

export function isValidTaskList(value) {
  if (!Array.isArray(value)) {
    return false;
  }
  const seenIds = new Set();
  for (const item of value) {
    if (!item || typeof item !== 'object') {
      return false;
    }
    if (typeof item.id !== 'number' || !Number.isSafeInteger(item.id) || item.id <= 0) {
      return false;
    }
    if (seenIds.has(item.id)) {
      return false;
    }
    seenIds.add(item.id);

    if (typeof item.title !== 'string') {
      return false;
    }
    const clean = item.title.trim();
    if (clean.length < 1 || item.title.length > 100) {
      return false;
    }
    if (typeof item.completed !== 'boolean') {
      return false;
    }
    if (item.priority !== 'low' && item.priority !== 'medium' && item.priority !== 'high') {
      return false;
    }
  }
  return true;
}

export function loadTasks(storage, key, fallbackTasks) {
  const fallback = cloneList(fallbackTasks);
  try {
    const raw = storage.getItem(key);
    if (raw === null) {
      return { ok: true, source: 'initial', tasks: fallback };
    }
    const data = JSON.parse(raw);
    if (!data || data.version !== STORAGE_VERSION || !isValidTaskList(data.tasks)) {
      return {
        ok: false,
        source: 'fallback',
        tasks: fallback,
        error: 'Неверная структура сохранённых данных',
      };
    }
    return { ok: true, source: 'storage', tasks: cloneList(data.tasks) };
  } catch (err) {
    return {
      ok: false,
      source: 'fallback',
      tasks: fallback,
      error: err.message || 'Ошибка чтения localStorage',
    };
  }
}

export function saveTasks(storage, key, tasks) {
  if (!isValidTaskList(tasks)) {
    return { ok: false, error: 'Некорректный список задач для сохранения' };
  }
  try {
    const data = {
      version: STORAGE_VERSION,
      tasks: cloneList(tasks),
    };
    storage.setItem(key, JSON.stringify(data));
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err.message || 'Ошибка записи в localStorage' };
  }
}

export function removeSavedTasks(storage, key) {
  try {
    storage.removeItem(key);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err.message || 'Ошибка удаления из localStorage' };
  }
}

import { ApiError } from './api-client.js';

export function isValidTask(item) {
  if (!item || typeof item !== 'object') return false;
  if (!Number.isSafeInteger(item.id) || item.id <= 0) return false;
  if (typeof item.title !== 'string') return false;
  const text = item.title.trim();
  if (text.length < 1 || text.length > 100) return false;
  if (typeof item.completed !== 'boolean') return false;
  if (item.priority !== 'low' && item.priority !== 'medium' && item.priority !== 'high') {
    return false;
  }
  if (!Number.isSafeInteger(item.categoryId) || item.categoryId <= 0) return false;
  return true;
}

export function isValidCategory(item) {
  if (!item || typeof item !== 'object') return false;
  if (!Number.isSafeInteger(item.id) || item.id <= 0) return false;
  if (typeof item.name !== 'string' || item.name.trim().length === 0) return false;
  return true;
}

function checkFilters(filters) {
  if (filters === undefined) {
    return {};
  }
  if (!filters || typeof filters !== 'object' || Array.isArray(filters)) {
    throw new TypeError('Фильтры должны быть объектом');
  }

  const clean = {};
  for (const [key, val] of Object.entries(filters)) {
    if (key === 'completed') {
      if (typeof val !== 'boolean') throw new TypeError('completed должен быть boolean');
      clean.completed = val;
    } else if (key === 'priority') {
      if (val !== 'low' && val !== 'medium' && val !== 'high') {
        throw new TypeError('Некорректный priority');
      }
      clean.priority = val;
    } else if (key === 'categoryId') {
      if (!Number.isSafeInteger(val) || val <= 0) {
        throw new TypeError('categoryId должен быть положительным целым числом');
      }
      clean.categoryId = val;
    } else if (key === 'q') {
      if (typeof val !== 'string' || val.trim().length > 100) {
        throw new TypeError('q должен быть строкой до 100 символов');
      }
      clean.q = val.trim();
    } else {
      throw new TypeError(`Неизвестный фильтр: ${key}`);
    }
  }
  return clean;
}

export function createTaskApi(client) {
  if (!client || typeof client.requestJson !== 'function') {
    throw new TypeError('Требуется клиент с requestJson');
  }

  return {
    async getTasks(filters = {}, { signal } = {}) {
      const query = checkFilters(filters);
      const res = await client.requestJson('/tasks', { method: 'GET', query, signal });

      if (!res || !Array.isArray(res.data) || !res.meta || typeof res.meta.total !== 'number') {
        throw new ApiError('invalid-response', 'Неверная структура списка задач');
      }

      const ids = new Set();
      for (const task of res.data) {
        if (!isValidTask(task)) {
          throw new ApiError('invalid-response', 'Неверная структура задачи');
        }
        if (ids.has(task.id)) {
          throw new ApiError('invalid-response', 'Повторяющийся ID задачи');
        }
        ids.add(task.id);
      }

      return { tasks: res.data, meta: res.meta };
    },

    async getTaskById(id, { signal } = {}) {
      if (!Number.isSafeInteger(id) || id <= 0) {
        throw new TypeError('ID должен быть положительным целым числом');
      }
      const res = await client.requestJson(`/tasks/${id}`, { method: 'GET', signal });
      if (!res || !isValidTask(res.data)) {
        throw new ApiError('invalid-response', 'Неверная структура задачи');
      }
      return res.data;
    },

    async getCategories({ signal } = {}) {
      const res = await client.requestJson('/categories', { method: 'GET', signal });
      if (!res || !Array.isArray(res.data)) {
        throw new ApiError('invalid-response', 'Неверная структура категорий');
      }

      const ids = new Set();
      for (const cat of res.data) {
        if (!isValidCategory(cat)) {
          throw new ApiError('invalid-response', 'Неверная структура категории');
        }
        if (ids.has(cat.id)) {
          throw new ApiError('invalid-response', 'Повторяющийся ID категории');
        }
        ids.add(cat.id);
      }
      return res.data;
    },

    async createTask(draft, { signal } = {}) {
      if (!draft || typeof draft !== 'object') {
        throw new TypeError('Черновик должен быть объектом');
      }
      const res = await client.requestJson('/tasks', { method: 'POST', body: draft, signal });
      if (!res || !isValidTask(res.data)) {
        throw new ApiError('invalid-response', 'Неверная структура созданной задачи');
      }
      return res.data;
    },

    async updateTask(id, changes, { signal } = {}) {
      if (!Number.isSafeInteger(id) || id <= 0) {
        throw new TypeError('ID должен быть положительным целым числом');
      }
      if (!changes || typeof changes !== 'object') {
        throw new TypeError('Изменения должны быть объектом');
      }
      const res = await client.requestJson(`/tasks/${id}`, {
        method: 'PATCH',
        body: changes,
        signal,
      });
      if (!res || !isValidTask(res.data)) {
        throw new ApiError('invalid-response', 'Неверная структура обновлённой задачи');
      }
      return res.data;
    },

    async setTaskCompleted(id, completed, { signal } = {}) {
      return this.updateTask(id, { completed }, { signal });
    },

    async deleteTask(id, { signal } = {}) {
      if (!Number.isSafeInteger(id) || id <= 0) {
        throw new TypeError('ID должен быть положительным целым числом');
      }
      const res = await client.requestJson(`/tasks/${id}`, { method: 'DELETE', signal });
      if (res !== null) {
        throw new ApiError('invalid-response', 'При удалении ожидался пустой ответ');
      }
      return null;
    },

    async resetDemoData({ signal } = {}) {
      const res = await client.requestJson('/debug/reset', { method: 'POST', signal });
      return (res && res.data) || res;
    },

    async loadInitialData(filters = {}, { signal } = {}) {
      const [tasksRes, categories] = await Promise.all([
        this.getTasks(filters, { signal }),
        this.getCategories({ signal }),
      ]);
      return {
        tasks: tasksRes.tasks,
        categories: categories,
        meta: tasksRes.meta,
      };
    },
  };
}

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
    async getTasks(filters = {}) {
      const query = checkFilters(filters);
      const res = await client.requestJson('/tasks', { query });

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

      if (res.data.length !== res.meta.total) {
        throw new ApiError('invalid-response', 'Длина массива не равна meta.total');
      }

      return { tasks: res.data, meta: res.meta };
    },

    async getTaskById(id) {
      if (!Number.isSafeInteger(id) || id <= 0) {
        throw new TypeError('ID должен быть положительным целым числом');
      }
      const res = await client.requestJson(`/tasks/${id}`);
      if (!res || !isValidTask(res.data)) {
        throw new ApiError('invalid-response', 'Неверная структура задачи');
      }
      return res.data;
    },

    async getCategories() {
      const res = await client.requestJson('/categories');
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

    async loadInitialData(filters = {}) {
      const [tasksRes, categories] = await Promise.all([
        this.getTasks(filters),
        this.getCategories(),
      ]);
      return {
        tasks: tasksRes.tasks,
        categories: categories,
        meta: tasksRes.meta,
      };
    },
  };
}

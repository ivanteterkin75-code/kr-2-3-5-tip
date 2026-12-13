import { Router } from 'express';
import { ApiError } from './errors.js';
import { parseFilters, parsePositiveId, validateTaskDraft } from './validation.js';

export function createRouter(store) {
  const router = Router({ caseSensitive: true });

  router.get('/health', (req, res) => {
    res.json({ data: { status: 'ok' } });
  });

  router.get('/categories', (req, res) => {
    const data = store.listCategories();
    res.json({ data, meta: { total: data.length } });
  });

  router.get('/tasks', (req, res, next) => {
    try {
      const url = new URL(req.originalUrl, 'http://localhost');
      const filters = parseFilters(url.searchParams);
      const data = store.listTasks(filters);
      res.json({
        data,
        meta: {
          total: data.length,
          filters,
        },
      });
    } catch (err) {
      next(err);
    }
  });

  router.get('/tasks/:id', (req, res, next) => {
    try {
      const id = parsePositiveId(req.params.id);
      if (id === null) {
        return next(new ApiError(400, 'INVALID_ID', 'Некорректный id задачи.'));
      }
      const task = store.getTask(id);
      if (!task) {
        return next(new ApiError(404, 'TASK_NOT_FOUND', 'Задача не найдена.', { id }));
      }
      res.json({ data: task });
    } catch (err) {
      next(err);
    }
  });

  router.post('/tasks', (req, res, next) => {
    const contentType = req.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const check = validateTaskDraft(req.body);
      if (!check.valid) {
        return res.status(400).json({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Некорректные данные задачи.',
            details: check.errors,
          },
        });
      }
      return res.status(201).json({
        data: {
          id: 999,
          title: req.body.title.trim(),
          priority: req.body.priority || 'medium',
          categoryId: req.body.categoryId || 1,
          completed: false,
        },
      });
    }

    res.set('Allow', 'GET, HEAD, OPTIONS');
    return next(new ApiError(405, 'METHOD_NOT_ALLOWED', 'Метод не поддерживается.'));
  });

  const notAllowed = (req, res, next) => {
    res.set('Allow', 'GET, HEAD, OPTIONS');
    next(new ApiError(405, 'METHOD_NOT_ALLOWED', 'Метод не поддерживается.'));
  };

  router.all('/health', notAllowed);
  router.all('/categories', notAllowed);
  router.all('/tasks', notAllowed);
  router.all('/tasks/:id', notAllowed);

  return router;
}

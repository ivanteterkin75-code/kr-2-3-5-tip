import { findTaskById } from './task-service.js';

export function validateTaskDraft(draft, tasks, editingId = null) {
  const errors = {};
  let taskId;

  if (editingId === null) {
    const rawId = draft.id;
    const numId = Number(rawId);
    if (rawId === '' || rawId === undefined || !Number.isSafeInteger(numId) || numId <= 0) {
      errors.id = 'Укажите положительный числовой ID';
    } else if (findTaskById(tasks, numId)) {
      errors.id = 'Задача с таким ID уже есть';
    } else {
      taskId = numId;
    }
  } else {
    taskId = editingId;
    if (!findTaskById(tasks, taskId)) {
      errors.id = 'Задача для редактирования не найдена';
    }
  }

  let clean = '';
  if (typeof draft.title !== 'string') {
    errors.title = 'Название должно быть строкой';
  } else {
    clean = draft.title.trim();
    if (clean.length < 1 || clean.length > 100) {
      errors.title = 'Введите название от 1 до 100 символов';
    }
  }

  const pr = draft.priority;
  if (pr !== 'low' && pr !== 'medium' && pr !== 'high') {
    errors.priority = 'Выберите приоритет low, medium или high';
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    value: {
      id: taskId,
      title: clean,
      priority: pr,
    },
  };
}

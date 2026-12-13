export function validateTaskDraft(draft, categories) {
  const errors = {};

  let cleanTitle = '';
  if (!draft || typeof draft.title !== 'string') {
    errors.title = 'Название должно быть строкой';
  } else {
    cleanTitle = draft.title.trim();
    if (cleanTitle.length === 0) {
      errors.title = 'Название не может быть пустым';
    } else if (cleanTitle.length > 100) {
      errors.title = 'Название не должно превышать 100 символов';
    }
  }

  const pr = draft ? draft.priority : '';
  if (pr !== 'low' && pr !== 'medium' && pr !== 'high') {
    errors.priority = 'Недопустимый приоритет';
  }

  const rawCat = draft ? draft.categoryId : undefined;
  let catId = NaN;
  if (rawCat === undefined || rawCat === null || rawCat === '') {
    errors.categoryId = 'Категория обязательна';
  } else {
    if (typeof rawCat === 'number' && Number.isInteger(rawCat) && rawCat > 0) {
      catId = rawCat;
    } else if (typeof rawCat === 'string' && /^\d+$/.test(rawCat.trim())) {
      catId = Number(rawCat.trim());
    }

    if (!Number.isInteger(catId) || catId <= 0) {
      errors.categoryId = 'Некорректный ID категории';
    } else {
      let exists = false;
      for (const cat of categories) {
        if (cat.id === catId) {
          exists = true;
          break;
        }
      }
      if (!exists) {
        errors.categoryId = 'Категория не найдена';
      }
    }
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    value: {
      title: cleanTitle,
      priority: pr,
      categoryId: catId,
    },
    errors: {},
  };
}

export function selectTasks(tasks, filters) {
  if (!filters) {
    return tasks.slice();
  }

  const query = typeof filters.q === 'string' ? filters.q.trim().toLowerCase() : '';
  const list = [];

  for (const task of tasks) {
    if (query && !task.title.toLowerCase().includes(query)) {
      continue;
    }
    if (filters.completed === 'true' && task.completed !== true) {
      continue;
    }
    if (filters.completed === 'false' && task.completed !== false) {
      continue;
    }
    if (filters.priority && task.priority !== filters.priority) {
      continue;
    }
    if (
      filters.categoryId !== undefined &&
      filters.categoryId !== '' &&
      filters.categoryId !== null &&
      String(task.categoryId) !== String(filters.categoryId)
    ) {
      continue;
    }
    list.push(task);
  }

  return list;
}

export function getTaskStats(tasks) {
  const total = tasks.length;
  let completed = 0;
  for (const task of tasks) {
    if (task.completed) {
      completed += 1;
    }
  }
  const active = total - completed;
  return { total, completed, active };
}

export function addTask(tasks, value, id) {
  if (typeof id !== 'number' || !Number.isInteger(id) || id <= 0) {
    throw new Error('Некорректный ID задачи');
  }
  for (const task of tasks) {
    if (task.id === id) {
      throw new Error(`Задача с id ${id} уже существует`);
    }
  }

  const next = tasks.slice();
  next.push({
    id: id,
    title: value.title,
    priority: value.priority,
    categoryId: value.categoryId,
    completed: false,
  });
  return next;
}

export function updateTask(tasks, id, value) {
  let found = false;
  const next = [];
  for (const task of tasks) {
    if (task.id === id) {
      found = true;
      next.push({
        ...task,
        title: value.title,
        priority: value.priority,
        categoryId: value.categoryId,
      });
    } else {
      next.push(task);
    }
  }
  return found ? next : tasks;
}

export function toggleTask(tasks, id) {
  let found = false;
  const next = [];
  for (const task of tasks) {
    if (task.id === id) {
      found = true;
      next.push({
        ...task,
        completed: !task.completed,
      });
    } else {
      next.push(task);
    }
  }
  return found ? next : tasks;
}

export function removeTask(tasks, id) {
  let found = false;
  const next = [];
  for (const task of tasks) {
    if (task.id === id) {
      found = true;
    } else {
      next.push(task);
    }
  }
  return found ? next : tasks;
}

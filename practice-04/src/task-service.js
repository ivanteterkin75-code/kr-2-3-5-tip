function isGoodId(id) {
  return typeof id === 'number' && Number.isSafeInteger(id) && id > 0;
}

function isGoodPriority(priority) {
  return priority === 'low' || priority === 'medium' || priority === 'high';
}

function cleanTitle(title) {
  if (typeof title !== 'string') {
    return null;
  }
  const text = title.trim();
  if (text.length < 1 || text.length > 100) {
    return null;
  }
  return text;
}

export function createTask(id, title, priority = 'medium') {
  if (!isGoodId(id)) {
    return { ok: false, error: 'Некорректный ID задачи' };
  }
  const text = cleanTitle(title);
  if (text === null) {
    return { ok: false, error: 'Название должно быть от 1 до 100 символов' };
  }
  if (!isGoodPriority(priority)) {
    return { ok: false, error: 'Некорректный приоритет задачи' };
  }

  return {
    ok: true,
    task: {
      id: id,
      title: text,
      completed: false,
      priority: priority,
    },
  };
}

export function findTaskById(tasks, id) {
  for (const item of tasks) {
    if (item.id === id) {
      return item;
    }
  }
  return undefined;
}

export function getPendingTasks(tasks) {
  const result = [];
  for (const item of tasks) {
    if (!item.completed) {
      result.push(item);
    }
  }
  return result;
}

export function getTaskTitles(tasks) {
  const titles = [];
  for (const item of tasks) {
    titles.push(item.title);
  }
  return titles;
}

export function getTaskStats(tasks) {
  const total = tasks.length;
  let completed = 0;
  for (const item of tasks) {
    if (item.completed) {
      completed += 1;
    }
  }
  const pending = total - completed;
  const progress = total > 0 ? (completed / total) * 100 : 0;

  return { total, completed, pending, progress };
}

export function addTask(tasks, id, title, priority = 'medium') {
  if (findTaskById(tasks, id)) {
    return { ok: false, error: 'Задача с таким ID уже существует' };
  }
  const created = createTask(id, title, priority);
  if (!created.ok) {
    return created;
  }
  const list = tasks.slice();
  list.push(created.task);
  return { ok: true, tasks: list };
}

export function setTaskCompleted(tasks, id, completed) {
  if (typeof completed !== 'boolean') {
    return { ok: false, error: 'Статус должен быть boolean' };
  }
  const found = findTaskById(tasks, id);
  if (!found) {
    return { ok: false, error: 'Задача не найдена' };
  }

  const list = [];
  for (const item of tasks) {
    if (item.id === id) {
      list.push({ id: item.id, title: item.title, completed: completed, priority: item.priority });
    } else {
      list.push(item);
    }
  }
  return { ok: true, tasks: list };
}

export function updateTask(tasks, id, title, priority) {
  if (!isGoodId(id)) {
    return { ok: false, error: 'Некорректный ID задачи' };
  }
  const text = cleanTitle(title);
  if (text === null) {
    return { ok: false, error: 'Название должно быть от 1 до 100 символов' };
  }
  if (!isGoodPriority(priority)) {
    return { ok: false, error: 'Некорректный приоритет' };
  }
  const found = findTaskById(tasks, id);
  if (!found) {
    return { ok: false, error: 'Задача не найдена' };
  }

  const list = [];
  for (const item of tasks) {
    if (item.id === id) {
      list.push({ id: item.id, title: text, completed: item.completed, priority: priority });
    } else {
      list.push(item);
    }
  }
  return { ok: true, tasks: list };
}

export function renameTask(tasks, id, title) {
  const text = cleanTitle(title);
  if (text === null) {
    return { ok: false, error: 'Название должно быть от 1 до 100 символов' };
  }
  const found = findTaskById(tasks, id);
  if (!found) {
    return { ok: false, error: 'Задача не найдена' };
  }

  const list = [];
  for (const item of tasks) {
    if (item.id === id) {
      list.push({ id: item.id, title: text, completed: item.completed, priority: item.priority });
    } else {
      list.push(item);
    }
  }
  return { ok: true, tasks: list };
}

export function removeTask(tasks, id) {
  const found = findTaskById(tasks, id);
  if (!found) {
    return { ok: false, error: 'Задача не найдена' };
  }

  const list = [];
  for (const item of tasks) {
    if (item.id !== id) {
      list.push(item);
    }
  }
  return { ok: true, tasks: list };
}

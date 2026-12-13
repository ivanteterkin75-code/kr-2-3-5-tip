export function selectTasks(tasks, filters) {
  if (!filters) {
    return tasks.slice();
  }

  const query = filters.q ? filters.q.toLowerCase() : '';
  const list = [];

  for (const task of tasks) {
    if (filters.completed !== null && filters.completed !== undefined && task.completed !== filters.completed) {
      continue;
    }
    if (filters.priority !== null && filters.priority !== undefined && task.priority !== filters.priority) {
      continue;
    }
    if (filters.categoryId !== null && filters.categoryId !== undefined && task.categoryId !== filters.categoryId) {
      continue;
    }
    if (query && !task.title.toLowerCase().includes(query)) {
      continue;
    }
    list.push(task);
  }

  return list;
}

export function findTask(tasks, id) {
  for (const task of tasks) {
    if (task.id === id) {
      return task;
    }
  }
  return null;
}

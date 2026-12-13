function makeBtn(action, text) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.dataset.action = action;

  const label = document.createElement('span');
  label.className = 'action-label';
  label.textContent = text;

  btn.append(label);
  return btn;
}

export function createTaskElement(task, category) {
  const li = document.createElement('li');
  li.className = 'task-card';
  li.dataset.taskId = String(task.id);
  if (task.completed) {
    li.classList.add('completed', 'is-completed');
  }

  const titleEl = document.createElement('span');
  titleEl.className = 'task-title';
  titleEl.textContent = task.title;

  const meta = document.createElement('div');
  meta.className = 'task-meta';

  const priorityEl = document.createElement('span');
  priorityEl.className = `badge priority-${task.priority}`;
  const labels = { low: 'Низкий', medium: 'Средний', high: 'Высокий' };
  priorityEl.textContent = labels[task.priority] || task.priority;

  const catEl = document.createElement('span');
  catEl.className = 'badge category-badge task-category';
  if (category && typeof category === 'object') {
    catEl.textContent = category.name || '';
  } else {
    catEl.textContent = String(category || '');
  }

  meta.append(priorityEl, catEl);

  const actions = document.createElement('div');
  actions.className = 'task-actions';
  actions.append(
    makeBtn('toggle', task.completed ? 'В работу' : 'Выполнить'),
    makeBtn('edit', 'Изменить'),
    makeBtn('delete', 'Удалить'),
  );

  li.append(titleEl, meta, actions);
  return li;
}

export function renderTaskList(container, tasks, categories) {
  const catMap = new Map();
  for (const cat of categories || []) {
    catMap.set(cat.id, cat);
  }

  const items = [];
  for (const task of tasks || []) {
    const category = catMap.get(task.categoryId) || '';
    items.push(createTaskElement(task, category));
  }
  container.replaceChildren(...items);
}

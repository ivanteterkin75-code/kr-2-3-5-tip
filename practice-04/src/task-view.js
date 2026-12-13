import { getTaskStats } from './task-service.js';

function createActionButton(action, labelText, pressed) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.dataset.action = action;
  if (pressed !== undefined) {
    btn.setAttribute('aria-pressed', pressed ? 'true' : 'false');
  }
  const span = document.createElement('span');
  span.className = 'action-label';
  span.textContent = labelText;
  btn.append(span);
  return btn;
}

export function createTaskElement(task) {
  const li = document.createElement('li');
  li.className = task.completed ? 'task-card is-completed' : 'task-card';
  li.dataset.taskId = String(task.id);

  const titleEl = document.createElement('h3');
  titleEl.className = 'task-title';
  titleEl.textContent = task.title;

  const statusEl = document.createElement('span');
  statusEl.className = 'task-status';
  statusEl.textContent = task.completed ? 'Выполнена' : 'В работе';

  const priorityEl = document.createElement('span');
  priorityEl.className = 'task-priority';
  const labels = { low: 'Низкий', medium: 'Средний', high: 'Высокий' };
  priorityEl.textContent = labels[task.priority] || 'Средний';

  const actions = document.createElement('div');
  actions.className = 'task-actions';
  actions.append(
    createActionButton('toggle', 'Выполнена', task.completed),
    createActionButton('edit', 'Изменить'),
    createActionButton('delete', 'Удалить'),
  );

  li.append(titleEl, statusEl, priorityEl, actions);
  return li;
}

export function renderTaskList(listElement, tasks) {
  const items = [];
  for (const task of tasks) {
    items.push(createTaskElement(task));
  }
  listElement.replaceChildren(...items);
}

export function renderSummary(summaryElement, tasks, visibleCount) {
  const stats = getTaskStats(tasks);
  const map = {
    total: String(stats.total),
    completed: String(stats.completed),
    pending: String(stats.pending),
    progress: stats.progress.toFixed(1) + '%',
    visible: String(visibleCount),
  };

  for (const [name, value] of Object.entries(map)) {
    const el = summaryElement.querySelector(`[data-stat="${name}"]`);
    if (el) {
      el.textContent = value;
    }
  }
}

export function renderEmptyState(messageElement, total, visibleCount) {
  if (!messageElement) {
    return;
  }
  if (total === 0) {
    messageElement.textContent = 'Список задач пуст.';
    messageElement.hidden = false;
  } else if (visibleCount === 0) {
    messageElement.textContent = 'Нет задач по выбранному фильтру.';
    messageElement.hidden = false;
  } else {
    messageElement.textContent = '';
    messageElement.hidden = true;
  }
}

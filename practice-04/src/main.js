import { demoTasks, variantTasks } from './data.js';
import { validateTaskDraft } from './form-validation.js';
import { getVisibleTasks } from './task-selectors.js';
import { addTask, findTaskById, removeTask, setTaskCompleted, updateTask } from './task-service.js';
import { loadTasks, removeSavedTasks, saveTasks } from './task-storage.js';
import { renderEmptyState, renderSummary, renderTaskList } from './task-view.js';

const params = new URLSearchParams(window.location.search);
const isVariant = params.get('dataset') === 'variant';
const isCheckMode = params.get('mode') === 'check';

const baseTasks = isVariant ? variantTasks : demoTasks;
const datasetName = isVariant ? 'variant' : 'demo';
const storageKey = isCheckMode
  ? `tip-js-practice-04:checks:${datasetName}`
  : `tip-js-practice-04:${datasetName}`;

const loaded = loadTasks(localStorage, storageKey, baseTasks);
let currentTasks = loaded.tasks;
let currentFilter = 'all';
let editingId = null;

const listEl = document.querySelector('#task-list');
const summaryEl = document.querySelector('#task-summary');
const emptyEl = document.querySelector('#empty-message');
const filtersEl = document.querySelector('#task-filters');
const formEl = document.querySelector('#task-form');
const statusEl = document.querySelector('#storage-status');
const resetBtn = document.querySelector('#reset-data');
const cancelBtn = document.querySelector('#cancel-edit');

function showStorageStatus() {
  if (!statusEl) {
    return;
  }
  statusEl.className = 'storage-status';
  if (!loaded.ok) {
    statusEl.classList.add('is-warning');
    statusEl.textContent = `Ошибка хранилища: ${loaded.error}. Загружен исходный набор.`;
  } else if (loaded.source === 'storage') {
    statusEl.textContent = 'Задачи восстановлены из localStorage.';
  } else {
    statusEl.textContent = 'Используется исходный набор задач.';
  }
}

function clearErrors() {
  for (const field of ['id', 'title', 'priority']) {
    const input = document.querySelector(`#task-${field}`);
    const err = document.querySelector(`#task-${field}-error`);
    if (input) {
      input.removeAttribute('aria-invalid');
    }
    if (err) {
      err.textContent = '';
    }
  }
}

function setFormMode(id) {
  const idInput = document.querySelector('#task-id');
  const titleInput = document.querySelector('#task-title');
  const priorityInput = document.querySelector('#task-priority');
  const submitBtn = document.querySelector('#form-submit');

  clearErrors();

  if (id === null) {
    editingId = null;
    if (formEl) {
      formEl.reset();
    }
    if (idInput) {
      idInput.disabled = false;
    }
    if (submitBtn) {
      submitBtn.textContent = 'Добавить задачу';
    }
    if (cancelBtn) {
      cancelBtn.hidden = true;
    }
    return;
  }

  const task = findTaskById(currentTasks, id);
  if (!task) {
    return;
  }

  editingId = id;
  if (idInput) {
    idInput.value = String(task.id);
    idInput.disabled = true;
  }
  if (titleInput) {
    titleInput.value = task.title;
  }
  if (priorityInput) {
    priorityInput.value = task.priority;
  }
  if (submitBtn) {
    submitBtn.textContent = 'Сохранить изменения';
  }
  if (cancelBtn) {
    cancelBtn.hidden = false;
  }
}

function focusBack(id, action) {
  if (listEl) {
    const btn = listEl.querySelector(`li[data-task-id="${id}"] button[data-action="${action}"]`);
    if (btn) {
      btn.focus();
      return;
    }
  }
  if (filtersEl) {
    const active = filtersEl.querySelector('button.is-active');
    if (active) {
      active.focus();
    }
  }
}

export function renderApp() {
  const visible = getVisibleTasks(currentTasks, currentFilter);

  if (listEl) {
    renderTaskList(listEl, visible);
  }
  if (summaryEl) {
    renderSummary(summaryEl, currentTasks, visible.length);
  }
  if (emptyEl) {
    renderEmptyState(emptyEl, currentTasks.length, visible.length);
  }

  if (filtersEl) {
    const buttons = filtersEl.querySelectorAll('button[data-filter]');
    for (const btn of buttons) {
      const active = btn.dataset.filter === currentFilter;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    }
  }

  showStorageStatus();
}

export function handleTaskListClick(event) {
  if (!(event.target instanceof Element)) {
    return;
  }
  const btn = event.target.closest('button[data-action]');
  if (!btn || !listEl || !listEl.contains(btn)) {
    return;
  }
  const card = btn.closest('li[data-task-id]');
  if (!card) {
    return;
  }

  const id = Number(card.dataset.taskId);
  if (!Number.isSafeInteger(id) || id <= 0) {
    return;
  }

  const action = btn.dataset.action;
  if (action === 'toggle') {
    const task = findTaskById(currentTasks, id);
    if (!task) {
      return;
    }
    const res = setTaskCompleted(currentTasks, id, !task.completed);
    if (res.ok) {
      currentTasks = res.tasks;
      saveTasks(localStorage, storageKey, currentTasks);
      renderApp();
      focusBack(id, 'toggle');
    }
  } else if (action === 'delete') {
    const res = removeTask(currentTasks, id);
    if (res.ok) {
      currentTasks = res.tasks;
      if (editingId === id) {
        setFormMode(null);
      }
      saveTasks(localStorage, storageKey, currentTasks);
      renderApp();
      focusBack(id, 'delete');
    }
  } else if (action === 'edit') {
    setFormMode(id);
  }
}

export function handleFilterClick(event) {
  if (!(event.target instanceof Element)) {
    return;
  }
  const btn = event.target.closest('button[data-filter]');
  if (!btn || !filtersEl || !filtersEl.contains(btn)) {
    return;
  }
  const value = btn.dataset.filter;
  if (value === 'all' || value === 'pending' || value === 'completed') {
    currentFilter = value;
    renderApp();
  }
}

if (formEl) {
  formEl.addEventListener('submit', (event) => {
    event.preventDefault();
    clearErrors();

    const data = new FormData(formEl);
    const draft = {
      id: editingId !== null ? editingId : data.get('id'),
      title: data.get('title'),
      priority: data.get('priority'),
    };

    const check = validateTaskDraft(draft, currentTasks, editingId);
    if (!check.ok) {
      for (const [field, text] of Object.entries(check.errors)) {
        const input = document.querySelector(`#task-${field}`);
        const err = document.querySelector(`#task-${field}-error`);
        if (input) {
          input.setAttribute('aria-invalid', 'true');
        }
        if (err) {
          err.textContent = text;
        }
      }
      return;
    }

    const res =
      editingId === null
        ? addTask(currentTasks, check.value.id, check.value.title, check.value.priority)
        : updateTask(currentTasks, editingId, check.value.title, check.value.priority);

    if (res.ok) {
      currentTasks = res.tasks;
      saveTasks(localStorage, storageKey, currentTasks);
      setFormMode(null);
      renderApp();
    }
  });
}

if (cancelBtn) {
  cancelBtn.addEventListener('click', () => {
    setFormMode(null);
  });
}

if (resetBtn) {
  resetBtn.addEventListener('click', () => {
    removeSavedTasks(localStorage, storageKey);
    currentTasks = [];
    for (const item of baseTasks) {
      currentTasks.push({
        id: item.id,
        title: item.title,
        completed: item.completed,
        priority: item.priority,
      });
    }
    loaded.ok = true;
    loaded.source = 'initial';
    setFormMode(null);
    renderApp();
  });
}

if (listEl) {
  listEl.addEventListener('click', handleTaskListClick);
}
if (filtersEl) {
  filtersEl.addEventListener('click', handleFilterClick);
}

renderApp();

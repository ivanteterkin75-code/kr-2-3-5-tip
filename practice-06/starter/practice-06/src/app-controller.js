import { validateTaskDraft } from './form-validation.js';

export function messageForError(err) {
  if (!err) {
    return 'Не удалось выполнить операцию вовремя.';
  }
  if (typeof err === 'string') {
    if (err.includes('secret')) {
      return 'Не удалось выполнить операцию.';
    }
    return err;
  }

  const msg = String(err.message || '');
  const code = String(err.code || '');
  const kind = String(err.kind || (err.options && err.options.kind) || (err.cause && err.cause.kind) || '');
  const status = Number(err.status || (err.options && err.options.status) || 0);
  const text = `${msg} ${code} ${kind}`.toLowerCase();

  if (text.includes('secret')) {
    return 'Не удалось выполнить операцию.';
  }
  if (kind === 'network' || text.includes('network') || text.includes('fetch failed') || text.includes('offline')) {
    return 'Сервер недоступен. Проверьте настройки соединения с сетью.';
  }
  if (status === 503 || text.includes('недоступен') || text.includes('503')) {
    return 'Сервис временно недоступен.';
  }
  if (kind === 'timeout' || text.includes('timeout')) {
    return 'Не удалось выполнить операцию вовремя.';
  }

  const out = err.message || err.code;
  if (!out || String(out) === '[object Object]') {
    return 'Не удалось выполнить операцию вовремя.';
  }
  return String(out);
}

export function createAppController({ api, view } = {}) {
  if (!api || typeof api.getTasks !== 'function') {
    throw new TypeError('Требуется объект api');
  }
  if (!view) {
    throw new TypeError('Требуется объект view');
  }

  let tasks = [];
  let categories = [];
  let filters = { priority: 'medium' };
  let editingId = null;
  let activeController = null;
  let requestSeq = 0;
  let loadedOnce = false;

  function setStatus(kind, message = '') {
    if (typeof view.setListState === 'function') {
      view.setListState(kind, message);
    }
  }

  async function loadTasks(activeFilters = filters) {
    requestSeq += 1;
    const seq = requestSeq;

    if (activeController) {
      activeController.abort();
    }
    activeController = new AbortController();
    const signal = activeController.signal;

    setStatus('loading');

    try {
      let data;
      if (typeof api.loadInitialData === 'function' && !loadedOnce) {
        data = await api.loadInitialData(activeFilters, { signal });
      } else {
        const tasksRes = await api.getTasks(activeFilters, { signal });
        const cats = categories.length > 0 ? categories : await api.getCategories({ signal });
        const list = tasksRes.tasks || tasksRes.data || [];
        data = {
          tasks: list,
          categories: cats,
          meta: tasksRes.meta || { total: list.length },
        };
      }

      if (seq !== requestSeq) {
        return;
      }

      tasks = data.tasks || [];
      if (data.categories) {
        categories = data.categories;
        if (typeof view.updateCategories === 'function') view.updateCategories(categories);
        if (typeof view.setCategories === 'function') view.setCategories(categories);
      }

      const meta = data.meta || { total: tasks.length };
      if (typeof view.setFilters === 'function') {
        view.setFilters(activeFilters);
      }

      loadedOnce = true;

      if (tasks.length === 0) {
        setStatus('empty');
        if (typeof view.setTasks === 'function') view.setTasks([], categories);
        if (typeof view.setTotal === 'function') view.setTotal(0);
      } else {
        setStatus('ready');
        if (typeof view.setTasks === 'function') view.setTasks(tasks, categories);
        if (typeof view.setTotal === 'function') view.setTotal(meta.total);
      }
    } catch (err) {
      const kind = String((err && (err.kind || (err.options && err.options.kind) || (err.cause && err.cause.kind))) || '');
      const text = String((err && (err.code || err.message)) || '');
      if (kind === 'aborted' || (err && err.name === 'AbortError') || text.includes('cancel') || text.includes('abort')) {
        return;
      }
      if (seq !== requestSeq) {
        return;
      }
      setStatus('error', messageForError(err));
    }
  }

  async function runMutation(action, successText) {
    if (typeof view.setMutationPending === 'function') {
      view.setMutationPending(true);
    }
    try {
      const res = await action();
      if (typeof view.notify === 'function') {
        view.notify(successText, 'success');
      }
      await loadTasks(filters);
      return res ?? null;
    } catch (err) {
      if (typeof view.notify === 'function') {
        view.notify(messageForError(err), 'error');
      }
      return null;
    } finally {
      if (typeof view.setMutationPending === 'function') {
        view.setMutationPending(false);
      }
    }
  }

  function clearEditForm() {
    if (typeof view.endEdit === 'function') view.endEdit();
    if (typeof view.setFormTask === 'function') view.setFormTask(null);
    if (typeof view.resetForm === 'function') view.resetForm();
  }

  return {
    async start(initialFilters = { priority: 'medium' }) {
      filters = initialFilters;
      categories = [];
      loadedOnce = false;
      return loadTasks(filters);
    },

    async applyFilters(nextFilters) {
      filters = { ...nextFilters };
      return loadTasks(filters);
    },

    async refresh() {
      return loadTasks(filters);
    },

    async submit(draft) {
      const check =
        typeof view.validateDraft === 'function'
          ? view.validateDraft(draft, categories)
          : validateTaskDraft(draft, categories);

      if (!check.valid) {
        if (typeof view.showFormErrors === 'function') {
          view.showFormErrors(check.errors);
        }
        return null;
      }

      if (typeof view.setMutationPending === 'function') {
        view.setMutationPending(true);
      }

      try {
        let res;
        if (editingId === null) {
          res = await api.createTask(check.value);
          if (typeof view.notify === 'function') {
            view.notify('Задача добавлена', 'success');
          }
        } else {
          res = await api.updateTask(editingId, check.value);
          if (typeof view.notify === 'function') {
            view.notify('Задача обновлена', 'success');
          }
          editingId = null;
        }
        clearEditForm();
        await loadTasks(filters);
        return res ?? null;
      } catch (err) {
        if (typeof view.notify === 'function') {
          view.notify(messageForError(err), 'error');
        }
        return null;
      } finally {
        if (typeof view.setMutationPending === 'function') {
          view.setMutationPending(false);
        }
      }
    },

    beginEdit(id) {
      let found = null;
      for (const task of tasks) {
        if (task.id === id) {
          found = task;
          break;
        }
      }
      if (found) {
        editingId = id;
        if (typeof view.startEdit === 'function') {
          view.startEdit(found);
        } else if (typeof view.setFormTask === 'function') {
          view.setFormTask(found);
        }
      }
      return null;
    },

    cancelEdit() {
      editingId = null;
      clearEditForm();
      return null;
    },

    async toggleTask(id) {
      let found = null;
      for (const task of tasks) {
        if (task.id === id) {
          found = task;
          break;
        }
      }
      if (!found) {
        return null;
      }
      return runMutation(() => api.setTaskCompleted(id, !found.completed), 'Статус обновлён');
    },

    async deleteTask(id) {
      return runMutation(() => api.deleteTask(id), 'Задача удалена');
    },

    async resetData() {
      return runMutation(() => api.resetDemoData(), 'Демо-данные сброшены');
    },

    destroy() {
      if (activeController) {
        activeController.abort();
      }
      return null;
    },
  };
}

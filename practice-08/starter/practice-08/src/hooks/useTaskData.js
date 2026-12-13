import { useCallback, useEffect, useRef, useState } from 'react';

export function useTaskData({ api, filters }) {
  const [snapshot, setSnapshot] = useState({ tasks: [], categories: [], meta: { total: 0 } });
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState(null);
  const [mutationError, setMutationError] = useState(null);
  const [pending, setPending] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);

  const mountedRef = useRef(false);
  const busyRef = useRef(false);
  const mutationAbortRef = useRef(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (mutationAbortRef.current) {
        mutationAbortRef.current.abort();
      }
    };
  }, []);

  useEffect(() => {
    setStatus('loading');
    setError(null);

    const controller = new AbortController();
    let isCurrent = true;

    api
      .loadInitialData(filters, { signal: controller.signal })
      .then((data) => {
        if (!isCurrent) return;
        setSnapshot(data);
        setStatus('ready');
        setError(null);
      })
      .catch((err) => {
        if (!isCurrent) return;
        if ((err && err.kind === 'aborted') || controller.signal.aborted) return;
        setStatus('error');
        setError(err);
      });

    return () => {
      isCurrent = false;
      controller.abort();
    };
  }, [api, filters, reloadTick]);

  const refresh = useCallback(() => {
    setReloadTick((n) => n + 1);
  }, []);

  async function runMutation(action) {
    if (!mountedRef.current || busyRef.current) {
      return false;
    }

    busyRef.current = true;
    const controller = new AbortController();
    mutationAbortRef.current = controller;
    setPending(true);
    setMutationError(null);

    try {
      await action(controller.signal);
      if (!mountedRef.current || controller.signal.aborted) {
        return false;
      }
      setReloadTick((n) => n + 1);
      return true;
    } catch (err) {
      if (!mountedRef.current || controller.signal.aborted) {
        return false;
      }
      setMutationError(err);
      return false;
    } finally {
      busyRef.current = false;
      if (mutationAbortRef.current === controller) {
        mutationAbortRef.current = null;
      }
      if (mountedRef.current) {
        setPending(false);
      }
    }
  }

  function saveTask(id, value) {
    return runMutation((signal) => {
      if (id === null || id === undefined) {
        return api.createTask(value, { signal });
      }
      return api.updateTask(id, value, { signal });
    });
  }

  function toggleTask(task) {
    return runMutation((signal) => api.setTaskCompleted(task.id, !task.completed, { signal }));
  }

  function deleteTask(id) {
    return runMutation((signal) => api.deleteTask(id, { signal }));
  }

  function resetData() {
    return runMutation((signal) => api.resetDemoData({ signal }));
  }

  const isLoading = status === 'loading';
  const tasks = snapshot.tasks;
  console.log(isLoading, tasks.length);

  return {
    snapshot,
    status,
    error,
    mutationError,
    pending,
    isLoading,
    tasks,
    refresh,
    saveTask,
    toggleTask,
    deleteTask,
    resetData,
  };
}

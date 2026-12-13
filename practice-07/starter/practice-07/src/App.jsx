import { useState } from 'react';
import { categories, tasks as initialTasks } from './data.js';
import {
  addTask,
  getTaskStats,
  removeTask,
  selectTasks,
  toggleTask,
  updateTask,
} from './domain/task-service.js';
import { createInitialFilters } from './variant.js';
import TaskFilters from './components/TaskFilters.jsx';
import TaskForm from './components/TaskForm.jsx';
import TaskList from './components/TaskList.jsx';
import TaskStats from './components/TaskStats.jsx';

export default function App() {
  const [tasks, setTasks] = useState(() => initialTasks.map((item) => ({ ...item })));
  const [filters, setFilters] = useState(createInitialFilters);
  const [editingId, setEditingId] = useState(null);

  const visibleTasks = selectTasks(tasks, filters);
  const stats = getTaskStats(tasks);

  let editingTask = null;
  for (const item of tasks) {
    if (item.id === editingId) {
      editingTask = item;
      break;
    }
  }

  function handleToggle(id) {
    setTasks((prev) => toggleTask(prev, id));
  }

  function handleDelete(id) {
    if (window.confirm('Удалить задачу?')) {
      setTasks((prev) => removeTask(prev, id));
      if (editingId === id) {
        setEditingId(null);
      }
    }
  }

  function handleSave(value) {
    if (editingId !== null) {
      setTasks((prev) => updateTask(prev, editingId, value));
      setEditingId(null);
      return true;
    }

    let maxId = 0;
    for (const item of tasks) {
      if (item.id > maxId) {
        maxId = item.id;
      }
    }
    setTasks((prev) => addTask(prev, value, maxId + 1));
    return true;
  }

  return (
    <main>
      <h1>Задачи на React</h1>
      <p>ПР7: хранение списка в состоянии React.</p>
      <p role="status">
        Задач в наборе: {tasks.length}, категорий: {categories.length}.
      </p>

      <TaskStats stats={stats} />
      <TaskFilters filters={filters} categories={categories} onChange={setFilters} />
      <TaskForm
        key={editingId ?? 'new'}
        categories={categories}
        initialTask={editingTask}
        onSave={handleSave}
        onCancel={() => setEditingId(null)}
      />
      <TaskList
        tasks={visibleTasks}
        categories={categories}
        onToggle={handleToggle}
        onEdit={(id) => setEditingId(id)}
        onDelete={handleDelete}
      />
    </main>
  );
}

import { useState } from 'react';
import { validateTaskDraft } from '../domain/task-service.js';

export default function TaskForm({ categories, initialTask = null, onSave, onCancel }) {
  const firstCat = categories[0] ? String(categories[0].id) : '';
  const [title, setTitle] = useState(initialTask ? initialTask.title : '');
  const [priority, setPriority] = useState(initialTask ? initialTask.priority : 'medium');
  const [categoryId, setCategoryId] = useState(initialTask ? String(initialTask.categoryId) : firstCat);
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState('');

  const isEditing = Boolean(initialTask);

  function handleSubmit(event) {
    event.preventDefault();
    const check = validateTaskDraft({ title, priority, categoryId }, categories);
    if (!check.valid) {
      setErrors(check.errors);
      setNotice('');
      return;
    }

    setErrors({});
    const ok = onSave(check.value);
    if (ok) {
      if (!isEditing) {
        setTitle('');
        setPriority('medium');
        setCategoryId(firstCat);
      }
      setNotice(isEditing ? 'Задача обновлена' : 'Задача добавлена');
    } else {
      setNotice('Не удалось сохранить задачу');
    }
  }

  return (
    <section aria-label="Форма задачи">
      <h2>{isEditing ? `Редактирование #${initialTask.id}` : 'Новая задача'}</h2>
      {notice && <p role="status">{notice}</p>}

      <form onSubmit={handleSubmit} noValidate>
        <div>
          <label htmlFor="task-title">Название задачи:</label>
          <input
            id="task-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Введите название..."
            style={{ width: '100%' }}
          />
          {errors.title && (
            <span className="error" role="alert">
              {errors.title}
            </span>
          )}
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '12px',
          }}
        >
          <div>
            <label htmlFor="task-priority">Приоритет:</label>
            <select
              id="task-priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              style={{ width: '100%' }}
            >
              <option value="low">Низкий</option>
              <option value="medium">Средний</option>
              <option value="high">Высокий</option>
            </select>
            {errors.priority && (
              <span className="error" role="alert">
                {errors.priority}
              </span>
            )}
          </div>

          <div>
            <label htmlFor="task-category">Категория:</label>
            <select
              id="task-category"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              style={{ width: '100%' }}
            >
              {categories.map((cat) => (
                <option key={cat.id} value={String(cat.id)}>
                  {cat.name}
                </option>
              ))}
            </select>
            {errors.categoryId && (
              <span className="error" role="alert">
                {errors.categoryId}
              </span>
            )}
          </div>
        </div>

        <div style={{ marginTop: '14px' }}>
          <button type="submit">{isEditing ? 'Сохранить' : 'Добавить'}</button>
          {isEditing && (
            <button type="button" onClick={onCancel}>
              Отмена
            </button>
          )}
        </div>
      </form>
    </section>
  );
}

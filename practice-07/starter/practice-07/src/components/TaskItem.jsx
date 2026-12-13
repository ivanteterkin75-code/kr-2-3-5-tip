export default function TaskItem({ task, categoryName, onToggle, onEdit, onDelete }) {
  const labels = { low: 'Низкий', medium: 'Средний', high: 'Высокий' };

  return (
    <li style={{ padding: '12px 0', borderBottom: '1px solid #cbd5e1' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          flexWrap: 'wrap',
          gap: '8px',
        }}
      >
        <div>
          <h3 style={{ margin: '0 0 6px 0', textDecoration: task.completed ? 'line-through' : 'none' }}>
            {task.title}
          </h3>
          <div style={{ fontSize: '0.9em', color: '#64748b' }}>
            <span>Категория: {categoryName}</span> |{' '}
            <span>Приоритет: {labels[task.priority] || task.priority}</span> |{' '}
            <span>Статус: <strong>{task.completed ? 'Выполнена' : 'В работе'}</strong></span>
          </div>
        </div>
        <div className="actions">
          <button type="button" onClick={() => onToggle(task.id)}>
            {task.completed ? 'В работу' : 'Завершить'}
          </button>
          <button type="button" onClick={() => onEdit(task.id)}>
            Изменить
          </button>
          <button type="button" onClick={() => onDelete(task.id)}>
            Удалить
          </button>
        </div>
      </div>
    </li>
  );
}

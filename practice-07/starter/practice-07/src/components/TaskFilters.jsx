export default function TaskFilters({ filters, categories, onChange }) {
  function setStatus(status) {
    onChange({ ...filters, completed: status });
  }

  function resetAll() {
    onChange({ q: '', completed: '', priority: '', categoryId: '' });
  }

  function btnStyle(isActive) {
    return {
      backgroundColor: isActive ? '#2563eb' : '#e2e8f0',
      color: isActive ? '#ffffff' : '#1e293b',
      fontWeight: isActive ? 'bold' : 'normal',
      borderRadius: '6px',
      border: '1px solid #94a3b8',
    };
  }

  return (
    <section aria-label="Фильтры">
      <h2>Фильтры</h2>

      <div style={{ marginBottom: '12px' }}>
        <span>Статус:</span>
        <div className="actions" style={{ marginTop: '8px' }}>
          <button
            type="button"
            className={filters.completed === '' ? 'btn-active' : ''}
            style={btnStyle(filters.completed === '')}
            onClick={() => setStatus('')}
          >
            Все
          </button>
          <button
            type="button"
            className={filters.completed === 'false' ? 'btn-active' : ''}
            style={btnStyle(filters.completed === 'false')}
            onClick={() => setStatus('false')}
          >
            В работе
          </button>
          <button
            type="button"
            className={filters.completed === 'true' ? 'btn-active' : ''}
            style={btnStyle(filters.completed === 'true')}
            onClick={() => setStatus('true')}
          >
            Завершенные
          </button>
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '12px',
        }}
      >
        <label htmlFor="filter-q">
          Поиск:
          <input
            id="filter-q"
            type="text"
            value={filters.q}
            onChange={(e) => onChange({ ...filters, q: e.target.value })}
            placeholder="Поиск по названию..."
            style={{ width: '100%', marginTop: '4px' }}
          />
        </label>

        <label htmlFor="filter-priority">
          Приоритет:
          <select
            id="filter-priority"
            value={filters.priority}
            onChange={(e) => onChange({ ...filters, priority: e.target.value })}
            style={{ width: '100%', marginTop: '4px' }}
          >
            <option value="">Все приоритеты</option>
            <option value="low">Низкий</option>
            <option value="medium">Средний</option>
            <option value="high">Высокий</option>
          </select>
        </label>

        <label htmlFor="filter-category">
          Категория:
          <select
            id="filter-category"
            value={filters.categoryId}
            onChange={(e) => onChange({ ...filters, categoryId: e.target.value })}
            style={{ width: '100%', marginTop: '4px' }}
          >
            <option value="">Все категории</option>
            {categories.map((cat) => (
              <option key={cat.id} value={String(cat.id)}>
                {cat.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div style={{ marginTop: '14px' }}>
        <button type="button" onClick={resetAll}>
          Сбросить фильтры
        </button>
      </div>
    </section>
  );
}

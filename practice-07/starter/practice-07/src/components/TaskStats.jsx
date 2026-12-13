export default function TaskStats({ stats }) {
  return (
    <section aria-label="Статистика">
      <h2>Статистика</h2>
      <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
        <span>
          Всего: <strong>{stats.total}</strong>
        </span>
        <span>
          Выполнено: <strong>{stats.completed}</strong>
        </span>
        <span>
          В работе: <strong>{stats.active}</strong>
        </span>
      </div>
    </section>
  );
}

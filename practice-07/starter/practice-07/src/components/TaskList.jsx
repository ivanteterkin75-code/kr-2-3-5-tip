import TaskItem from './TaskItem.jsx';

export default function TaskList({ tasks, categories, onToggle, onEdit, onDelete }) {
  function findCategoryName(categoryId) {
    for (const cat of categories) {
      if (cat.id === categoryId) {
        return cat.name;
      }
    }
    return 'Без категории';
  }

  return (
    <section aria-label="Список задач">
      <h2>Задачи</h2>
      {tasks.length === 0 ? (
        <p role="status">Список задач пуст</p>
      ) : (
        <>
          <p>Показано задач: {tasks.length}</p>
          <ul style={{ listStyle: 'none', padding: 0 }}>
            {tasks.map((task) => (
              <TaskItem
                key={task.id}
                task={task}
                categoryName={findCategoryName(task.categoryId)}
                onToggle={onToggle}
                onEdit={onEdit}
                onDelete={onDelete}
              />
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

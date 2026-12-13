export function getVisibleTasks(tasks, filter = 'all') {
  const result = [];
  for (const item of tasks) {
    if (filter === 'pending' && !item.completed) {
      result.push(item);
    } else if (filter === 'completed' && item.completed) {
      result.push(item);
    } else if (filter !== 'pending' && filter !== 'completed') {
      result.push(item);
    }
  }
  return result;
}

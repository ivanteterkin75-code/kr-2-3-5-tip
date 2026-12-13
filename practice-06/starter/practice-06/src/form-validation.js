export function validateTaskDraft(draft, categories = []) {
  if (!draft || typeof draft !== 'object') {
    return {
      valid: false,
      value: null,
      errors: { form: 'Неверный формат данных формы' },
    };
  }

  const errors = {};
  let cleanTitle = '';

  if (typeof draft.title !== 'string') {
    errors.title = 'Название должно быть строкой';
  } else {
    cleanTitle = draft.title.trim();
    if (cleanTitle.length < 1 || cleanTitle.length > 100) {
      errors.title = 'Название должно быть от 1 до 100 символов';
    }
  }

  const pr = draft.priority;
  if (pr !== 'low' && pr !== 'medium' && pr !== 'high') {
    errors.priority = 'Выберите приоритет low, medium или high';
  }

  const catId = Number(draft.categoryId);
  let catFound = false;
  for (const cat of categories) {
    if (cat.id === catId) {
      catFound = true;
      break;
    }
  }
  if (!Number.isSafeInteger(catId) || catId <= 0 || !catFound) {
    errors.categoryId = 'Выберите категорию из списка';
  }

  const valid = Object.keys(errors).length === 0;
  return {
    valid: valid,
    value: valid ? { title: cleanTitle, priority: pr, categoryId: catId } : null,
    errors: errors,
  };
}

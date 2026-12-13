import { createApiClient } from './api-client.js';
import { createTaskApi } from './task-api.js';
import { variantFilters, variantNumber } from './variant.js';

const baseUrl = process.env.API_URL || 'http://127.0.0.1:5505/api';

async function main() {
  console.log(`Клиент ПР5 (вариант ${variantNumber}), URL: ${baseUrl}`);

  const client = createApiClient({ baseUrl });
  const api = createTaskApi(client);

  try {
    const health = await client.requestJson('/health');
    console.log('Статус сервера:', health);

    console.log('Фильтры варианта:', variantFilters);
    const data = await api.loadInitialData(variantFilters);
    const ids = [];
    for (const task of data.tasks) {
      ids.push(task.id);
    }

    console.log(`Загружено задач: ${data.tasks.length}, ID: ${JSON.stringify(ids)}`);
    console.log(`Категорий: ${data.categories.length}`);

    try {
      await api.getTaskById(999);
    } catch (err) {
      console.log(`Ошибка по ID 999: kind=${err.kind}, status=${err.status}, ${err.message}`);
    }
  } catch (err) {
    console.error('Сбой клиента:', err.message);
  }
}

main();

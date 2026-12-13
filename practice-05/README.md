# Отчёт по практической работе № 5

- **Дисциплина:** Технологии индустриального программирования
- **Студент:** Тетёркин Иван Сергеевич
- **Группа:** ЭФБО-12-25
- **Вариант:** 4

## Цель работы

Написать простой модульный HTTP-клиент (`src/api-client.js`) и доменную обёртку над API задач (`src/task-api.js`) с проверкой параметров, контролем таймаутов и отмены запросов.

## Выполненные задачи

- В `src/api-client.js` реализованы класс `ApiError`, функция `buildUrl` и клиент `createApiClient` (заголовок `Accept: application/json`, обработка `204`, таймаут через `AbortSignal.timeout`, отмена через `AbortSignal.any`, разделение ошибок `http`, `network`, `timeout`, `aborted`, `invalid-response`).
- В `src/task-api.js` добавлены проверки схем `isValidTask` и `isValidCategory`, а также методы `getTasks`, `getTaskById`, `getCategories` и `loadInitialData` (`Promise.all`).
- В `src/variant.js` и `src/main.js` настроен запуск сценария варианта 4 с фильтром `{ priority: 'medium' }`.

## Результаты проверок

- `check:api`: **18 пройдено, 0 ошибок**
- `check:client`: **26 пройдено, 0 ошибок**
- `check:integration`: **13 пройдено, 0 ошибок**
- Итого: **57 из 57 проверок пройдены успешно**.

## Вывод

Закреплены навыки работы с `fetch`, `async/await`, `Promise.all`, отменой запросов и проверкой JSON-ответов сервера.

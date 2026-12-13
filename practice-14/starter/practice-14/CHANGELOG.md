# История изменений

## 1.0.0

### Добавлено

- Проверка переменных запуска (`API_HOST`, `NODE_ENV`, `LOG_LEVEL`, `RELEASE_VERSION`) и запрет `ENABLE_DEBUG_RESET=true` при `NODE_ENV=production`.
- Отдельные эндпоинты состояния: `GET /health/live` (без запроса к БД) и `GET /health/ready` (с проверкой `store.ping()` и выводом версии).
- Структурированное JSON-логирование с уровнями `debug`, `info`, `warn`, `error`, скрытием `password`, `authorization`, `cookie`, `connectionString` и заголовком `X-Request-Id`.
- Идемпотентный `shutdown` с таймаутом `10000 мс` по сигналам `SIGINT` и `SIGTERM`.
- Доработка по варианту 4: перевод `GET /health/ready` в статус `503 not_ready` сразу с момента старта `shutdown`, до закрытия HTTP-сервера.
- Полный комплект релизных проверок (56 локальных тестов + 1 DB-тест) и документация (`README.md`, `docs/OPERATIONS.md`, `docs/DEMO.md`).

### Изменено

- Модуль запуска `src/server.js` переведён на чтение `config.host`/`config.port`, JSON-логи и аккуратное завершение работы без вывода секретов.
- Заголовок `Access-Control-Expose-Headers` дополнен `X-Request-Id`.

### Исправлено

- В `tools/smoke.mjs` убран лишний query-параметр `?limit=1` при запросе `/api/tasks`.
- В `requestLogger` путь берётся из `req.originalUrl` без query string, чтобы сохранялся полный путь `/api/tasks`.

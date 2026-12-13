# Эксплуатационная памятка

## Запуск

Локальный запуск (Node.js 24 + PostgreSQL):

```bash
cp .env.example .env
npm ci
npm run db:prepare
npm start
```

Запуск через Docker Compose:

```bash
docker compose up --build -d
docker compose ps
```

## Проверка состояния

- Liveness: `curl -i http://127.0.0.1:5505/health/live` → `200 {"status":"ok"}`.
- Readiness: `curl -i http://127.0.0.1:5505/health/ready` → `200 {"status":"ready","version":"1.0.0"}` (или `503 {"status":"not_ready","version":"1.0.0"}` при отказе БД или shutdown).
- Smoke: `npm run smoke`.

## Остановка

- Локально: `SIGINT` (`Ctrl+C`) или `SIGTERM`. Сервер переводит `/health/ready` в `503`, закрывает приём новых запросов, закрывает пул БД и завершается за таймаут до `10000 мс`.
- Compose: `docker compose down` (данные тома `postgres_data` сохраняются; не используйте `-v` при обычной остановке, чтобы не потерять данные БД).

## Резервирование и восстановление

Сохранение копии учебной базы:

```bash
pg_dump -h 127.0.0.1 -U tip_app -d tip_tasks -F p -f backup.sql
```

Восстановление (перезаписывает таблицы выбранной учебной базы):

```bash
psql -h 127.0.0.1 -U tip_app -d tip_tasks -f backup.sql
```

## Диагностика

| Симптом                                       | Проверка                                                           | Действие                                                |
| --------------------------------------------- | ------------------------------------------------------------------ | ------------------------------------------------------- |
| Ошибка старта в `production`                  | Проверить `NODE_ENV`, `ENABLE_DEBUG_RESET`, `API_HOST`, `API_PORT` | Выставить `ENABLE_DEBUG_RESET=false` и исправить конфиг |
| `/health/live` `200`, а `/health/ready` `503` | Проверить работу PostgreSQL и не начат ли shutdown                 | Запустить или перезапустить службу/контейнер БД         |
| Ошибка на запросе клиента                     | Посмотреть заголовок `X-Request-Id` и найти строку в JSON-логе     | Определить путь, статус и исправить запрос/причину сбоя |
| Ошибка `EADDRINUSE` при старте                | Проверить занятость порта `5505`                                   | Закрыть второй процесс или поменять `API_PORT`          |

## Известные ограничения

- Нет регистрации, авторизации, HTTPS и rate limiting.
- В списке задач поддерживаются только фильтры `completed`, `priority`, `categoryId` и `q`.

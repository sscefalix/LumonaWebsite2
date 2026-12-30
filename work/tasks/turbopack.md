# Turbopack в dev-режиме

## Сделано
- В `package.json` скрипт `dev` переключён с `next dev --webpack` на `next dev` (Turbopack по умолчанию в Next 16).
- Dev-сервер перезапущен на `http://127.0.0.1:3000` с Turbopack, `.env` подхвачен.

## Проверено
- `/`, `/wiki`, `/staff`, `/shop`, `/login` — 200; `/account` без сессии — 307 на `/login`.
- API под Turbopack: `/api/wiki`, `/api/wiki/kak-vstupit`, `/api/leaderboard`, `/api/server/online`, `/api/editor/session` — 200.
- Серверные модули работают: `node:sqlite`, фоновый трекер/RPC онлайна, instrumentation.
- Ошибок компиляции Turbopack в логе нет; повторные запросы после прогрева — десятки-сотни мс.

## Осталось
- Скрипт `build` пока оставлен на `--webpack`; при необходимости протестировать и перевести production-сборку на Turbopack отдельно.
- Оценить скорость переходов по вкладкам в браузере после прогрева dev-кэша.

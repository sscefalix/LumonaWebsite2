# Аудит данных сайта и публикация изменений

**Сделано.**
- Проверены клиентские обращения к API и серверные источники данных после правок от 30.12.2026.
- Клиент использует `/api/me/activity`, `/api/me/bank` (и операции банка), `/api/me/wardrobe`, `/api/me/punishments`, `/api/me/description`, `/api/me/verify`, `/api/leaderboard`, `/api/server/online`, `/api/shop/*`. Авторизация — Discord OAuth `/api/auth/discord/*` и `/api/auth/logout`.
- Статьи вики, состав персонала и публичные профили читаются серверными компонентами напрямую через сервисы (`content`, `profile`), а не через клиентский fetch.
- `LumonaPass` и `Quests` хранят прогресс только в `localStorage` (`lumona.progress.v1.<player>`); квесты статичны, часть отмечается вручную.
- Игровая статистика на сервере ограничена минутами, днями и серией (`player_activity`, 11 целей). Килов, смертей, сломанных блоков, пройденной дистанции и реального игрового времени в API/БД нет.

**Проверено.**
- `npm.cmd run typecheck` — без ошибок.
- Dev-сервер отвечает 200 на страницы и API (`/`, `/wiki`, `/staff`, `/shop`, `/login`, `/players/sscefalixx`, `/api/wiki`, `/api/staff`, `/api/leaderboard`, `/api/server/online`).

**Осталось.**
- Для kills/deaths/blocks/playtime нужен источник на стороне Minecraft-сервера/плагина и расширение контрактов `ActivitySummary`, `Leaderboard`, `PublicPlayer`.
- Прогресс Pass/квестов перенести на сервер (таблицы + API), если он должен быть общим между устройствами.

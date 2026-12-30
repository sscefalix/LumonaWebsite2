# Что вынести в отдельный RPC-плагин статистики

**Найдено.**
- Онлайн сейчас размазан по ядрам: `LumonaEngine` (`lumonaengine:request/online`, Paper: count/max/ники) и `LumonaEngineVelocity` (`velocity:request/online`, прокси: count + игроки со скинами). Контракты и каналы разные, Paper-эндпоинт в текущем сайте не используется.
- Время игры, дни и серия считаются на сайте (`server/modules/activity/activity.service.ts`, в старом сайте — `backend/app/routers/server/activity.py`) опросом онлайна Velocity раз в 15 с и UPSERT в SQLite `player_activity`. Точность зависит от работы сайта, данные только по привязанным Discord-игрокам.
- Лидерборд считается в SQLite сайта (`ActivityService.leaderboard` / FastAPI `leaderboard`) только по минутам, дням и серии.
- Киллов, смертей, блоков, мобов, дистанции и достижений нет ни в API, ни в плагинах.
- Черновик ТЗ старого сайта `C:\Lumora\LumonaWebsite\docs\LUMONA_SITE_BRIDGE_SPEC.md` уже описывает Paper-сборщик `LumonaSiteBridge` (сессии, счётчики, PostgreSQL, `request/stats/sync|player`), но не включает онлайн со скинами, лидерборд и прокси-шлюз.

**Предложение.**
- Новый плагин статистики (рабочее имя `LumonaStats`) из двух модулей: Paper-сборщик на каждый backend (сессии/счётчики событий → PostgreSQL) + Velocity-шлюз (онлайн со скинами, чтение статистики и лидербордов из общей PostgreSQL/Redis, единые RPC-эндпоинты для сайта и бота).
- RPC: `request/online`, `request/stats/player`, `request/stats/leaderboard` (метрика + limit/offset), опционально `request/stats/sync` и события `events/session/join|leave`.
- Лидерборд в плагине: PostgreSQL — источник истины, Redis ZSET-кэш по метрикам; плагин не знает про Discord-привязки.
- Из ядер убрать/выключить встроенные online-эндпоинты, из сайта — 15-секундный опрос и расчёт активности/лидерборда; сайт остаётся владельцем Discord-привязок и отображения.

**Границы.** Банк, гардероб, магазин, вики, состав, верификация, наказания и прогресс Pass/квестов в плагин статистики не переносить.

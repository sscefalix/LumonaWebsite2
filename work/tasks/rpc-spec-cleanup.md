# ТЗ RPC-плагина и чистка неиспользуемого кода

**Сделано.**
- Подготовлено полное ТЗ `docs/LUMONA_STATS_RPC_SPEC.md` для отдельного плагина `LumonaStats`: Paper-сборщик счётчиков, Velocity-шлюз онлайна/сессий/RPC, схема PostgreSQL `lumonastats_*`, контракты `request/online`, `request/stats/player`, `request/stats/leaderboard`, опционально `request/stats/sync` и события, конфиги, команды, права, тесты, приёмка, интеграция с сайтом и ботом.
- Удалены неиспользуемые маршруты `/api/auth/session` и `/api/auth/logout` вместе с `getAuthSession`, `postAuthLogout`, `AuthService.sessionInfo` и `AuthSessionDto`.
- Удалены неиспользуемые методы и экспорты: `ActivityService.activityFor`, `OnlineService.{stopTracker, resetCache, close}`, `VerifyService.close`, `UserRepository.findDiscordIdByPlayerName`, `ShopService.resetCaches`, `ShopCache.reset`, `getShopCallbackConfigured`, `LumonaRpcClient.close`, `Database.{close, parseJsonColumn}`, `getDatabaseForPath`, `initializeSchema`, `resetSingleton`, `methodNotAllowed`, фабрики ошибок в `http/errors.ts`, неиспользуемые функции `validation.ts` (оставлен `isRecord`), `LoginAttemptLimiter.reset`; в `app/lib` удалены `calendarDayMoscow`, `daysSince`, тип `WikiArticle`; в `TiltedCard` удалён неиспользуемый `TiltedCardLayer`.

**Проверено.**
- `npm.cmd run typecheck` — без ошибок.
- Dev-сервер: `/`, `/wiki`, `/staff`, `/shop` — 200; `/api/wiki`, `/api/staff`, `/api/leaderboard`, `/api/server/online` — 200; удалённые `/api/auth/session` и `/api/auth/logout` — 404; `/account` без сессии — 307 на `/login`.

**Осталось.**
- Реализовать плагин по ТЗ в отдельном репозитории.
- После внедрения плагина перевести сайт на RPC и удалить активные ныне опрос онлайна/расчёт активности и лидерборда.

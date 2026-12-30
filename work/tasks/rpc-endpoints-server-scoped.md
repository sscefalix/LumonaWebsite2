# Серверные RPC-эндпоинты без pluginname

**Сделано.**
- `LumonaEngine` (Paper): RPC-эндпоинты `serve`/`serveAsync`/`request` переведены на серверные каналы `<servername>:<endpoint>` без namespace плагина; ключи, события и команды (`key`/`publish`/`subscribe`) остались с namespace модуля. Добавлены `StorageManager.redisServerPrefix()`, `StorageManager.endpointChannel()`, `RedisStorage.serverChannel()`, публичные `publishAbsolute`/`subscribeAbsolute`; тесты и документация обновлены.
- `LumonaModeration`: RPC эндпоинта наказаний теперь на серверном канале `<servername>:request/punishments`; обновлены документация и лог.
- `LumonaStatsVelocity`: RPC-эндпоинты переведены на `serveAbsoluteAsync` с каналами `<servername>:request/stats/online`, `<servername>:request/stats/player`, `<servername>:request/stats/leaderboard`, `<servername>:request/stats/sync`; события сессий — на `<servername>:events/session/join|leave`. Добавлен `ChannelUtil` и тесты.
- Сайт: `StatsService` и `ModerationService` работают без namespace плагина; онлайн запрашивается через `request/stats/online`.

**Проверено.**
- `LumonaEngine`: `mvn clean install` — успешно (тесты зелёные).
- `LumonaModeration`: `mvn clean verify` — успешно.
- `LumonaStats`: `mvn clean verify` — успешно.
- `web2`: `npm.cmd run typecheck` и `npm.cmd run build` — успешно.

**Осталось.**
- Пересобрать/установить jar-файлы плагинов на серверы.

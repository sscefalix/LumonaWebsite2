# Интеграция сайта с LumonaStats и LumonaStatsVelocity

**Сделано.**
- Добавлен `server/modules/stats/stats.service.ts`: RPC-клиент без namespace плагина (серверные каналы `<servername>:request/stats/...`), servername из `LUMONA_STATS_SERVERNAME` (по умолчанию `velocity`), запросы `request/stats/online`, `request/stats/player`, `request/stats/leaderboard`, кэш и single-flight, понятная ошибка 503 при недоступности плагина.
- `ActivityService` переписан на RPC: цели/достижения считаются из `PlayerStats`, время/дни/серия и новые счётчики (киллы, смерти, блоки, дистанция, достижения) приходят с сервера; лидерборд запрашивает метрики `playtime`, `active_days`, `streak` и фильтрует по привязанным Discord-игрокам.
- Удалены старый опрос онлайна (`server/modules/online/online.service.ts`), фоновый трекер в `bootstrap.ts` и расчёт активности в SQLite; таблица `player_activity` убрана из схемы.
- Обновлены `/api/server/online`, `/api/leaderboard`, `/api/me/activity`, `/api/players/[player]` и публичный профиль: новые поля статистики, асинхронная загрузка, деградация профиля при недоступном плагине.
- UI: в «Статистике» кабинета добавлены игровые счётчики; публичный профиль показывает статистику, серии, киллы, блоки, дистанцию и достижения.
- В `.env.example` добавлен `LUMONA_STATS_SERVERNAME=velocity`.

**Проверено.**
- `npm.cmd run typecheck` — без ошибок.
- `npm.cmd run build` — успешно.
- Production-сервер: `/` 200; `/api/wiki` 200; при выключенном RPC `/api/server/online` и `/api/leaderboard` возвращают 503 с понятным сообщением, `/api/players/sscefalixx` 200 с `stats: null`.

**Осталось.**
- Установить `LumonaStats-1.0.0.jar` на Paper и `LumonaStatsVelocity-1.0.0.jar` на Velocity, проверить реальные ответы RPC.

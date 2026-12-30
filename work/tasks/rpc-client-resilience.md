# Устойчивость RPC-клиента к зависшим Redis-соединениям

**Причина инцидента.**
- Сайт показывал «Плагин статистики сейчас недоступен», хотя плагины и Redis были живы: прямой RPC отвечал, а в Redis был подписчик на `velocity:request/stats/*`.
- В долгоживущем процессе Next.js соединение `RespConnection` к удалённому Redis стало полуоткрытым (без FIN/RST): `socket.writable` оставался `true`, поэтому клиент переиспользовал его, а команды `SUBSCRIBE`/`PUBLISH` зависали в `pending`. Внешний `withTimeout(4000)` отдавал 503.
- Дополнительно в `LumonaRpcClient` не было single-flight для создания connections: параллельные запросы могли создавать и терять лишние соединения.

**Сделано.**
- `server/rpc/resp-connection.ts`: TCP keepalive (30 с) и `setNoDelay`; таймаут на каждую Redis-команду (`sendWithTimeout`, по умолчанию 3 с) с удалением pending и уничтожением зависшего сокета; очистка таймеров при resolve/reject/close.
- `server/rpc/lumona-rpc.client.ts`: single-flight для command/subscriber соединений; корректный `onClose` для command; единый дедлайн на RPC-запрос (подписка + публикация + ожидание ответа); `UNSUBSCRIBE` через `writeNoWait` без переподключения; повторная проверка `handlers` при reconnect.
- Сайт перезапущен.

**Проверено.**
- `npm.cmd run typecheck` — без ошибок.
- После перезапуска: `/api/server/online` 200, `/api/leaderboard` 200, `/api/players/sscefalixx` 200 (данные из RPC/БД приходят).

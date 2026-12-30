# ТЗ: RPC-плагин статистики LumonaStats

Версия: 1.0  
Дата: 30.12.2026  
Статус: готово к реализации  
Рабочее имя продукта: **LumonaStats** (namespace `lumonastats`)  
Репозиторий: отдельный (новый), не входит в репозиторий сайта.

---

## 1. Цель

Создать отдельный RPC-плагин, который становится единственным источником данных для сайта и Discord-бота по:

- онлайну игроков сети (количество, список, скины, сервер);
- игровым сессиям и точному времени игры;
- активным дням, текущей и лучшей серии дней;
- игровым счётчикам: убийства игроков, убийства мобов, смерти, сломанные и поставленные блоки, пройденная дистанция, достижения;
- статистике одного игрока;
- лидербордам по любой из метрик;
- инкрементальной синхронизации статистики для локального кэша сайта/бота (опционально);
- событиям входа/выхода для мгновенного обновления интерфейса (опционально).

Сайт перестаёт:

- опрашивать Velocity каждые 15 секунд для подсчёта времени игры;
- считать активные дни, серии и лидерборды в собственной SQLite-базе;
- зависеть от привязки Discord для получения игровой статистики.

Плагин не заменяет и не изменяет домены модерации, верификации, банка, гардероба, магазина, вики и состава. Он работает только со статистикой и онлайном.

---

## 2. Проблема текущей реализации

Сейчас данные размазаны по нескольким местам:

| Данные | Где сейчас | Проблема |
|---|---|---|
| Онлайн на Paper | `LumonaEngine`, `OnlineCountEndpoint`, канал `lumonaengine:request/online` | Дублирует онлайн прокси, нет скинов, другой контракт |
| Онлайн на Velocity | `LumonaEngineVelocity`, `OnlineEndpoint`, канал `velocity:request/online` | Встроен в ядро движка, не является отдельным RPC-плагином |
| Время игры, дни, серия | SQLite сайта (`player_activity`) | Считается по опросу онлайна; неточные сессии, зависит от работы сайта |
| Лидерборд | SQLite сайта | Только 3 метрики, только привязанные Discord-игроки |
| Киллы, смерти, блоки, мобы, дистанция, достижения | Нет | Не собираются и не хранятся |

Целевая архитектура устраняет дублирование и делает контракт единым для сайта и бота.

---

## 3. Границы работ

### 3.1. Входит в MVP

1. Paper-модуль сбора игровых счётчиков и отправки их в PostgreSQL.
2. Velocity-модуль: онлайн со скинами, сессии/время игры/дни/серии, чтение статистики и лидербордов, RPC-сервер.
3. Общие RPC-модели (Java records) и документация контракта для TypeScript/Python.
4. PostgreSQL-схема `lumonastats_*` с идемпотентным созданием таблиц и индексов.
5. RPC-эндпоинты: `request/online`, `request/stats/player`, `request/stats/leaderboard`.
6. Конфигурация, команды администратора, права, сообщения в стиле LumonaEngine.
7. Автотесты JUnit 5 без запуска Minecraft-сервера и прокси.
8. Документация: README, `API.md`/раздел RPC, инструкция по установке и настройке.

### 3.2. Входит в расширения (P2, после MVP)

- `request/stats/sync` — курсорная синхронизация изменений.
- События `events/session/join`, `events/session/leave`.
- Дополнительные метрики (например, разбивка убийств по мобам, топ миров, время по серверам).

### 3.3. Не входит

- Discord OAuth, привязка Discord ↔ Minecraft (`LumonaVerify`), наказания (`LumonaModeration`).
- Банк, гардероб, магазин EasyDonate, вики, состав, заявки, редактор.
- Прогресс Lumona Pass и квестов сайта.
- Покупки, косметика, чат, IP-адреса, инвентари, античит.
- Переписывание сайта внутри репозитория плагина (контракт для сайта описан в разделе 12).

### 3.4. Платформа и зависимости

- Paper/Leaf `26.3+`, Java 25, Maven 3.9+.
- `LumonaEngine` API `1.0.11+` (Paper-модуль), scope `provided`.
- Velocity `4.4.1+`, Java 25, `LumonaEngineVelocity` `1.0.5+`, scope `provided`.
- PostgreSQL — обязательное общее хранилище для обоих модулей.
- Redis — обязателен для RPC на Velocity-модуле.
- Опционально: SkinsRestorer 15.x на Velocity для скинов (без него — свойство `textures` из GameProfile).
- Один Velocity-прокси в сети. Paper-серверов может быть несколько (`main`, `lobby`, ...).

---

## 4. Архитектура

### 4.1. Модули

Один Maven-проект с тремя модулями:

```text
lumonastats/
├── common/     # RPC-модели, enum метрик, константы полей, версия контракта
├── paper/      # сборщик событий Paper → PostgreSQL
└── velocity/   # онлайн, сессии, чтение PostgreSQL, RPC-сервер
```

Допускается выпускать два jar-файла:

- `lumonastats-paper-<version>.jar` — устанавливается на каждый Paper-сервер;
- `lumonastats-velocity-<version>.jar` — устанавливается на Velocity.

### 4.2. Почему нужны оба модуля

- Киллы, смерти, блоки, мобы, дистанция и достижения доступны только Paper API.
- Полный онлайн сети, скины игроков и переключение между backend-серверами доступны только Velocity API.
- Единый RPC-шлюз на Velocity избавляет сайт и бота от обхода нескольких серверов и агрегации ответов.

### 4.3. Поток данных

```text
Paper backend (main, lobby, ...)
  └─ LumonaStats Paper: события → счётчики в памяти → батч-инкременты в PostgreSQL

Velocity proxy
  └─ LumonaStats Velocity:
       события входа/выхода/смены сервера → сессии, playtime, дни, серии → PostgreSQL
       онлайн и скины из proxy → ответ request/online
       PostgreSQL (+ Redis-кэш лидербордов) → request/stats/player, request/stats/leaderboard
       Redis pub/sub → RPC-сервер для сайта и бота

Сайт / Discord-бот
  └─ LumonaRPC-клиент: namespace LumonaStats, servername velocity
       каналы velocity:lumonastats:request/*
```

### 4.4. Единый namespace

- Оба модуля используют SQL-namespace `lumonastats` — таблицы `lumonastats_players`, `lumonastats_sessions`, `lumonastats_changes`, `lumonastats_advancements`.
- Paper-плагин: имя `LumonaStats` в `paper-plugin.yml` → namespace движка `lumonastats`.
- Velocity-плагин: `@Plugin(id = "lumonastats", name = "LumonaStats")` → namespace движка `lumonastats`.
- RPC-каналы Velocity-модуля: `<servername>:lumonastats:<channel>`. При `storage.redis.servername: velocity` в `LumonaEngineVelocity` это `velocity:lumonastats:request/...`.
- Клиенты (`LumonaRPC`, TypeScript-клиент сайта) передают namespace `LumonaStats` и `servername=velocity`.

### 4.5. Требования к движкам

- Paper-модуль наследует `LumonaEngine<LumonaStatsPaper>`, регистрация — только в `onStartup()`.
- Velocity-модуль наследует `LumonaEngine<LumonaStatsVelocity>`, регистрация — только в `onStartup()`.
- SQL/Redis — только вне главного потока Paper; в Velocity — через асинхронные методы и планировщик.
- Конфиги и Lang генерируются из кода (`@ConfigField`, `Lang.define`), файлы в `src/main/resources` не требуются.
- `paper-plugin.yml` содержит зависимость от `LumonaEngine` с `load: BEFORE`, `required: true`, `join-classpath: true`.
- `@Plugin` Velocity содержит `dependencies = @Dependency(id = "lumonaenginevelocity")`.
- Оба движка настроены на одну и ту же PostgreSQL-базу (`storage.sql.enabled: true` в `config.yml` ядер). Для Velocity также включён Redis (`storage.redis.enabled: true`).
- Если на Paper SQL выключен или недоступен — модуль пишет ошибку в лог и не активирует сбор (данные не теряются молча).
- Если на Velocity SQL недоступен — `request/online` продолжает работать, а `request/stats/*` возвращает `error`; если Redis недоступен — RPC-сервер не поднимается, в лог пишется предупреждение.

---

## 5. Сбор данных на Paper

### 5.1. Общие правила

- Все обработчики событий Bukkit работают только в главном потоке, выполняют O(1)-операции и меняют счётчики в памяти.
- Никаких синхронных SQL/Redis-вызовов в обработчиках событий.
- Изменения помечают игрока «грязным» и попадают в батч.
- Игроки с правом `lumonastats.exclude` не учитываются: их события игнорируются, старые данные не удаляются.
- Отменённые события (`event.isCancelled()`) не учитываются.
- Все счётчики накопительные за всё время, сбрасываются только администратором.
- Значения пишутся в PostgreSQL **инкрементами** (атомарное `UPDATE ... SET col = col + delta`), чтобы не конфликтовать с Velocity-модулем, который обновляет другие колонки той же записи.

### 5.2. Счётчики

| Поле | Событие | Правила |
|---|---|---|
| `blocks_mined` | `BlockBreakEvent` | Не отменено |
| `blocks_placed` | `BlockPlaceEvent` | Не отменено |
| `deaths` | `PlayerDeathEvent` | Каждая смерть игрока |
| `player_kills` | `PlayerDeathEvent` | У убийцы есть игрок (`killer != null`), `killer != victim` |
| `mob_kills` | `EntityDeathEvent` | Убийца — `Player`; жертва не `Player`; игнорировать `ArmorStand` и сущности из `ignored-entities` |
| `distance_cm` | `PlayerStatisticIncrementEvent` | Суммировать `Statistic` перемещения согласно конфигу (ходьба, бег, плавание, полёт и т.п.); хранить сантиметры; наружу — `distanceMeters` |
| `advancements` | `PlayerAdvancementDoneEvent` | Игнорировать `advancement` без отображаемого названия и префиксы из `ignored-advancement-prefixes` (по умолчанию `minecraft:recipes/`); уникальность по `(uuid, advancement_id)` через таблицу `advancements` |

Названия сущностей и статистик для `distance_cm` задаются в конфиге. Неизвестные/неподдерживаемые значения пропускаются с предупреждением в лог при загрузке конфига.

### 5.3. Идентификация и запись

- Ключ игрока — UUID. Ник обновляется при входе/флаше (последний известный ник).
- При первом появлении игрока в БД создаётся запись с базовыми полями (ник, UUID, `first_join` заполняет Velocity-модуль; Paper при необходимости создаёт строку с нулевыми счётчиками).
- Для каждого игрока хранится накопленная дельта за период с прошлого флаша.
- Флаш (`flush-interval-seconds`, по умолчанию 30 с):
  1. одним пакетом/транзакцией применить дельты счётчиков;
  2. для каждой изменённой записи увеличить `revision` и вставить строку в `changes` с новым `seq`;
  3. обновить `updated_at` (epoch ms UTC);
  4. очистить дельты.
- Дополнительные триггеры флаша: выключение сервера, `/lumonastats flush`, `/engine reload` (выход игрока на Paper не обязателен, так как сессии ведёт Velocity-модуль).
- Если запись в БД не удалась — дельты не теряются, повторяются на следующем флаше; ошибка логируется (без спама).
- При выключении сервера — финальный флаш.

### 5.4. Продвижения

- `PlayerAdvancementDoneEvent`: проверять конфиг, отображаемое название, префиксы-исключения.
- В памяти держать множество уже засчитанных ID за текущее включение; при флаше писать в `lumonastats_advancements` через `INSERT ... ON CONFLICT DO NOTHING`; увеличивать `advancements` только для реально вставленных новых ID.

---

## 6. Сбор данных на Velocity

### 6.1. Онлайн и скины

- Источник онлайна — `ProxyServer.getAllPlayers()`.
- `count` — количество игроков на прокси; `max` — суммарный максимум слотов доступных backend-серверов или `ProxyServer.getConfiguration()`-лимит (зафиксировать в реализации; если недоступно — `0`). Допустимо использовать сумму `getPlayerLimit()` всех зарегистрированных серверов.
- Список игроков сортируется по нику без учёта регистра, затем по точному нику.
- Для каждого игрока: `uuid`, `nickname`, `skin`, `server`.
  - `server` — имя текущего backend-сервера или пустая строка.
  - `skin` — URL текстуры скина: через SkinsRestorer 15.x, иначе `textures` из GameProfile игрока; `http://textures.minecraft.net/...` нормализуется до `https://`; если скин не определён — пустая строка.
- `servers` — агрегат по именам серверов: `{name, count}`, сортировка по имени.
- Снимок онлайна собирается в асинхронном контексте Velocity (не в event-loop), чтобы запрос скинов не блокировал прокси.
- `request/online` не требует PostgreSQL.

### 6.2. Сессии, время игры, дни и серии

Сессии ведутся на уровне сети (Velocity), а не отдельного Paper-сервера — так переключение между backend-серверами не создаёт ложных выходов и двойного учёта.

События:

| Событие | Действие |
|---|---|
| Вход игрока на прокси (после логина) | Открыть сессию: `uuid`, `player`, `server` (после выбора/подключения сервера), `joined_at`; `online=true`, `first_join=min`, `last_seen`, `heartbeat`; отметить активный день; пересчитать серию |
| Смена backend-сервера | Обновить `server` в открытой сессии и в `players`; время не разрывать |
| Выход с прокси | Закрыть сессию: `left_at`, `duration_seconds`, `close_reason=quit`; прибавить длительность к `playtime_seconds`; `online=false`; `last_seen=left_at`; `revision++`; записать изменение |
| Выключение прокси / плагина | Закрыть все открытые сессии причиной `shutdown`, финальный флаш; `online=false` |
| Heartbeat каждые 30 с | Обновлять `heartbeat` у онлайн-игроков и их открытых сессий (в БД — не чаще `heartbeat-save-interval`; в памяти — каждые 30 с) |
| Старт прокси/плагина | Все открытые сессии (`left_at IS NULL`) закрыть как `crash`: `left_at = heartbeat` (не `now`), `duration_seconds = max(0, heartbeat - joined_at)`, прибавить длительность к `playtime_seconds`; `online=false`, `close_reason=crash` |

Правила:

- Время — epoch milliseconds UTC. Длительности — секунды, `max(0, leftAt - joinedAt)`.
- `playtime_seconds` — сумма всех закрытых сессий; в RPC для онлайн-игрока к сохранённому значению добавляется текущая сессия (для точности «на сейчас»).
- Повторный вход без закрытой сессии (аномалия) закрывает старую как `reconnect`.
- Одна открытая сессия на `uuid` (в рамках одного прокси).
- AFK: `afk-timeout-seconds: 0` по умолчанию (выключено). Если включено — время без активности сверх таймаута не идёт в `playtime_seconds`; реализация через периодический опрос (не `PlayerMoveEvent` на каждый тик). В MVP допускается оставить только конфиг-поле и не учитывать AFK, если `0`.
- Часовой пояс дней и серий — **Europe/Moscow (UTC+3, без перехода на летнее время)**.
  - Активный день засчитывается при первом входе/активности в календарный день по Москве.
  - Если предыдущий активный день был вчера — `streak + 1`, иначе `streak = 1`; `best_streak = max(best_streak, streak)`.
  - Если игрок онлайн в полночь по Москве — новый день засчитывается по таймеру без переподключения.
  - `active_days` — количество уникальных активных календарных дней.
- Выбор backend-сервера при входе: до подключения к серверу `server` может быть пустой строкой; после `ServerPostConnectEvent` обновляется.

---

## 7. Хранилище PostgreSQL

Все таблицы создаются модулем идемпотентно при старте (через `SqlStorage` ядра; префикс `lumonastats_` добавляет движок). Имена колонок — `a-z0-9_`. Значения — только параметрами.

### 7.1. `lumonastats_players`

| Колонка | Тип | Описание |
|---|---|---|
| `uuid` | `VARCHAR(36) PRIMARY KEY` | UUID игрока |
| `player` | `VARCHAR(32) NOT NULL` | Последний ник |
| `server` | `VARCHAR(64) NOT NULL DEFAULT ''` | Последний backend-сервер |
| `online` | `BOOLEAN NOT NULL DEFAULT FALSE` | Онлайн на момент записи |
| `first_join` | `BIGINT NOT NULL DEFAULT 0` | Первый вход, epoch ms |
| `last_seen` | `BIGINT NOT NULL DEFAULT 0` | Последняя активность/выход, epoch ms |
| `heartbeat` | `BIGINT NOT NULL DEFAULT 0` | Последний heartbeat, epoch ms |
| `playtime_seconds` | `BIGINT NOT NULL DEFAULT 0` | Накопленное время закрытых сессий |
| `active_days` | `INT NOT NULL DEFAULT 0` | Уникальные активные дни |
| `last_active_day` | `INT NOT NULL DEFAULT 0` | Номер активного дня по Москве (дни от epoch) |
| `streak` | `INT NOT NULL DEFAULT 0` | Текущая серия |
| `best_streak` | `INT NOT NULL DEFAULT 0` | Лучшая серия |
| `blocks_mined` | `BIGINT NOT NULL DEFAULT 0` | Сломанные блоки |
| `blocks_placed` | `BIGINT NOT NULL DEFAULT 0` | Поставленные блоки |
| `deaths` | `BIGINT NOT NULL DEFAULT 0` | Смерти |
| `player_kills` | `BIGINT NOT NULL DEFAULT 0` | Убийства игроков |
| `mob_kills` | `BIGINT NOT NULL DEFAULT 0` | Убийства мобов |
| `distance_cm` | `BIGINT NOT NULL DEFAULT 0` | Дистанция в сантиметрах |
| `advancements` | `INT NOT NULL DEFAULT 0` | Уникальные достижения |
| `revision` | `BIGINT NOT NULL DEFAULT 0` | Монотонный номер изменения записи |
| `updated_at` | `BIGINT NOT NULL DEFAULT 0` | Время последнего изменения, epoch ms |

Индексы:

- уникальный/обычный индекс по `lower(player)` для поиска по нику без учёта регистра;
- индексы по колонкам лидербордов (`playtime_seconds`, `player_kills`, `mob_kills`, `deaths`, `blocks_mined`, `blocks_placed`, `distance_cm`, `active_days`, `best_streak`, `advancements`) — при использовании SQL-выборки; если используется Redis-кэш, индексы всё равно полезны для пересборки.

### 7.2. `lumonastats_sessions`

| Колонка | Тип | Описание |
|---|---|---|
| `id` | `BIGSERIAL PRIMARY KEY` | ID сессии |
| `uuid` | `VARCHAR(36) NOT NULL` | UUID |
| `player` | `VARCHAR(32) NOT NULL` | Ник на момент сессии |
| `server` | `VARCHAR(64) NOT NULL DEFAULT ''` | Последний/начальный сервер |
| `joined_at` | `BIGINT NOT NULL` | Вход, epoch ms |
| `left_at` | `BIGINT NULL` | Выход, epoch ms; `NULL` — открыта |
| `heartbeat` | `BIGINT NOT NULL DEFAULT 0` | Последний heartbeat открытой сессии, epoch ms |
| `duration_seconds` | `BIGINT NOT NULL DEFAULT 0` | Длительность |
| `close_reason` | `VARCHAR(16) NOT NULL DEFAULT ''` | `quit`, `shutdown`, `crash`, `reconnect` |

Индексы: `(uuid, joined_at)`, `(left_at)`, `(left_at, heartbeat)`.

### 7.3. `lumonastats_changes`

| Колонка | Тип | Описание |
|---|---|---|
| `seq` | `BIGSERIAL PRIMARY KEY` | Монотонный курсор синхронизации; не переиспользуется |
| `uuid` | `VARCHAR(36) NOT NULL` | Изменённый игрок |
| `changed_at` | `BIGINT NOT NULL` | epoch ms |

Индекс по `changed_at` для очистки. Запись добавляется в той же транзакции, что и обновление `players`.

### 7.4. `lumonastats_advancements`

| Колонка | Тип | Описание |
|---|---|---|
| `uuid` | `VARCHAR(36) NOT NULL` | UUID |
| `advancement_id` | `VARCHAR(255) NOT NULL` | ID достижения |
| `at` | `BIGINT NOT NULL` | Когда получено, epoch ms |

Первичный ключ: `(uuid, advancement_id)`.

### 7.5. Транзакции и согласованность

- Paper обновляет только колонки игровых счётчиков (`blocks_mined`, `blocks_placed`, `deaths`, `player_kills`, `mob_kills`, `distance_cm`, `advancements`) через атомарные инкременты.
- Velocity обновляет только колонки сессий/времени/дней/серий (`player`, `server`, `online`, `first_join`, `last_seen`, `heartbeat`, `playtime_seconds`, `active_days`, `last_active_day`, `streak`, `best_streak`).
- Любое изменение записи игрока увеличивает `revision` и добавляет запись в `changes` в той же транзакции.
- Создание строки игрока идемпотентно (`INSERT ... ON CONFLICT (uuid) DO NOTHING` / upsert только нужных полей).
- Ретенция (очистка по расписанию, по умолчанию раз в час):
  - `sessions` старше `session-retention-days` (90 дней);
  - `changes` старше `changes-retention-days` (30 дней).
- `seq` и `revision` не откатываются назад и не переиспользуются.

---

## 8. RPC-контракт

### 8.1. Общие правила

- Транспорт — Redis pub/sub, протокол `LumonaRPC`:
  - запрос — конверт `{"id", "reply_to", "payload"}`;
  - ответ публикуется в `reply_to` (JSON тела ответа, без конверта);
  - таймауты — на стороне клиента (рекомендуется 3–5 с).
- Каналы: `velocity:lumonastats:<channel>` при `servername=velocity`; при пустом `servername` — `lumonastats:<channel>`.
- Модели — Java records с `@RedisChannel` в модуле `common`; имена полей должны совпадать поле-в-поле с TypeScript/Python-моделями.
- `gson` не пишет `null`-поля; на клиенте все nullable-поля должны иметь значения по умолчанию.
- Время во всех моделях — epoch milliseconds UTC (`long`).
- Все запросы и ответы содержат поле `error` (`String`, nullable): `null`/отсутствует при успехе; текст ошибки — при проблеме (сайт/бот не падает, а логирует/показывает fallback).
- Числовые значения в лидербордах — в единицах метрики (см. 8.4).

### 8.2. `request/online`

```java
@RedisChannel("request/online")
public record OnlineRequest() implements RedisRequest {}

public record OnlinePlayerInfo(
    String uuid,
    String nickname,
    String skin,      // URL или ""
    String server     // имя backend-сервера или ""
) {}

public record ServerOnlineInfo(
    String name,
    int count
) {}

public record OnlineResponse(
    int count,
    int max,
    List<OnlinePlayerInfo> players,
    List<ServerOnlineInfo> servers,
    @Nullable String error
) implements RedisResponse {}
```

Правила:

- `count` — число игроков онлайн на прокси; `max` — суммарный лимит слотов (или `0`, если недоступен).
- `players` отсортирован по нику без учёта регистра, затем по точному нику.
- `skin` — `https://...` или пустая строка; `http://textures.minecraft.net/...` нормализуется до `https://`.
- `servers` — агрегат по серверам, сортировка по имени; серверы с 0 игроков можно не включать.
- Ответ формируется без ожидания SQL; при ошибке сбора скинов игрок всё равно возвращается с пустым `skin`.

### 8.3. `request/stats/player`

```java
@RedisChannel("request/stats/player")
public record PlayerStatsRequest(String player) implements RedisRequest {}
// player — ник без учёта регистра или UUID

public record PlayerStats(
    String uuid,
    String player,
    String server,
    boolean online,
    long firstJoin,
    long lastSeen,
    long playtimeSeconds,   // включая текущую открытую сессию
    int activeDays,
    int streak,             // текущая серия
    int bestStreak,         // лучшая серия
    long blocksMined,
    long blocksPlaced,
    long deaths,
    long playerKills,
    long mobKills,
    double distanceMeters,  // distance_cm / 100.0, округление до 0.1
    int advancements,
    long revision
) {}

public record PlayerStatsResponse(
    boolean found,
    @Nullable PlayerStats stats,
    @Nullable String error
) implements RedisResponse {}
```

Правила:

- Поиск по `lower(player)` или по `uuid` (регистр UUID не важен).
- Если игрок не найден: `found=false`, `stats=null`, `error=null` (не ошибка).
- Пустой/некорректный `player`: `found=false`, `stats=null`, `error="invalid player"` (или аналогичный текст).
- `online` и `playtimeSeconds` учитывают живое состояние прокси: если игрок сейчас онлайн, `playtimeSeconds = players.playtime_seconds + floor((now - joined_at)/1000)`.
- Если БД недоступна: `found=false`, `stats=null`, `error` с описанием.

### 8.4. `request/stats/leaderboard`

```java
@RedisChannel("request/stats/leaderboard")
public record LeaderboardRequest(
    String metric,   // каноническое имя метрики
    int limit,       // по умолчанию 10; ограничивается [1..maxLimit]
    int offset       // по умолчанию 0; >= 0
) implements RedisRequest {}

public record LeaderboardEntry(
    int rank,
    String uuid,
    String player,
    double value
) {}

public record LeaderboardResponse(
    String metric,
    List<LeaderboardEntry> entries,
    int total,       // общее число игроков в выборке (если вычисляется; иначе 0)
    @Nullable String error
) implements RedisResponse {}
```

Канонические метрики (`metric`):

| `metric` | Колонка/поле | Единица `value` |
|---|---|---|
| `playtime` | `playtime_seconds` | секунды |
| `player_kills` | `player_kills` | штуки |
| `mob_kills` | `mob_kills` | штуки |
| `deaths` | `deaths` | штуки |
| `blocks_mined` | `blocks_mined` | штуки |
| `blocks_placed` | `blocks_placed` | штуки |
| `distance` | `distance_cm` | метры (`distance_cm / 100.0`) |
| `active_days` | `active_days` | дни |
| `streak` | `best_streak` | дни |
| `advancements` | `advancements` | штуки |

Правила:

- Сортировка: `value DESC`, затем `player ASC` (без учёта регистра), затем `uuid ASC`.
- `limit`: если `<= 0` — использовать `default-limit` из конфига; максимум — `max-limit` (по умолчанию 100). Превышение обрезается.
- `offset`: если `< 0` — `0`.
- `rank = offset + index + 1`.
- `total` — количество записей в выборке (все игроки в `players`, удовлетворяющие фильтру; для MVP можно `0`, если не считается).
- Неизвестная метрика: `entries=[]`, `total=0`, `error="unknown metric"`.
- Лидерборд включает всех игроков из `lumonastats_players`; сайт сам решает, фильтровать ли по Discord-привязке.
- Для MVP источник — PostgreSQL; для ускорения рекомендуется кэш в Redis (ZSET или кэш готового ответа на 15–30 с) с пересборкой из PostgreSQL. Кэш не должен быть источником истины.

### 8.5. `request/stats/sync` (P2)

```java
@RedisChannel("request/stats/sync")
public record StatsSyncRequest(long cursor, int limit) implements RedisRequest {}

public record StatsSyncResponse(
    long cursor,                 // новый курсор (последний обработанный seq)
    boolean hasMore,             // true — запросить следующую страницу
    List<PlayerStats> players,   // последняя версия каждого изменённого игрока
    @Nullable String error
) implements RedisResponse {}
```

- `cursor = 0` — с начала журнала `changes`.
- `limit` ограничивается `[1..200]`, по умолчанию 50.
- Возвращаются последние версии записей игроков, у которых есть изменения с `seq > cursor`; дубликаты по игроку не возвращаются.
- При отсутствии изменений `players=[]`, `cursor` возвращается равным входному (зафиксировать и покрыть тестом).
- `hasMore=true`, если есть ещё изменения за пределами страницы.
- `PlayerStats` — та же модель, что в 8.3.

### 8.6. События (P2)

```java
@RedisChannel("events/session/join")
public record SessionJoinEvent(
    String uuid,
    String player,
    String server,
    long at
) implements RedisEvent {}

@RedisChannel("events/session/leave")
public record SessionLeaveEvent(
    String uuid,
    String player,
    String server,
    long at,
    long seconds
) implements RedisEvent {}
```

События — только уведомления для мгновенного обновления UI/кэша. Источник истины — запросы `request/stats/*` и `request/online`.

### 8.7. Клиентские примеры (для документации)

Python (`LumonaRPC`):

```python
from lumonarpc import Lumona

client = Lumona("LumonaStats", url=REDIS_URL, servername="velocity")
# OnlineRequest / OnlineResponse, PlayerStatsRequest / PlayerStatsResponse,
# LeaderboardRequest / LeaderboardResponse — модели из common-контракта.
```

TypeScript (сайт, `LumonaRpcClient`):

```ts
const rpc = new LumonaRpcClient("LumonaStats", settings.redisUrl, "velocity");
const online = await rpc.request("request/online", {});
const stats = await rpc.request("request/stats/player", { player: "sscefalixx" });
const top = await rpc.request("request/stats/leaderboard", {
  metric: "playtime",
  limit: 10,
  offset: 0,
});
```

---

## 9. Конфигурация

Файлы `config.yml` генерируются из кода (`@ConfigField`), значения и комментарии — на русском. Неуказанные поля получают значения по умолчанию; `reload()` дозаписывает новые ключи.

### 9.1. Paper-модуль

```yaml
server-name: main            # обязательно; имя Paper-сервера в сети
stats:
  blocks: true
  deaths: true
  kills: true
  distance: true
  advancements: true
  ignored-entities:
    - ARMOR_STAND
  ignored-advancement-prefixes:
    - minecraft:recipes/
  distance-statistics:
    - WALK_ONE_CM
    - SPRINT_ONE_CM
    - SWIM_ONE_CM
    - FLY_ONE_CM
    - AVIATE_ONE_CM
storage:
  flush-interval-seconds: 30
```

Валидация: `server-name` не пустой; интервалы > 0; неизвестные значения в списках пропускаются с предупреждением. При ошибке загрузки — понятное сообщение в лог и `/lumonastats info`, без падения сервера.

### 9.2. Velocity-модуль

```yaml
proxy-name: velocity          # имя прокси/сессии; используется в логах и как fallback server
storage:
  heartbeat-seconds: 30
  heartbeat-save-interval-seconds: 30
  session-retention-days: 90
  changes-retention-days: 30
  cleanup-interval-minutes: 60
leaderboard:
  cache-ttl-seconds: 15
  default-limit: 10
  max-limit: 100
sync:
  default-limit: 50
  max-limit: 200
afk:
  timeout-seconds: 0           # 0 — выключено
```

Валидация: интервалы/лимиты положительные; `default-limit <= max-limit`; при ошибке — сообщение в лог и `/lumonastats info`.

---

## 10. Команды и права

Корневая команда: `/lumonastats` (алиасы: `/lstats`, `/lumorpcstats` — по согласованию; проверить отсутствие конфликтов с другими плагинами). Права — с префиксом имени плагина.

| Команда | Право | Где доступна | Назначение |
|---|---|---|---|
| `/lumonastats` / `/lumonastats info` | `lumonastats.admin` | Paper, Velocity | Версия, server-name, статус SQL/Redis, число онлайн-сессий, размер очереди/дельт, effective namespace |
| `/lumonastats stats <player>` | `lumonastats.admin` | Paper, Velocity | Показать текущие агрегаты игрока (из БД/памяти) |
| `/lumonastats leaderboard <metric> [limit]` | `lumonastats.admin` | Velocity | Проверить топ по метрике |
| `/lumonastats flush` | `lumonastats.admin` | Paper, Velocity | Принудительно записать грязные данные/сессии |
| `/lumonastats reset <player> [counters|time|all]` | `lumonastats.admin` | Paper/Velocity (по договорённости) | Сброс счётчиков с записью в лог аудита; по умолчанию `counters`; `all` также сбрасывает время/дни/серии |
| `/lumonastats reload` | `lumonastats.admin` | Paper, Velocity | Перечитать конфиг; также поддерживается `/engine reload` / `/enginevelocity reload` |

- Право-исключение: `lumonastats.exclude` — игрок не учитывается сборщиком.
- Сообщения — через `Lang` и стили `ChatUtil.info/success/warning/error`, без собственных цветных префиксов.
- Подсказки (Tab) для аргументов: `info`, `stats`, `leaderboard`, `flush`, `reset`, `reload`; игроки — `Suggestions.players()` (где доступно); метрики — из enum.

---

## 11. Производительность и надёжность

- Обработчики событий Paper — O(1), без блокирующих операций; запись — батчами.
- Один открытый сеанс на игрока; heartbeat раз в 30 с; закрытие «зависших» сессий при старте по heartbeat.
- Upsert/инкременты идемпотентны: повторный flush не удваивает счётчики; `revision`/`seq` монотонны.
- При недоступности БД:
  - Paper копит дельты в памяти и повторяет flush; при переполнении буфера — логирует и не роняет TPS;
  - Velocity: `request/online` работает, `request/stats/*` возвращает `error`; сессии продолжают копиться в памяти/повторяются при восстановлении БД (по возможности).
- `/engine reload` и `/enginevelocity reload` не создают дублей слушателей и RPC-подписок; пересоздание подписок — через `Reloadable`.
- Цель по влиянию на TPS: незаметно при 100 игроках (измерить и указать в отчёте).
- Логи без персональных данных: UUID/ник/агрегаты и ошибки; без IP, чата, координат.
- Graceful shutdown: закрыть сессии, финальный flush, закрыть RPC.

---

## 12. Безопасность

- Учётные данные PostgreSQL/Redis модулям выдаются ядром; сайт и бот используют отдельные ограниченные учётные записи Redis (ACL) и read-only/ограниченную роль PostgreSQL, если читают БД напрямую.
- Валидация RPC-запросов: `player` — строка разумной длины, `metric` — только из белого списка, `limit`/`offset` ограничиваются; никаких динамических имён колонок из пользовательского ввода.
- SQL только через ORM/параметризованные запросы ядра.
- Плагин не логирует и не отдаёт IP-адреса, чат, инвентари и другие персональные данные.
- Права команд — только `lumonastats.*`; проверка прав на всех командах.

---

## 13. Тестирование и критерии приёмки

### 13.1. Автотесты (JUnit 5, без запуска сервера/прокси)

- Сессии: вход/выход → точная длительность; повторный выход игнорируется; reconnect закрывает старую сессию; смена сервера не разрывает время.
- Краш: сессия закрывается по `heartbeat`, длительность не завышена.
- Москва: полночь в открытой сессии → +1 активный день; серия растёт при вчерашнем дне, сбрасывается при пропуске, `best_streak` не уменьшается.
- Счётчики: отменённые события, `ignored-entities`, `minecraft:recipes/*`, достижения без названия, повторное достижение не увеличивает счётчик; `killer == victim` не даёт килл; `distance_cm` переводится в метры с округлением 0.1.
- Идемпотентность: повторный flush не удваивает; `revision`/`seq` монотонны; `changes` не теряет изменения.
- Лидерборд: сортировка по убыванию и tie-break по нику/UUID; limits/offset; неизвестная метрика; ранги с offset.
- RPC-модели: имена каналов (`velocity:lumonastats:request/...`), JSON-полей, отсутствие `null` в сериализации gson, совместимость с Python/TypeScript-моделями.
- Онлайн: сортировка, скины, пустой скин, агрегат по серверам, `max`.

### 13.2. Ручная приёмка

1. Зайти/выйти на сервер → `request/stats/player` возвращает точное время (±1 с), `online` меняется; `request/online` содержит игрока со скином и сервером.
2. Сломать/поставить блок, умереть, убить моба/игрока, получить достижение → соответствующие счётчики выросли ровно на 1.
3. Пройти несколько серверов сети → время не двоится, `server` обновляется, `online` остаётся `true`.
4. `request/stats/leaderboard` с `metric=playtime|player_kills|blocks_mined|...` возвращает корректный топ; `limit`/`offset` работают.
5. `/engine reload`, `/enginevelocity reload`, `/lumonastats reload` не ломают сбор и не дублируют счётчики.
6. Python-клиент `lumonarpc` с `Lumona("LumonaStats", servername="velocity")` и TypeScript-клиент сайта разбирают все ответы без ошибок.
7. При выключенном PostgreSQL/Redis поведение соответствует разделу 4.5 и 11.

---

## 14. Интеграция с сайтом и ботом (после реализации плагина)

### 14.1. Сайт (web2)

- Добавить настройку `LUMONA_STATS_SERVERNAME` (по умолчанию `velocity`) и RPC-клиент с namespace `LumonaStats`.
- Заменить источники в существующих эндпоинтах, сохранив их URL и конверт `{ok, status_code, data}`:
  - `/api/server/online` → `request/online` (маппинг в текущий `{count, players:[{nickname, skin}]}`; новые поля можно добавить позже);
  - `/api/me/activity` → `request/stats/player` для привязанного ника + расчёт целей сайта из новых полей;
  - `/api/leaderboard` → `request/stats/leaderboard` (для текущего формата `{minutes, days, streak}` три запроса: `playtime` → `minutes = floor(value/60)`, `active_days`, `streak`; либо один новый API после обновления UI);
  - `/api/players/[player]` → `request/stats/player` + локальные данные профиля.
- Удалить после переключения: 15-секундный опрос онлайна (`OnlineService.startTracker`), `recordOnline`, таблицу/запись `player_activity` (или оставить только как кэш с явным флагом).
- Расширить типы `ActivitySummary`, `Leaderboard`, `PublicPlayer` полями киллов, смертей, блоков, мобов, дистанции, достижений; обновить UI статистики, достижений, рейтингов, публичного профиля.
- Кэшировать ответы RPC на сайте (30–60 с), как сейчас; при недоступности плагина возвращать 503 или последний кэш.
- Discord-привязки остаются в SQLite сайта; фильтрация лидерборда по привязанным игрокам — на стороне сайта, если нужна.

### 14.2. Старые встроенные online-эндпоинты движков

- После установки `LumonaStats` встроенный `OnlineEndpoint` в `LumonaEngineVelocity` и `OnlineCountEndpoint` в `LumonaEngine` больше не используются сайтом.
- Их следует пометить устаревшими и удалить/отключить в отдельной задаче, чтобы не было двух ответчиков на разные online-каналы. До удаления они могут оставаться включёнными, но сайт и бот используют только `velocity:lumonastats:request/online`.

### 14.3. Бот

- Подключение: `Lumona("LumonaStats", url=..., servername="velocity")`.
- Использует те же модели и каналы; для проверки — `request/online`, `request/stats/player`, `request/stats/leaderboard`.

---

## 15. Этапы внедрения

1. **MVP (Paper + Velocity)**:
   - создать репозиторий/модули `common`, `paper`, `velocity`;
   - реализовать схему БД, сбор счётчиков Paper, сессии/онлайн Velocity;
   - реализовать `request/online`, `request/stats/player`, `request/stats/leaderboard`;
   - конфиги, команды, права, тесты, документация.
2. **Подключение сайта**:
   - RPC-клиент и маппинг эндпоинтов;
   - расширение типов и UI;
   - отключение старого опроса онлайна и расчёта активности/лидерборда;
   - проверка fallback при недоступности плагина.
3. **Расширения (P2)**:
   - `request/stats/sync`;
   - события входа/выхода;
   - при необходимости — серверная разбивка и дополнительные метрики;
   - удаление встроенных online-эндпоинтов из ядер движков.

---

## 16. Открытые вопросы (согласовать до/во время реализации)

1. Точные имена/алиасы корневой команды (`/lumonastats` и др.) и права `lumonastats.admin`.
2. Нужно ли включать в публичный лидерборд всех игроков или фильтровать только привязанных к Discord (по умолчанию — все, фильтр на сайте).
3. Нужны ли события `events/session/join|leave` и `request/stats/sync` уже в MVP или достаточно P2.
4. Политика AFK (по умолчанию выключена; если нужна — уточнить таймаут и способ определения активности).
5. Список backend-серверов и их `server-name` (для установки Paper-модуля и проверки `max`).
6. Нужны ли отдельные счётчики по серверам/мирам или только суммарные по игроку.
7. Нужны ли исторические данные из старой `player_activity` (конвертация минут/дней/серий в новую БД при первом запуске) или старт с нуля.

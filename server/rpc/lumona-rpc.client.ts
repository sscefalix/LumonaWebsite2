import { randomUUID } from "node:crypto";
import { RespConnection, parseRedisUrl } from "./resp-connection";

type MessageHandler = (
  payload: Record<string, unknown>,
) => void | Promise<void>;

const RECONNECT_LOG_LIMIT_MS = 5000;

export function normalizeNamespace(name: string): string {
  let normalized = name.toLowerCase().replace(/[^a-z0-9_]/g, "_");
  if (!normalized || /^[0-9]/.test(normalized)) normalized = `_${normalized}`;
  return normalized;
}

export function normalizeServername(
  name: string | null | undefined,
): string | null {
  if (typeof name !== "string") return null;
  let normalized = name.trim().toLowerCase();
  if (!normalized) return null;
  normalized = normalized.replace(/[^a-z0-9_-]/g, "_");
  if (/^[0-9]/.test(normalized)) normalized = `_${normalized}`;
  return normalized;
}

function parseObject(raw: string): Record<string, unknown> | null {
  try {
    const parsed: unknown = JSON.parse(raw);
    return typeof parsed === "object" &&
      parsed !== null &&
      !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

/** Ограничение общего времени ожидания асинхронной операции. */
export async function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(
          () => reject(new Error(`Operation timed out after ${timeoutMs}ms`)),
          timeoutMs,
        );
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/**
 * Клиент LumonaRPC: RPC-запросы и подписки через Redis pub/sub.
 * Каналы получают префикс `<servername>:<namespace>`; namespace может отсутствовать.
 */
export class LumonaRpcClient {
  readonly namespace: string | null;
  readonly servername: string | null;
  readonly effectiveNamespace: string;
  private readonly endpoint;

  private command: RespConnection | null = null;
  private subscriber: RespConnection | null = null;
  private commandConnecting: Promise<RespConnection> | null = null;
  private subscriberConnecting: Promise<RespConnection> | null = null;
  private readonly handlers = new Map<string, Set<MessageHandler>>();
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private lastErrorLog = 0;

  constructor(
    namespace: string | null | undefined,
    url: string,
    servername?: string | null,
  ) {
    const trimmedNamespace = namespace?.trim() ?? "";
    this.namespace = trimmedNamespace
      ? normalizeNamespace(trimmedNamespace)
      : null;
    this.servername = normalizeServername(servername);
    this.effectiveNamespace = [this.servername, this.namespace]
      .filter((part): part is string => Boolean(part))
      .join(":");
    this.endpoint = parseRedisUrl(url);
  }

  key(name: string): string {
    return this.effectiveNamespace
      ? `${this.effectiveNamespace}:${name}`
      : name;
  }

  private logError(context: string, error: unknown): void {
    const now = Date.now();
    if (now - this.lastErrorLog < RECONNECT_LOG_LIMIT_MS) return;
    this.lastErrorLog = now;
    console.warn(
      `[LumonaRPC] ${context}: ${
        error instanceof Error ? error.message : String(error)
      }`,
    );
  }

  private ensureCommand(): Promise<RespConnection> {
    if (this.command?.isOpen()) return Promise.resolve(this.command);
    if (this.commandConnecting) return this.commandConnecting;
    const connection = new RespConnection(this.endpoint);
    connection.onClose = () => {
      if (this.command === connection) this.command = null;
    };
    const connecting = (async () => {
      try {
        await connection.connect();
      } catch (error) {
        connection.close();
        throw error;
      }
      this.command = connection;
      return connection;
    })();
    this.commandConnecting = connecting;
    void connecting.then(
      () => {
        if (this.commandConnecting === connecting) {
          this.commandConnecting = null;
        }
      },
      () => {
        if (this.commandConnecting === connecting) {
          this.commandConnecting = null;
        }
      },
    );
    return connecting;
  }

  private dispatchMessage(channel: string, raw: unknown): void {
    if (typeof raw !== "string") return;
    const payload = parseObject(raw);
    if (!payload) return;
    const channelHandlers = this.handlers.get(channel);
    if (!channelHandlers) return;
    for (const handler of Array.from(channelHandlers)) {
      Promise.resolve()
        .then(() => handler(payload))
        .catch((error) => this.logError(`handler ${channel}`, error));
    }
  }

  private scheduleReconnect(): void {
    if (this.reconnectTimer || this.handlers.size === 0) return;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      if (this.handlers.size === 0) return;
      this.ensureSubscriber().catch((error) => {
        this.logError("subscriber reconnect", error);
        this.scheduleReconnect();
      });
    }, 5000);
    this.reconnectTimer.unref?.();
  }

  private ensureSubscriber(): Promise<RespConnection> {
    if (this.subscriber?.isOpen()) return Promise.resolve(this.subscriber);
    if (this.subscriberConnecting) return this.subscriberConnecting;
    const connection = new RespConnection(this.endpoint);
    connection.onPush = (value) => {
      if (!Array.isArray(value)) return;
      if (value[0] === "message" && typeof value[1] === "string") {
        this.dispatchMessage(value[1], value[2]);
      } else if (value[0] === "pmessage" && typeof value[2] === "string") {
        this.dispatchMessage(value[2], value[3]);
      }
    };
    connection.onClose = () => {
      if (this.subscriber === connection) this.subscriber = null;
      if (!connection.closedByUser) this.scheduleReconnect();
    };
    const connecting = (async () => {
      try {
        await connection.connect();
      } catch (error) {
        connection.close();
        this.logError(`${this.effectiveNamespace} subscriber`, error);
        throw error;
      }
      this.subscriber = connection;
      for (const channel of this.handlers.keys()) {
        connection.send("SUBSCRIBE", channel).catch((error) => {
          this.logError(`resubscribe ${channel}`, error);
        });
      }
      return connection;
    })();
    this.subscriberConnecting = connecting;
    void connecting.then(
      () => {
        if (this.subscriberConnecting === connecting) {
          this.subscriberConnecting = null;
        }
      },
      () => {
        if (this.subscriberConnecting === connecting) {
          this.subscriberConnecting = null;
        }
      },
    );
    return connecting;
  }

  /** RPC-вызов: конверт {id, reply_to, payload} и ожидание ответа в reply-канале. */
  async request(
    channelName: string,
    payload: Record<string, unknown>,
    timeoutMs: number,
  ): Promise<Record<string, unknown> | null> {
    const deadline = Date.now() + timeoutMs;
    const remaining = () => Math.max(1, deadline - Date.now());
    const commandTimeout = () => Math.max(100, Math.min(1500, remaining()));

    const subscriber = await this.ensureSubscriber();
    const correlation = randomUUID();
    const replyChannel = this.key(`reply:${correlation}`);
    const envelope = {
      id: correlation,
      reply_to: replyChannel,
      payload: JSON.stringify(payload),
    };

    let resolveReply: (value: Record<string, unknown>) => void = () => {};
    const replyPromise = new Promise<Record<string, unknown>>((resolve) => {
      resolveReply = resolve;
    });
    let channelHandlers = this.handlers.get(replyChannel);
    if (!channelHandlers) {
      channelHandlers = new Set();
      this.handlers.set(replyChannel, channelHandlers);
    }
    const replyHandler: MessageHandler = (message) => resolveReply(message);
    channelHandlers.add(replyHandler);

    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      // Подписка на reply-канал до публикации запроса.
      await subscriber.sendWithTimeout(
        commandTimeout(),
        "SUBSCRIBE",
        replyChannel,
      );
      const command = await this.ensureCommand();
      await command.sendWithTimeout(
        commandTimeout(),
        "PUBLISH",
        this.key(channelName),
        JSON.stringify(envelope),
      );
      const timeoutPromise = new Promise<never>((_, reject) => {
        timer = setTimeout(
          () => reject(new Error(`RPC '${channelName}': timeout`)),
          remaining(),
        );
      });
      return await Promise.race([replyPromise, timeoutPromise]);
    } finally {
      if (timer) clearTimeout(timer);
      channelHandlers.delete(replyHandler);
      if (channelHandlers.size === 0) this.handlers.delete(replyChannel);
      if (subscriber.isOpen()) {
        subscriber.writeNoWait("UNSUBSCRIBE", replyChannel);
      }
    }
  }

  /** Подписка на события канала (канал без префикса namespace). */
  async subscribe(channelName: string, handler: MessageHandler): Promise<void> {
    const fullChannel = this.key(channelName);
    try {
      const subscriber = await this.ensureSubscriber();
      let channelHandlers = this.handlers.get(fullChannel);
      const isNewChannel = !channelHandlers;
      if (!channelHandlers) {
        channelHandlers = new Set();
        this.handlers.set(fullChannel, channelHandlers);
      }
      channelHandlers.add(handler);
      if (isNewChannel) {
        await subscriber.sendWithTimeout(
          1500,
          "SUBSCRIBE",
          fullChannel,
        );
      }
    } catch (error) {
      const channelHandlers = this.handlers.get(fullChannel);
      channelHandlers?.delete(handler);
      if (channelHandlers && channelHandlers.size === 0) {
        this.handlers.delete(fullChannel);
      }
      throw error;
    }
  }
}

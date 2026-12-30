import net from "node:net";
import tls from "node:tls";

type RespValue = string | number | null | RespValue[];
type PushHandler = (value: RespValue) => void;

type Pending = {
  resolve: (value: RespValue) => void;
  reject: (error: Error) => void;
};

const CONNECT_TIMEOUT_MS = 2000;
const COMMAND_TIMEOUT_MS = 3000;
const KEEPALIVE_DELAY_MS = 30_000;

type ParseResult =
  { value: RespValue; end: number } | { error: string; end: number } | null;

function parseValue(buffer: Buffer, start: number): ParseResult {
  if (start >= buffer.length) return null;
  const prefix = buffer[start];
  if (prefix === 43 || prefix === 45 || prefix === 58) {
    const lineEnd = buffer.indexOf("\r\n", start + 1, "latin1");
    if (lineEnd < 0) return null;
    const text = buffer.subarray(start + 1, lineEnd).toString("utf8");
    const end = lineEnd + 2;
    if (prefix === 45) return { error: text, end };
    if (prefix === 58) return { value: Number.parseInt(text, 10), end };
    return { value: text, end };
  }
  if (prefix === 36) {
    const lineEnd = buffer.indexOf("\r\n", start + 1, "latin1");
    if (lineEnd < 0) return null;
    const length = Number.parseInt(
      buffer.subarray(start + 1, lineEnd).toString("latin1"),
      10,
    );
    if (!Number.isFinite(length))
      return { error: "Invalid bulk length", end: lineEnd + 2 };
    if (length < 0) return { value: null, end: lineEnd + 2 };
    const dataStart = lineEnd + 2;
    const dataEnd = dataStart + length;
    if (buffer.length < dataEnd + 2) return null;
    return {
      value: buffer.subarray(dataStart, dataEnd).toString("utf8"),
      end: dataEnd + 2,
    };
  }
  if (prefix === 42) {
    const lineEnd = buffer.indexOf("\r\n", start + 1, "latin1");
    if (lineEnd < 0) return null;
    const count = Number.parseInt(
      buffer.subarray(start + 1, lineEnd).toString("latin1"),
      10,
    );
    if (!Number.isFinite(count))
      return { error: "Invalid array length", end: lineEnd + 2 };
    if (count < 0) return { value: null, end: lineEnd + 2 };
    const values: RespValue[] = [];
    let cursor = lineEnd + 2;
    for (let index = 0; index < count; index += 1) {
      const item = parseValue(buffer, cursor);
      if (!item) return null;
      if ("error" in item) return { error: item.error, end: item.end };
      values.push(item.value);
      cursor = item.end;
    }
    return { value: values, end: cursor };
  }
  return { error: "Invalid RESP prefix", end: start + 1 };
}

function encodeCommand(args: readonly string[]): Buffer {
  const parts: Buffer[] = [Buffer.from(`*${args.length}\r\n`, "utf8")];
  for (const arg of args) {
    const data = Buffer.from(arg, "utf8");
    parts.push(
      Buffer.from(`$${data.length}\r\n`, "utf8"),
      data,
      Buffer.from("\r\n"),
    );
  }
  return Buffer.concat(parts);
}

export type RedisEndpoint = {
  host: string;
  port: number;
  username?: string;
  password?: string;
  db: number;
  tls: boolean;
};

export function parseRedisUrl(url: string): RedisEndpoint {
  const parsed = new URL(url);
  if (parsed.protocol !== "redis:" && parsed.protocol !== "rediss:") {
    throw new Error(`Unsupported Redis URL protocol: ${parsed.protocol}`);
  }
  const dbText = parsed.pathname.replace(/^\//, "");
  const db = dbText && /^\d+$/.test(dbText) ? Number.parseInt(dbText, 10) : 0;
  return {
    host: parsed.hostname || "localhost",
    port: parsed.port ? Number.parseInt(parsed.port, 10) : 6379,
    username: parsed.username ? decodeURIComponent(parsed.username) : undefined,
    password: parsed.password ? decodeURIComponent(parsed.password) : undefined,
    db,
    tls: parsed.protocol === "rediss:",
  };
}

/** Минимальный асинхронный клиент Redis RESP2: команды, подписки и push-сообщения. */
export class RespConnection {
  private socket: net.Socket | null = null;
  private buffer: Buffer = Buffer.alloc(0);
  private pending: Pending[] = [];
  private connecting: Promise<void> | null = null;
  closedByUser = false;

  onPush: PushHandler | null = null;
  onClose: (() => void) | null = null;

  constructor(private readonly endpoint: RedisEndpoint) {}

  isOpen(): boolean {
    return Boolean(
      this.socket && !this.socket.destroyed && this.socket.writable,
    );
  }

  async connect(timeoutMs = CONNECT_TIMEOUT_MS): Promise<void> {
    if (this.isOpen()) return;
    if (this.connecting) return this.connecting;
    this.closedByUser = false;
    this.connecting = (async () => {
      await new Promise<void>((resolve, reject) => {
        const socket = this.endpoint.tls
          ? tls.connect({
              host: this.endpoint.host,
              port: this.endpoint.port,
              servername: this.endpoint.host,
            })
          : net.connect({
              host: this.endpoint.host,
              port: this.endpoint.port,
            });
        socket.setNoDelay(true);
        socket.setKeepAlive(true, KEEPALIVE_DELAY_MS);
        this.socket = socket;
        this.buffer = Buffer.alloc(0);
        const timer = setTimeout(() => {
          socket.destroy();
          reject(new Error("Redis connection timeout"));
        }, timeoutMs);

        const finish = () => {
          clearTimeout(timer);
          resolve();
        };
        socket.once(this.endpoint.tls ? "secureConnect" : "connect", finish);
        socket.on("data", (chunk: Buffer) => this.handleData(chunk));
        socket.on("error", (error) => {
          clearTimeout(timer);
          reject(error);
          this.handleClose(error);
        });
        socket.on("close", () => {
          clearTimeout(timer);
          this.handleClose(new Error("Redis connection closed"));
        });
      });

      try {
        if (this.endpoint.password !== undefined) {
          const reply =
            this.endpoint.username && this.endpoint.username !== "default"
              ? await this.send(
                  "AUTH",
                  this.endpoint.username,
                  this.endpoint.password,
                )
              : await this.send("AUTH", this.endpoint.password);
          if (reply instanceof Error) throw reply;
        }
        if (this.endpoint.db > 0) {
          const reply = await this.send("SELECT", String(this.endpoint.db));
          if (reply instanceof Error) throw reply;
        }
      } catch (error) {
        this.socket?.destroy();
        this.socket = null;
        throw error;
      }
    })().finally(() => {
      this.connecting = null;
    });
    return this.connecting;
  }

  private handleData(chunk: Buffer): void {
    this.buffer =
      this.buffer.length === 0 ? chunk : Buffer.concat([this.buffer, chunk]);
    for (;;) {
      const parsed = parseValue(this.buffer, 0);
      if (!parsed) return;
      this.buffer = this.buffer.subarray(parsed.end);
      if ("error" in parsed) {
        const waiting = this.pending.shift();
        waiting?.reject(new Error(parsed.error));
        continue;
      }
      const value = parsed.value;
      if (
        this.onPush &&
        Array.isArray(value) &&
        (value[0] === "message" || value[0] === "pmessage")
      ) {
        this.onPush(value);
        continue;
      }
      const waiting = this.pending.shift();
      if (waiting) waiting.resolve(value);
    }
  }

  private handleClose(error: Error): void {
    this.socket = null;
    const pending = this.pending;
    this.pending = [];
    for (const request of pending) request.reject(error);
    if (!this.closedByUser) this.onClose?.();
  }

  async send(...args: string[]): Promise<RespValue> {
    return this.sendWithTimeout(COMMAND_TIMEOUT_MS, ...args);
  }

  async sendWithTimeout(
    timeoutMs: number,
    ...args: string[]
  ): Promise<RespValue> {
    await this.ensureOpen();
    return this.write(args, timeoutMs);
  }

  private async ensureOpen(): Promise<void> {
    if (!this.isOpen()) await this.connect();
  }

  private write(args: string[], timeoutMs: number): Promise<RespValue> {
    const socket = this.socket;
    if (!socket) return Promise.reject(new Error("Redis is not connected"));
    return new Promise<RespValue>((resolve, reject) => {
      let timer: ReturnType<typeof setTimeout> | undefined;
      const entry: Pending = {
        resolve: (value) => {
          if (timer) clearTimeout(timer);
          resolve(value);
        },
        reject: (error) => {
          if (timer) clearTimeout(timer);
          reject(error);
        },
      };
      timer = setTimeout(() => {
        const index = this.pending.indexOf(entry);
        if (index >= 0) this.pending.splice(index, 1);
        entry.reject(
          new Error(`Redis command timed out: ${args[0] ?? "command"}`),
        );
        socket.destroy();
      }, Math.max(1, timeoutMs));
      this.pending.push(entry);
      socket.write(encodeCommand(args), (error) => {
        if (!error) return;
        const index = this.pending.indexOf(entry);
        if (index >= 0) this.pending.splice(index, 1);
        entry.reject(error);
      });
    });
  }

  /** Отправляет команду без ожидания ответа (например, при переподписке). */
  writeNoWait(...args: string[]): void {
    const socket = this.socket;
    if (!socket) return;
    this.write(args, COMMAND_TIMEOUT_MS).catch(() => undefined);
  }

  close(): void {
    this.closedByUser = true;
    this.onPush = null;
    this.onClose = null;
    const socket = this.socket;
    this.socket = null;
    socket?.destroy();
    const pending = this.pending;
    this.pending = [];
    for (const request of pending)
      request.reject(new Error("Redis connection closed"));
  }
}

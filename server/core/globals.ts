const REGISTRY_KEY = Symbol.for("lumona.server.registry");

type GlobalWithRegistry = typeof globalThis & {
  [REGISTRY_KEY]?: Map<string, unknown>;
};

/** Хранилище синглтонов процесса, общее для всех server-чанков Next.js. */
export function singleton<T>(key: string, factory: () => T): T {
  const globalObject = globalThis as GlobalWithRegistry;
  const registry = (globalObject[REGISTRY_KEY] ??= new Map<string, unknown>());
  if (!registry.has(key)) registry.set(key, factory());
  return registry.get(key) as T;
}

export function resetSingleton(key: string): void {
  const globalObject = globalThis as GlobalWithRegistry;
  globalObject[REGISTRY_KEY]?.delete(key);
}

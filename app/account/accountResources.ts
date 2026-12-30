import { apiErrorMessage, apiFetch } from "../lib/api";
import type {
  ActivitySummary,
  BankState,
  Leaderboard,
  PunishmentsState,
  WardrobeState,
} from "../lib/types";

type Snapshot<T> = { data: T | null; loading: boolean; error: string };

// One instance per endpoint and signed-in dashboard, never a module-wide cache.
function resource<T extends object>(path: string, ttl: number) {
  let state: Snapshot<T> = { data: null, loading: true, error: "" };
  let updated = 0;
  let pending: AbortController | undefined;
  const listeners = new Set<() => void>();
  function publish(next: Snapshot<T>) {
    state = next;
    for (const listener of listeners) listener();
  }
  function cancel() {
    pending?.abort();
    pending = undefined;
  }
  function replace(data: T) {
    // A successful write supersedes any older GET, including background refreshes.
    cancel();
    updated = Date.now();
    publish({ data, loading: false, error: "" });
  }
  async function reload() {
    if (pending) return;
    const request = new AbortController();
    pending = request;
    publish({ ...state, loading: true, error: "" });
    try {
      const data = await apiFetch<T>(path, { signal: request.signal });
      if (pending !== request) return;
      if (!data) throw new Error("Missing account data");
      pending = undefined;
      replace(data);
    } catch (error) {
      if (pending !== request) return;
      pending = undefined;
      publish({ ...state, loading: false, error: apiErrorMessage(error) });
    }
  }
  function subscribe(listener: () => void) {
    listeners.add(listener);
    // Let Strict Mode and tab transitions complete their cleanup/resubscribe cycle.
    queueMicrotask(() => {
      if (
        listeners.has(listener) &&
        (!state.data || state.error || Date.now() - updated >= ttl)
      )
        void reload();
    });
    return () => {
      listeners.delete(listener);
      queueMicrotask(() => {
        if (!listeners.size && pending) {
          cancel();
          state = { ...state, loading: !state.data };
        }
      });
    };
  }
  return { getSnapshot: () => state, subscribe, reload, replace };
}
export function createAccountResources() {
  return {
    activity: resource<ActivitySummary>("/api/me/activity", 60000),
    bank: resource<BankState>("/api/me/bank", 30000),
    wardrobe: resource<WardrobeState>("/api/me/wardrobe", 30000),
    rankings: resource<Leaderboard>("/api/leaderboard", 60000),
    punishments: resource<PunishmentsState>("/api/me/punishments", 30000),
  };
}

export type Resource<T extends object> = ReturnType<typeof resource<T>>;

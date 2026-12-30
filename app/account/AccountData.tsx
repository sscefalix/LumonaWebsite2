"use client";
import {
  createContext,
  useContext,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { createAccountResources, type Resource } from "./accountResources";

type AccountResources = ReturnType<typeof createAccountResources>;
const Resources = createContext<AccountResources | null>(null);
export function AccountData({ children }: { children: ReactNode }) {
  const [resources] = useState(createAccountResources);
  return <Resources.Provider value={resources}>{children}</Resources.Provider>;
}
function inactive() {
  return () => {};
}
export function useAccountResource<T extends object>(
  select: (resources: AccountResources) => Resource<T>,
  enabled = true,
) {
  const resources = useContext(Resources);
  if (!resources) throw new Error("AccountData provider is missing");
  const source = select(resources);
  const read = source.getSnapshot;
  const state = useSyncExternalStore(
    enabled ? source.subscribe : inactive,
    read,
    read,
  );
  return { ...state, reload: source.reload, replace: source.replace };
}
export function useActivitySummary() {
  const { data, loading, error, reload } = useAccountResource(
    (r) => r.activity,
  );
  return { summary: data, loading, error, onRetry: reload };
}

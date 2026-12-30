/** Инициализация Node.js-рантайма Next.js (только сервер, без Edge). */
export async function registerNodeRuntime(): Promise<void> {
  if (process.env.NEXT_PHASE === "phase-production-build") return;
  const { startServerRuntime } = await import("./server/bootstrap");
  startServerRuntime();
}

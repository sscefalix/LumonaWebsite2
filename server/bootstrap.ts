import "server-only";
import { getDatabase } from "./core/db";
import { getOnlineService } from "./modules/online/online.service";
import { getVerifyService } from "./modules/verify/verify.service";

/** Инициализация БД и фоновых задач сервера (аналог FastAPI lifespan). */
export function startServerRuntime(): void {
  getDatabase();
  getOnlineService().startTracker();
  void getVerifyService()
    .startListener()
    .catch((error) => {
      console.warn(
        `[bootstrap] Verify listener failed: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    });
}

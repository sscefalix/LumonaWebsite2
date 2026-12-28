import { sampleOnline } from "../../online";

const DEFAULT_STATUS_ADDRESS = "193.23.220.18:25569";
const statusAddress =
  process.env.MINECRAFT_STATUS_ADDRESS ?? DEFAULT_STATUS_ADDRESS;
const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const response = await fetch(
      `https://api.mcstatus.io/v2/status/java/${statusAddress}`,
      {
        next: { revalidate: 30 },
        signal: AbortSignal.timeout(6000),
      },
    );
    if (response.ok) {
      const payload: unknown = await response.json();
      return Response.json(sampleOnline(payload), {
        headers: NO_STORE_HEADERS,
      });
    }
  } catch {
    // Ошибка проверки не означает, что сервер пуст или выключен.
  }
  return Response.json(
    { state: "unknown" },
    { headers: NO_STORE_HEADERS, status: 503 },
  );
}

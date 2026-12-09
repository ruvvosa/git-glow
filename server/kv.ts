import type { DatabaseSchema } from "./store.js";

function getKvConfig(): { url: string; token: string; key: string } | null {
  const url = (
    process.env.UPSTASH_REDIS_REST_URL ||
    process.env.KV_REST_API_URL ||
    ""
  )
    .trim()
    .replace(/\/+$/, "");
  const token = (
    process.env.UPSTASH_REDIS_REST_TOKEN ||
    process.env.KV_REST_API_TOKEN ||
    ""
  ).trim();
  if (!url || !token) return null;
  const key = (process.env.GITCAT_KV_KEY || "gitcat:db:v1").trim();
  return { url, token, key };
}

export function isRemoteKvConfigured(): boolean {
  return getKvConfig() !== null;
}

export async function loadRemoteDatabase(): Promise<DatabaseSchema | null> {
  const cfg = getKvConfig();
  if (!cfg) return null;
  const res = await fetch(`${cfg.url}/get/${encodeURIComponent(cfg.key)}`, {
    headers: {
      Authorization: `Bearer ${cfg.token}`,
    },
    signal: AbortSignal.timeout(2500),
  });
  if (!res.ok) throw new Error("Remote KV read failed");
  const payload = (await res.json()) as { result?: unknown; error?: unknown };
  if (payload?.error) throw new Error("Remote KV read failed");
  if (payload?.result === null) return null;
  if (typeof payload?.result !== "string") {
    throw new Error("Invalid remote KV response");
  }
  const parsed = JSON.parse(payload.result) as DatabaseSchema;
  if (
    !parsed?.users ||
    typeof parsed.users !== "object" ||
    Array.isArray(parsed.users) ||
    !Array.isArray(parsed.auctions) ||
    !Array.isArray(parsed.guilds)
  ) {
    throw new Error("Invalid remote KV database");
  }
  return parsed;
}

export async function saveRemoteDatabase(
  data: DatabaseSchema
): Promise<boolean> {
  const cfg = getKvConfig();
  if (!cfg) return false;
  try {
    const res = await fetch(cfg.url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(["SET", cfg.key, JSON.stringify(data)]),
      signal: AbortSignal.timeout(2500),
    });
    return res.ok;
  } catch {
    return false;
  }
}

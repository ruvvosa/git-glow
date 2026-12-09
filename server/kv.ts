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
  if (!res.ok) throw new Error("원격 저장소를 읽을 수 없습니다.");
  const payload = (await res.json()) as { result?: string | null };
  if (payload.result === null) return null;
  if (typeof payload.result !== "string")
    throw new Error("잘못된 저장소 응답입니다.");
  const parsed = JSON.parse(payload.result) as DatabaseSchema;
  if (
    !parsed ||
    typeof parsed !== "object" ||
    !parsed.users ||
    !Array.isArray(parsed.auctions) ||
    !Array.isArray(parsed.guilds)
  ) {
    throw new Error("잘못된 저장 데이터입니다.");
  }
  return parsed;
}

// Legacy documents have no revision. A missing key is a distinct baseline.
const CAS = `
local raw = redis.call('GET', KEYS[1])
local rev = 'missing'
if raw then rev = cjson.decode(raw).storageRevision or 'legacy' end
if rev ~= ARGV[1] then return 0 end
redis.call('SET', KEYS[1], ARGV[2])
return 1`;

export async function saveRemoteDatabase(
  data: DatabaseSchema,
  expectedRevision: string | null,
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
      body: JSON.stringify([
        "EVAL",
        CAS,
        1,
        cfg.key,
        expectedRevision ?? "missing",
        JSON.stringify(data),
      ]),
      signal: AbortSignal.timeout(2500),
    });
    return res.ok && (await res.json()).result === 1;
  } catch {
    return false;
  }
}

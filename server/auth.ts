import crypto from "node:crypto";
import zlib from "node:zlib";
import type { Request, Response } from "express";
import {
  CAT_BY_TYPE,
  CAT_CATALOG,
  MINIGAME_BY_ID,
  type MinigameId,
} from "../shared/cats.js";
import type { OwnedCatView } from "../shared/catSvg.js";
import type { UserProfile } from "./store.js";

export const SESSION_COOKIE_NAME = "gitcat_session";
export const PROFILE_COOKIE_NAME = "gitcat_profile";
export const OAUTH_STATE_COOKIE_NAME = "gitcat_oauth_state";

export interface SessionPayload {
  username: string;
  accessToken?: string;
  exp: number;
}

const FALLBACK_DEV_SECRET = "gitcat-local-dev-secret-fallback-v1";

function getSecret(): string {
  return (
    process.env.SESSION_SECRET ||
    process.env.GITHUB_CLIENT_SECRET ||
    FALLBACK_DEV_SECRET
  );
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function base64UrlDecodeBuffer(input: string): Buffer {
  const padded =
    input.replace(/-/g, "+").replace(/_/g, "/") +
    "=".repeat((4 - (input.length % 4)) % 4);
  return Buffer.from(padded, "base64");
}

function signHmac(data: string): string {
  return base64UrlEncode(
    crypto.createHmac("sha256", getSecret()).update(data).digest()
  );
}

function verifySignedBlob(token: string | undefined): Buffer | null {
  if (!token) return null;
  const dot = token.indexOf(".");
  if (dot <= 0) return null;
  const encoded = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const expected = signHmac(encoded);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }
  try {
    return base64UrlDecodeBuffer(encoded);
  } catch {
    return null;
  }
}

export function createSessionToken(
  payload: Omit<SessionPayload, "exp">,
  ttlSeconds = 60 * 60 * 24 * 7
): string {
  const full: SessionPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const encoded = base64UrlEncode(JSON.stringify(full));
  const sig = signHmac(encoded);
  return `${encoded}.${sig}`;
}

export function verifySessionToken(
  token: string | undefined
): SessionPayload | null {
  const raw = verifySignedBlob(token);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw.toString("utf-8")) as SessionPayload;
    if (!parsed.username || typeof parsed.exp !== "number") return null;
    if (parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return parsed;
  } catch {
    return null;
  }
}

const GRADE_TO_CODE: Record<OwnedCatView["grade"], number> = {
  DEFAULT: 0,
  COLLABORATOR: 1,
  EVOLUTION: 2,
};
const CODE_TO_GRADE: Array<OwnedCatView["grade"]> = [
  "DEFAULT",
  "COLLABORATOR",
  "EVOLUTION",
];
const TYPE_TO_INDEX: Record<string, number> = Object.fromEntries(
  CAT_CATALOG.map((c, idx) => [c.type, idx])
);

type CompactCatTuple = [string, number | string, number, number, number, number];

interface CompactMinigamePayload {
  t?: number;
  d: string;
  e: number;
  p: number;
  c: MinigameId[];
  b: Partial<Record<MinigameId, number>>;
}

interface CompactProfilePayload {
  v: 1;
  u: string;
  r: number;
  a: string;
  b: string;
  c: number;
  w: number;
  m: number;
  p: number;
  eb: string;
  ob: string[];
  sq: string[];
  mg?: CompactMinigamePayload;
  pr: number;
  jg: string | null;
  gc: string | null;
  ts: string;
  cats: CompactCatTuple[];
}

function packProfile(
  user: UserProfile,
  maxCats: number,
  minimalText = false
): string {
  const selectedCats =
    user.cats.length <= maxCats ? user.cats : user.cats.slice(0, maxCats);
  const compact: CompactProfilePayload = {
    v: 1,
    u: user.username,
    r: user.revision ?? 1,
    a: minimalText ? "" : user.avatarUrl,
    b: minimalText ? "" : user.bio,
    c: user.contributions,
    w: user.weeklyContributions,
    m: user.claimedMilestones,
    p: user.points,
    eb: user.equippedBackground,
    ob: user.ownedBackgrounds,
    sq: Array.isArray(user.solvedQuizIds) ? user.solvedQuizIds : [],
    mg: user.minigame
      ? {
          d: user.minigame.dailyDate,
          e: user.minigame.dailyPointsEarned,
          p: user.minigame.dailyPlays,
          t: user.minigame.lastPlayedAtMs,
          c: user.minigame.clearedGameIds,
          b: minimalText ? {} : user.minigame.bestScores,
        }
      : undefined,
    pr: user.prismRewardClaimed ? 1 : 0,
    jg: user.joinedGuildId,
    gc: user.guildCatId,
    ts: minimalText ? "" : user.lastSyncedAt,
    cats: selectedCats.map((cat) => [
      cat.id,
      TYPE_TO_INDEX[cat.type] ?? cat.type,
      cat.level,
      cat.exp,
      cat.visible ? 1 : 0,
      GRADE_TO_CODE[cat.grade] ?? 0,
    ]),
  };
  const compressed = zlib.deflateRawSync(
    Buffer.from(JSON.stringify(compact), "utf-8")
  );
  const encoded = base64UrlEncode(compressed);
  const sig = signHmac(encoded);
  return `${encoded}.${sig}`;
}

export function encodeProfileSnapshot(user: UserProfile): string | null {
  const attempts: Array<[number, boolean]> = [
    [user.cats.length, false],
    [120, false],
    [80, true],
    [50, true],
    [30, true],
  ];
  for (const [limit, minimalText] of attempts) {
    const token = packProfile(user, limit, minimalText);
    if (token.length <= 3600) {
      return token;
    }
  }
  return null;
}

type CompactRenderCatTuple = [string, number | string, number, number, number];

interface CompactRenderPayload {
  v: 1;
  u: string;
  r: number;
  c: number;
  eb: string;
  cats: CompactRenderCatTuple[];
}

export function encodeRenderSnapshot(user: UserProfile): string | null {
  const visibleFirst = [
    ...user.cats.filter((c) => c.visible),
    ...user.cats.filter((c) => !c.visible),
  ];
  for (const limit of [Math.min(visibleFirst.length, 32), 20, 12]) {
    const compact: CompactRenderPayload = {
      v: 1,
      u: user.username,
      r: user.revision ?? 1,
      c: user.contributions,
      eb: user.equippedBackground,
      cats: visibleFirst.slice(0, limit).map((cat) => [
        cat.id,
        TYPE_TO_INDEX[cat.type] ?? cat.type,
        cat.level,
        cat.visible ? 1 : 0,
        GRADE_TO_CODE[cat.grade] ?? 0,
      ]),
    };
    const compressed = zlib.deflateRawSync(
      Buffer.from(JSON.stringify(compact), "utf-8")
    );
    const encoded = base64UrlEncode(compressed);
    const sig = signHmac(encoded);
    const token = `${encoded}.${sig}`;
    if (token.length <= 1600) {
      return token;
    }
  }
  return null;
}

export function decodeRenderSnapshot(
  token: string | undefined
): UserProfile | null {
  const compressed = verifySignedBlob(token);
  if (!compressed) return null;
  try {
    const inflated = zlib.inflateRawSync(compressed, {
      maxOutputLength: 131072,
    });
    const d = JSON.parse(inflated.toString("utf-8")) as CompactRenderPayload;
    if (!d || d.v !== 1 || typeof d.u !== "string" || !Array.isArray(d.cats)) {
      return null;
    }
    const now = new Date().toISOString();
    const cats: OwnedCatView[] = d.cats.map((tuple) => {
      const [id, typeRef, level, vis, gradeCode] = tuple;
      const resolvedType =
        typeof typeRef === "number"
          ? CAT_CATALOG[typeRef]?.type ?? "CHEESE_CAT"
          : String(typeRef);
      const sp = CAT_BY_TYPE[resolvedType] ?? CAT_CATALOG[0];
      const grade = CODE_TO_GRADE[gradeCode] ?? sp.grade;
      return {
        id: String(id),
        type: sp.type,
        level: Math.max(1, Number(level) || 1),
        exp: 0,
        visible: vis === 1,
        dropRate: sp.dropRate,
        grade,
        acquiredAt: now,
      };
    });

    return {
      username: d.u,
      revision: Number(d.r) || 1,
      avatarUrl: `https://avatars.githubusercontent.com/${encodeURIComponent(d.u)}`,
      bio: "GitCat 고양이 집사",
      contributions: Number(d.c) || 0,
      weeklyContributions: 0,
      claimedMilestones: 0,
      points: 0,
      equippedBackground: d.eb || "TWILIGHT_CLOUD",
      ownedBackgrounds: [d.eb || "TWILIGHT_CLOUD"],
      cats,
      solvedQuizIds: [],
      prismRewardClaimed: false,
      joinedGuildId: null,
      guildCatId: null,
      lastSyncedAt: now,
    };
  } catch {
    return null;
  }
}

export function decodeProfileSnapshot(
  token: string | undefined
): UserProfile | null {
  const compressed = verifySignedBlob(token);
  if (!compressed) return null;
  try {
    const inflated = zlib.inflateRawSync(compressed, {
      maxOutputLength: 262144,
    });
    const d = JSON.parse(inflated.toString("utf-8")) as CompactProfilePayload;
    if (!d || d.v !== 1 || typeof d.u !== "string" || !Array.isArray(d.cats)) {
      return null;
    }
    const cats: OwnedCatView[] = d.cats.map((tuple) => {
      const [id, typeRef, level, exp, vis, gradeCode] = tuple;
      const resolvedType =
        typeof typeRef === "number"
          ? CAT_CATALOG[typeRef]?.type ?? "CHEESE_CAT"
          : String(typeRef);
      const sp = CAT_BY_TYPE[resolvedType] ?? CAT_CATALOG[0];
      const grade = CODE_TO_GRADE[gradeCode] ?? sp.grade;
      return {
        id: String(id),
        type: sp.type,
        level: Math.max(1, Number(level) || 1),
        exp: Number(exp) || 0,
        visible: vis === 1,
        dropRate: sp.dropRate,
        grade,
        acquiredAt: d.ts || new Date().toISOString(),
      };
    });

    return {
      username: d.u,
      revision: Number(d.r) || 1,
      avatarUrl: d.a || `https://avatars.githubusercontent.com/${encodeURIComponent(d.u)}`,
      bio: d.b || "GitCat 고양이 집사",
      contributions: Number(d.c) || 0,
      weeklyContributions: Number(d.w) || 0,
      claimedMilestones: Number(d.m) || 0,
      points: Number(d.p) || 0,
      equippedBackground: d.eb || "TWILIGHT_CLOUD",
      ownedBackgrounds: Array.isArray(d.ob) && d.ob.length > 0 ? d.ob : ["TWILIGHT_CLOUD"],
      cats,
      solvedQuizIds: Array.isArray(d.sq) ? d.sq : [],
      minigame: d.mg
        ? {
            dailyDate: typeof d.mg.d === "string" ? d.mg.d : "",
            dailyPointsEarned: Math.max(0, Number(d.mg.e) || 0),
            dailyPlays: Math.max(0, Number(d.mg.p) || 0),
            ...(Number.isFinite(d.mg.t) ? { lastPlayedAtMs: d.mg.t } : {}),
            clearedGameIds: Array.isArray(d.mg.c)
              ? d.mg.c.filter((id): id is MinigameId => Object.hasOwn(MINIGAME_BY_ID, id))
              : [],
            bestScores:
              d.mg.b && typeof d.mg.b === "object" ? { ...d.mg.b } : {},
          }
        : undefined,
      prismRewardClaimed: d.pr === 1,
      joinedGuildId: d.jg ?? null,
      guildCatId: d.gc ?? null,
      lastSyncedAt: d.ts || new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function parseCookies(req: Request): Record<string, string> {
  const header = req.headers.cookie;
  if (!header) return {};
  const result: Record<string, string> = {};
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    try {
      result[key] = decodeURIComponent(val);
    } catch {
      result[key] = val;
    }
  }
  return result;
}

export function getRequestOrigin(req: Request): string {
  const protoHeader = req.headers["x-forwarded-proto"];
  const proto =
    typeof protoHeader === "string"
      ? protoHeader.split(",")[0].trim()
      : req.protocol || "http";
  const hostHeader = req.headers["x-forwarded-host"];
  const host =
    typeof hostHeader === "string"
      ? hostHeader.split(",")[0].trim()
      : req.get("host") || "localhost:3000";
  return `${proto}://${host}`;
}

export function isHttpsRequest(req: Request): boolean {
  const protoHeader = req.headers["x-forwarded-proto"];
  if (typeof protoHeader === "string") {
    return protoHeader.split(",")[0].trim() === "https";
  }
  return req.protocol === "https";
}

export function setCookieHeader(
  res: Response,
  name: string,
  value: string,
  options: { maxAge: number; secure: boolean }
): void {
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${options.maxAge}`,
  ];
  if (options.secure) parts.push("Secure");
  res.append("Set-Cookie", parts.join("; "));
}

export function isOAuthConfigured(): boolean {
  return Boolean(
    process.env.GITHUB_CLIENT_ID?.trim() &&
      process.env.GITHUB_CLIENT_SECRET?.trim()
  );
}

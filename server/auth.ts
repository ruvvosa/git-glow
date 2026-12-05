import crypto from "node:crypto";
import type { Request, Response } from "express";

export const SESSION_COOKIE_NAME = "gitpet_session";
export const OAUTH_STATE_COOKIE_NAME = "gitpet_oauth_state";

export interface SessionPayload {
  username: string;
  accessToken?: string;
  exp: number;
}

const EPHEMERAL_DEV_SECRET = crypto.randomBytes(32).toString("hex");

function getSecret(): string {
  return process.env.SESSION_SECRET || process.env.GITHUB_CLIENT_SECRET || EPHEMERAL_DEV_SECRET;
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function base64UrlDecode(input: string): string {
  const padded = input.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (input.length % 4)) % 4);
  return Buffer.from(padded, "base64").toString("utf-8");
}

function signHmac(data: string): string {
  return base64UrlEncode(
    crypto.createHmac("sha256", getSecret()).update(data).digest()
  );
}

export function createSessionToken(payload: Omit<SessionPayload, "exp">, ttlSeconds = 60 * 60 * 24 * 7): string {
  const full: SessionPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const encoded = base64UrlEncode(JSON.stringify(full));
  const sig = signHmac(encoded);
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string | undefined): SessionPayload | null {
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
    const parsed = JSON.parse(base64UrlDecode(encoded)) as SessionPayload;
    if (!parsed.username || typeof parsed.exp !== "number") return null;
    if (parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return parsed;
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

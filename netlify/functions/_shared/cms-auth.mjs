import crypto from "node:crypto";
import { env, ensureCmsSchema, getDb, rows } from "./cms-db.mjs";

const COOKIE_NAME = "skylive_admin_session";
const SESSION_AGE = 60 * 60 * 8;
const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 5;

export function json(body, status = 200, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...headers,
    },
  });
}

function safeEqual(left, right) {
  const a = Buffer.from(String(left));
  const b = Buffer.from(String(right));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function sign(payload) {
  return crypto.createHmac("sha256", env("ADMIN_PASSWORD")).update(payload).digest("base64url");
}

function parseCookies(header = "") {
  return Object.fromEntries(header.split(";").map((part) => part.trim()).filter(Boolean).map((part) => {
    const index = part.indexOf("=");
    return index < 0 ? [part, ""] : [part.slice(0, index), decodeURIComponent(part.slice(index + 1))];
  }));
}

export function adminConfigured() {
  return Boolean(env("ADMIN_USERNAME") && env("ADMIN_PASSWORD"));
}

export function verifyAdminPassword(password) {
  return safeEqual(String(password || ""), env("ADMIN_PASSWORD"));
}

export function sessionCookie(username, requestUrl) {
  const expiresAt = Math.floor(Date.now() / 1000) + SESSION_AGE;
  const payload = Buffer.from(JSON.stringify({ username, expiresAt })).toString("base64url");
  const secure = new URL(requestUrl).hostname !== "localhost";
  return `${COOKIE_NAME}=${payload}.${sign(payload)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${SESSION_AGE}${secure ? "; Secure" : ""}`;
}

export function expiredCookie(requestUrl) {
  const secure = new URL(requestUrl).hostname !== "localhost";
  return `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${secure ? "; Secure" : ""}`;
}

export function getAdminSession(request) {
  if (!adminConfigured()) return null;
  const token = parseCookies(request.headers.get("cookie") || "")[COOKIE_NAME];
  if (!token) return null;
  const [payload, signature] = token.split(".");
  if (!payload || !signature || !safeEqual(signature, sign(payload))) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (data.expiresAt < Math.floor(Date.now() / 1000)) return null;
    if (!safeEqual(String(data.username).toLowerCase(), env("ADMIN_USERNAME").toLowerCase())) return null;
    return { username: env("ADMIN_USERNAME") };
  } catch {
    return null;
  }
}

export function requireAdmin(request) {
  const admin = getAdminSession(request);
  return admin ? { admin } : { response: json({ error: "Connexion administrateur requise." }, 401) };
}

export function validateMutationOrigin(request) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  return origin === new URL(request.url).origin;
}

export async function getLoginState(key) {
  await ensureCmsSchema();
  const result = rows(await getDb().sql`SELECT attempts, window_started, blocked_until
    FROM admin_login_attempts WHERE attempt_key = ${key} LIMIT 1`)[0];
  if (!result) return { attempts: 0, blocked: false };
  return {
    attempts: Number(result.attempts) || 0,
    blocked: result.blocked_until ? new Date(result.blocked_until).getTime() > Date.now() : false,
    windowStarted: new Date(result.window_started).getTime(),
  };
}

export async function recordLoginFailure(key) {
  const db = getDb();
  const state = await getLoginState(key);
  const resetWindow = !state.windowStarted || Date.now() - state.windowStarted > WINDOW_MS;
  const attempts = resetWindow ? 1 : state.attempts + 1;
  const blockedUntil = attempts >= MAX_ATTEMPTS ? new Date(Date.now() + WINDOW_MS).toISOString() : null;
  await db.sql`INSERT INTO admin_login_attempts (attempt_key, attempts, window_started, blocked_until)
    VALUES (${key}, ${attempts}, NOW(), ${blockedUntil})
    ON CONFLICT (attempt_key) DO UPDATE SET
      attempts = ${attempts},
      window_started = CASE WHEN ${resetWindow} THEN NOW() ELSE admin_login_attempts.window_started END,
      blocked_until = ${blockedUntil}`;
  return { attempts, blocked: Boolean(blockedUntil) };
}

export async function clearLoginFailures(key) {
  await ensureCmsSchema();
  await getDb().sql`DELETE FROM admin_login_attempts WHERE attempt_key = ${key}`;
}

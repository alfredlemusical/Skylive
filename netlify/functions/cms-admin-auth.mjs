import {
  adminConfigured,
  clearLoginFailures,
  expiredCookie,
  getAdminSession,
  getLoginState,
  json,
  recordLoginFailure,
  sessionCookie,
  validateMutationOrigin,
  verifyAdminPassword,
} from "./_shared/cms-auth.mjs";
import { checkDatabaseHealth, ensureCmsSchema, env } from "./_shared/cms-db.mjs";

export default async function handler(request, context) {
  const action = context.params.action;
  if (!adminConfigured()) return json({ error: "L’administration n’est pas configurée." }, 503);

  // Netlify's dynamic /api/admin/:action route also catches /api/admin/media.
  // Delegate those requests to the Blobs-backed media handler before handling auth actions.
  if (action === "media") {
    const { default: mediaHandler } = await import("./cms-media.mjs");
    return mediaHandler(request, context);
  }

  if (action === "health" && request.method === "GET") {
    const auth = getAdminSession(request);
    if (!auth) return json({ error: "Connexion administrateur requise." }, 401);
    try {
      await ensureCmsSchema();
      const health = await checkDatabaseHealth();
      return health.ok
        ? json(health)
        : json({ ok: false, error: "Le schéma de production est absent.", ...health }, 503);
    } catch (error) {
      console.error("cms-health database unavailable", { name: error?.name, message: error?.message });
      return json({ ok: false, error: "La base de données persistante est inaccessible. Vérifiez la base attachée au site Netlify et ses variables d’environnement." }, 503);
    }
  }

  if (action === "session" && request.method === "GET") {
    const admin = getAdminSession(request);
    return admin ? json({ authenticated: true, admin }) : json({ authenticated: false }, 401);
  }

  if (action === "logout" && request.method === "POST") {
    if (!validateMutationOrigin(request)) return json({ error: "Origine refusée." }, 403);
    return json({ authenticated: false }, 200, { "Set-Cookie": expiredCookie(request.url) });
  }

  if (action !== "login" || request.method !== "POST") {
    return json({ error: "Méthode non autorisée." }, 405);
  }
  if (!validateMutationOrigin(request)) return json({ error: "Origine refusée." }, 403);

  let credentials;
  try {
    credentials = await request.json();
  } catch {
    return json({ error: "Requête invalide." }, 400);
  }

  const username = String(credentials.username || "").trim();
  const ip = context.ip || request.headers.get("x-nf-client-connection-ip") || "unknown";
  const attemptKey = `${ip}:${username.toLowerCase()}`.slice(0, 240);
  const state = await getLoginState(attemptKey);
  if (state.blocked) return json({ error: "Trop de tentatives. Réessayez dans 15 minutes." }, 429);

  const validUsername = username.toLowerCase() === env("ADMIN_USERNAME").toLowerCase();
  const validPassword = verifyAdminPassword(credentials.password);
  if (!validUsername || !validPassword) {
    await recordLoginFailure(attemptKey);
    return json({ error: "Identifiant ou mot de passe incorrect." }, 401);
  }

  await clearLoginFailures(attemptKey);
  return json(
    { authenticated: true, admin: { username: env("ADMIN_USERNAME") } },
    200,
    { "Set-Cookie": sessionCookie(env("ADMIN_USERNAME"), request.url) }
  );
}

export const config = {
  path: "/api/admin/:action",
  method: ["GET", "POST"],
};

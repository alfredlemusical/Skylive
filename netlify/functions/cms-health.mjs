import { json, requireAdmin } from "./_shared/cms-auth.mjs";
import { checkDatabaseHealth, ensureCmsSchema } from "./_shared/cms-db.mjs";

export default async function handler(request) {
  const auth = requireAdmin(request);
  if (auth.response) return auth.response;
  if (request.method !== "GET") return json({ error: "Méthode non autorisée." }, 405);
  try {
    await ensureCmsSchema();
    const health = await checkDatabaseHealth();
    if (!health.ok) return json({ ok: false, error: "Le schéma de production est absent.", ...health }, 503);
    return json(health);
  } catch (error) {
    console.error("cms-health database unavailable", { name: error?.name, message: error?.message });
    return json({ ok: false, error: "La base de données persistante est inaccessible. Vérifiez la base attachée au site Netlify et ses variables d’environnement." }, 503);
  }
}

export const config = { path: "/api/admin/health", method: ["GET"] };

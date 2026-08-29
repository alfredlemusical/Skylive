import { getCmsContent } from "./_shared/cms-db.mjs";
import { json } from "./_shared/cms-auth.mjs";

export default async function handler(request, context) {
  if (request.method !== "GET") return json({ error: "Méthode non autorisée." }, 405, { Allow: "GET" });
  try {
    const content = await getCmsContent();
    const scope = context.params.scope || "all";
    if (scope === "all") return json(content);
    if (scope === "pages") return json({ pages: content.pages });
    if (scope === "projects") return json({ projects: content.projects });
    if (scope === "artists") return json({ artists: content.artists });
    if (scope === "dates") return json({ dates: content.dates });
    if (scope === "castings") return json({ castings: content.castings });
    return json({ error: "Contenu introuvable." }, 404);
  } catch (error) {
    console.error("cms-content", error);
    return json({ error: "Le contenu est temporairement indisponible." }, 503);
  }
}

export const config = {
  path: "/api/content/:scope",
  method: ["GET"],
};

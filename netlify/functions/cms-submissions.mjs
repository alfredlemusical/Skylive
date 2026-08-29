import { json, requireAdmin } from "./_shared/cms-auth.mjs";
import { env } from "./_shared/cms-db.mjs";

export default async function handler(request) {
  const auth = requireAdmin(request);
  if (auth.response) return auth.response;
  if (request.method !== "GET") return json({ error: "Méthode non autorisée." }, 405);

  const siteId = env("NETLIFY_SITE_ID");
  const token = env("NETLIFY_ACCESS_TOKEN");
  if (!siteId || !token) {
    return json({ configured: false, submissions: [], error: "Configurez NETLIFY_SITE_ID et NETLIFY_ACCESS_TOKEN." });
  }

  const formName = new URL(request.url).searchParams.get("form");
  if (!["contact", "candidature-casting"].includes(formName)) return json({ error: "Formulaire inconnu." }, 400);
  const headers = { Authorization: `Bearer ${token}`, Accept: "application/json" };
  const formsResponse = await fetch(`https://api.netlify.com/api/v1/sites/${encodeURIComponent(siteId)}/forms`, { headers });
  if (!formsResponse.ok) return json({ error: "Impossible de lire les formulaires Netlify." }, 502);
  const forms = await formsResponse.json();
  const form = forms.find((item) => item.name === formName);
  if (!form) return json({ configured: true, submissions: [] });

  const submissionsResponse = await fetch(`https://api.netlify.com/api/v1/forms/${encodeURIComponent(form.id)}/submissions`, { headers });
  if (!submissionsResponse.ok) return json({ error: "Impossible de lire les soumissions." }, 502);
  const submissions = await submissionsResponse.json();
  return json({
    configured: true,
    submissions: submissions.slice(0, 100).map((submission) => ({
      id: submission.id,
      createdAt: submission.created_at,
      number: submission.number,
      data: submission.data || {},
    })),
  });
}

export const config = {
  path: "/api/admin/submissions",
  method: ["GET"],
};

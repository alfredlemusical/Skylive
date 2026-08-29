import crypto from "node:crypto";
import { json, requireAdmin, validateMutationOrigin } from "./_shared/cms-auth.mjs";
import { cleanList, ensureCmsSchema, getCmsContent, getDb, rows, slugify } from "./_shared/cms-db.mjs";

const PAGE_KEYS = new Set(["common", "home", "projects", "artists", "casting", "about"]);
const ARTIST_LAYOUTS = new Set(["classic", "gallery-first", "portrait-focus"]);
const ABOUT_LAYOUTS = new Set(["text-only", "image-left", "image-right"]);
const IMAGE_EXTENSIONS = /\.(?:avif|gif|jpe?g|png|webp)$/i;

function text(value, max = 1200) {
  return String(value || "").trim().slice(0, max);
}

function bool(value, fallback = false) {
  return typeof value === "boolean" ? value : fallback;
}

function dateValue(value) {
  const result = String(value || "").trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(result) ? result : "";
}

function timeValue(value) {
  const result = String(value || "").trim();
  return /^\d{2}:\d{2}$/.test(result) ? result : "";
}

function publicUrl(value) {
  const result = text(value, 600);
  return !result || /^https?:\/\//i.test(result) ? result : "";
}

export function youtubeVideoId(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return "";
    const host = url.hostname.toLowerCase().replace(/^www\./, "");
    if (host === "youtu.be") return /^[\w-]{6,20}$/.test(url.pathname.slice(1).split("/")[0]) ? url.pathname.slice(1).split("/")[0] : "";
    if (!["youtube.com", "m.youtube.com", "youtube-nocookie.com"].includes(host)) return "";
    if (url.pathname === "/watch") {
      const id = url.searchParams.get("v") || "";
      return /^[\w-]{6,20}$/.test(id) ? id : "";
    }
    const match = url.pathname.match(/^\/(?:embed|shorts)\/([\w-]{6,20})(?:\/|$)/);
    return match?.[1] || "";
  } catch {
    return "";
  }
}

export function normalizeArtistGallery(value) {
  const lines = (Array.isArray(value) ? value : String(value || "").split(/\r?\n/))
    .map((item) => typeof item === "string" ? item.trim() : String(item?.url || "").trim())
    .filter(Boolean);
  if (lines.length > 12) throw new Error("La galerie est limitée à 12 médias.");
  const seen = new Set();
  const gallery = [];
  for (let index = 0; index < lines.length; index += 1) {
    const url = lines[index];
    if (url.length > 600 || /[<>]/.test(url)) throw new Error(`Lien ${index + 1} invalide.`);
    const videoId = youtubeVideoId(url);
    let item;
    if (videoId) {
      item = { type: "youtube", url, videoId };
    } else if (/^\/api\/media\/[a-f0-9-]{36}$/i.test(url)) {
      item = { type: "image", url };
    } else {
      try {
        const parsed = new URL(url);
        if (parsed.protocol !== "https:" || !IMAGE_EXTENSIONS.test(parsed.pathname)) throw new Error();
        item = { type: "image", url };
      } catch {
        throw new Error(`Le lien ${index + 1} doit être une image HTTPS, une image de la médiathèque ou une vidéo YouTube.`);
      }
    }
    const key = `${item.type}:${item.type === "youtube" ? item.videoId : item.url}`;
    if (!seen.has(key)) {
      seen.add(key);
      gallery.push(item);
    }
  }
  return gallery;
}

async function validateGalleryMedia(gallery) {
  const db = getDb();
  for (const item of gallery) {
    const match = item.type === "image" ? item.url.match(/^\/api\/media\/([a-f0-9-]{36})$/i) : null;
    if (!match) continue;
    const media = rows(await db.sql`SELECT id FROM media WHERE id = ${match[1]} AND archived = FALSE LIMIT 1`)[0];
    if (!media) throw new Error(`L’image de médiathèque « ${item.url} » est introuvable ou archivée.`);
  }
}

function normalizeAboutImage(value) {
  const url = text(value, 600);
  if (!url) return "";
  if (/^\/api\/media\/[a-f0-9-]{36}$/i.test(url)) return url;
  if (/^assets\/[\w ./'-]+\.(?:avif|gif|jpe?g|png|webp)$/i.test(url) && !url.includes("..")) return url;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" && IMAGE_EXTENSIONS.test(parsed.pathname) ? url : "";
  } catch {
    return "";
  }
}

export function normalizeAboutContent(value) {
  const content = value && typeof value === "object" ? value : {};
  const rawBlocks = Array.isArray(content.blocks) ? content.blocks : [];
  if (rawBlocks.length > 10) throw new Error("La page À propos est limitée à 10 blocs.");
  const blocks = rawBlocks.map((block, index) => {
    const body = text(block?.body, 3000);
    const imageUrl = normalizeAboutImage(block?.imageUrl);
    if (!body) throw new Error(`Le texte du bloc ${index + 1} est obligatoire.`);
    if (text(block?.imageUrl, 600) && !imageUrl) throw new Error(`L’image du bloc ${index + 1} est invalide.`);
    const imageAlt = imageUrl ? text(block?.imageAlt, 180) : "";
    if (imageUrl && !imageAlt) throw new Error(`Le texte alternatif de l’image du bloc ${index + 1} est obligatoire.`);
    const requestedLayout = String(block?.layout || "");
    return {
      id: /^[\w-]{1,80}$/.test(String(block?.id || "")) ? String(block.id) : crypto.randomUUID(),
      title: text(block?.title, 160),
      body,
      imageUrl,
      imageAlt,
      layout: ABOUT_LAYOUTS.has(requestedLayout) ? requestedLayout : (imageUrl ? "image-left" : "text-only"),
    };
  });
  return {
    eyebrow: text(content.eyebrow, 80),
    title: text(content.title, 180),
    intro: text(content.intro, 800),
    blocks,
  };
}

async function validateAboutMedia(content) {
  const urls = content.blocks.map((block) => block.imageUrl).filter(Boolean);
  const gallery = urls.map((url) => ({ type: "image", url }));
  await validateGalleryMedia(gallery);
}

async function uniqueSlug(table, name) {
  const db = getDb();
  const base = slugify(name) || "contenu";
  let candidate = base;
  for (let suffix = 2; suffix < 100; suffix += 1) {
    const found = table === "projects"
      ? rows(await db.sql`SELECT id FROM projects WHERE slug = ${candidate} LIMIT 1`)
      : rows(await db.sql`SELECT id FROM artists WHERE slug = ${candidate} LIMIT 1`);
    if (!found.length) return candidate;
    candidate = `${base}-${suffix}`;
  }
  return `${base}-${crypto.randomUUID().slice(0, 8)}`;
}

async function replaceProjectArtists(projectId, artistSlugs) {
  const db = getDb();
  await db.sql`DELETE FROM project_artists WHERE project_id = ${projectId}`;
  for (const slug of cleanList(artistSlugs, 50)) {
    await db.sql`INSERT INTO project_artists (project_id, artist_id)
      SELECT ${projectId}, id FROM artists WHERE slug = ${slug} AND archived = FALSE
      ON CONFLICT DO NOTHING`;
  }
}

async function replaceArtistProjects(artistId, projectSlugs) {
  const db = getDb();
  await db.sql`DELETE FROM project_artists WHERE artist_id = ${artistId}`;
  for (const slug of cleanList(projectSlugs, 50)) {
    await db.sql`INSERT INTO project_artists (project_id, artist_id)
      SELECT id, ${artistId} FROM projects WHERE slug = ${slug} AND archived = FALSE
      ON CONFLICT DO NOTHING`;
  }
}

async function handler(request, context) {
  const auth = requireAdmin(request);
  if (auth.response) return auth.response;
  if (request.method !== "GET" && !validateMutationOrigin(request)) return json({ error: "Origine refusée." }, 403);

  await ensureCmsSchema();
  const db = getDb();
  const resource = context.params.resource;
  const id = context.params.id || "";
  const permanentDelete = request.method === "DELETE"
    && new URL(request.url).searchParams.get("permanent") === "true";

  if (request.method === "GET") {
    const content = await getCmsContent({ includeArchived: true });
    if (resource === "all") return json(content);
    if (resource === "pages") return json({ pages: content.pages });
    if (resource === "projects") return json({ projects: content.projects });
    if (resource === "artists") return json({ artists: content.artists });
    if (resource === "dates") return json({ dates: content.dates });
    if (resource === "castings") return json({ castings: content.castings });
    return json({ error: "Ressource introuvable." }, 404);
  }

  let payload = {};
  if (request.method === "POST" || request.method === "PUT") {
    try {
      payload = await request.json();
    } catch {
      return json({ error: "Requête JSON invalide." }, 400);
    }
  }

  if (resource === "pages" && request.method === "PUT") {
    if (!PAGE_KEYS.has(id)) return json({ error: "Page inconnue." }, 404);
    let content = payload.content && typeof payload.content === "object" ? payload.content : {};
    if (id === "about") {
      try {
        content = normalizeAboutContent(content);
        await validateAboutMedia(content);
      } catch (error) {
        return json({ error: error.message }, 400);
      }
    }
    if (JSON.stringify(content).length > 30000) return json({ error: "Le contenu de la page est trop volumineux." }, 400);
    await db.sql`INSERT INTO site_pages (page_key, content, updated_at)
      VALUES (${id}, ${JSON.stringify(content)}::jsonb, NOW())
      ON CONFLICT (page_key) DO UPDATE SET content = ${JSON.stringify(content)}::jsonb, updated_at = NOW()`;
    return json({ saved: true, pageKey: id, content });
  }

  if (resource === "projects" && request.method === "POST") {
    if (!text(payload.name, 120)) return json({ error: "Le titre du projet est obligatoire." }, 400);
    if (!text(payload.imageAlt, 180)) return json({ error: "Le texte alternatif de l’image est obligatoire." }, 400);
    const projectId = crypto.randomUUID();
    const slug = await uniqueSlug("projects", payload.name);
    await db.sql`INSERT INTO projects (
      id, slug, name, status, categories, summary, description, image_url, image_alt,
      sort_order, featured, published, archived
    ) VALUES (
      ${projectId}, ${slug}, ${text(payload.name, 120)}, ${text(payload.status, 80)},
      ${JSON.stringify(cleanList(payload.categories))}::jsonb, ${text(payload.summary, 500)},
      ${text(payload.description, 4000)}, ${text(payload.imageUrl, 600)}, ${text(payload.imageAlt, 180)},
      ${Number.parseInt(payload.sortOrder, 10) || 999}, ${bool(payload.featured)}, ${bool(payload.published, true)}, FALSE
    )`;
    await replaceProjectArtists(projectId, payload.artistSlugs);
    return json({ saved: true, id: projectId, slug }, 201);
  }

  if (resource === "projects" && id && request.method === "PUT") {
    const current = rows(await db.sql`SELECT id FROM projects WHERE id = ${id} LIMIT 1`)[0];
    if (!current) return json({ error: "Projet introuvable." }, 404);
    if (!text(payload.name, 120) || !text(payload.imageAlt, 180)) return json({ error: "Titre et texte alternatif obligatoires." }, 400);
    await db.sql`UPDATE projects SET
      name = ${text(payload.name, 120)}, status = ${text(payload.status, 80)},
      categories = ${JSON.stringify(cleanList(payload.categories))}::jsonb,
      summary = ${text(payload.summary, 500)}, description = ${text(payload.description, 4000)},
      image_url = ${text(payload.imageUrl, 600)}, image_alt = ${text(payload.imageAlt, 180)},
      sort_order = ${Number.parseInt(payload.sortOrder, 10) || 999},
      featured = ${bool(payload.featured)}, published = ${bool(payload.published, true)},
      archived = CASE WHEN ${bool(payload.published, true)} THEN FALSE ELSE archived END,
      updated_at = NOW() WHERE id = ${id}`;
    await replaceProjectArtists(id, payload.artistSlugs);
    return json({ saved: true, id });
  }

  if (resource === "projects" && id && request.method === "DELETE") {
    if (permanentDelete) {
      const deleted = rows(await db.sql`DELETE FROM projects WHERE id = ${id} RETURNING id`)[0];
      return deleted
        ? json({ deleted: true, id })
        : json({ error: "Projet introuvable." }, 404);
    }
    await db.sql`UPDATE projects SET archived = TRUE, published = FALSE, updated_at = NOW() WHERE id = ${id}`;
    return json({ archived: true, id });
  }

  if (resource === "artists" && request.method === "POST") {
    if (!text(payload.name, 120)) return json({ error: "Le nom de l’artiste est obligatoire." }, 400);
    if (!text(payload.imageAlt, 180)) return json({ error: "Le texte alternatif de l’image est obligatoire." }, 400);
    const artistId = crypto.randomUUID();
    const slug = await uniqueSlug("artists", payload.name);
    let gallery;
    try {
      gallery = normalizeArtistGallery(payload.gallery);
      await validateGalleryMedia(gallery);
    } catch (error) {
      return json({ error: error.message }, 400);
    }
    const layout = ARTIST_LAYOUTS.has(payload.layout) ? payload.layout : "classic";
    await db.sql`INSERT INTO artists (
      id, slug, name, status, disciplines, intro, description, image_url, image_alt,
      gallery, layout, sort_order, published, archived
    ) VALUES (
      ${artistId}, ${slug}, ${text(payload.name, 120)}, ${text(payload.status, 80)},
      ${JSON.stringify(cleanList(payload.disciplines))}::jsonb, ${text(payload.intro, 500)},
      ${text(payload.description, 4000)}, ${text(payload.imageUrl, 600)}, ${text(payload.imageAlt, 180)},
      ${JSON.stringify(gallery)}::jsonb, ${layout},
      ${Number.parseInt(payload.sortOrder, 10) || 999}, ${bool(payload.published, true)}, FALSE
    )`;
    await replaceArtistProjects(artistId, payload.projectSlugs);
    return json({ saved: true, id: artistId, slug }, 201);
  }

  if (resource === "artists" && id && request.method === "PUT") {
    const current = rows(await db.sql`SELECT id FROM artists WHERE id = ${id} LIMIT 1`)[0];
    if (!current) return json({ error: "Artiste introuvable." }, 404);
    if (!text(payload.name, 120) || !text(payload.imageAlt, 180)) return json({ error: "Nom et texte alternatif obligatoires." }, 400);
    let gallery;
    try {
      gallery = normalizeArtistGallery(payload.gallery);
      await validateGalleryMedia(gallery);
    } catch (error) {
      return json({ error: error.message }, 400);
    }
    const layout = ARTIST_LAYOUTS.has(payload.layout) ? payload.layout : "classic";
    await db.sql`UPDATE artists SET
      name = ${text(payload.name, 120)}, status = ${text(payload.status, 80)},
      disciplines = ${JSON.stringify(cleanList(payload.disciplines))}::jsonb,
      intro = ${text(payload.intro, 500)}, description = ${text(payload.description, 4000)},
      image_url = ${text(payload.imageUrl, 600)}, image_alt = ${text(payload.imageAlt, 180)},
      gallery = ${JSON.stringify(gallery)}::jsonb, layout = ${layout},
      sort_order = ${Number.parseInt(payload.sortOrder, 10) || 999},
      published = ${bool(payload.published, true)},
      archived = CASE WHEN ${bool(payload.published, true)} THEN FALSE ELSE archived END,
      updated_at = NOW() WHERE id = ${id}`;
    await replaceArtistProjects(id, payload.projectSlugs);
    return json({ saved: true, id });
  }

  if (resource === "artists" && id && request.method === "DELETE") {
    if (permanentDelete) {
      const deleted = rows(await db.sql`DELETE FROM artists WHERE id = ${id} RETURNING id`)[0];
      return deleted
        ? json({ deleted: true, id })
        : json({ error: "Artiste introuvable." }, 404);
    }
    await db.sql`UPDATE artists SET archived = TRUE, published = FALSE, updated_at = NOW() WHERE id = ${id}`;
    return json({ archived: true, id });
  }

  if (resource === "castings" && (request.method === "POST" || request.method === "PUT")) {
    const project = rows(await db.sql`SELECT id FROM projects
      WHERE slug = ${text(payload.projectSlug, 80)} AND archived = FALSE LIMIT 1`)[0];
    if (!project) return json({ error: "Le projet sélectionné est introuvable ou archivé." }, 400);
    const roleTitle = text(payload.roleTitle, 120);
    const description = text(payload.description, 1200);
    const profile = text(payload.profile, 1200);
    const city = text(payload.city, 120);
    const deadline = text(payload.deadline, 10);
    const status = payload.status === "closed" ? "closed" : "open";
    if (!roleTitle || !description || !profile || !city) {
      return json({ error: "Le projet, le rôle, la description, le profil recherché et la ville sont obligatoires." }, 400);
    }
    if (deadline && !dateValue(deadline)) return json({ error: "La date limite est invalide." }, 400);

    if (request.method === "POST") {
      const castingId = crypto.randomUUID();
      await db.sql`INSERT INTO castings (
        id, project_id, role_title, description, profile, city, deadline, status, archived
      ) VALUES (
        ${castingId}, ${project.id}, ${roleTitle}, ${description}, ${profile}, ${city},
        ${deadline || null}, ${status}, FALSE
      )`;
      return json({ saved: true, id: castingId }, 201);
    }

    const current = rows(await db.sql`SELECT id FROM castings WHERE id = ${id} LIMIT 1`)[0];
    if (!current) return json({ error: "Casting introuvable." }, 404);
    await db.sql`UPDATE castings SET
      project_id = ${project.id}, role_title = ${roleTitle}, description = ${description},
      profile = ${profile}, city = ${city}, deadline = ${deadline || null}, status = ${status},
      archived = FALSE,
      updated_at = NOW() WHERE id = ${id}`;
    return json({ saved: true, id });
  }

  if (resource === "castings" && id && request.method === "DELETE") {
    if (permanentDelete) {
      const deleted = rows(await db.sql`DELETE FROM castings WHERE id = ${id} RETURNING id`)[0];
      return deleted ? json({ deleted: true, id }) : json({ error: "Casting introuvable." }, 404);
    }
    const archived = rows(await db.sql`UPDATE castings SET archived = TRUE, updated_at = NOW()
      WHERE id = ${id} RETURNING id`)[0];
    return archived ? json({ archived: true, id }) : json({ error: "Casting introuvable." }, 404);
  }

  if (resource === "dates" && request.method === "POST") {
    const project = rows(await db.sql`SELECT id FROM projects WHERE slug = ${text(payload.projectSlug, 80)} AND archived = FALSE LIMIT 1`)[0];
    if (!project) return json({ error: "Le spectacle sélectionné est introuvable." }, 400);
    if (!dateValue(payload.date) || !text(payload.venue, 160) || !text(payload.city, 120)) {
      return json({ error: "Le spectacle, la date, la salle et la ville sont obligatoires." }, 400);
    }
    if (text(payload.ticketUrl, 600) && !publicUrl(payload.ticketUrl)) {
      return json({ error: "Le lien de billetterie doit commencer par http:// ou https://." }, 400);
    }
    const dateId = crypto.randomUUID();
    await db.sql`INSERT INTO public_show_dates (
      id, project_id, event_date, event_time, venue, city, address, ticket_url, note, status, published
    ) VALUES (
      ${dateId}, ${project.id}, ${dateValue(payload.date)}, ${timeValue(payload.time) || null},
      ${text(payload.venue, 160)}, ${text(payload.city, 120)}, ${text(payload.address, 240)},
      ${publicUrl(payload.ticketUrl)}, ${text(payload.note, 500)}, ${text(payload.status, 80) || "En vente"},
      ${bool(payload.published, true)}
    )`;
    return json({ saved: true, id: dateId }, 201);
  }

  if (resource === "dates" && id && request.method === "PUT") {
    const project = rows(await db.sql`SELECT id FROM projects WHERE slug = ${text(payload.projectSlug, 80)} AND archived = FALSE LIMIT 1`)[0];
    if (!project) return json({ error: "Le spectacle sélectionné est introuvable." }, 400);
    if (!dateValue(payload.date) || !text(payload.venue, 160) || !text(payload.city, 120)) {
      return json({ error: "Le spectacle, la date, la salle et la ville sont obligatoires." }, 400);
    }
    if (text(payload.ticketUrl, 600) && !publicUrl(payload.ticketUrl)) {
      return json({ error: "Le lien de billetterie doit commencer par http:// ou https://." }, 400);
    }
    const current = rows(await db.sql`SELECT id FROM public_show_dates WHERE id = ${id} LIMIT 1`)[0];
    if (!current) return json({ error: "Date introuvable." }, 404);
    await db.sql`UPDATE public_show_dates SET
      project_id = ${project.id}, event_date = ${dateValue(payload.date)},
      event_time = ${timeValue(payload.time) || null}, venue = ${text(payload.venue, 160)},
      city = ${text(payload.city, 120)}, address = ${text(payload.address, 240)},
      ticket_url = ${publicUrl(payload.ticketUrl)}, note = ${text(payload.note, 500)},
      status = ${text(payload.status, 80) || "En vente"}, published = ${bool(payload.published, true)},
      updated_at = NOW() WHERE id = ${id}`;
    return json({ saved: true, id });
  }

  if (resource === "dates" && id && request.method === "DELETE") {
    const deleted = rows(await db.sql`DELETE FROM public_show_dates WHERE id = ${id} RETURNING id`)[0];
    return deleted ? json({ deleted: true, id }) : json({ error: "Date introuvable." }, 404);
  }

  return json({ error: "Action non prise en charge." }, 405);
}

export default async function safeHandler(request, context) {
  try {
    return await handler(request, context);
  } catch (error) {
    console.error("cms-admin-content database mutation failed", { name: error?.name, message: error?.message });
    return json({ error: "La sauvegarde n’a pas été effectuée. La base de données persistante est inaccessible ou mal configurée." }, 503);
  }
}

export const config = {
  path: ["/api/admin/content/:resource", "/api/admin/content/:resource/:id"],
  method: ["GET", "POST", "PUT", "DELETE"],
};

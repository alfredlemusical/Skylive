import crypto from "node:crypto";
import { getStore } from "@netlify/blobs";
import { json, requireAdmin, validateMutationOrigin } from "./_shared/cms-auth.mjs";
import { ensureCmsSchema, getDb, rows } from "./_shared/cms-db.mjs";

const ALLOWED = new Map([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
]);
const MAX_SIZE = 5 * 1024 * 1024;

async function handler(request, context) {
  const publicId = context.params.key;
  if (publicId) {
    if (request.method !== "GET") return json({ error: "Méthode non autorisée." }, 405);
    if (!/^[a-f0-9-]{36}$/i.test(publicId)) return json({ error: "Média invalide." }, 400);
    await ensureCmsSchema();
    const item = rows(await getDb().sql`SELECT storage_key, content_type FROM media
      WHERE id = ${publicId} AND archived = FALSE LIMIT 1`)[0];
    if (!item) return json({ error: "Média introuvable." }, 404);
    const key = item.storage_key;
    const store = getStore({ name: "skylive-media" });
    const [data, metadata] = await Promise.all([
      store.get(key, { type: "arrayBuffer" }),
      store.getMetadata(key),
    ]);
    if (!data) return json({ error: "Média introuvable." }, 404);
    return new Response(data, {
      headers: {
        "Content-Type": metadata?.metadata?.contentType || item.content_type || "application/octet-stream",
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  }

  const auth = requireAdmin(request);
  if (auth.response) return auth.response;
  if (request.method !== "GET" && !validateMutationOrigin(request)) return json({ error: "Origine refusée." }, 403);
  await ensureCmsSchema();
  const db = getDb();

  if (request.method === "GET") {
    const media = rows(await db.sql`SELECT * FROM media WHERE archived = FALSE ORDER BY created_at DESC`);
    return json({ media: media.map((item) => ({
      id: item.id,
      url: item.public_url,
      alt: item.alt_text,
      contentType: item.content_type,
      size: item.size_bytes,
      createdAt: item.created_at,
    })) });
  }

  if (request.method === "POST") {
    const form = await request.formData();
    const file = form.get("file");
    const alt = String(form.get("alt") || "").trim().slice(0, 180);
    if (!file || typeof file.arrayBuffer !== "function") return json({ error: "Image obligatoire." }, 400);
    if (!alt) return json({ error: "Texte alternatif obligatoire." }, 400);
    if (!ALLOWED.has(file.type)) return json({ error: "Format autorisé : JPEG, PNG ou WebP." }, 400);
    if (file.size > MAX_SIZE) return json({ error: "L’image dépasse 5 Mo." }, 413);

    const id = crypto.randomUUID();
    const key = `uploads/${id}.${ALLOWED.get(file.type)}`;
    const store = getStore({ name: "skylive-media", consistency: "strong" });
    await store.set(key, await file.arrayBuffer(), {
      metadata: { contentType: file.type, originalName: String(file.name || "").slice(0, 160), uploadedAt: new Date().toISOString() },
    });
    const url = `/api/media/${id}`;
    try {
      await db.sql`INSERT INTO media (id, storage_key, public_url, alt_text, content_type, size_bytes)
        VALUES (${id}, ${key}, ${url}, ${alt}, ${file.type}, ${file.size})`;
    } catch (error) {
      await store.delete(key).catch((cleanupError) => {
        console.error("cms-media orphan cleanup failed", { key, name: cleanupError?.name, message: cleanupError?.message });
      });
      throw error;
    }
    return json({ saved: true, media: { id, url, alt, contentType: file.type, size: file.size } }, 201);
  }

  if (request.method === "DELETE" && context.params.id) {
    const item = rows(await db.sql`SELECT public_url FROM media WHERE id = ${context.params.id} AND archived = FALSE LIMIT 1`)[0];
    if (!item) return json({ error: "Média introuvable." }, 404);
    const projectUse = rows(await db.sql`SELECT id FROM projects WHERE image_url = ${item.public_url} LIMIT 1`);
    const artistUse = rows(await db.sql`SELECT id FROM artists WHERE image_url = ${item.public_url} LIMIT 1`);
    const artistGalleryUse = rows(await db.sql`SELECT id FROM artists
      WHERE gallery @> ${JSON.stringify([{ url: item.public_url }])}::jsonb LIMIT 1`);
    const pageRows = rows(await db.sql`SELECT content FROM site_pages`);
    const pageUse = pageRows.some((page) => JSON.stringify(page.content || {}).includes(item.public_url));
    if (projectUse.length || artistUse.length || artistGalleryUse.length || pageUse) {
      return json({ error: "Cette image est encore utilisée. Remplacez-la dans les contenus avant de l’archiver." }, 409);
    }
    await db.sql`UPDATE media SET archived = TRUE WHERE id = ${context.params.id}`;
    return json({ archived: true, id: context.params.id });
  }

  return json({ error: "Méthode non autorisée." }, 405);
}

export default async function safeHandler(request, context) {
  try {
    return await handler(request, context);
  } catch (error) {
    console.error("cms-media persistence failed", { name: error?.name, message: error?.message });
    return json({ error: "L’opération sur la médiathèque a échoué. Vérifiez la base persistante et le store Netlify Blobs." }, 503);
  }
}

export const config = {
  path: ["/api/media/:key", "/api/admin/media", "/api/admin/media/:id"],
  method: ["GET", "POST", "DELETE"],
};

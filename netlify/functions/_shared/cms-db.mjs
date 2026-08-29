import { getDatabase } from "@netlify/database";
import crypto from "node:crypto";
import { artistSeed, pageSeed, projectSeed } from "./cms-seed.mjs";

let databaseClient;
let schemaPromise;

export function env(name) {
  return globalThis.Netlify?.env?.get?.(name) || process.env[name] || "";
}

export function databaseConfiguration() {
  const explicitConnection = Boolean(
    env("NETLIFY_DATABASE_CONNECTION_STRING") ||
    env("NETLIFY_DB_URL") ||
    env("DATABASE_URL") ||
    env("NETLIFY_DATABASE_URL") ||
    env("POSTGRES_URL")
  );
  return {
    explicitConnection,
    netlifyDatabaseId: Boolean(env("NETLIFY_DATABASE_ID")),
    runtime: globalThis.Netlify ? "netlify" : "local",
  };
}

export function getDb() {
  if (!databaseClient) {
    const connectionString =
      env("NETLIFY_DATABASE_CONNECTION_STRING") ||
      env("NETLIFY_DB_URL") ||
      env("DATABASE_URL") ||
      env("NETLIFY_DATABASE_URL") ||
      env("POSTGRES_URL");
    databaseClient = connectionString ? getDatabase({ connectionString }) : getDatabase();
  }
  return databaseClient;
}

export async function checkDatabaseHealth() {
  const db = getDb();
  await db.sql`SELECT 1 AS ok`;
  const schema = rows(await db.sql`SELECT to_regclass('public.site_pages') AS site_pages`)[0];
  return {
    ok: schema?.site_pages === "site_pages",
    configuration: databaseConfiguration(),
  };
}

export function rows(result) {
  if (Array.isArray(result)) return result;
  return Array.isArray(result?.rows) ? result.rows : [];
}

function jsonValue(value, fallback) {
  if (value == null) return fallback;
  if (typeof value !== "string") return value;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

function parisDate() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Paris",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function getCastingEffectiveStatus(status, deadline, today = parisDate()) {
  return status === "open" && (!deadline || deadline >= today) ? "open" : "closed";
}

export async function ensureCmsSchema() {
  if (!schemaPromise) schemaPromise = createSchemaAndSeed().catch((error) => {
    schemaPromise = null;
    throw error;
  });
  return schemaPromise;
}

async function createSchemaAndSeed() {
  const db = getDb();
  await db.sql`CREATE TABLE IF NOT EXISTS site_pages (
    page_key TEXT PRIMARY KEY,
    content JSONB NOT NULL DEFAULT '{}'::jsonb,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`;
  await db.sql`CREATE TABLE IF NOT EXISTS projects (
    id TEXT PRIMARY KEY,
    slug TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT '',
    categories JSONB NOT NULL DEFAULT '[]'::jsonb,
    summary TEXT NOT NULL DEFAULT '',
    description TEXT NOT NULL DEFAULT '',
    image_url TEXT NOT NULL DEFAULT '',
    image_alt TEXT NOT NULL DEFAULT '',
    sort_order INTEGER NOT NULL DEFAULT 999,
    featured BOOLEAN NOT NULL DEFAULT FALSE,
    published BOOLEAN NOT NULL DEFAULT TRUE,
    archived BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`;
  await db.sql`CREATE TABLE IF NOT EXISTS artists (
    id TEXT PRIMARY KEY,
    slug TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT '',
    disciplines JSONB NOT NULL DEFAULT '[]'::jsonb,
    intro TEXT NOT NULL DEFAULT '',
    description TEXT NOT NULL DEFAULT '',
    image_url TEXT NOT NULL DEFAULT '',
    image_alt TEXT NOT NULL DEFAULT '',
    gallery JSONB NOT NULL DEFAULT '[]'::jsonb,
    layout TEXT NOT NULL DEFAULT 'classic',
    sort_order INTEGER NOT NULL DEFAULT 999,
    published BOOLEAN NOT NULL DEFAULT TRUE,
    archived BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`;
  await db.sql`ALTER TABLE artists ADD COLUMN IF NOT EXISTS gallery JSONB NOT NULL DEFAULT '[]'::jsonb`;
  await db.sql`ALTER TABLE artists ADD COLUMN IF NOT EXISTS layout TEXT NOT NULL DEFAULT 'classic'`;
  await db.sql`CREATE TABLE IF NOT EXISTS project_artists (
    project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    artist_id TEXT NOT NULL REFERENCES artists(id) ON DELETE CASCADE,
    PRIMARY KEY (project_id, artist_id)
  )`;
  await db.sql`CREATE TABLE IF NOT EXISTS public_show_dates (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    event_date DATE NOT NULL,
    event_time TIME,
    venue TEXT NOT NULL DEFAULT '',
    city TEXT NOT NULL DEFAULT '',
    address TEXT NOT NULL DEFAULT '',
    ticket_url TEXT NOT NULL DEFAULT '',
    note TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'En vente',
    published BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`;
  await db.sql`CREATE TABLE IF NOT EXISTS castings (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    role_title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    profile TEXT NOT NULL DEFAULT '',
    city TEXT NOT NULL DEFAULT '',
    deadline DATE,
    status TEXT NOT NULL DEFAULT 'open',
    archived BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`;
  await db.sql`CREATE TABLE IF NOT EXISTS media (
    id TEXT PRIMARY KEY,
    storage_key TEXT UNIQUE NOT NULL,
    public_url TEXT NOT NULL,
    alt_text TEXT NOT NULL,
    content_type TEXT NOT NULL,
    size_bytes INTEGER NOT NULL,
    archived BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`;
  await db.sql`CREATE TABLE IF NOT EXISTS admin_login_attempts (
    attempt_key TEXT PRIMARY KEY,
    attempts INTEGER NOT NULL DEFAULT 0,
    window_started TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    blocked_until TIMESTAMPTZ
  )`;

  for (const [pageKey, content] of Object.entries(pageSeed)) {
    await db.sql`INSERT INTO site_pages (page_key, content)
      VALUES (${pageKey}, ${JSON.stringify(content)}::jsonb)
      ON CONFLICT (page_key) DO NOTHING`;
  }

  const castingPage = rows(await db.sql`SELECT content FROM site_pages WHERE page_key = 'casting' LIMIT 1`)[0];
  const castingContent = jsonValue(castingPage?.content, {});
  const castingDefaults = pageSeed.casting || {};
  let repairedCastingContent = false;
  for (const key of ["heroTitle", "heroIntro", "rolesTitle", "rolesIntro", "formTitle", "formIntro"]) {
    const value = String(castingContent[key] || "");
    if (/�|Ã.|Â./.test(value) && castingDefaults[key]) {
      castingContent[key] = castingDefaults[key];
      repairedCastingContent = true;
    }
  }
  if (repairedCastingContent) {
    await db.sql`UPDATE site_pages
      SET content = ${JSON.stringify(castingContent)}::jsonb, updated_at = NOW()
      WHERE page_key = 'casting'`;
  }

  await db.sql`UPDATE site_pages
    SET content = content || ${JSON.stringify({ heroTitle: "Skylive Production" })}::jsonb,
        updated_at = NOW()
    WHERE page_key = 'home'
      AND content->>'heroTitle' = 'Des histoires qui prennent vie sur scène.'`;

  for (const project of projectSeed) {
    await db.sql`INSERT INTO projects (
      id, slug, name, status, categories, summary, description, image_url, image_alt, sort_order, featured
    ) VALUES (
      ${crypto.randomUUID()}, ${project.slug}, ${project.name}, ${project.status},
      ${JSON.stringify(project.categories)}::jsonb, ${project.summary}, ${project.description},
      ${project.imageUrl}, ${project.imageAlt}, ${project.sortOrder}, ${project.featured}
    ) ON CONFLICT (slug) DO NOTHING`;
  }

  for (const artist of artistSeed) {
    await db.sql`INSERT INTO artists (
      id, slug, name, status, disciplines, intro, description, image_url, image_alt, sort_order
    ) VALUES (
      ${crypto.randomUUID()}, ${artist.slug}, ${artist.name}, ${artist.status},
      ${JSON.stringify(artist.disciplines)}::jsonb, ${artist.intro}, ${artist.description},
      ${artist.imageUrl}, ${artist.imageAlt}, ${artist.sortOrder}
    ) ON CONFLICT (slug) DO NOTHING`;
  }

  for (const project of projectSeed) {
    for (const artistSlug of project.artistSlugs) {
      await db.sql`INSERT INTO project_artists (project_id, artist_id)
        SELECT p.id, a.id FROM projects p, artists a
        WHERE p.slug = ${project.slug} AND a.slug = ${artistSlug}
        ON CONFLICT DO NOTHING`;
    }
  }
}

export async function getCmsContent({ includeArchived = false } = {}) {
  await ensureCmsSchema();
  const db = getDb();
  const pageRows = rows(await db.sql`SELECT page_key, content FROM site_pages ORDER BY page_key`);
  const projectRows = rows(includeArchived
    ? await db.sql`SELECT * FROM projects ORDER BY archived ASC, sort_order ASC, name ASC`
    : await db.sql`SELECT * FROM projects WHERE published = TRUE AND archived = FALSE ORDER BY sort_order ASC, name ASC`);
  const artistRows = rows(includeArchived
    ? await db.sql`SELECT * FROM artists ORDER BY archived ASC, sort_order ASC, name ASC`
    : await db.sql`SELECT * FROM artists WHERE published = TRUE AND archived = FALSE ORDER BY sort_order ASC, name ASC`);
  const relationRows = rows(await db.sql`SELECT p.slug AS project_slug, a.slug AS artist_slug
    FROM project_artists pa
    JOIN projects p ON p.id = pa.project_id
    JOIN artists a ON a.id = pa.artist_id`);
  const dateRows = rows(includeArchived
    ? await db.sql`SELECT d.*, TO_CHAR(d.event_date, 'YYYY-MM-DD') AS event_date_text,
        COALESCE(TO_CHAR(d.event_time, 'HH24:MI'), '') AS event_time_text,
        p.slug AS project_slug, p.name AS project_name
        FROM public_show_dates d JOIN projects p ON p.id = d.project_id
        ORDER BY d.event_date ASC, d.event_time ASC NULLS LAST, p.name ASC`
    : await db.sql`SELECT d.*, TO_CHAR(d.event_date, 'YYYY-MM-DD') AS event_date_text,
        COALESCE(TO_CHAR(d.event_time, 'HH24:MI'), '') AS event_time_text,
        p.slug AS project_slug, p.name AS project_name
        FROM public_show_dates d JOIN projects p ON p.id = d.project_id
        WHERE d.published = TRUE AND p.published = TRUE AND p.archived = FALSE
        ORDER BY d.event_date ASC, d.event_time ASC NULLS LAST, p.name ASC`);
  const castingRows = rows(includeArchived
    ? await db.sql`SELECT c.*, COALESCE(TO_CHAR(c.deadline, 'YYYY-MM-DD'), '') AS deadline_text,
        p.slug AS project_slug, p.name AS project_name, p.archived AS project_archived,
        p.published AS project_published
        FROM castings c JOIN projects p ON p.id = c.project_id
        ORDER BY c.archived ASC, c.created_at DESC`
    : await db.sql`SELECT c.*, COALESCE(TO_CHAR(c.deadline, 'YYYY-MM-DD'), '') AS deadline_text,
        p.slug AS project_slug, p.name AS project_name, p.archived AS project_archived,
        p.published AS project_published
        FROM castings c JOIN projects p ON p.id = c.project_id
        WHERE c.archived = FALSE AND p.published = TRUE AND p.archived = FALSE
        ORDER BY c.created_at DESC`);

  const pages = Object.fromEntries(pageRows.map((row) => [row.page_key, jsonValue(row.content, {})]));
  const projects = {};
  projectRows.forEach((row) => {
    projects[row.slug] = {
      id: row.id,
      slug: row.slug,
      name: row.name,
      status: row.status,
      categories: jsonValue(row.categories, []),
      summary: row.summary,
      intro: row.summary,
      description: row.description,
      image: row.image_url,
      imageUrl: row.image_url,
      alt: row.image_alt,
      imageAlt: row.image_alt,
      sortOrder: row.sort_order,
      featured: row.featured,
      published: row.published,
      archived: row.archived,
      updatedAt: row.updated_at,
      artists: [],
      artistSlugs: [],
      dates: [],
    };
  });
  const artists = {};
  artistRows.forEach((row) => {
    artists[row.slug] = {
      id: row.id,
      slug: row.slug,
      name: row.name,
      status: row.status,
      disciplines: jsonValue(row.disciplines, []),
      intro: row.intro,
      description: row.description,
      image: row.image_url,
      imageUrl: row.image_url,
      alt: row.image_alt,
      imageAlt: row.image_alt,
      gallery: jsonValue(row.gallery, []),
      layout: row.layout || "classic",
      sortOrder: row.sort_order,
      published: row.published,
      archived: row.archived,
      updatedAt: row.updated_at,
      projects: [],
      projectSlugs: [],
    };
  });
  relationRows.forEach((relation) => {
    if (projects[relation.project_slug] && artists[relation.artist_slug]) {
      projects[relation.project_slug].artists.push(relation.artist_slug);
      projects[relation.project_slug].artistSlugs.push(relation.artist_slug);
      artists[relation.artist_slug].projects.push(relation.project_slug);
      artists[relation.artist_slug].projectSlugs.push(relation.project_slug);
    }
  });
  const dates = dateRows.map((row) => ({
    id: row.id,
    projectSlug: row.project_slug,
    projectName: row.project_name,
    date: row.event_date_text,
    time: row.event_time_text,
    venue: row.venue,
    city: row.city,
    address: row.address,
    ticketUrl: row.ticket_url,
    note: row.note,
    status: row.status,
    published: row.published,
  }));
  dates.forEach((showDate) => {
    if (projects[showDate.projectSlug]) projects[showDate.projectSlug].dates.push(showDate);
  });
  const todayInParis = parisDate();
  const castings = castingRows.map((row) => {
    const deadline = row.deadline_text || "";
    const effectiveStatus = getCastingEffectiveStatus(row.status, deadline, todayInParis);
    return {
      id: row.id,
      projectSlug: row.project_slug,
      projectName: row.project_name,
      roleTitle: row.role_title,
      description: row.description,
      profile: row.profile,
      city: row.city,
      deadline,
      status: row.status === "open" ? "open" : "closed",
      effectiveStatus,
      archived: Boolean(row.archived),
      projectArchived: Boolean(row.project_archived),
      projectPublished: Boolean(row.project_published),
      updatedAt: row.updated_at,
    };
  }).sort((a, b) => {
    if (a.archived !== b.archived) return a.archived ? 1 : -1;
    if (a.effectiveStatus !== b.effectiveStatus) return a.effectiveStatus === "open" ? -1 : 1;
    if (a.deadline && b.deadline) return a.deadline.localeCompare(b.deadline);
    if (a.deadline) return -1;
    if (b.deadline) return 1;
    return a.roleTitle.localeCompare(b.roleTitle, "fr");
  });
  return { pages, projects, artists, dates, castings };
}

export function slugify(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function cleanList(value, max = 8) {
  const list = Array.isArray(value) ? value : String(value || "").split(",");
  return [...new Set(list.map((item) => String(item).trim()).filter(Boolean))].slice(0, max);
}

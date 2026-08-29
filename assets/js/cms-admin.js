const state = {
  pages: {},
  projects: {},
  artists: {},
  dates: [],
  castings: [],
  media: [],
  activePage: "home",
  dirty: false,
};

const pageSchemas = {
  home: {
    label: "Accueil",
    fields: [
      ["heroEyebrow", "Sur-titre du hero"],
      ["heroTitle", "Titre principal"],
      ["heroLead", "Introduction", "textarea"],
      ["heroImage", "Image du hero", "url"],
      ["primaryLabel", "Bouton spectacles"],
      ["showsEyebrow", "Sur-titre spectacles"],
      ["showsTitle", "Titre spectacles"],
      ["aboutEyebrow", "Sur-titre présentation"],
      ["aboutTitle", "Titre présentation"],
      ["aboutBody", "Texte de présentation", "textarea"],
      ["aboutCtaLabel", "Bouton vers la page À propos"],
      ["contactEyebrow", "Sur-titre contact"],
      ["contactTitle", "Titre contact"],
      ["contactIntro", "Introduction contact", "textarea"],
    ],
  },
  projects: {
    label: "Projets",
    fields: [
      ["eyebrow", "Sur-titre"],
      ["title", "Titre"],
      ["intro", "Introduction", "textarea"],
      ["ctaEyebrow", "Sur-titre collaboration"],
      ["ctaTitle", "Titre collaboration"],
      ["ctaBody", "Texte collaboration", "textarea"],
      ["ctaLabel", "Libellé du bouton"],
    ],
  },
  artists: {
    label: "Artistes",
    fields: [
      ["eyebrow", "Sur-titre"],
      ["title", "Titre"],
      ["intro", "Introduction", "textarea"],
      ["ctaEyebrow", "Sur-titre recrutement"],
      ["ctaTitle", "Titre recrutement"],
      ["ctaBody", "Texte recrutement", "textarea"],
      ["ctaLabel", "Libellé du bouton"],
    ],
  },
  casting: {
    label: "Casting",
    fields: [
      ["rolesEyebrow", "Sur-titre des rôles"],
      ["rolesTitle", "Titre des rôles"],
      ["rolesIntro", "Introduction des rôles", "textarea"],
    ],
  },
  about: {
    label: "À propos",
    fields: [
      ["eyebrow", "Sur-titre"],
      ["title", "Titre principal"],
      ["intro", "Introduction", "textarea"],
      ["blocks", "Blocs éditoriaux", "aboutBlocks"],
    ],
  },
  common: {
    label: "Coordonnées & partenaires",
    fields: [
      ["footerDescription", "Description du footer", "textarea"],
      ["contactEmail", "Email"],
      ["contactPhone", "Téléphone"],
      ["contactLocation", "Lieu"],
      ["partners", "Partenaires affichés sur l’accueil", "partners"],
    ],
  },
};

const els = {
  status: document.getElementById("cms-status"),
  title: document.getElementById("cms-view-title"),
  pageTabs: document.getElementById("page-tabs"),
  pageForm: document.getElementById("page-form"),
  projectsList: document.getElementById("projects-list"),
  artistsList: document.getElementById("artists-list"),
  datesList: document.getElementById("dates-list"),
  castingsList: document.getElementById("castings-list"),
  mediaList: document.getElementById("media-list"),
  dialog: document.getElementById("content-dialog"),
  dialogTitle: document.getElementById("dialog-title"),
  contentForm: document.getElementById("content-form"),
  sidebar: document.querySelector(".cms-sidebar"),
};

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;",
  })[character]);
}

function versionedImageUrl(url, updatedAt) {
  const value = String(url || "");
  if (!value || !updatedAt) return value;
  const hashIndex = value.indexOf("#");
  const base = hashIndex >= 0 ? value.slice(0, hashIndex) : value;
  const hash = hashIndex >= 0 ? value.slice(hashIndex) : "";
  const parsedDate = Date.parse(updatedAt);
  const version = Number.isFinite(parsedDate) ? parsedDate : String(updatedAt);
  return `${base}${base.includes("?") ? "&" : "?"}v=${encodeURIComponent(version)}${hash}`;
}

function setStatus(message, error = false) {
  els.status.textContent = message;
  els.status.style.color = error ? "#9d1c1c" : "";
}

async function api(url, options = {}) {
  const isFormData = options.body instanceof FormData;
  const response = await fetch(url, {
    credentials: "same-origin",
    headers: isFormData ? (options.headers || {}) : { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401) location.replace("login.html");
    throw new Error(data.error || "Une erreur est survenue.");
  }
  return data;
}

function markDirty(value = true) {
  state.dirty = value;
  if (value) setStatus("Modifications non enregistrées");
}

function canLeave() {
  return !state.dirty || confirm("Des modifications ne sont pas enregistrées. Continuer ?");
}

window.addEventListener("beforeunload", (event) => {
  if (!state.dirty) return;
  event.preventDefault();
  event.returnValue = "";
});

function fieldHtml(key, label, type, value) {
  if (type === "aboutBlocks") return aboutBlocksEditor(value);
  if (type === "partners") {
    const partners = Array.isArray(value) ? value : [];
    return `<section class="cms-partners-editor full" aria-labelledby="partners-editor-title">
      <div class="cms-partners-heading">
        <div>
          <h2 id="partners-editor-title">${escapeHtml(label)}</h2>
          <p>Modifiez les noms ou changez leur ordre d’affichage sur la page d’accueil.</p>
        </div>
        <button class="cms-button secondary" type="button" data-add-partner>+ Ajouter un partenaire</button>
      </div>
      <div class="cms-partners-list" data-partners-list role="list">
        ${partners.map((partner) => partnerRowHtml(partner)).join("")}
      </div>
      <p class="cms-partners-empty" data-partners-empty ${partners.length ? "hidden" : ""}>Aucun partenaire affiché.</p>
    </section>`;
  }
  const safe = escapeHtml(Array.isArray(value) ? value.join(", ") : value || "");
  const full = type === "textarea" ? " full" : "";
  if (type === "textarea") {
    return `<label class="${full.trim()}">${escapeHtml(label)}<textarea name="${key}" maxlength="4000">${safe}</textarea></label>`;
  }
  if (type === "url") {
    return `<label>${escapeHtml(label)}<input name="${key}" value="${safe}" list="media-options" maxlength="1200">
      <span class="cms-inline-upload"><input type="file" accept="image/jpeg,image/png,image/webp" data-inline-image-upload data-target="${escapeHtml(key)}"><small>ou importer directement une image</small></span></label>`;
  }
  return `<label>${escapeHtml(label)}<input name="${key}" value="${safe}" maxlength="1200"></label>`;
}

function createAboutBlockId() {
  return globalThis.crypto?.randomUUID?.() || `about-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function aboutBlockHtml(block = {}, index = 0) {
  const id = String(block.id || createAboutBlockId());
  const layout = ["text-only", "image-left", "image-right"].includes(block.layout) ? block.layout : "text-only";
  const imageUrl = String(block.imageUrl || "");
  return `<article class="cms-about-block" data-about-block data-id="${escapeHtml(id)}">
    <div class="cms-about-block-header">
      <h3 data-about-block-title>Bloc ${index + 1}</h3>
      <div class="cms-row-actions">
        <button class="cms-button secondary" type="button" data-move-about-block="up" aria-label="Monter le bloc ${index + 1}">↑</button>
        <button class="cms-button secondary" type="button" data-move-about-block="down" aria-label="Descendre le bloc ${index + 1}">↓</button>
        <button class="cms-button danger" type="button" data-remove-about-block>Supprimer</button>
      </div>
    </div>
    <div class="cms-about-block-fields">
      <label>Titre facultatif<input data-about-field="title" value="${escapeHtml(block.title || "")}" maxlength="160"></label>
      <label>Disposition<select data-about-field="layout">
        <option value="text-only" ${layout === "text-only" ? "selected" : ""}>Texte seul</option>
        <option value="image-left" ${layout === "image-left" ? "selected" : ""}>Image à gauche</option>
        <option value="image-right" ${layout === "image-right" ? "selected" : ""}>Image à droite</option>
      </select></label>
      <label class="full">Texte<textarea data-about-field="body" maxlength="3000" required>${escapeHtml(block.body || "")}</textarea></label>
      <label>URL de l’image<input data-about-field="imageUrl" value="${escapeHtml(imageUrl)}" list="media-options" maxlength="600">
        <span class="cms-inline-upload"><input type="file" accept="image/jpeg,image/png,image/webp" data-inline-image-upload data-target="about-image"><small>ou importer directement une image</small></span></label>
      <label>Texte alternatif<input data-about-field="imageAlt" value="${escapeHtml(block.imageAlt || "")}" maxlength="180"></label>
      <div class="cms-about-preview full"><img data-about-preview src="${escapeHtml(imageUrl)}" alt="" ${imageUrl ? "" : "hidden"}></div>
    </div>
  </article>`;
}

function aboutBlocksEditor(value) {
  const blocks = Array.isArray(value) ? value : [];
  return `<section class="cms-about-editor full" aria-labelledby="about-blocks-title">
    <div class="cms-about-editor-heading">
      <div>
        <h2 id="about-blocks-title">Blocs éditoriaux</h2>
        <p>Ajoutez jusqu’à 10 blocs et choisissez la disposition de chacun.</p>
      </div>
      <button class="cms-button secondary" type="button" data-add-about-block>+ Ajouter un bloc</button>
    </div>
    <div class="cms-about-blocks" data-about-blocks>
      ${blocks.map((block, index) => aboutBlockHtml(block, index)).join("")}
    </div>
    <p class="cms-empty" data-about-empty ${blocks.length ? "hidden" : ""}>Aucun bloc. Ajoutez le premier contenu de la page.</p>
  </section>`;
}

function refreshAboutBlocks() {
  const list = els.pageForm.querySelector("[data-about-blocks]");
  const empty = els.pageForm.querySelector("[data-about-empty]");
  if (!list) return;
  [...list.querySelectorAll("[data-about-block]")].forEach((block, index) => {
    const title = block.querySelector("[data-about-block-title]");
    if (title) title.textContent = `Bloc ${index + 1}`;
    block.querySelector('[data-move-about-block="up"]')?.setAttribute("aria-label", `Monter le bloc ${index + 1}`);
    block.querySelector('[data-move-about-block="down"]')?.setAttribute("aria-label", `Descendre le bloc ${index + 1}`);
  });
  if (empty) empty.hidden = Boolean(list.children.length);
}

function updateAboutBlockPreview(block) {
  const preview = block?.querySelector("[data-about-preview]");
  const imageInput = block?.querySelector('[data-about-field="imageUrl"]');
  if (!preview || !imageInput) return;
  preview.src = imageInput.value.trim();
  preview.hidden = !imageInput.value.trim();
}

function partnerRowHtml(value = "") {
  return `<div class="cms-partner-row" role="listitem">
    <label>Nom du partenaire<input name="partners" value="${escapeHtml(value)}" maxlength="120" required></label>
    <div class="cms-partner-actions">
      <button class="cms-button secondary" type="button" data-move-partner="up" aria-label="Monter ce partenaire">↑</button>
      <button class="cms-button secondary" type="button" data-move-partner="down" aria-label="Descendre ce partenaire">↓</button>
      <button class="cms-button danger" type="button" data-remove-partner>Supprimer</button>
    </div>
  </div>`;
}

function updatePartnersEmptyState() {
  const list = els.pageForm.querySelector("[data-partners-list]");
  const empty = els.pageForm.querySelector("[data-partners-empty]");
  if (list && empty) empty.hidden = Boolean(list.children.length);
}

function mediaOptions() {
  return `<datalist id="media-options">${state.media.map((item) => `<option value="${escapeHtml(item.url)}">${escapeHtml(item.alt)}</option>`).join("")}</datalist>`;
}

function contentImagePicker(selectedUrl = "") {
  const choices = state.media.map((item) => {
    const selected = item.url === selectedUrl;
    return `<button class="cms-image-choice${selected ? " selected" : ""}" type="button"
      data-select-content-image data-url="${escapeHtml(item.url)}" data-alt="${escapeHtml(item.alt)}"
      aria-pressed="${selected}">
      <img src="${escapeHtml(item.url)}" alt="">
      <span>${escapeHtml(item.alt)}</span>
      <strong>${selected ? "Sélectionnée" : "Utiliser"}</strong>
    </button>`;
  }).join("");
  return `<section class="cms-content-image-picker full" aria-labelledby="content-image-picker-title">
    <div>
      <p class="cms-kicker" id="content-image-picker-title">Image</p>
      <p>Importez directement l’image qui doit apparaître sur la page publique.</p>
    </div>
    <div class="cms-inline-upload cms-inline-upload-prominent"><label>Importer une nouvelle image ici
      <input type="file" accept="image/jpeg,image/png,image/webp" data-inline-image-upload data-target="content-image">
    </label></div>
  </section>`;
}

function youtubeIdFromUrl(value = "") {
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase().replace(/^www\./, "");
    if (host === "youtu.be") return url.pathname.slice(1).split("/")[0];
    if (url.pathname === "/watch") return url.searchParams.get("v") || "";
    return url.pathname.match(/^\/(?:embed|shorts)\/([\w-]+)/)?.[1] || "";
  } catch {
    return "";
  }
}

function galleryUrls(gallery = []) {
  return (Array.isArray(gallery) ? gallery : [])
    .map((item) => typeof item === "string" ? item : item?.url)
    .filter(Boolean);
}

function galleryPreviewHtml(urls = []) {
  if (!urls.length) return '<p class="cms-empty">La galerie est vide.</p>';
  return urls.slice(0, 12).map((url, index) => {
    const videoId = youtubeIdFromUrl(url);
    const src = videoId ? `https://i.ytimg.com/vi/${encodeURIComponent(videoId)}/hqdefault.jpg` : url;
    return `<div class="cms-gallery-preview-item">
      <img src="${escapeHtml(src)}" alt="">
      <span>${index + 1}</span>
      ${videoId ? '<strong>Vidéo YouTube</strong>' : '<strong>Image</strong>'}
    </div>`;
  }).join("");
}

function artistGalleryEditor(gallery = []) {
  const urls = galleryUrls(gallery);
  return `<section class="cms-gallery-editor full" aria-labelledby="artist-gallery-title">
    <div>
      <p class="cms-kicker" id="artist-gallery-title">Galerie de l’artiste</p>
      <p>Un lien par ligne, dans l’ordre d’affichage. Maximum 12 images ou vidéos YouTube.</p>
    </div>
    <label>Liens de la galerie
      <textarea name="galleryLinks" rows="7" maxlength="7600" placeholder="/api/media/…&#10;https://exemple.fr/photo.webp&#10;https://youtu.be/…">${escapeHtml(urls.join("\n"))}</textarea>
    </label>
    <div class="cms-inline-upload cms-inline-upload-prominent"><label>Importer une image dans la galerie
      <input type="file" accept="image/jpeg,image/png,image/webp" data-inline-image-upload data-target="gallery-image">
    </label></div>
    <div>
      <p class="cms-kicker">Aperçu de l’ordre</p>
      <div class="cms-gallery-preview" data-gallery-preview>${galleryPreviewHtml(urls)}</div>
    </div>
  </section>`;
}

function updateArtistGalleryPreview() {
  const input = els.contentForm.querySelector('[name="galleryLinks"]');
  const preview = els.contentForm.querySelector("[data-gallery-preview]");
  if (!input || !preview) return;
  const urls = input.value.split(/\r?\n/).map((item) => item.trim()).filter(Boolean);
  preview.innerHTML = galleryPreviewHtml(urls);
}

function renderPageTabs() {
  els.pageTabs.innerHTML = Object.entries(pageSchemas).map(([key, schema]) =>
    `<button type="button" class="cms-page-tab ${key === state.activePage ? "active" : ""}" data-page-key="${key}">${schema.label}</button>`
  ).join("");
}

function renderPageForm() {
  const schema = pageSchemas[state.activePage];
  const content = state.pages[state.activePage] || {};
  els.pageForm.innerHTML = `
    ${schema.fields.map(([key, label, type]) => fieldHtml(key, label, type, content[key])).join("")}
    ${mediaOptions()}
    <div class="cms-form-actions"><button class="cms-button" type="submit">Enregistrer et publier</button></div>
  `;
}

async function savePage(event) {
  event.preventDefault();
  const button = els.pageForm.querySelector("button[type=submit]");
  button.disabled = true;
  setStatus("Enregistrement…");
  const formData = new FormData(els.pageForm);
  const values = Object.fromEntries(formData);
  const schema = pageSchemas[state.activePage];
  schema.fields.forEach(([key, , type]) => {
    if (type === "list") values[key] = String(values[key] || "").split(",").map((item) => item.trim()).filter(Boolean);
    if (type === "partners") {
      values[key] = formData.getAll(key).map((item) => String(item).trim()).filter(Boolean);
    }
    if (type === "aboutBlocks") {
      values[key] = [...els.pageForm.querySelectorAll("[data-about-block]")].map((block) => ({
        id: block.dataset.id,
        title: block.querySelector('[data-about-field="title"]')?.value || "",
        body: block.querySelector('[data-about-field="body"]')?.value || "",
        imageUrl: block.querySelector('[data-about-field="imageUrl"]')?.value || "",
        imageAlt: block.querySelector('[data-about-field="imageAlt"]')?.value || "",
        layout: block.querySelector('[data-about-field="layout"]')?.value || "text-only",
      }));
    }
  });
  try {
    const result = await api(`/api/admin/content/pages/${state.activePage}`, {
      method: "PUT",
      body: JSON.stringify({ content: values }),
    });
    state.pages[state.activePage] = result.content || values;
    markDirty(false);
    setStatus("Page publiée");
  } catch (error) {
    setStatus(error.message, true);
  } finally {
    button.disabled = false;
  }
}

function contentRow(item, type) {
  const isProject = type === "project";
  const summary = isProject ? item.summary : item.intro;
  return `<article class="cms-content-row">
    <img src="${escapeHtml(versionedImageUrl(item.imageUrl || item.image || "assets/logo.png", item.updatedAt))}" alt="">
    <div>
      <h3>${escapeHtml(item.name)}</h3>
      <p>${escapeHtml(summary || "")}</p>
      <span class="cms-badge ${item.archived ? "muted" : ""}">${item.archived ? "Archivé" : item.published ? "Publié" : "Masqué"}</span>
    </div>
    <div class="cms-row-actions">
      <button class="cms-button secondary" type="button" data-edit="${type}" data-id="${item.id}">Modifier</button>
      ${item.archived ? "" : `<button class="cms-button danger" type="button" data-archive="${type}" data-id="${item.id}">Archiver</button>`}
      <button class="cms-button danger" type="button" data-delete-content="${type}" data-id="${item.id}">Supprimer définitivement</button>
    </div>
  </article>`;
}

function renderCollections() {
  const projects = Object.values(state.projects).sort((a, b) => a.sortOrder - b.sortOrder);
  const artists = Object.values(state.artists).sort((a, b) => a.sortOrder - b.sortOrder);
  els.projectsList.innerHTML = projects.length ? projects.map((item) => contentRow(item, "project")).join("") : '<p class="cms-empty">Aucun projet.</p>';
  els.artistsList.innerHTML = artists.length ? artists.map((item) => contentRow(item, "artist")).join("") : '<p class="cms-empty">Aucun artiste.</p>';
}

function formatShowDate(date, time = "") {
  if (!date) return "Date non renseignée";
  const formatted = new Intl.DateTimeFormat("fr-FR", {
    weekday: "short", day: "2-digit", month: "long", year: "numeric",
  }).format(new Date(`${date}T12:00:00`));
  return `${formatted}${time ? ` · ${time.replace(":", "h")}` : ""}`;
}

function renderDates() {
  const dates = [...state.dates].sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));
  els.datesList.innerHTML = dates.length ? dates.map((item) => `<article class="cms-date-row">
    <div class="cms-date-day">${escapeHtml(new Intl.DateTimeFormat("fr-FR", { day: "2-digit" }).format(new Date(`${item.date}T12:00:00`)))}</div>
    <div>
      <p class="cms-kicker">${escapeHtml(item.projectName)}</p>
      <h3>${escapeHtml(formatShowDate(item.date, item.time))}</h3>
      <p>${escapeHtml(item.venue)} · ${escapeHtml(item.city)}${item.address ? ` · ${escapeHtml(item.address)}` : ""}</p>
      <span class="cms-badge ${item.published ? "" : "muted"}">${escapeHtml(item.published ? item.status : "Masquée")}</span>
    </div>
    <div class="cms-row-actions">
      <button class="cms-button secondary" type="button" data-edit-date="${escapeHtml(item.id)}">Modifier</button>
      <button class="cms-button danger" type="button" data-delete-date="${escapeHtml(item.id)}">Supprimer</button>
    </div>
  </article>`).join("") : '<p class="cms-empty">Aucune date enregistrée. Ajoutez la première représentation.</p>';
}

function formatCastingDeadline(deadline) {
  if (!deadline) return "Sans date limite";
  return new Intl.DateTimeFormat("fr-FR", {
    day: "numeric", month: "long", year: "numeric",
  }).format(new Date(`${deadline}T12:00:00`));
}

function renderCastings() {
  const castings = [...state.castings];
  els.castingsList.innerHTML = castings.length ? castings.map((item) => {
    const label = item.archived
      ? "Archivé"
      : item.effectiveStatus === "open"
        ? "Ouvert"
        : item.status === "open" ? "Expiré" : "Fermé";
    return `<article class="cms-casting-row">
      <div>
        <p class="cms-kicker">${escapeHtml(item.projectName)}</p>
        <h3>${escapeHtml(item.roleTitle)}</h3>
        <p>${escapeHtml(item.city)} · ${escapeHtml(formatCastingDeadline(item.deadline))}</p>
        <span class="cms-badge ${item.effectiveStatus === "open" && !item.archived ? "" : "muted"}">${escapeHtml(label)}</span>
        ${item.projectArchived ? '<span class="cms-badge muted">Projet archivé</span>' : ""}
      </div>
      <div class="cms-row-actions">
        <button class="cms-button secondary" type="button" data-edit-casting="${escapeHtml(item.id)}">Modifier${item.archived ? " et restaurer" : ""}</button>
        ${item.archived ? "" : `<button class="cms-button secondary" type="button" data-archive-casting="${escapeHtml(item.id)}">Archiver</button>`}
        <button class="cms-button danger" type="button" data-delete-casting="${escapeHtml(item.id)}">Supprimer définitivement</button>
      </div>
    </article>`;
  }).join("") : '<p class="cms-empty">Aucun casting enregistré. Ajoutez le premier rôle.</p>';
}

function relationChecks(type, selected = []) {
  const collection = type === "project" ? state.artists : state.projects;
  return `<div class="cms-check-grid">${Object.values(collection).filter((item) => !item.archived).map((item) =>
    `<label><input type="checkbox" name="relations" value="${escapeHtml(item.slug)}" ${selected.includes(item.slug) ? "checked" : ""}>${escapeHtml(item.name)}</label>`
  ).join("") || "<p>Aucun contenu disponible.</p>"}</div>`;
}

function openEditor(type, item = null) {
  const isProject = type === "project";
  const data = item || {
    name: "", status: "", imageUrl: "", imageAlt: "", sortOrder: 999,
    published: true, featured: false, categories: [], disciplines: [],
    summary: "", intro: "", description: "", artistSlugs: [], projectSlugs: [],
    gallery: [], layout: "classic",
  };
  els.dialogTitle.textContent = `${item ? "Modifier" : "Ajouter"} ${isProject ? "un projet" : "un artiste"}`;
  els.contentForm.dataset.type = type;
  els.contentForm.dataset.id = item?.id || "";
  const selectedImageUrl = data.imageUrl || data.image || "";
  els.contentForm.innerHTML = `
    <label>Nom ou titre<input name="name" value="${escapeHtml(data.name)}" maxlength="120" required></label>
    <label>Statut<input name="status" value="${escapeHtml(data.status)}" maxlength="80"></label>
    <label class="full">${isProject ? "Catégories" : "Disciplines"}<input name="tags" value="${escapeHtml((isProject ? data.categories : data.disciplines).join(", "))}"></label>
    <label class="full">${isProject ? "Résumé" : "Introduction"}<textarea name="intro" maxlength="500">${escapeHtml(isProject ? data.summary : data.intro)}</textarea></label>
    <label class="full">Description détaillée<textarea name="description" maxlength="4000">${escapeHtml(data.description)}</textarea></label>
    <label>URL de l’image<input name="imageUrl" value="${escapeHtml(selectedImageUrl)}" list="media-options" maxlength="600"></label>
    <label>Texte alternatif<input name="imageAlt" value="${escapeHtml(data.imageAlt || data.alt || "")}" maxlength="180" required></label>
    ${contentImagePicker(selectedImageUrl)}
    ${isProject ? "" : `<label>Mise en page de la fiche<select name="layout">
      <option value="classic" ${data.layout === "classic" || !data.layout ? "selected" : ""}>Classique</option>
      <option value="gallery-first" ${data.layout === "gallery-first" ? "selected" : ""}>Galerie en avant</option>
      <option value="portrait-focus" ${data.layout === "portrait-focus" ? "selected" : ""}>Portrait immersif</option>
    </select></label>`}
    <label>Ordre d’affichage<input name="sortOrder" type="number" min="1" max="999" value="${Number(data.sortOrder) || 999}"></label>
    <label><input name="published" type="checkbox" ${data.published !== false ? "checked" : ""}> Visible sur le site${data.archived ? " — désarchive ce contenu" : ""}</label>
    ${isProject ? `<label><input name="featured" type="checkbox" ${data.featured ? "checked" : ""}> À la une sur l’accueil</label>` : ""}
    ${isProject ? "" : artistGalleryEditor(data.gallery)}
    <div class="full"><p class="cms-kicker">${isProject ? "Artistes associés" : "Spectacles associés"}</p>${relationChecks(type, isProject ? (data.artistSlugs || data.artists || []) : (data.projectSlugs || data.projects || []))}</div>
    ${mediaOptions()}
    <div class="cms-form-actions"><button class="cms-button secondary" type="button" data-close-dialog>Annuler</button><button class="cms-button" type="submit">Enregistrer et publier</button></div>
  `;
  markDirty(false);
  els.dialog.showModal();
}

function openDateEditor(item = null) {
  const projects = Object.values(state.projects).filter((project) => !project.archived);
  els.dialogTitle.textContent = item ? "Modifier une date" : "Ajouter une date";
  els.contentForm.dataset.type = "date";
  els.contentForm.dataset.id = item?.id || "";
  els.contentForm.innerHTML = `
    <label class="full">Spectacle<select name="projectSlug" required>
      <option value="">Choisir un spectacle</option>
      ${projects.map((project) => `<option value="${escapeHtml(project.slug)}" ${item?.projectSlug === project.slug ? "selected" : ""}>${escapeHtml(project.name)}</option>`).join("")}
    </select></label>
    <label>Date<input name="date" type="date" value="${escapeHtml(item?.date || "")}" required></label>
    <label>Heure<input name="time" type="time" value="${escapeHtml(item?.time || "")}"></label>
    <label>Salle ou lieu<input name="venue" value="${escapeHtml(item?.venue || "")}" maxlength="160" required></label>
    <label>Ville<input name="city" value="${escapeHtml(item?.city || "")}" maxlength="120" required></label>
    <label class="full">Adresse<input name="address" value="${escapeHtml(item?.address || "")}" maxlength="240"></label>
    <label>Statut<select name="status">
      ${["En vente", "Bientôt disponible", "Complet", "Annulé"].map((status) => `<option ${item?.status === status ? "selected" : ""}>${status}</option>`).join("")}
    </select></label>
    <label>Lien de billetterie<input name="ticketUrl" type="url" value="${escapeHtml(item?.ticketUrl || "")}" placeholder="https://…" maxlength="600"></label>
    <label class="full">Information complémentaire<textarea name="note" maxlength="500">${escapeHtml(item?.note || "")}</textarea></label>
    <label class="full"><input name="published" type="checkbox" ${item?.published !== false ? "checked" : ""}> Visible sur le site</label>
    <div class="cms-form-actions"><button class="cms-button secondary" type="button" data-close-dialog>Annuler</button><button class="cms-button" type="submit">Enregistrer et publier</button></div>
  `;
  markDirty(false);
  els.dialog.showModal();
}

function openCastingEditor(item = null) {
  const projects = Object.values(state.projects).filter((project) => !project.archived);
  els.dialogTitle.textContent = item ? "Modifier un casting" : "Ajouter un casting";
  els.contentForm.dataset.type = "casting";
  els.contentForm.dataset.id = item?.id || "";
  els.contentForm.innerHTML = `
    <label class="full">Projet<select name="projectSlug" required>
      <option value="">Choisir un projet</option>
      ${projects.map((project) => `<option value="${escapeHtml(project.slug)}" ${item?.projectSlug === project.slug ? "selected" : ""}>${escapeHtml(project.name)}</option>`).join("")}
    </select></label>
    <label class="full">Intitulé du rôle<input name="roleTitle" value="${escapeHtml(item?.roleTitle || "")}" maxlength="120" required></label>
    <label class="full">Description du rôle<textarea name="description" maxlength="1200" required>${escapeHtml(item?.description || "")}</textarea></label>
    <label class="full">Profil recherché<textarea name="profile" maxlength="1200" required>${escapeHtml(item?.profile || "")}</textarea></label>
    <label>Ville<input name="city" value="${escapeHtml(item?.city || "")}" maxlength="120" required></label>
    <label>Date limite<input name="deadline" type="date" value="${escapeHtml(item?.deadline || "")}"></label>
    <label>Statut<select name="status">
      <option value="open" ${item?.status !== "closed" ? "selected" : ""}>Ouvert</option>
      <option value="closed" ${item?.status === "closed" ? "selected" : ""}>Fermé</option>
    </select></label>
    ${item?.archived ? '<p class="cms-form-note full">Enregistrer ce casting le restaurera sur le site public.</p>' : ""}
    <div class="cms-form-actions"><button class="cms-button secondary" type="button" data-close-dialog>Annuler</button><button class="cms-button" type="submit">Enregistrer et publier</button></div>
  `;
  markDirty(false);
  els.dialog.showModal();
}

async function saveContent(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const type = form.dataset.type;
  if (type === "date") {
    await saveDate(form);
    return;
  }
  if (type === "casting") {
    await saveCasting(form);
    return;
  }
  const isProject = type === "project";
  const values = new FormData(form);
  const payload = {
    name: values.get("name"),
    status: values.get("status"),
    description: values.get("description"),
    imageUrl: values.get("imageUrl"),
    imageAlt: values.get("imageAlt"),
    sortOrder: Number(values.get("sortOrder")) || 999,
    published: values.get("published") === "on",
    ...(isProject
      ? { categories: String(values.get("tags") || "").split(","), summary: values.get("intro"), featured: values.get("featured") === "on", artistSlugs: values.getAll("relations") }
      : {
        disciplines: String(values.get("tags") || "").split(","),
        intro: values.get("intro"),
        projectSlugs: values.getAll("relations"),
        layout: values.get("layout"),
        gallery: String(values.get("galleryLinks") || "").split(/\r?\n/),
      }),
  };
  const resource = isProject ? "projects" : "artists";
  const id = form.dataset.id;
  const button = form.querySelector("button[type=submit]");
  button.disabled = true;
  setStatus("Publication…");
  try {
    await api(`/api/admin/content/${resource}${id ? `/${id}` : ""}`, {
      method: id ? "PUT" : "POST",
      body: JSON.stringify(payload),
    });
    markDirty(false);
    els.dialog.close();
    await loadContent();
    setStatus(`${isProject ? "Projet" : "Artiste"} publié`);
  } catch (error) {
    setStatus(error.message, true);
  } finally {
    button.disabled = false;
  }
}

async function saveCasting(form) {
  const values = new FormData(form);
  const id = form.dataset.id;
  const button = form.querySelector("button[type=submit]");
  button.disabled = true;
  setStatus("Publication du casting…");
  try {
    await api(`/api/admin/content/castings${id ? `/${id}` : ""}`, {
      method: id ? "PUT" : "POST",
      body: JSON.stringify({
        projectSlug: values.get("projectSlug"),
        roleTitle: values.get("roleTitle"),
        description: values.get("description"),
        profile: values.get("profile"),
        city: values.get("city"),
        deadline: values.get("deadline"),
        status: values.get("status"),
      }),
    });
    markDirty(false);
    els.dialog.close();
    await loadContent();
    setStatus("Casting publié");
  } catch (error) {
    setStatus(error.message, true);
  } finally {
    button.disabled = false;
  }
}

async function archiveCasting(id) {
  if (!confirm("Archiver ce casting ? Il ne sera plus visible sur le site public.")) return;
  try {
    await api(`/api/admin/content/castings/${id}`, { method: "DELETE", body: "{}" });
    await loadContent();
    setStatus("Casting archivé");
  } catch (error) {
    setStatus(error.message, true);
  }
}

async function deleteCasting(id) {
  const item = state.castings.find((entry) => entry.id === id);
  const label = item ? `${item.projectName} — ${item.roleTitle}` : "ce casting";
  if (!confirm(`Supprimer définitivement « ${label} » ?\n\nLes candidatures déjà reçues dans Netlify seront conservées. Cette action est irréversible.`)) return;
  try {
    await api(`/api/admin/content/castings/${id}?permanent=true`, { method: "DELETE" });
    await loadContent();
    setStatus("Casting supprimé définitivement");
  } catch (error) {
    setStatus(error.message, true);
  }
}

async function saveDate(form) {
  const values = new FormData(form);
  const id = form.dataset.id;
  const button = form.querySelector("button[type=submit]");
  button.disabled = true;
  setStatus("Publication de la date…");
  try {
    await api(`/api/admin/content/dates${id ? `/${id}` : ""}`, {
      method: id ? "PUT" : "POST",
      body: JSON.stringify({
        projectSlug: values.get("projectSlug"),
        date: values.get("date"),
        time: values.get("time"),
        venue: values.get("venue"),
        city: values.get("city"),
        address: values.get("address"),
        status: values.get("status"),
        ticketUrl: values.get("ticketUrl"),
        note: values.get("note"),
        published: values.get("published") === "on",
      }),
    });
    markDirty(false);
    els.dialog.close();
    await loadContent();
    setStatus("Date publiée");
  } catch (error) {
    setStatus(error.message, true);
  } finally {
    button.disabled = false;
  }
}

async function deleteDate(id) {
  if (!confirm("Supprimer définitivement cette date de spectacle ?")) return;
  try {
    await api(`/api/admin/content/dates/${id}`, { method: "DELETE" });
    await loadContent();
    setStatus("Date supprimée");
  } catch (error) {
    setStatus(error.message, true);
  }
}

async function archiveContent(type, id) {
  if (!confirm("Archiver ce contenu ? Il ne sera plus visible sur le site public.")) return;
  const resource = type === "project" ? "projects" : "artists";
  try {
    await api(`/api/admin/content/${resource}/${id}`, { method: "DELETE", body: "{}" });
    await loadContent();
    setStatus("Contenu archivé");
  } catch (error) {
    setStatus(error.message, true);
  }
}

async function deleteContent(type, id) {
  const isProject = type === "project";
  const collection = isProject ? state.projects : state.artists;
  const item = Object.values(collection).find((entry) => entry.id === id);
  const label = item?.name || (isProject ? "ce projet" : "cet artiste");
  const consequences = isProject
    ? "Ses dates de spectacle et ses associations avec les artistes seront également supprimées."
    : "Ses associations avec les projets seront également supprimées.";
  if (!confirm(`Supprimer définitivement « ${label} » ?\n\n${consequences}\n\nCette action est irréversible.`)) return;
  const resource = isProject ? "projects" : "artists";
  try {
    await api(`/api/admin/content/${resource}/${id}?permanent=true`, { method: "DELETE" });
    await loadContent();
    setStatus(`${isProject ? "Projet" : "Artiste"} supprimé définitivement`);
  } catch (error) {
    setStatus(error.message, true);
  }
}

function renderMedia() {
  els.mediaList.innerHTML = state.media.length ? state.media.map((item) => `<article class="cms-media-card">
    <img src="${escapeHtml(item.url)}" alt="${escapeHtml(item.alt)}">
    <div><p>${escapeHtml(item.alt)}</p><div class="cms-row-actions">
      <button class="cms-button secondary" type="button" data-copy-url="${escapeHtml(item.url)}">Copier l’URL</button>
      <button class="cms-button danger" type="button" data-archive-media="${escapeHtml(item.id)}">Archiver</button>
    </div></div>
  </article>`).join("") : '<p class="cms-empty">Aucune image importée.</p>';
}

async function loadMedia() {
  try {
    const data = await api("/api/admin/media");
    state.media = data.media || [];
    renderMedia();
  } catch (error) {
    setStatus(error.message, true);
  }
}

async function uploadMedia(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const button = form.querySelector("button");
  button.disabled = true;
  setStatus("Import de l’image…");
  try {
    await api("/api/admin/media", { method: "POST", body: new FormData(form) });
    form.reset();
    await loadMedia();
    setStatus("Image importée");
  } catch (error) {
    setStatus(error.message, true);
  } finally {
    button.disabled = false;
  }
}

async function uploadInlineImage(input) {
  const file = input.files?.[0];
  if (!file) return;
  const form = new FormData();
  form.append("file", file);
  form.append("alt", file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").slice(0, 180));
  input.disabled = true;
  setStatus("Import de l’image…");
  try {
    const result = await api("/api/admin/media", { method: "POST", body: form });
    const media = result.media;
    state.media.unshift({ ...media, createdAt: new Date().toISOString() });
    const target = input.dataset.target;
    const container = input.closest("form") || input.closest("[data-about-block]");
    if (target === "gallery-image") {
      const galleryInput = els.contentForm.querySelector('[name="galleryLinks"]');
      const urls = galleryInput.value.split(/\r?\n/).map((item) => item.trim()).filter(Boolean);
      if (urls.length >= 12) throw new Error("La galerie est limitée à 12 médias.");
      urls.push(media.url);
      galleryInput.value = urls.join("\n");
      updateArtistGalleryPreview();
      markDirty();
      setStatus("Image importée dans la galerie — enregistrez pour publier");
      input.value = "";
      return;
    }
    const imageInput = target === "about-image"
      ? container?.querySelector('[data-about-field="imageUrl"]')
      : target === "content-image"
        ? container?.querySelector('[name="imageUrl"]')
        : container?.querySelector(`[name="${CSS.escape(target)}"]`);
    if (imageInput) imageInput.value = media.url;
    const altInput = target === "about-image"
      ? container?.querySelector('[data-about-field="imageAlt"]')
      : container?.querySelector('[name="imageAlt"]');
    if (altInput && !altInput.value.trim()) altInput.value = media.alt;
    if (target === "about-image") updateAboutBlockPreview(container);
    if (target === "content-image") {
      container?.querySelectorAll("[data-select-content-image]").forEach((button) => button.classList.toggle("selected", button.dataset.url === media.url));
    }
    setStatus("Image importée et sélectionnée — enregistrez pour publier");
    input.value = "";
  } catch (error) {
    setStatus(error.message, true);
  } finally {
    input.disabled = false;
  }
}

async function archiveMedia(id) {
  if (!confirm("Archiver cette image ? Cette action est refusée si elle est encore utilisée.")) return;
  try {
    await api(`/api/admin/media/${id}`, { method: "DELETE" });
    await loadMedia();
    setStatus("Image archivée");
  } catch (error) {
    setStatus(error.message, true);
  }
}

async function loadSubmissions(formName) {
  const target = formName === "contact" ? document.getElementById("messages-list") : document.getElementById("applications-list");
  target.innerHTML = '<p class="cms-empty">Chargement…</p>';
  try {
    const data = await api(`/api/admin/submissions?form=${encodeURIComponent(formName)}`);
    if (!data.configured) {
      target.innerHTML = `<p class="cms-empty">${escapeHtml(data.error)}</p>`;
      return;
    }
    target.innerHTML = data.submissions.length ? data.submissions.map((submission) => {
      const fields = Object.entries(submission.data || {}).filter(([key]) => !["bot-field", "form-name"].includes(key));
      return `<details class="cms-submission"><summary>${new Date(submission.createdAt).toLocaleString("fr-FR")} — ${escapeHtml(submission.data?.name || submission.data?.email || `Soumission ${submission.number}`)}</summary>
        <dl>${fields.map(([key, value]) => `<dt>${escapeHtml(key)}</dt><dd>${escapeHtml(Array.isArray(value) ? value.join(", ") : value)}</dd>`).join("")}</dl>
      </details>`;
    }).join("") : '<p class="cms-empty">Aucune soumission.</p>';
  } catch (error) {
    target.innerHTML = `<p class="cms-empty">${escapeHtml(error.message)}</p>`;
  }
}

async function loadContent() {
  const data = await api("/api/admin/content/all");
  state.pages = data.pages || {};
  state.projects = data.projects || {};
  state.artists = data.artists || {};
  state.dates = data.dates || [];
  state.castings = data.castings || [];
  renderPageTabs();
  renderPageForm();
  renderCollections();
  renderDates();
  renderCastings();
}

function showView(view) {
  if (!canLeave()) return;
  markDirty(false);
  document.querySelectorAll(".cms-nav-item").forEach((item) => item.classList.toggle("active", item.dataset.view === view));
  document.querySelectorAll(".cms-view").forEach((panel) => panel.classList.toggle("active", panel.dataset.panel === view));
  els.title.textContent = document.querySelector(`.cms-nav-item[data-view="${view}"]`)?.textContent || "Administration";
  els.sidebar.classList.remove("open");
  if (location.hash !== `#${view}`) history.replaceState(null, "", `#${view}`);
  if (view === "messages") loadSubmissions("contact");
  if (view === "applications") loadSubmissions("candidature-casting");
}

document.querySelectorAll(".cms-nav-item").forEach((button) => button.addEventListener("click", () => showView(button.dataset.view)));
document.getElementById("cms-menu-button").addEventListener("click", (event) => {
  const open = els.sidebar.classList.toggle("open");
  event.currentTarget.setAttribute("aria-expanded", String(open));
});
document.getElementById("cms-logout").addEventListener("click", async () => {
  await api("/api/admin/logout", { method: "POST", body: "{}" }).catch(() => {});
  location.replace("login.html");
});
els.pageTabs.addEventListener("click", (event) => {
  const button = event.target.closest("[data-page-key]");
  if (!button || !canLeave()) return;
  state.activePage = button.dataset.pageKey;
  markDirty(false);
  renderPageTabs();
  renderPageForm();
});
els.pageForm.addEventListener("submit", savePage);
els.pageForm.addEventListener("input", () => markDirty());
els.pageForm.addEventListener("click", (event) => {
  const addAboutBlock = event.target.closest("[data-add-about-block]");
  if (addAboutBlock) {
    const list = els.pageForm.querySelector("[data-about-blocks]");
    if (!list) return;
    if (list.children.length >= 10) {
      setStatus("La page À propos est limitée à 10 blocs.", true);
      return;
    }
    list.insertAdjacentHTML("beforeend", aboutBlockHtml({}, list.children.length));
    refreshAboutBlocks();
    markDirty();
    list.lastElementChild?.querySelector('[data-about-field="title"]')?.focus();
    return;
  }
  const removeAboutBlock = event.target.closest("[data-remove-about-block]");
  if (removeAboutBlock) {
    removeAboutBlock.closest("[data-about-block]")?.remove();
    refreshAboutBlocks();
    markDirty();
    return;
  }
  const moveAboutBlock = event.target.closest("[data-move-about-block]");
  if (moveAboutBlock) {
    const block = moveAboutBlock.closest("[data-about-block]");
    if (moveAboutBlock.dataset.moveAboutBlock === "up" && block?.previousElementSibling) {
      block.parentElement.insertBefore(block, block.previousElementSibling);
    }
    if (moveAboutBlock.dataset.moveAboutBlock === "down" && block?.nextElementSibling) {
      block.parentElement.insertBefore(block.nextElementSibling, block);
    }
    refreshAboutBlocks();
    markDirty();
    moveAboutBlock.focus();
    return;
  }
  const add = event.target.closest("[data-add-partner]");
  if (add) {
    const list = els.pageForm.querySelector("[data-partners-list]");
    list?.insertAdjacentHTML("beforeend", partnerRowHtml());
    updatePartnersEmptyState();
    markDirty();
    list?.lastElementChild?.querySelector("input")?.focus();
    return;
  }
  const remove = event.target.closest("[data-remove-partner]");
  if (remove) {
    remove.closest(".cms-partner-row")?.remove();
    updatePartnersEmptyState();
    markDirty();
    return;
  }
  const move = event.target.closest("[data-move-partner]");
  if (move) {
    const row = move.closest(".cms-partner-row");
    const direction = move.dataset.movePartner;
    if (direction === "up" && row?.previousElementSibling) {
      row.parentElement.insertBefore(row, row.previousElementSibling);
    }
    if (direction === "down" && row?.nextElementSibling) {
      row.parentElement.insertBefore(row.nextElementSibling, row);
    }
    markDirty();
    move.focus();
  }
});
els.pageForm.addEventListener("change", (event) => {
  const mediaSelect = event.target.closest("[data-about-media]");
  if (!mediaSelect) return;
  const block = mediaSelect.closest("[data-about-block]");
  const imageInput = block?.querySelector('[data-about-field="imageUrl"]');
  const altInput = block?.querySelector('[data-about-field="imageAlt"]');
  const option = mediaSelect.selectedOptions[0];
  if (imageInput) imageInput.value = mediaSelect.value;
  if (altInput && option?.dataset.alt) altInput.value = option.dataset.alt;
  updateAboutBlockPreview(block);
  markDirty();
});
els.pageForm.addEventListener("input", (event) => {
  if (event.target.matches('[data-about-field="imageUrl"]')) {
    updateAboutBlockPreview(event.target.closest("[data-about-block]"));
  }
});
document.addEventListener("change", (event) => {
  const input = event.target.closest("[data-inline-image-upload]");
  if (input) uploadInlineImage(input);
});
document.getElementById("add-project").addEventListener("click", () => openEditor("project"));
document.getElementById("add-artist").addEventListener("click", () => openEditor("artist"));
document.getElementById("add-date").addEventListener("click", () => openDateEditor());
document.getElementById("add-casting").addEventListener("click", () => openCastingEditor());
document.addEventListener("click", (event) => {
  const addGalleryMedia = event.target.closest("[data-add-gallery-media]");
  if (addGalleryMedia) {
    const textarea = els.contentForm.querySelector('[name="galleryLinks"]');
    if (!textarea) return;
    const urls = textarea.value.split(/\r?\n/).map((item) => item.trim()).filter(Boolean);
    if (!urls.includes(addGalleryMedia.dataset.url) && urls.length < 12) {
      urls.push(addGalleryMedia.dataset.url);
      textarea.value = urls.join("\n");
      updateArtistGalleryPreview();
      markDirty();
      setStatus("Image ajoutée à la galerie — enregistrez pour publier");
    } else if (urls.length >= 12) {
      setStatus("La galerie est limitée à 12 médias.", true);
    }
    return;
  }
  const selectContentImage = event.target.closest("[data-select-content-image]");
  if (selectContentImage) {
    const imageUrlInput = els.contentForm.querySelector('[name="imageUrl"]');
    const imageAltInput = els.contentForm.querySelector('[name="imageAlt"]');
    if (imageUrlInput) imageUrlInput.value = selectContentImage.dataset.url;
    if (imageAltInput) imageAltInput.value = selectContentImage.dataset.alt;
    els.contentForm.querySelectorAll("[data-select-content-image]").forEach((button) => {
      const selected = button === selectContentImage;
      button.classList.toggle("selected", selected);
      button.setAttribute("aria-pressed", String(selected));
      const label = button.querySelector("strong");
      if (label) label.textContent = selected ? "Sélectionnée" : "Utiliser";
    });
    markDirty();
    setStatus("Nouvelle image sélectionnée — enregistrez pour publier");
    return;
  }
  const edit = event.target.closest("[data-edit]");
  if (edit) {
    const collection = edit.dataset.edit === "project" ? state.projects : state.artists;
    const item = Object.values(collection).find((entry) => entry.id === edit.dataset.id);
    if (item) openEditor(edit.dataset.edit, item);
  }
  const archive = event.target.closest("[data-archive]");
  if (archive) archiveContent(archive.dataset.archive, archive.dataset.id);
  const deleteContentButton = event.target.closest("[data-delete-content]");
  if (deleteContentButton) deleteContent(deleteContentButton.dataset.deleteContent, deleteContentButton.dataset.id);
  const editDate = event.target.closest("[data-edit-date]");
  if (editDate) {
    const item = state.dates.find((entry) => entry.id === editDate.dataset.editDate);
    if (item) openDateEditor(item);
  }
  const deleteDateButton = event.target.closest("[data-delete-date]");
  if (deleteDateButton) deleteDate(deleteDateButton.dataset.deleteDate);
  const editCasting = event.target.closest("[data-edit-casting]");
  if (editCasting) {
    const item = state.castings.find((entry) => entry.id === editCasting.dataset.editCasting);
    if (item) openCastingEditor(item);
  }
  const archiveCastingButton = event.target.closest("[data-archive-casting]");
  if (archiveCastingButton) archiveCasting(archiveCastingButton.dataset.archiveCasting);
  const deleteCastingButton = event.target.closest("[data-delete-casting]");
  if (deleteCastingButton) deleteCasting(deleteCastingButton.dataset.deleteCasting);
  const close = event.target.closest("[data-close-dialog]");
  if (close && canLeave()) { markDirty(false); els.dialog.close(); }
  const copy = event.target.closest("[data-copy-url]");
  if (copy) navigator.clipboard.writeText(copy.dataset.copyUrl).then(() => setStatus("URL copiée"));
  const archiveMediaButton = event.target.closest("[data-archive-media]");
  if (archiveMediaButton) archiveMedia(archiveMediaButton.dataset.archiveMedia);
  const reload = event.target.closest("[data-reload-submissions]");
  if (reload) loadSubmissions(reload.dataset.reloadSubmissions);
});
els.contentForm.addEventListener("submit", saveContent);
els.contentForm.addEventListener("input", (event) => {
  if (event.target.name === "galleryLinks") updateArtistGalleryPreview();
  markDirty();
});
els.dialog.addEventListener("cancel", (event) => {
  if (!canLeave()) {
    event.preventDefault();
    return;
  }
  markDirty(false);
});
document.getElementById("media-form").addEventListener("submit", uploadMedia);

Promise.all([api("/api/admin/session"), loadMedia()])
  .then(() => api("/api/admin/health"))
  .then(() => loadContent())
  .then(() => {
    const initialView = location.hash.slice(1);
    if (document.querySelector(`.cms-nav-item[data-view="${initialView}"]`)) showView(initialView);
    setStatus("Contenu à jour");
  })
  .catch((error) => {
    if (!location.pathname.endsWith("login.html")) setStatus(error.message, true);
  });

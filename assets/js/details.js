let skyliveProjects = {
  alfred: {
    name: "Alfred",
    status: "En création",
    image: "assets/images/project-alfred-v2-1600.webp",
    alt: "Interprète d’Alfred sur scène auprès d’un piano",
    categories: ["Comédie musicale", "Chant & danse"],
    intro: "Un rêveur au grand cœur transforme chaque échec en une note d’espoir.",
    description:
      "Alfred raconte une histoire de résilience, d’amitié et de création. Porté par le chant, la danse et le théâtre, le spectacle suit un artiste qui apprend à faire de ses fragilités une force.",
    artists: ["amandine-morel", "julien-mercier"],
  },
  "petites-etoiles": {
    name: "Les Petites Étoiles",
    status: "À venir",
    image: "assets/images/project-petites-etoiles-v2-1600.webp",
    alt: "Jeunes interprètes sur une scène éclairée d’étoiles",
    categories: ["Jeune public", "Chant"],
    intro: "De jeunes talents découvrent la magie de la scène.",
    description:
      "Un spectacle tendre sur l’amitié, la confiance en soi et le plaisir de créer ensemble. Les Petites Étoiles invite les jeunes publics à croire en leur voix et à trouver leur place dans le groupe.",
    artists: ["clara-petit"],
  },
  "eclats-ete": {
    name: "Éclats d’Été",
    status: "À venir",
    image: "assets/images/project-eclats-ete-v2-1600.webp",
    alt: "Ensemble de danse contemporaine dans une lumière dorée",
    categories: ["Danse", "Création originale"],
    intro: "Une ode chorégraphique à la liberté et à la lumière de l’été.",
    description:
      "Éclats d’Été mêle danse contemporaine et scénographie lumineuse. Les corps dessinent un paysage vivant où se rencontrent l’élan collectif, la liberté et la douceur des souvenirs.",
    artists: ["lea-dubois"],
  },
  horizons: {
    name: "Horizons",
    status: "En écriture",
    image: "assets/images/project-horizons.png",
    alt: "Scène du spectacle Horizons au bord de la mer",
    categories: ["Théâtre", "Tout public"],
    intro: "À l’aube d’un nouveau départ, des personnages se croisent et se révèlent.",
    description:
      "Horizons explore ces moments où une décision change le cours d’une vie. Sur une scène épurée, les trajectoires se rencontrent et l’horizon devient une promesse autant qu’une question.",
    artists: ["julien-mercier"],
  },
  "voix-en-scene": {
    name: "Voix en Scène",
    status: "À venir",
    image: "assets/images/project-voix-scene.png",
    alt: "Artiste interprétant Voix en Scène sous les projecteurs",
    categories: ["Concert", "Chant"],
    intro: "Des voix singulières revisitent des répertoires intemporels.",
    description:
      "Voix en Scène est un concert pensé comme une rencontre intime entre les artistes et le public. Chaque interprète apporte son univers à une soirée musicale élégante et généreuse.",
    artists: ["amandine-morel", "thomas-girard"],
  },
};

let skyliveArtists = {
  "amandine-morel": {
    name: "Amandine Morel",
    status: "Artiste Skylive",
    image: "assets/images/artist-amandine.png",
    alt: "Portrait scénique d’Amandine Morel",
    disciplines: ["Chant", "Danse"],
    intro: "Une interprète sensible qui unit la voix, le mouvement et la présence scénique.",
    description:
      "Amandine développe un jeu généreux et précis, nourri par sa double pratique du chant et de la danse. Elle rejoint les créations Skylive pour porter des personnages lumineux et profondément humains.",
    projects: ["alfred", "voix-en-scene"],
  },
  "julien-mercier": {
    name: "Julien Mercier",
    status: "Artiste invité",
    image: "assets/images/artist-julien.png",
    alt: "Portrait scénique de Julien Mercier",
    disciplines: ["Comédie", "Chant"],
    intro: "Un comédien et chanteur au jeu direct, chaleureux et nuancé.",
    description:
      "Julien navigue entre théâtre et musique avec une grande attention au texte. Sa présence donne aux récits une énergie immédiate et crée un lien naturel avec le public.",
    projects: ["horizons", "alfred"],
  },
  "lea-dubois": {
    name: "Léa Dubois",
    status: "Artiste Skylive",
    image: "assets/images/artist-lea.png",
    alt: "Portrait scénique de Léa Dubois",
    disciplines: ["Danse", "Contemporain"],
    intro: "Une danseuse contemporaine portée par le mouvement et la lumière.",
    description:
      "Léa travaille une danse expressive, fluide et ancrée dans l’écoute du groupe. Elle participe à la recherche chorégraphique de Skylive et à la construction d’univers visuels sensibles.",
    projects: ["eclats-ete"],
  },
  "thomas-girard": {
    name: "Thomas Girard",
    status: "En tournée",
    image: "assets/images/artist-thomas.png",
    alt: "Portrait scénique de Thomas Girard",
    disciplines: ["Musique", "Chant"],
    intro: "Un musicien-interprète qui fait de chaque chanson une histoire.",
    description:
      "Thomas associe une voix expressive à une solide culture musicale. Sur scène, il recherche la simplicité, l’émotion juste et une relation directe avec le public.",
    projects: ["voix-en-scene"],
  },
  "clara-petit": {
    name: "Clara Petit",
    status: "Artiste Skylive",
    image: "assets/images/artist-clara.png",
    alt: "Portrait scénique de Clara Petit",
    disciplines: ["Jeune public", "Théâtre"],
    intro: "Une comédienne vive et attentive, engagée auprès du jeune public.",
    description:
      "Clara imagine des personnages accessibles et sincères. Son travail mêle jeu, narration et transmission pour créer des spectacles qui parlent aux enfants sans jamais simplifier leurs émotions.",
    projects: ["petites-etoiles"],
  },
};

let skyliveDates = [];

function createTags(items) {
  const row = document.createElement("div");
  row.className = "tag-row";
  items.forEach((item) => {
    const tag = document.createElement("span");
    tag.className = "tag";
    tag.textContent = item;
    row.append(tag);
  });
  return row;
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

function youtubeThumbnail(item) {
  return item.videoId ? `https://i.ytimg.com/vi/${encodeURIComponent(item.videoId)}/hqdefault.jpg` : "";
}

function createGalleryViewer(artist, items) {
  const dialog = document.createElement("dialog");
  dialog.className = "gallery-viewer";
  dialog.setAttribute("aria-label", `Galerie de ${artist.name}`);

  const frame = document.createElement("div");
  frame.className = "gallery-viewer-frame";
  const close = document.createElement("button");
  close.className = "gallery-viewer-close";
  close.type = "button";
  close.setAttribute("aria-label", "Fermer la galerie");
  close.textContent = "×";
  const previous = document.createElement("button");
  previous.className = "gallery-viewer-nav previous";
  previous.type = "button";
  previous.setAttribute("aria-label", "Média précédent");
  previous.textContent = "←";
  const next = document.createElement("button");
  next.className = "gallery-viewer-nav next";
  next.type = "button";
  next.setAttribute("aria-label", "Média suivant");
  next.textContent = "→";
  const content = document.createElement("div");
  content.className = "gallery-viewer-content";
  const count = document.createElement("p");
  count.className = "gallery-viewer-count";
  count.setAttribute("aria-live", "polite");
  frame.append(close, previous, content, next, count);
  dialog.append(frame);
  document.body.append(dialog);

  let activeIndex = 0;
  let trigger = null;
  const render = (index) => {
    activeIndex = (index + items.length) % items.length;
    const item = items[activeIndex];
    content.replaceChildren();
    if (item.type === "youtube" && item.videoId) {
      const iframe = document.createElement("iframe");
      iframe.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(item.videoId)}?autoplay=1&rel=0`;
      iframe.title = `Vidéo ${activeIndex + 1} de ${artist.name}`;
      iframe.allow = "accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture";
      iframe.allowFullscreen = true;
      content.append(iframe);
    } else {
      const image = document.createElement("img");
      image.src = item.url;
      image.alt = `Galerie de ${artist.name}, image ${activeIndex + 1}`;
      content.append(image);
    }
    count.textContent = `${activeIndex + 1} / ${items.length}`;
    previous.hidden = items.length < 2;
    next.hidden = items.length < 2;
  };

  const open = (index, opener) => {
    trigger = opener;
    render(index);
    dialog.showModal();
    close.focus();
  };
  close.addEventListener("click", () => dialog.close());
  previous.addEventListener("click", () => render(activeIndex - 1));
  next.addEventListener("click", () => render(activeIndex + 1));
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft" && items.length > 1) {
      event.preventDefault();
      render(activeIndex - 1);
    }
    if (event.key === "ArrowRight" && items.length > 1) {
      event.preventDefault();
      render(activeIndex + 1);
    }
  });
  dialog.addEventListener("close", () => {
    content.replaceChildren();
    trigger?.focus();
  });
  return open;
}

function createArtistGallery(artist) {
  const items = (Array.isArray(artist.gallery) ? artist.gallery : []).filter((item) =>
    item && item.url && (item.type === "image" || (item.type === "youtube" && item.videoId))
  );
  if (!items.length) return null;

  const layout = ["classic", "gallery-first", "portrait-focus"].includes(artist.layout) ? artist.layout : "classic";
  const section = document.createElement("section");
  section.className = `section artist-gallery artist-gallery-${layout}`;
  const container = document.createElement("div");
  container.className = "container";
  const heading = document.createElement("div");
  heading.className = "section-heading";
  const headingGroup = document.createElement("div");
  const eyebrow = document.createElement("p");
  eyebrow.className = "eyebrow";
  eyebrow.textContent = "Médiathèque";
  const title = document.createElement("h2");
  title.textContent = "Galerie";
  headingGroup.append(eyebrow, title);
  heading.append(headingGroup);

  const grid = document.createElement("div");
  grid.className = "artist-gallery-grid";
  const openViewer = createGalleryViewer(artist, items);
  items.forEach((item, index) => {
    const button = document.createElement("button");
    button.className = `artist-gallery-item${item.type === "youtube" ? " is-video" : ""}`;
    button.type = "button";
    button.setAttribute("aria-label", `${item.type === "youtube" ? "Lire la vidéo" : "Agrandir l’image"} ${index + 1} de ${artist.name}`);
    button.setAttribute("aria-haspopup", "dialog");
    const image = document.createElement("img");
    image.src = item.type === "youtube" ? youtubeThumbnail(item) : item.url;
    image.alt = item.type === "youtube"
      ? `Aperçu de la vidéo ${index + 1} de ${artist.name}`
      : `Galerie de ${artist.name}, image ${index + 1}`;
    image.loading = "lazy";
    image.width = 800;
    image.height = 600;
    button.append(image);
    if (item.type === "youtube") {
      const play = document.createElement("span");
      play.className = "gallery-play";
      play.setAttribute("aria-hidden", "true");
      play.textContent = "▶";
      button.append(play);
    }
    button.addEventListener("click", () => openViewer(index, button));
    grid.append(button);
  });
  container.append(heading, grid);
  section.append(container);
  return section;
}

function createRelatedCard(type, id, item) {
  const link = document.createElement("a");
  link.className = "related-card";
  link.href = `${type}.html?id=${encodeURIComponent(id)}`;

  const image = document.createElement("img");
  image.src = versionedImageUrl(item.imageUrl || item.image, item.updatedAt);
  image.alt = item.alt;
  image.width = 640;
  image.height = 420;
  image.loading = "lazy";

  const body = document.createElement("span");
  body.className = "related-card-body";

  const label = document.createElement("span");
  label.className = "status";
  label.textContent = item.status;

  const title = document.createElement("span");
  title.className = "related-card-title";
  title.textContent = item.name;

  body.append(label, title);
  link.append(image, body);
  return link;
}

function createShowDateTicket(showDate) {
  const date = new Date(`${showDate.date}T12:00:00`);
  const article = document.createElement("article");
  article.className = "show-date-ticket reveal";

  const calendar = document.createElement("div");
  calendar.className = "date-ticket-calendar";
  calendar.setAttribute("aria-label", new Intl.DateTimeFormat("fr-FR", {
    weekday: "long", day: "numeric", month: "long", year: "numeric",
  }).format(date));
  const day = document.createElement("strong");
  day.textContent = new Intl.DateTimeFormat("fr-FR", { day: "2-digit" }).format(date);
  const month = document.createElement("span");
  month.textContent = new Intl.DateTimeFormat("fr-FR", { month: "short" }).format(date).replace(".", "");
  const year = document.createElement("small");
  year.textContent = new Intl.DateTimeFormat("fr-FR", { year: "numeric" }).format(date);
  calendar.append(day, month, year);

  const main = document.createElement("div");
  main.className = "date-ticket-main";
  const projectName = document.createElement("p");
  projectName.className = "date-ticket-project";
  projectName.textContent = showDate.projectName;
  const venue = document.createElement("h3");
  venue.textContent = showDate.venue;
  const location = document.createElement("p");
  location.textContent = `${showDate.city}${showDate.address ? ` · ${showDate.address}` : ""}`;
  main.append(projectName, venue, location);
  if (showDate.note) {
    const note = document.createElement("p");
    note.className = "date-ticket-note";
    note.textContent = showDate.note;
    main.append(note);
  }

  const stub = document.createElement("div");
  stub.className = "date-ticket-stub";
  const time = document.createElement("span");
  time.className = "date-ticket-time";
  time.textContent = showDate.time ? showDate.time.replace(":", "h") : "Horaire à venir";
  const status = document.createElement("span");
  status.className = "date-ticket-status";
  status.textContent = showDate.status || "En vente";
  stub.append(time, status);
  if (showDate.ticketUrl) {
    const ticketLink = document.createElement("a");
    ticketLink.className = "date-ticket-action";
    ticketLink.href = showDate.ticketUrl;
    ticketLink.target = "_blank";
    ticketLink.rel = "noopener";
    ticketLink.textContent = "Billetterie";
    stub.append(ticketLink);
  }

  article.append(calendar, main, stub);
  return article;
}

async function renderDetail() {
  const root = document.querySelector("[data-detail-type]");
  if (!root) return;

  try {
    const response = await fetch(`/api/content/all?v=${Date.now()}`, {
      cache: "no-store",
      headers: { Accept: "application/json" },
    });
    if (response.ok) {
      const content = await response.json();
      if (content.projects && content.artists) {
        skyliveProjects = content.projects;
        skyliveArtists = content.artists;
        skyliveDates = content.dates || [];
      }
    }
  } catch {
    // Les données embarquées ci-dessus restent disponibles hors ligne.
  }

  const type = root.dataset.detailType;
  const id = new URLSearchParams(window.location.search).get("id") || "";
  const collection = type === "project" ? skyliveProjects : skyliveArtists;
  const item = collection[id];

  if (!item) {
    document.title = "Fiche introuvable — Skylive";
    root.innerHTML =
      '<section class="section detail-error"><div class="container narrow"><p class="eyebrow">Skylive</p><h1>Cette fiche est introuvable.</h1><p>Le contenu demandé n’existe pas ou n’est plus disponible.</p><a class="button" href="index.html">Retour à l’accueil</a></div></section>';
    return;
  }

  document.title = `${item.name} — Skylive`;
  const description = document.querySelector('meta[name="description"]');
  if (description) description.content = item.intro;

  const artistLayout = ["classic", "gallery-first", "portrait-focus"].includes(item.layout) ? item.layout : "classic";
  const hero = document.createElement("section");
  hero.className = type === "artist" ? `detail-hero artist-layout-${artistLayout}` : "detail-hero";

  const container = document.createElement("div");
  container.className = "container detail-hero-grid";

  const media = document.createElement("div");
  media.className = "detail-media reveal";
  const image = document.createElement("img");
  image.src = versionedImageUrl(item.imageUrl || item.image, item.updatedAt);
  image.alt = item.alt;
  image.width = 1200;
  image.height = 800;
  image.fetchPriority = "high";
  media.append(image);

  const content = document.createElement("div");
  content.className = "detail-copy reveal";
  const kicker = document.createElement("div");
  kicker.className = "detail-kicker";
  const eyebrow = document.createElement("p");
  eyebrow.className = "eyebrow";
  eyebrow.textContent = type === "project" ? "Spectacle Skylive" : "Portrait d’artiste";
  const status = document.createElement("span");
  status.className = "status";
  status.textContent = item.status;
  const heading = document.createElement("h1");
  heading.textContent = item.name;
  const intro = document.createElement("p");
  intro.className = "detail-lead";
  intro.textContent = item.intro;
  const body = document.createElement("p");
  body.textContent = item.description;
  const back = document.createElement("a");
  back.className = "text-link";
  back.href = type === "project" ? "projets.html" : "artistes.html";
  back.textContent = type === "project" ? "Retour aux spectacles" : "Retour aux artistes";

  kicker.append(eyebrow, status);
  content.append(kicker, heading);
  content.append(createTags(type === "project" ? item.categories : item.disciplines));
  content.append(intro, body, back);
  container.append(media, content);
  hero.append(container);

  const relatedSection = document.createElement("section");
  relatedSection.className = "section detail-related";
  const relatedContainer = document.createElement("div");
  relatedContainer.className = "container";
  const relatedHeading = document.createElement("div");
  relatedHeading.className = "section-heading";
  const headingGroup = document.createElement("div");
  const relatedEyebrow = document.createElement("p");
  relatedEyebrow.className = "eyebrow";
  relatedEyebrow.textContent = type === "project" ? "Distribution" : "Sur scène";
  const relatedTitle = document.createElement("h2");
  relatedTitle.textContent = type === "project" ? "Les artistes associés" : "Les spectacles associés";
  headingGroup.append(relatedEyebrow, relatedTitle);
  relatedHeading.append(headingGroup);

  const grid = document.createElement("div");
  grid.className = "related-grid";
  const relatedIds = type === "project" ? item.artists : item.projects;
  const relatedCollection = type === "project" ? skyliveArtists : skyliveProjects;
  const relatedType = type === "project" ? "artiste" : "projet";
  relatedIds.forEach((relatedId) => {
    const relatedItem = relatedCollection[relatedId];
    if (relatedItem) grid.append(createRelatedCard(relatedType, relatedId, relatedItem));
  });

  relatedContainer.append(relatedHeading, grid);
  relatedSection.append(relatedContainer);

  const sections = [hero];
  if (type === "project") {
    const datesSection = document.createElement("section");
    datesSection.className = "section detail-dates section-blue";
    const datesContainer = document.createElement("div");
    datesContainer.className = "container";
    const datesHeading = document.createElement("div");
    datesHeading.className = "section-heading";
    const datesHeadingGroup = document.createElement("div");
    const datesEyebrow = document.createElement("p");
    datesEyebrow.className = "eyebrow";
    datesEyebrow.textContent = "Agenda";
    const datesTitle = document.createElement("h2");
    datesTitle.textContent = "Dates du spectacle";
    datesHeadingGroup.append(datesEyebrow, datesTitle);
    datesHeading.append(datesHeadingGroup);
    const datesList = document.createElement("div");
    datesList.className = "show-date-list";
    const projectDates = item.dates || skyliveDates.filter((showDate) => showDate.projectSlug === id);
    if (projectDates.length) {
      projectDates.forEach((showDate) => datesList.append(createShowDateTicket(showDate)));
    } else {
      const empty = document.createElement("p");
      empty.className = "dates-empty";
      empty.textContent = "Dates bientôt annoncées.";
      datesList.append(empty);
    }
    datesContainer.append(datesHeading, datesList);
    datesSection.append(datesContainer);
    sections.push(datesSection);
  } else {
    const gallerySection = createArtistGallery(item);
    if (gallerySection) sections.push(gallerySection);
  }
  sections.push(relatedSection);
  root.replaceChildren(...sections);

  requestAnimationFrame(() => {
    root.querySelectorAll(".reveal").forEach((element) => element.classList.add("is-visible"));
  });
}

renderDetail();

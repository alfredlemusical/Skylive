(function () {
  function escapeHtml(value = "") {
    return String(value).replace(/[&<>"']/g, (character) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;",
    })[character]);
  }

  function setText(selector, value) {
    const element = document.querySelector(selector);
    if (element && value != null) element.textContent = value;
  }

  function setImage(selector, src) {
    const image = document.querySelector(selector);
    if (image && src) image.src = src;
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

  function tags(items = []) {
    return `<div class="tag-row">${items.map((item) => `<span class="tag">${escapeHtml(item)}</span>`).join("")}</div>`;
  }

  function formatShowDate(showDate) {
    const date = new Date(`${showDate.date}T12:00:00`);
    return {
      day: new Intl.DateTimeFormat("fr-FR", { day: "2-digit" }).format(date),
      month: new Intl.DateTimeFormat("fr-FR", { month: "short" }).format(date).replace(".", ""),
      year: new Intl.DateTimeFormat("fr-FR", { year: "numeric" }).format(date),
      long: new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(date),
    };
  }

  function showDateTicket(showDate) {
    const formatted = formatShowDate(showDate);
    const projectHref = `projet.html?id=${encodeURIComponent(showDate.projectSlug)}`;
    const ticketAction = showDate.ticketUrl
      ? `<a class="date-ticket-action" href="${escapeHtml(showDate.ticketUrl)}" target="_blank" rel="noopener">Billetterie</a>`
      : `<a class="date-ticket-action secondary" href="${projectHref}">Voir le spectacle</a>`;
    return `<article class="show-date-ticket reveal is-visible">
      <div class="date-ticket-calendar" aria-label="${escapeHtml(formatted.long)}">
        <strong>${escapeHtml(formatted.day)}</strong><span>${escapeHtml(formatted.month)}</span><small>${escapeHtml(formatted.year)}</small>
      </div>
      <div class="date-ticket-main">
        <p class="date-ticket-project"><a href="${projectHref}">${escapeHtml(showDate.projectName)}</a></p>
        <h3>${escapeHtml(showDate.venue)}</h3>
        <p>${escapeHtml(showDate.city)}${showDate.address ? ` · ${escapeHtml(showDate.address)}` : ""}</p>
        ${showDate.note ? `<p class="date-ticket-note">${escapeHtml(showDate.note)}</p>` : ""}
      </div>
      <div class="date-ticket-stub">
        <span class="date-ticket-time">${showDate.time ? escapeHtml(showDate.time.replace(":", "h")) : "Horaire à venir"}</span>
        <span class="date-ticket-status">${escapeHtml(showDate.status || "En vente")}</span>
        ${ticketAction}
      </div>
    </article>`;
  }

  function renderShowDates(data) {
    document.querySelectorAll("[data-show-dates]").forEach((list) => {
      const dates = (data.dates || []).filter((item) => item.published !== false);
      list.innerHTML = dates.length
        ? dates.map(showDateTicket).join("")
        : '<p class="dates-empty">Dates bientôt annoncées.</p>';
    });
  }

  function projectCard(project, variant) {
    const href = `projet.html?id=${encodeURIComponent(project.slug)}`;
    if (variant === "ticket") {
      const nextDate = (project.dates || []).find((item) => item.date >= new Date().toISOString().slice(0, 10));
      const nextDateMarkup = nextDate
        ? `<p class="project-next-date"><strong>Prochaine date</strong> · ${escapeHtml(formatShowDate(nextDate).long)} · ${escapeHtml(nextDate.city)}</p>`
        : '<p class="project-next-date muted">Dates bientôt annoncées</p>';
      return `<article class="project-card ticket-card reveal is-visible" data-detail-url="${href}">
        <div class="project-card-media ticket-media"><img src="${escapeHtml(versionedImageUrl(project.imageUrl || project.image, project.updatedAt))}" loading="lazy" alt="${escapeHtml(project.imageAlt || project.alt)}"></div>
        <div class="project-card-content ticket-content"><h2>${escapeHtml(project.name)}</h2>${tags(project.categories)}<p>${escapeHtml(project.summary)}</p>${nextDateMarkup}</div>
        <div class="ticket-stub" aria-label="Statut : ${escapeHtml(project.status)}"><span class="ticket-brand">SKY LIVE</span><span class="status">${escapeHtml(project.status)}</span></div>
        <a class="card-detail-link" href="${href}" aria-label="Découvrir ${escapeHtml(project.name)}"></a>
      </article>`;
    }
    return `<article class="project-card featured-card reveal is-visible" data-detail-url="${href}">
      <div class="project-card-media"><img src="${escapeHtml(versionedImageUrl(project.imageUrl || project.image, project.updatedAt))}" loading="lazy" alt="${escapeHtml(project.imageAlt || project.alt)}"></div>
      <div class="project-card-content"><div class="card-topline"><span class="status">${escapeHtml(project.status)}</span></div><h3>${escapeHtml(project.name)}</h3>${tags(project.categories)}<p>${escapeHtml(project.summary)}</p></div>
      <a class="card-detail-link" href="${href}" aria-label="Découvrir ${escapeHtml(project.name)}"></a>
    </article>`;
  }

  function artistCard(artist) {
    const href = `artiste.html?id=${encodeURIComponent(artist.slug)}`;
    const shows = (artist.projects || []).map((slug) => window.__cmsData.projects?.[slug]?.name).filter(Boolean).join(" · ");
    return `<article class="artist-card reveal is-visible" data-detail-url="${href}">
      <img src="${escapeHtml(versionedImageUrl(artist.imageUrl || artist.image, artist.updatedAt))}" loading="lazy" alt="${escapeHtml(artist.imageAlt || artist.alt)}">
      <div class="artist-content"><span class="status">${escapeHtml(artist.status)}</span><h2>${escapeHtml(artist.name)}</h2>${tags(artist.disciplines)}<p class="artist-shows"><strong>Sur scène dans</strong><br>${escapeHtml(shows)}</p></div>
      <a class="card-detail-link" href="${href}" aria-label="Découvrir ${escapeHtml(artist.name)}"></a>
    </article>`;
  }

  function applyCommon(common = {}) {
    document.querySelectorAll(".footer-intro p").forEach((element) => {
      if (common.footerDescription) element.textContent = common.footerDescription;
    });
    document.querySelectorAll('a[href^="mailto:"]').forEach((element) => {
      if (common.contactEmail) {
        element.href = `mailto:${common.contactEmail}`;
        element.textContent = common.contactEmail;
      }
    });
    document.querySelectorAll('a[href^="tel:"]').forEach((element) => {
      if (common.contactPhone) {
        element.href = `tel:${common.contactPhone.replace(/\s+/g, "")}`;
        element.textContent = common.contactPhone;
      }
    });
    document.querySelectorAll(".footer-links span").forEach((element) => {
      if (common.contactLocation && /Paris|France/i.test(element.textContent)) element.textContent = common.contactLocation;
    });
  }

  function applyHome(data) {
    const page = data.pages.home || {};
    setText(".home-hero .eyebrow", page.heroEyebrow);
    setText("#hero-title", page.heroTitle);
    setText(".home-hero .lead", page.heroLead);
    setImage(".home-hero .hero-media img", page.heroImage);
    setText(".hero-actions a:nth-child(1)", page.primaryLabel);
    setText("main > .section .section-heading .eyebrow", page.showsEyebrow);
    setText("#spectacles-title", page.showsTitle);
    setText("#a-propos .eyebrow", page.aboutEyebrow);
    setText("#about-title", page.aboutTitle);
    setText("#a-propos .about-copy p", page.aboutBody);
    setText("#a-propos .about-copy .text-link", page.aboutCtaLabel);
    setText("#contact .eyebrow", page.contactEyebrow);
    setText("#contact-title", page.contactTitle);
    setText("#contact .muted", page.contactIntro);
    const grid = document.querySelector("main > .section .project-grid");
    if (grid) {
      const projects = Object.values(data.projects).filter((item) => item.featured && item.published !== false && !item.archived).sort((a, b) => a.sortOrder - b.sortOrder).slice(0, 3);
      grid.innerHTML = projects.map((item) => projectCard(item, "featured")).join("");
    }
    const partners = document.querySelector(".partners-inner");
    if (partners && Array.isArray(data.pages.common?.partners)) {
      partners.innerHTML = `<span class="partners-label">Avec le soutien de</span>${data.pages.common.partners.map((item) => `<span>${escapeHtml(item)}</span>`).join("")}`;
    }
  }

  function applyProjects(data) {
    const page = data.pages.projects || {};
    setText(".projects-list-heading .eyebrow", page.eyebrow);
    setText("#projects-title", page.title);
    setText(".projects-list-heading > p:last-child", page.intro);
    setText(".section-cream .eyebrow", page.ctaEyebrow);
    setText(".section-cream h2", page.ctaTitle);
    setText(".section-cream .about-copy p", page.ctaBody);
    setText(".section-cream .button", page.ctaLabel);
    const list = document.querySelector(".project-ticket-list");
    if (list) {
      list.innerHTML = Object.values(data.projects).filter((item) => item.published !== false && !item.archived).sort((a, b) => a.sortOrder - b.sortOrder).map((item) => projectCard(item, "ticket")).join("");
    }
  }

  function applyArtists(data) {
    const page = data.pages.artists || {};
    setText(".artists-list-heading .eyebrow", page.eyebrow);
    setText("#artists-title", page.title);
    setText(".artists-list-heading > p:last-child", page.intro);
    setText(".section-cream .eyebrow", page.ctaEyebrow);
    setText(".section-cream h2", page.ctaTitle);
    setText(".section-cream .about-copy p", page.ctaBody);
    setText(".section-cream .button", page.ctaLabel);
    const list = document.querySelector(".artist-grid");
    if (list) {
      list.innerHTML = Object.values(data.artists).filter((item) => item.published !== false && !item.archived).sort((a, b) => a.sortOrder - b.sortOrder).map(artistCard).join("");
    }
  }

  function applyCasting(data) {
    const page = data.pages.casting || {};
    const safeCastingText = (value, fallback) => {
      const text = String(value || "").trim();
      return !text || /�|Ã.|Â./.test(text) ? fallback : text;
    };
    setText("#roles .eyebrow", safeCastingText(page.rolesEyebrow, "Auditions Skylive"));
    setText("#roles-title", safeCastingText(page.rolesTitle, "Rôles ouverts"));
    setText("#roles .section-heading p:last-child", safeCastingText(
      page.rolesIntro,
      "Découvrez les castings en cours et sélectionnez un rôle pour candidater."
    ));

    const castings = Array.isArray(data.castings) ? data.castings : [];
    const openCastings = castings.filter((item) => item.effectiveStatus === "open" && !item.archived);
    const list = document.querySelector("[data-castings-list]");
    if (list) {
      list.innerHTML = castings.length ? castings.map((item) => {
        const isOpen = item.effectiveStatus === "open";
        const deadline = item.deadline
          ? new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric" }).format(new Date(`${item.deadline}T12:00:00`))
          : "Sans date limite";
        return `<article class="role-card reveal is-visible${isOpen ? "" : " is-closed"}">
          <div>
            <div class="role-card-topline"><span class="role-project">${escapeHtml(item.projectName)}</span><span class="status">${isOpen ? "Ouvert" : "Fermé"}</span></div>
            <h3>${escapeHtml(item.roleTitle)}</h3>
            <p>${escapeHtml(item.description)}</p>
            <p class="role-profile"><strong>Profil recherché :</strong> ${escapeHtml(item.profile)}</p>
            <p class="role-meta">${escapeHtml(item.city)} · ${escapeHtml(deadline)}</p>
          </div>
          ${isOpen
            ? `<button class="button button-small" type="button" data-role-select data-casting-id="${escapeHtml(item.id)}">Choisir</button>`
            : '<span class="role-closed-label">Candidatures fermées</span>'}
        </article>`;
      }).join("") : '<p class="casting-empty">Aucun casting n’est disponible actuellement.</p>';
    }

    const form = document.querySelector("[data-casting-form]");
    const application = document.querySelector("[data-casting-application]");
    const select = form?.querySelector("[data-casting-select]");
    if (form) form.hidden = openCastings.length === 0;
    if (application) application.hidden = openCastings.length === 0;
    if (select) {
      select.innerHTML = `<option value="">Sélectionnez un casting</option>${openCastings.map((item) =>
        `<option value="${escapeHtml(item.id)}" data-project="${escapeHtml(item.projectName)}" data-role="${escapeHtml(item.roleTitle)}">${escapeHtml(item.projectName)} — ${escapeHtml(item.roleTitle)}</option>`
      ).join("")}`;
      select.value = "";
      const project = form.querySelector("[data-casting-project]");
      const role = form.querySelector("[data-casting-role]");
      if (project) project.value = "";
      if (role) role.value = "";
    }
  }

  function appendPlainTextParagraphs(container, value) {
    String(value || "")
      .split(/\r?\n\s*\r?\n/)
      .map((paragraph) => paragraph.trim())
      .filter(Boolean)
      .forEach((paragraph) => {
        const element = document.createElement("p");
        element.textContent = paragraph;
        container.append(element);
      });
  }

  function createAboutBlock(block, index) {
    const allowedLayouts = new Set(["text-only", "image-left", "image-right"]);
    const hasImage = Boolean(String(block.imageUrl || "").trim());
    const layout = allowedLayouts.has(block.layout) ? block.layout : (hasImage ? "image-left" : "text-only");
    const showImage = hasImage && layout !== "text-only";
    const article = document.createElement("article");
    article.className = `about-editorial-block layout-${layout} reveal is-visible`;

    const copy = document.createElement("div");
    copy.className = "about-editorial-copy";
    if (String(block.title || "").trim()) {
      const title = document.createElement("h2");
      title.textContent = block.title;
      copy.append(title);
    }
    appendPlainTextParagraphs(copy, block.body);

    if (showImage) {
      const media = document.createElement("figure");
      media.className = "about-editorial-media";
      const image = document.createElement("img");
      image.src = block.imageUrl;
      image.alt = block.imageAlt || `Illustration Skylive ${index + 1}`;
      image.loading = "lazy";
      image.decoding = "async";
      media.append(image);
      article.append(media, copy);
    } else {
      article.append(copy);
    }
    return article;
  }

  function applyAbout(data) {
    const page = data.pages.about || {};
    setText("#about-page-eyebrow", page.eyebrow);
    setText("#about-page-title", page.title);
    setText("#about-page-intro", page.intro);

    const list = document.querySelector("[data-about-blocks]");
    if (list && Array.isArray(page.blocks)) {
      list.replaceChildren(...page.blocks.slice(0, 10).map(createAboutBlock));
    }
    if (page.intro) {
      const description = document.querySelector('meta[name="description"]');
      if (description) description.content = page.intro.slice(0, 160);
    }
  }

  async function load() {
    try {
      const response = await fetch(`/api/content/all?v=${Date.now()}`, {
        cache: "no-store",
        headers: { Accept: "application/json" },
      });
      if (!response.ok) throw new Error();
      const data = await response.json();
      window.__cmsData = data;
      applyCommon(data.pages.common);
      const pathSegments = location.pathname.split("/").filter(Boolean);
      const page = (pathSegments.at(-1) || "index").replace(/\.html$/i, "");
      if (page === "index") applyHome(data);
      if (page === "projets") applyProjects(data);
      if (page === "artistes") applyArtists(data);
      if (page === "casting") applyCasting(data);
      if (page === "a-propos") applyAbout(data);
      renderShowDates(data);
      document.dispatchEvent(new CustomEvent("skylive:content-ready", { detail: data }));
    } catch (error) {
      console.error("Contenu CMS indisponible : le contenu affiché peut être obsolète.", error);
      document.documentElement.classList.add("cms-fallback");
      const notice = document.createElement("div");
      notice.className = "cms-outage-notice";
      notice.setAttribute("role", "status");
      notice.textContent = "Le contenu mis à jour est temporairement indisponible. Veuillez réessayer dans quelques instants.";
      document.body.prepend(notice);
    }
  }

  load();
})();

document.documentElement.classList.add("js");

const menuButton = document.querySelector(".nav-toggle");
const mainNav = document.querySelector(".main-nav");

function closeMenu() {
  if (!menuButton || !mainNav) return;
  menuButton.setAttribute("aria-expanded", "false");
  menuButton.setAttribute("aria-label", "Ouvrir le menu");
  mainNav.classList.remove("is-open");
  document.body.classList.remove("menu-open");
}

if (menuButton && mainNav) {
  menuButton.addEventListener("click", () => {
    const isOpen = menuButton.getAttribute("aria-expanded") === "true";
    menuButton.setAttribute("aria-expanded", String(!isOpen));
    menuButton.setAttribute("aria-label", isOpen ? "Ouvrir le menu" : "Fermer le menu");
    mainNav.classList.toggle("is-open", !isOpen);
    document.body.classList.toggle("menu-open", !isOpen);
  });

  mainNav.querySelectorAll("a").forEach((link) => link.addEventListener("click", closeMenu));
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeMenu();
      menuButton.focus();
    }
  });
}

document.querySelectorAll("[data-year]").forEach((element) => {
  element.textContent = new Date().getFullYear();
});

document.querySelectorAll("[data-detail-url]").forEach((card) => {
  const title = card.querySelector("h2, h3")?.textContent.trim() || "cette fiche";
  const link = document.createElement("a");
  link.className = "card-detail-link";
  link.href = card.dataset.detailUrl;
  link.setAttribute("aria-label", `Découvrir ${title}`);
  card.append(link);
});

const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const revealItems = document.querySelectorAll(".reveal");

if (!prefersReducedMotion && "IntersectionObserver" in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 }
  );
  revealItems.forEach((item) => observer.observe(item));
} else {
  revealItems.forEach((item) => item.classList.add("is-visible"));
}

function syncCastingSelection(select) {
  const option = select?.selectedOptions?.[0];
  const form = select?.closest("form");
  const project = form?.querySelector("[data-casting-project]");
  const role = form?.querySelector("[data-casting-role]");
  if (project) project.value = option?.dataset.project || "";
  if (role) role.value = option?.dataset.role || "";
}

document.addEventListener("change", (event) => {
  if (event.target.matches("[data-casting-select]")) syncCastingSelection(event.target);
});

document.addEventListener("click", (event) => {
  const button = event.target.closest("[data-role-select]");
  if (!button) return;
  const select = document.querySelector("[data-casting-select]");
  if (select) {
    select.value = button.dataset.castingId || "";
    syncCastingSelection(select);
  }
  document.querySelector("#candidature")?.scrollIntoView({
    behavior: prefersReducedMotion ? "auto" : "smooth",
    block: "start",
  });
  window.setTimeout(() => select?.focus(), prefersReducedMotion ? 0 : 500);
});

function setFormState(form, state, message) {
  const button = form.querySelector('button[type="submit"]');
  const status = form.querySelector(".form-status");
  if (button) {
    button.disabled = state === "sending";
    button.textContent = state === "sending" ? "Envoi en cours…" : button.dataset.label;
  }
  if (status) {
    status.textContent = message;
    status.className = `form-status${state === "success" || state === "error" ? ` ${state}` : ""}`;
  }
}

document.querySelectorAll("form[data-netlify-form]").forEach((form) => {
  const button = form.querySelector('button[type="submit"]');
  if (button) button.dataset.label = button.textContent;

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;

    const fileInput = form.querySelector('input[type="file"]');
    if (fileInput?.files[0] && fileInput.files[0].size > 8 * 1024 * 1024) {
      fileInput.setCustomValidity("Le fichier doit peser moins de 8 Mo.");
      fileInput.reportValidity();
      setFormState(form, "error", "La pièce jointe dépasse la limite de 8 Mo.");
      return;
    }
    fileInput?.setCustomValidity("");

    setFormState(form, "sending", "Envoi sécurisé en cours…");

    try {
      const formData = new FormData(form);
      const hasFile = Boolean(fileInput);
      const options = {
        method: "POST",
        body: hasFile ? formData : new URLSearchParams(formData),
      };
      if (!hasFile) {
        options.headers = { "Content-Type": "application/x-www-form-urlencoded" };
      }

      const endpoint = form.dataset.netlifyEndpoint || "/__forms.html";
      const response = await fetch(endpoint, options);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      form.reset();
      setFormState(
        form,
        "success",
        form.getAttribute("name") === "contact"
          ? "Merci. Votre message a bien été envoyé."
          : "Merci. Votre candidature a bien été transmise."
      );
    } catch {
      setFormState(
        form,
        "error",
        "L’envoi n’a pas abouti. Vos informations sont conservées : réessayez dans quelques instants."
      );
    }
  });
});

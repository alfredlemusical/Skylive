// SkyLive vitrine - tiny interactions
(() => {
  const toggle = document.querySelector(".nav-toggle");
  const menu = document.querySelector("#menu");
  const year = document.querySelector("#year");
  const formHint = document.querySelector("#formHint");

  if (year) year.textContent = String(new Date().getFullYear());

  const setExpanded = (v) => {
    toggle?.setAttribute("aria-expanded", v ? "true" : "false");
    menu?.classList.toggle("open", v);
  };

  toggle?.addEventListener("click", () => {
    const isOpen = menu?.classList.contains("open");
    setExpanded(!isOpen);
  });

  // Close menu when clicking a link (mobile)
  menu?.addEventListener("click", (e) => {
    const a = e.target?.closest("a");
    if (!a) return;
    setExpanded(false);
  });

  // Demo form submit
  window.SkyLiveDemo = {
    submit: (event) => {
      event.preventDefault();
      if (!formHint) return false;
      formHint.textContent = "✅ Message prêt à être envoyé (démo). Branche un backend / Formspree / Netlify Forms pour l’envoi réel.";
      return false;
    }
  };
})();

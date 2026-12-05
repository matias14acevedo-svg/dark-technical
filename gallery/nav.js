// The menu button of the gallery's top bar. On narrow screens the links fold
// behind it; it opens and closes them. Escape, a link or a wider window closes.
(() => {
  const toggle = document.querySelector(".nav-toggle");
  const nav = document.getElementById("primary-nav");
  if (!toggle || !nav) return;
  const isOpen = () => toggle.getAttribute("aria-expanded") === "true";
  const set = (open) => {
    toggle.setAttribute("aria-expanded", String(open));
    document.body.classList.toggle("nav-open", open);
  };
  toggle.addEventListener("click", () => set(!isOpen()));
  nav.addEventListener("click", (event) => {
    if (event.target.closest("a")) set(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !isOpen()) return;
    set(false);
    toggle.focus();
  });
  document.addEventListener("click", (event) => {
    if (isOpen() && !event.target.closest(".topbar")) set(false);
  });
  const wide = window.matchMedia("(min-width: 1321px)");
  wide.addEventListener("change", () => {
    if (wide.matches) set(false);
  });
})();

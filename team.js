// Team: expanding panels (desktop) / accordion (mobile). One practitioner open at a time;
// opens on hover (mouse), click/tap, or keyboard focus.
(() => {
  const panels = [...document.querySelectorAll(".crew__panel")];
  if (!panels.length) return;
  const hover = matchMedia("(hover: hover) and (pointer: fine) and (min-width: 900px)");
  let hoverTimer = 0;

  function open(i) {
    panels.forEach((p, k) => {
      const on = k === i;
      p.classList.toggle("is-active", on);
      const btn = p.querySelector(".crew__head");
      if (btn) btn.setAttribute("aria-expanded", String(on));
      const body = p.querySelector(".crew__body");
      if (body) body.inert = !on;
    });
  }

  panels.forEach((p, i) => {
    p.addEventListener("click", (e) => {
      if (e.target.closest("a")) return;
      open(i);
    });
    p.querySelector(".crew__head")?.addEventListener("focus", () => open(i));
    // small delay so sweeping the cursor across doesn't flicker through every panel
    p.addEventListener("pointerenter", () => {
      if (!hover.matches) return;
      clearTimeout(hoverTimer);
      hoverTimer = setTimeout(() => open(i), 140);
    });
    p.addEventListener("pointerleave", () => clearTimeout(hoverTimer));
  });

  open(Math.max(0, panels.findIndex((p) => p.classList.contains("is-active"))));
})();

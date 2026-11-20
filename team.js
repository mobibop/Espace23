// Mobile team profiles: one card at a time, switched by tabs or a horizontal swipe,
// with a direction-aware cross-fade and a smooth height change. Desktop is untouched.
(() => {
  const grid = document.querySelector(".team__grid");
  const tabs = [...document.querySelectorAll(".team__tabs [role=tab]")];
  const dots = [...document.querySelectorAll(".team__dots span")];
  const cards = [...document.querySelectorAll(".team__grid .bio")];
  if (!grid || !tabs.length || cards.length !== tabs.length) return;

  const mobile = matchMedia("(max-width: 899px)");
  let current = 0;

  function apply(i, dir) {
    const from = grid.offsetHeight;
    cards.forEach((c, k) => {
      // outgoing card leaves the opposite way to the incoming one
      c.style.setProperty("--from", (k === i ? dir * 10 : -dir * 10) + "px");
      c.classList.toggle("is-active", k === i);
      if (mobile.matches) c.inert = k !== i; else c.inert = false;
    });
    tabs.forEach((t, k) => { t.setAttribute("aria-selected", String(k === i)); t.tabIndex = k === i ? 0 : -1; });
    dots.forEach((d, k) => d.classList.toggle("is-active", k === i));

    if (!mobile.matches) { grid.style.height = ""; return; }
    // animate the container from the old height to the new card's height
    const to = cards[i].offsetHeight;
    grid.style.height = from + "px";
    grid.offsetHeight; // reflow
    grid.style.height = to + "px";
  }

  function go(i) {
    i = (i + cards.length) % cards.length;
    if (i === current) return;
    const dir = i > current ? 1 : -1;
    current = i;
    apply(i, dir);
  }

  tabs.forEach((t, i) => {
    t.addEventListener("click", () => go(i));
    t.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        go(current + (e.key === "ArrowRight" ? 1 : -1));
        tabs[current].focus();
      }
    });
  });

  // horizontal swipe on the card area
  let x0 = null, y0 = 0;
  grid.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  grid.addEventListener("touchend", (e) => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
    x0 = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) go(current + (dx < 0 ? 1 : -1));
  }, { passive: true });

  // keep the height correct after a resize / breakpoint change
  const sync = () => {
    cards.forEach((c, k) => { c.inert = mobile.matches && k !== current; });
    grid.style.height = mobile.matches ? cards[current].offsetHeight + "px" : "";
  };
  addEventListener("resize", sync);
  mobile.addEventListener("change", sync);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(sync);
  sync();
})();

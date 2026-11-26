// Services: the item crossing a reference line becomes active; the sticky stage swaps to
// that item's animated scene (scroll-linked, like a feature tour).
(() => {
  const items = [...document.querySelectorAll(".flow__item")];
  const scenes = [...document.querySelectorAll(".stage__canvas .scene")];
  const dots = [...document.querySelectorAll(".stage__dots button")];
  if (!items.length || items.length !== scenes.length) return;

  const mobile = matchMedia("(max-width: 899px)");
  let current = -1, ticking = false;

  function set(i) {
    if (i === current) return;
    current = i;
    items.forEach((el, k) => el.classList.toggle("is-active", k === i));
    scenes.forEach((el, k) => el.classList.toggle("is-active", k === i));
    dots.forEach((el, k) => el.classList.toggle("is-active", k === i));
  }

  function update() {
    ticking = false;
    // desktop: middle of the viewport; mobile: middle of the area left below the sticky stage
    const line = innerHeight * (mobile.matches ? 0.7 : 0.5);
    let idx = 0;
    items.forEach((el, k) => { if (el.getBoundingClientRect().top <= line) idx = k; });
    set(idx);
  }
  const request = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };

  function goTo(i) {
    const el = items[i];
    const line = innerHeight * (mobile.matches ? 0.7 : 0.5);
    const y = el.getBoundingClientRect().top + scrollY - line + 40;
    scrollTo({ top: y, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }
  items.forEach((el, i) => el.addEventListener("click", () => goTo(i)));
  dots.forEach((el, i) => el.addEventListener("click", () => goTo(i)));

  addEventListener("scroll", request, { passive: true });
  addEventListener("resize", request);
  update();
})();

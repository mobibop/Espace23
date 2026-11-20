// Services gallery — depth parallax: every image drifts at its own speed (--z) while the
// board scrolls past, so the scattered layout reads as layers floating above the page.
(() => {
  const board = document.querySelector(".scatter");
  if (!board || !("IntersectionObserver" in window)) return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const items = [...board.querySelectorAll(".scatter__item")];
  const depth = items.map((el) => parseFloat(el.style.getPropertyValue("--z")) || 0);
  const mobile = matchMedia("(max-width: 767px)");
  let ticking = false, visible = false;

  function frame() {
    ticking = false;
    const vh = innerHeight;
    const strength = mobile.matches ? 0.06 : 0.12; // px of drift per px from viewport centre
    items.forEach((el, i) => {
      const r = el.getBoundingClientRect();
      // distance of the image's centre from the viewport centre (minus the drift already applied)
      const applied = parseFloat(el.style.getPropertyValue("--py")) || 0;
      const offset = r.top - applied + r.height / 2 - vh / 2;
      el.style.setProperty("--py", (-offset * depth[i] * strength).toFixed(1) + "px");
    });
  }
  const request = () => { if (visible && !ticking) { ticking = true; requestAnimationFrame(frame); } };

  // only track scroll while the board is on screen
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; request(); }, { rootMargin: "20% 0px" })
    .observe(board);
  addEventListener("scroll", request, { passive: true });
  addEventListener("resize", request);
})();

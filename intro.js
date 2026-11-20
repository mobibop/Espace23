// Scroll-linked intro: the big centred wordmark shrinks and docks into the masthead.
(() => {
  const root = document.documentElement;
  const bar = document.querySelector(".masthead");
  const wm = document.querySelector(".wordmark");
  const big = document.querySelector(".wordmark__big");
  const intro = document.querySelector(".intro");
  const copy = document.querySelector(".intro__copy");
  const cue = document.querySelector(".intro__cue-wrap");
  if (!bar || !wm || !big || !intro) return;

  let y0 = 0, y1 = 0, s1 = 0.15, end = 1;
  let docked = null, ticking = false, lastW = 0;
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  function measure() {
    lastW = window.innerWidth;
    const vh = intro.offsetHeight;
    const bigH = big.offsetHeight;
    const barH = bar.offsetHeight;
    const target = lastW < 768 ? 30 : 40;    // final title size (px)
    const size = parseFloat(getComputedStyle(big).fontSize);
    s1 = target / size;
    y0 = vh * 0.44 - bigH / 2;               // centred-ish in the intro
    y1 = (barH - 14 - bigH * s1) / 2;        // centred in the bar, above the subtitle
    end = vh * 0.7;                          // scroll distance for the transition
    root.style.setProperty("--wm-h", bigH + "px");
    update();
  }

  // Per frame: only compositor-friendly writes (transform / opacity) on the elements that
  // move — no page-wide CSS variables, no layout reads — so phones keep a steady 60fps.
  function update() {
    ticking = false;
    const p = Math.min(1, Math.max(0, window.scrollY / end));
    const e = ease(p);
    const s = 1 + (s1 - 1) * e;
    const y = y0 + (y1 - y0) * e;
    wm.style.transform = `translate3d(-50%, ${y.toFixed(2)}px, 0) scale(${s.toFixed(4)})`;
    if (copy) copy.style.opacity = Math.max(0, 1 - p * 2.2).toFixed(3);
    if (cue) cue.style.opacity = Math.max(0, 1 - p * 3).toFixed(3);
    const d = p >= 1;
    if (d !== docked) { docked = d; bar.classList.toggle("is-docked", d); }
  }
  const request = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };

  window.addEventListener("scroll", request, { passive: true });
  // Mobile browsers fire `resize` whenever the address bar slides in/out while scrolling;
  // the intro is sized in svh (stable), so only re-measure when the width really changes.
  window.addEventListener("resize", () => { if (window.innerWidth !== lastW) measure(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
  measure();
})();

// "23" number roll: every 7 s each digit slides up out of its mask and rolls back in
// from below, staggered and slowed down (inspired by anime.js splitText word slides).
(() => {
  const digits = [...document.querySelectorAll(".ch--num")];
  if (!digits.length || !digits[0].animate) return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const DURATION = 3200;   // one full roll per digit (ms)
  const STAGGER = 320;     // delay between "2" and "3" (ms)
  const EVERY = 7000;      // trigger interval (ms)

  const keyframes = [
    { transform: "translateY(0)",     easing: "cubic-bezier(.55, 0, .45, 1)" },
    { transform: "translateY(-115%)", offset: 0.42 },                         // out the top
    { transform: "translateY(115%)",  offset: 0.4201, easing: "cubic-bezier(.22, .8, .3, 1)" }, // jump below, unseen
    { transform: "translateY(0)" },                                           // roll back in
  ];

  function roll() {
    if (document.hidden) return;
    digits.forEach((d, i) => d.animate(keyframes, { duration: DURATION, delay: i * STAGGER }));
  }

  setInterval(roll, EVERY);
})();


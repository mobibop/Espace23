// Scroll-linked intro: the big centred wordmark shrinks and docks into the masthead.
(() => {
  const root = document.documentElement;
  const bar = document.querySelector(".masthead");
  const wm = document.querySelector(".wordmark");
  const big = document.querySelector(".wordmark__big");
  const intro = document.querySelector(".intro");
  if (!bar || !wm || !big || !intro) return;

  let y0 = 0, y1 = 0, s1 = 0.15, end = 1;
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  function measure() {
    const vh = intro.offsetHeight;
    const bigH = big.offsetHeight;
    const barH = bar.offsetHeight;
    const docked = window.innerWidth < 768 ? 30 : 40; // final title size (px)
    const size = parseFloat(getComputedStyle(big).fontSize);
    s1 = docked / size;
    y0 = vh * 0.44 - bigH / 2;               // centred-ish in the intro
    y1 = (barH - 14 - bigH * s1) / 2;        // centred in the bar, above the subtitle
    end = vh * 0.7;                          // scroll distance for the transition
    root.style.setProperty("--wm-h", bigH + "px");
    update();
  }

  function update() {
    const p = Math.min(1, Math.max(0, window.scrollY / end));
    const e = ease(p);
    const s = 1 + (s1 - 1) * e;
    const y = y0 + (y1 - y0) * e;
    wm.style.transform = `translate(-50%, ${y}px) scale(${s})`;
    root.style.setProperty("--p", p.toFixed(3));
    bar.classList.toggle("is-docked", p >= 1);
  }

  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", measure);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
  measure();
})();

// "23" number roll: every 10 s each digit slides up out of its mask and rolls back in
// from below, staggered and slowed down (inspired by anime.js splitText word slides).
(() => {
  const digits = [...document.querySelectorAll(".ch--num")];
  if (!digits.length || !digits[0].animate) return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const DURATION = 3200;   // one full roll per digit (ms)
  const STAGGER = 320;     // delay between "2" and "3" (ms)
  const EVERY = 10000;     // trigger interval (ms)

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


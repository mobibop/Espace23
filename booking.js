// Booking dialog — a self-contained, front-end simulation of an online booking flow:
// practitioner → reason → day & time → details → confirmation (+ .ics download).
// Availability is generated deterministically, so it looks realistic and stays stable
// between visits. Nothing is sent anywhere. To go live, swap `confirm()` for a real backend.
(() => {
  const dlg = document.getElementById("booking");
  if (!dlg) return;

  const DOCTORS = [
    { id: "poulmaire", name: "Dr Sylvie Poulmaire", mono: "SP", tag: "Implantologie · biomatériaux" },
    { id: "foch",      name: "Dr Marie-Hélène Foch", mono: "MF", tag: "Parodontologie · laser" },
    { id: "saussine",  name: "Dr Marion Saussine",  mono: "MS", tag: "Prothèse fixée · occlusion" },
  ];
  const ANY = { id: "any", name: "Première disponibilité", mono: "∗", tag: "Avec l’une de nos trois praticiennes" };
  const REASONS = [
    { label: "Première consultation", dur: 45 },
    { label: "Contrôle et détartrage", dur: 30 },
    { label: "Urgence / douleur", dur: 30 },
    { label: "Gencives (parodontie)", dur: 45 },
    { label: "Esthétique / blanchiment", dur: 45 },
    { label: "Implant / chirurgie", dur: 60 },
    { label: "Aligneurs invisibles", dur: 45 },
  ];
  // Opening hours: Mon–Thu 9–13 / 14–19, Fri 9–13 / 14–18 (30-min slots)
  const HOURS = { 1: [[9, 13], [14, 19]], 2: [[9, 13], [14, 19]], 3: [[9, 13], [14, 19]], 4: [[9, 13], [14, 19]], 5: [[9, 13], [14, 18]] };
  const DAYS_AHEAD = 12;

  const $ = (s, r = dlg) => r.querySelector(s);
  const steps = [...dlg.querySelectorAll(".book__step")];
  const dots = [...dlg.querySelectorAll(".book__steps li")];
  const state = { step: 0, doc: null, reason: null, day: null, time: null, assigned: null };

  // ---- helpers ----
  const pad = (n) => String(n).padStart(2, "0");
  const key = (d) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
  const fmtDay = (d, opts) => d.toLocaleDateString("fr-FR", opts);
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  function hash(str) { let h = 2166136261; for (const c of str) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967295; }
  const isFree = (docId, d, t) => hash(`${docId}|${key(d)}|${t}`) > 0.48;

  function workingDays() {
    const out = []; const d = new Date(); d.setHours(0, 0, 0, 0);
    while (out.length < DAYS_AHEAD) { d.setDate(d.getDate() + 1); if (HOURS[d.getDay()]) out.push(new Date(d)); }
    return out;
  }
  function slotsFor(d) {
    const out = [];
    for (const [a, b] of HOURS[d.getDay()]) for (let m = a * 60; m < b * 60; m += 30) out.push(`${pad(Math.floor(m / 60))}:${pad(m % 60)}`);
    return out;
  }
  function freeDoc(d, t) {
    if (state.doc.id !== "any") return isFree(state.doc.id, d, t) ? state.doc : null;
    return DOCTORS.find((doc) => isFree(doc.id, d, t)) || null;
  }

  // ---- render ----
  function renderDocs() {
    const box = $('[data-group="doc"]');
    box.innerHTML = "";
    [...DOCTORS, ANY].forEach((doc) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "opt opt--doc" + (doc === ANY ? " opt--any" : "");
      b.innerHTML = `<span class="opt__mono">${doc.mono}</span><span class="opt__text"><b>${doc.name}</b><small>${doc.tag}</small></span><span class="opt__arrow" aria-hidden="true">→</span>`;
      b.addEventListener("click", () => { state.doc = doc; state.day = state.time = null; mark(box, b); next(); });
      box.append(b);
    });
  }
  function renderReasons() {
    const box = $('[data-group="reason"]');
    box.innerHTML = "";
    REASONS.forEach((r) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "opt opt--row";
      b.innerHTML = `<span class="opt__text"><b>${r.label}</b></span><small>${r.dur} min</small><span class="opt__arrow" aria-hidden="true">→</span>`;
      b.addEventListener("click", () => { state.reason = r; mark(box, b); next(); });
      box.append(b);
    });
  }
  function renderDays() {
    const box = $(".book__days");
    box.innerHTML = "";
    const days = workingDays();
    if (!state.day || !days.some((d) => key(d) === key(state.day))) {
      state.day = days.find((d) => slotsFor(d).some((t) => freeDoc(d, t))) || days[0];
    }
    days.forEach((d) => {
      const free = slotsFor(d).filter((t) => freeDoc(d, t)).length;
      const b = document.createElement("button");
      b.type = "button"; b.className = "day"; b.setAttribute("role", "option");
      b.disabled = !free;
      b.innerHTML = `<span>${cap(fmtDay(d, { weekday: "short" }).replace(".", ""))}</span><b>${d.getDate()}</b><span>${fmtDay(d, { month: "short" }).replace(".", "")}</span>`;
      const on = key(d) === key(state.day);
      b.classList.toggle("is-active", on); b.setAttribute("aria-selected", String(on));
      b.addEventListener("click", () => { state.day = d; state.time = null; renderDays(); });
      box.append(b);
    });
    renderSlots();
    box.querySelector(".is-active")?.scrollIntoView({ inline: "center", block: "nearest" });
  }
  function renderSlots() {
    const box = $(".book__slots");
    box.innerHTML = "";
    const all = slotsFor(state.day);
    [["Matin", all.filter((t) => t < "13:00")], ["Après-midi", all.filter((t) => t >= "14:00")]].forEach(([label, list]) => {
      const g = document.createElement("div"); g.className = "slots";
      g.innerHTML = `<p class="slots__label">${label}</p><div class="slots__grid"></div>`;
      list.forEach((t) => {
        const b = document.createElement("button");
        b.type = "button"; b.className = "slot"; b.textContent = t.replace(":", "h");
        const doc = freeDoc(state.day, t);
        b.disabled = !doc;
        b.classList.toggle("is-active", state.time === t);
        b.addEventListener("click", () => { state.time = t; state.assigned = doc; mark(box, b); setTimeout(next, 220); });
        g.lastChild.append(b);
      });
      box.append(g);
    });
  }
  function mark(box, el) { box.querySelectorAll(".is-active").forEach((x) => x.classList.remove("is-active")); el.classList.add("is-active"); }

  function whenText() {
    return `${cap(fmtDay(state.day, { weekday: "long", day: "numeric", month: "long" }))} à ${state.time.replace(":", "h")}`;
  }
  function renderRecap() {
    $(".book__recap").innerHTML = `<b>${state.assigned.name}</b> · ${state.reason.label}<br>${whenText()}`;
  }
  function renderSummary(form) {
    const rows = [
      ["Praticienne", state.assigned.name],
      ["Motif", `${state.reason.label} · ${state.reason.dur} min`],
      ["Date", whenText()],
      ["Patient", `${form.first.value.trim()} ${form.last.value.trim()}`],
      ["Adresse", "23 Rue de la République, 84000 Avignon"],
    ];
    $(".book__summary").innerHTML = rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${escapeHtml(v)}</dd></div>`).join("");
  }
  const escapeHtml = (s) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // ---- navigation ----
  function go(i) {
    state.step = i;
    steps.forEach((s, k) => { s.classList.toggle("is-active", k === i); s.inert = k !== i; });
    dots.forEach((d, k) => { d.classList.toggle("is-done", k < i); d.classList.toggle("is-active", k === i); });
    dlg.classList.toggle("is-first", i === 0);
    dlg.classList.toggle("is-final", i === 4);
    if (i === 2) renderDays();
    if (i === 3) { renderRecap(); setTimeout(() => $('.book__form [name="first"]').focus({ preventScroll: true }), 350); }
    $(".book__body").scrollTop = 0;
  }
  const next = () => go(Math.min(state.step + 1, 4));
  $(".book__back").addEventListener("click", () => go(Math.max(0, state.step - 1)));

  // ---- form ----
  $(".book__form").addEventListener("submit", (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    let ok = true;
    [...form.querySelectorAll("input[required]")].forEach((inp) => {
      const valid = inp.value.trim() && inp.checkValidity();
      inp.closest(".field").classList.toggle("is-invalid", !valid);
      if (!valid && ok) { inp.focus(); ok = false; }
    });
    if (!ok) return;
    renderSummary(form);
    go(4);
  });
  $(".book__form").addEventListener("input", (e) => e.target.closest(".field")?.classList.remove("is-invalid"));

  // ---- calendar file ----
  $(".book__ics").addEventListener("click", () => {
    const [h, m] = state.time.split(":").map(Number);
    const start = new Date(state.day); start.setHours(h, m, 0, 0);
    const end = new Date(start.getTime() + state.reason.dur * 60000);
    const stamp = (d) => `${key(d)}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
    const ics = [
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Espace 23//Rendez-vous//FR", "BEGIN:VEVENT",
      `UID:${Date.now()}@espace23`, `DTSTAMP:${stamp(new Date())}`,
      `DTSTART:${stamp(start)}`, `DTEND:${stamp(end)}`,
      `SUMMARY:Rendez-vous dentaire — ${state.assigned.name}`,
      `DESCRIPTION:${state.reason.label}. Espace 23\\, +33 4 90 86 14 02`,
      "LOCATION:23 Rue de la République\\, 84000 Avignon", "END:VEVENT", "END:VCALENDAR",
    ].join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
    a.download = "rendez-vous-espace23.ics";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });

  // ---- open / close ----
  function open() {
    Object.assign(state, { doc: null, reason: null, day: null, time: null, assigned: null });
    $(".book__form").reset();
    dlg.querySelectorAll(".is-invalid").forEach((x) => x.classList.remove("is-invalid"));
    renderDocs(); renderReasons(); go(0);
    dlg.showModal();
    document.documentElement.classList.add("is-locked");
  }
  function close() {
    dlg.classList.add("is-closing");
    setTimeout(() => { dlg.classList.remove("is-closing"); dlg.close(); }, 260);
  }
  dlg.addEventListener("close", () => document.documentElement.classList.remove("is-locked"));
  dlg.addEventListener("cancel", (e) => { e.preventDefault(); close(); });
  dlg.addEventListener("click", (e) => { if (e.target === dlg) close(); }); // backdrop
  $(".book__close").addEventListener("click", close);
  $(".book__done").addEventListener("click", close);
  document.querySelectorAll("[data-booking]").forEach((el) => el.addEventListener("click", (e) => { e.preventDefault(); open(); }));
})();

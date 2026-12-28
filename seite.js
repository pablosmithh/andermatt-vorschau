/* Seite nach der Bühne: Liste, Abo, Schnee, Scheibe, Formular */
(() => {
"use strict";
const { $, $$, klemm, zw, sanft, glatt, ruhig, laden, Wisch, reihen, kreise } = AIF, G = window.gsap, esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
$("#ktRaum").src = $("#raumN").getAttribute("src"); document.documentElement.style.setProperty("--brett", `url("${$(".brett-bild").src}")`);   // dieselben Bilder, nur einmal geladen

/* weiches Scrollen (nur mit Maus) */
let lenis = null;
if (!ruhig && window.Lenis && matchMedia("(pointer:fine)").matches) { lenis = new Lenis({ lerp: .11, wheelMultiplier: .95 }); const l = (t) => { lenis.raf(t); requestAnimationFrame(l); }; requestAnimationFrame(l); }
$$('a[href^="#"]:not([data-dialog]):not(.skip)').forEach((a) => a.addEventListener("click", (e) => { const z = document.getElementById(a.getAttribute("href").slice(1)); if (!z) return; e.preventDefault(); const y = a.getAttribute("href") === "#top" ? 0 : z.getBoundingClientRect().top + scrollY; if (lenis) lenis.scrollTo(y, { duration: 1.4 }); else scrollTo({ top: y, behavior: ruhig ? "auto" : "smooth" }); if (z.id === "kontakt") setTimeout(() => $("#fTermin").focus({ preventScroll: true }), 1500); }));

/* ---------- Liste ---------- */
const LEIST = ["Abgabereinigung mit Garantie", ...$$(".dienst").map((d) => d.dataset.l)], liste = [], ul = $("#liste"), sel = $("#fLeistung"), zettel = $("#zettel"); let takt = "jede Woche";
const REIHE = ["Abgabereinigung mit Garantie", "Wohnungsreinigung", "Räumungen und Komplettreinigungen", "Baureinigung (Neubauten)", "Fenster- und Rolllädenreinigung", "Büroreinigung", "Innenunterhaltsreinigung", "Unterhaltsreinigung im Abo", "Immobilienunterhalt", "Aussenpflege und Grünanlagen", "Winterdienst"].filter((x) => LEIST.includes(x));
const voll = (l) => l === "Unterhaltsreinigung im Abo" ? `${l}, ${takt}` : l, haken = '<svg viewBox="0 0 40 34" aria-hidden="true"><use href="#i-hand"/></svg>';
$$(".dienst").forEach((d) => { const b = document.createElement("button"); b.type = "button"; b.className = "nehmen"; b.setAttribute("aria-pressed", "false"); b.innerHTML = `<span class="kasten"><svg viewBox="0 0 40 34" aria-hidden="true"><path pathLength="100" d="M4 19C8 21 11 26 13 31C17 20 25 9 37 3"/></svg></span><span class="wort">Auf die Liste</span><span class="sr">: ${esc(d.dataset.l)}</span>`; b.addEventListener("click", () => setze(d.dataset.l, !liste.includes(d.dataset.l))); d.append(b); });
function setze(l, an) { const i = liste.indexOf(l); if (an && i < 0) liste.push(l); if (!an && i >= 0) liste.splice(i, 1); malen(); }
function malen() {
  liste.sort((a, b) => REIHE.indexOf(a) - REIHE.indexOf(b)); const n = liste.length;
  $$(".dienst").forEach((d) => { const an = liste.includes(d.dataset.l), b = $(".nehmen", d); b.setAttribute("aria-pressed", an); $(".wort", b).textContent = an ? "Steht auf der Liste" : "Auf die Liste"; });
  ul.innerHTML = liste.map((l) => `<li>${haken}<span>${esc(voll(l))}</span><button type="button" data-weg="${esc(l)}" aria-label="${esc(l)} von der Liste nehmen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></li>`).join("");
  sel.innerHTML = `<option value="">${n ? "Weitere Arbeit hinzufügen" : "Was sollen wir putzen?"}</option>` + REIHE.filter((l) => !liste.includes(l)).map((l) => `<option>${esc(l)}</option>`).join("");
  $("#formZahl").textContent = n ? (n === 1 ? "1 Arbeit" : `${n} Arbeiten`) : "noch leer"; $("#zettelZahl").textContent = n; zeigeZettel();
}
ul.addEventListener("click", (e) => { const b = e.target.closest("[data-weg]"); if (b) setze(b.dataset.weg, false); });
sel.addEventListener("change", () => { if (sel.value) setze(sel.value, true); });
document.addEventListener("click", (e) => { const a = e.target.closest("[data-leistung]"); if (a) setze(a.dataset.leistung, true); });
function zeigeZettel() { const k = $("#kontakt").getBoundingClientRect(), l = $("#leistungen").getBoundingClientRect(), an = liste.length > 0 && l.top < innerHeight * .6 && k.top > innerHeight * .75; zettel.classList.toggle("an", an); zettel.setAttribute("aria-hidden", !an); zettel.tabIndex = an ? 0 : -1; }

/* ---------- Abo: der Rhythmus kreuzt den Kalender an ---------- */
const kal = $("#kalender"); kal.innerHTML = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"].map((x) => `<b>${x}</b>`).join("") + Array.from({ length: 28 }, (_, i) => `<span data-d="${i + 1}" style="--i:${Math.floor(i / 7)}">${i + 1}<svg viewBox="0 0 50 50"><path pathLength="100" d="M27 5C10 5 4 17 5 27C7 42 22 47 33 43C46 37 48 20 39 11C33 5 24 4 16 8"/></svg></span>`).join("");
const kreuze = (n) => $$("[data-d]", kal).forEach((s, i) => s.classList.toggle("an", i % 7 === 1 && Math.floor(i / 7) % n === 0));
const tb = $$(".takt button"); tb.forEach((b, i) => { b.tabIndex = i ? -1 : 0; const nimm = () => { tb.forEach((x) => { x.setAttribute("aria-checked", x === b); x.tabIndex = x === b ? 0 : -1; }); takt = b.textContent; kreuze(+b.dataset.t); malen(); }; b.addEventListener("click", nimm); b.addEventListener("keydown", (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); const z = tb[(i + d + tb.length) % tb.length]; z.focus(); z.click(); } }); });
if (ruhig) kreuze(1); else new IntersectionObserver((es, io) => es.forEach((e) => { if (e.isIntersecting) { io.disconnect(); kreuze(+$('.takt [aria-checked="true"]').dataset.t); } }), { threshold: .5 }).observe(kal);

/* ---------- Kopfzeile, Einblenden ---------- (nach der Bühne steht die Seite ruhig: Bewegung nur noch dort, wo geputzt wird) */
const nav = $("#nav"), teile = $$("[data-nav]"), wege = $$(".wege a"), palco = $("#top"); let altY = 0;
const licht = $(".fensterlicht"), hoch = $("#hoBild"), innen = $("#leistungen");
function lauf() {
  const y = scrollY, H = innerHeight; if (y === altY && lauf.war) return; altY = y; lauf.war = true;
  nav.classList.toggle("fest", y > 24); const hier = teile.find((s) => { const r = s.getBoundingClientRect(); return r.top <= 40 && r.bottom > 40; }) || teile[0]; nav.classList.toggle("dunkel", hier.dataset.nav === "dunkel"); nav.classList.add("papier");
  const o = y < palco.offsetHeight - H * 2 ? "#top" : ["#kontakt", "#ueber", "#leistungen"].find((id) => $(id).getBoundingClientRect().top < H * .5) || "#top"; wege.forEach((a) => a.classList.toggle("aktiv", a.getAttribute("href") === o));
  if (!ruhig) {
    const a = innen.getBoundingClientRect(); if (a.bottom > 0 && a.top < H) licht.style.setProperty("--ly", ((a.top / a.height) * -9).toFixed(2) + "%");
    const h = hoch.getBoundingClientRect(); if (h.bottom > 0 && h.top < H) { const u = klemm((H - h.top) / (H + h.height)); hoch.style.setProperty("--hy", ((u - .5) * 11).toFixed(2) + "%"); hoch.style.setProperty("--hz", ((.5 - u) * h.height * (innerWidth > 900 ? .95 : .22)).toFixed(1) + "px"); }
  }
  zeigeZettel();
}
addEventListener("scroll", lauf, { passive: true }); addEventListener("resize", () => { lauf.war = false; lauf(); });
$$(".innen .gross,.in-kopf .dienst,.in-satz,.stueck .dienst,.abo .dienst,.dr-kopf .gross,.dr-kopf .dienst,.dr-garten .dienst,.wir-text>*,.kt-wand>*,.ort-text>*").forEach((e) => { e.classList.add("steigt"); const g = [...e.parentElement.children].indexOf(e); if (e.closest(".wir-text,.kt-wand,.ort-text,.in-kopf,.dr-kopf")) e.style.setProperty("--d", g * .06 + "s"); });
if (!ruhig) { const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("da"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -9% 0px" }); $$(".steigt").forEach((e) => io.observe(e));
  /* Bilder: der Elternteil wird beobachtet, weil ein beschnittenes Bild sich selbst nicht meldet */
  const ib = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { $("figure", e.target).classList.add("da"); ib.unobserve(e.target); } }), { rootMargin: "0px 0px -12% 0px" }); $$(".stueck,.dr-garten").forEach((e) => ib.observe(e)); }

/* ---------- Schnee räumen und Scheibe putzen: dieselbe Handbewegung wie auf der Bühne ---------- */
function flaeche({ box, cv, v, bahn, pinsel, pos, plan, spur, ...mehr }) {
  const C = $(cv), c = C.getContext("2d"), V = $(v); let W, w = 0, h = 0, d = 1, p = 0, lx = null, ly, bereit = false; const B = $(box);
  const mass = () => { w = C.clientWidth; h = C.clientHeight; d = Math.min(devicePixelRatio || 1, 1.5); C.width = Math.round(w * d); C.height = Math.round(h * d); const iw = V.naturalWidth, ih = V.naturalHeight, s = Math.max(w / iw, h / ih); W.r = [(w - iw * s) * pos[0], (h - ih * s) * pos[1], iw * s, ih * s]; W.masse(Math.min(iw * s * d, 2200), Math.min(iw * s * d, 2200) * ih / iw); malt(); };
  const malt = () => { const [x, y, a, b] = W.r; W.rechne(p); c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, h); c.drawImage(W.o, x, y, a, b); if (spur && p > 0 && p < 1) spur(c, W, p, x, y, a, b); };
  const an = async () => { await laden(V); W = new Wisch({ v: V, n: null, bahn, pinsel, feder: 0, ...mehr }); bereit = true; mass(); addEventListener("resize", () => { if (C.clientWidth !== w || Math.abs(C.clientHeight - h) > 90) mass(); }); schleife(); };
  const schleife = () => { requestAnimationFrame(schleife); const r = B.getBoundingClientRect(); if (!bereit || r.bottom < 0 || r.top > innerHeight) return; const z = plan(r); const q = Math.abs(z - p) < .0008 ? z : p + (z - p) * .13; if (q !== p || W.neu) { p = q; malt(); } };
  B.addEventListener("pointermove", (e) => { if (!bereit) return; const r = C.getBoundingClientRect(), [x, y, a, b] = W.r, u = (e.clientX - r.left - x) / a, k = (e.clientY - r.top - y) / b; W.strich(u, k, lx, ly); lx = u; ly = k; }); ["pointerleave", "pointercancel", "pointerup"].forEach((n) => B.addEventListener(n, () => { lx = null; }));
  new IntersectionObserver((es, io) => es.forEach((e) => { if (e.isIntersecting) { io.disconnect(); an(); } }), { rootMargin: "120% 0px" }).observe(B);
}
if (!ruhig) {
  flaeche({ box: ".sch-buehne", cv: "#schC", v: "#schV", pinsel: .15, pos: [.5, .72], korn: true, fein: 720, rand: [[6, 7, "rgba(18,34,56,.42)"], [2.5, 3, "rgba(14,28,48,.5)"]],
    nur: [[.366, .600], [.640, .600], [.650, .655], [.612, .690], [.640, .742], [.688, .84], [.700, .93], [.692, 1], [.262, 1], [.292, .92], [.330, .80], [.405, .715], [.362, .665]],   // Schatten der Schneekante nur auf den Platten
    bahn: reihen([[.36, 1.04, .33, .86], [.33, .86, .47, .60], [.47, .60, .50, 1.04], [.50, 1.04, .62, .98], [.62, .98, .53, .60], [.53, .60, .62, .60], [.62, .60, .76, .98], [.76, .98, .44, .60], [.44, .60, .60, .57]], 12),
    plan: (r) => klemm((innerHeight * .5 - r.top) / (innerHeight * .62)),   // räumt, während das Bild ganz normal vorbeiläuft
    spur: (c, W, p, x, y, a, b) => { if (W.punkt(p)[1] < .63) return; for (let i = 0; i < 150; i++) { const u = (i % 29) / 29, q = W.punkt(p - u * .03), z = Math.sin(i * 77.7) * .5 + .5, k = Math.sin(i * 31.3) * Math.abs(Math.sin(i * 12.9)), e = a * .07, r = a * (.0005 + z * z * .0014); c.beginPath(); c.ellipse(x + q[0] * a + k * e, y + q[1] * b - z * e * .5 * (1 - u) + e * .2 * u, r * 1.3, r, i, 0, 7); c.fillStyle = `rgba(238,244,250,${.85 * (1 - u)})`; c.fill(); } } });   // feiner Schneestaub, keine Kugeln
  flaeche({ box: "#wirBild", cv: "#wbC", v: "#wbV", pinsel: .3, pos: [.4, 0],
    bahn: kreise(reihen([[.66, .08, .30, .16], [.30, .16, .20, .42], [.20, .42, .60, .40], [.60, .40, .86, .20], [.86, .20, .86, .62], [.86, .62, .22, .72], [.22, .72, .5, .95], [.5, .95, .95, .92]], 24), .03, 9, 1),
    plan: (r) => klemm((innerHeight * .72 - r.top) / (r.height * .62)) });
} else { $("#schC").remove(); $("#wbC").remove(); }

/* ---------- Formular ---------- */
const form = $("#form"), fehler = $("#fFehler"), ok = $("#fOk"), datum = (d) => (/^\d{4}-\d\d-\d\d$/.test(d) ? d.split("-").reverse().join(".") : d.trim() || "noch offen");
/* Datum: zeigt «TT.MM.JJJJ», wird beim Antippen zum Kalender des Geräts */
{ const f = $("#fTermin"); f.addEventListener("focus", () => { f.type = "date"; }); f.addEventListener("click", () => { try { f.showPicker(); } catch (e) {} }); f.addEventListener("blur", () => { if (!f.value) f.type = "text"; }); }
form.addEventListener("submit", (e) => {
  e.preventDefault(); const nm = $("#fName"), tel = $("#fTel"), mail = $("#fMail"), halt = (t, x) => { fehler.textContent = t; x.classList.add("falsch"); x.setAttribute("aria-invalid", "true"); x.focus(); }; [nm, tel, mail].forEach((x) => { x.classList.remove("falsch"); x.removeAttribute("aria-invalid"); }); ok.hidden = true;
  if (!nm.value.trim()) return halt("Bitte schreiben Sie Ihren Namen dazu.", nm);
  if (!tel.value.trim() && !mail.value.trim()) return halt("Bitte geben Sie Telefon oder E-Mail an, damit wir Sie erreichen.", tel);
  if (mail.value.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail.value.trim())) return halt("Bitte prüfen Sie die E-Mail-Adresse.", mail);
  fehler.textContent = ""; ok.hidden = false; const was = liste.map(voll);
  const zeilen = [`Name: ${nm.value.trim()}`, `Telefon: ${tel.value.trim() || "nicht angegeben"}`, `E-Mail: ${mail.value.trim() || "nicht angegeben"}`, `Arbeiten: ${was.join("; ") || "noch offen"}`, `Objekt: ${$("#fOrt").value.trim() || "noch offen"}`, `Abnahme oder Wunschtermin: ${datum($("#fTermin").value)}`, "", $("#fText").value.trim()];
  const href = `mailto:andermattfacility@gmail.com?subject=${encodeURIComponent("Offerte anfragen: " + (was.join(", ") || "Reinigung"))}&body=${encodeURIComponent(zeilen.join("\n"))}`; setTimeout(() => { try { location.href = href; } catch (x) {} }, 400);
});

/* ---------- Schlusskontrolle am Logo, Dialoge ---------- */
const logo = $("#siegel"); if (ruhig || !G) logo.style.setProperty("--x", 100); else new IntersectionObserver((es, io) => es.forEach((e) => { if (!e.isIntersecting) return; io.disconnect(); logo.style.setProperty("--o", 1); G.fromTo(logo, { "--x": 0 }, { "--x": 100, duration: 1, ease: "sine.inOut", onComplete: () => logo.style.setProperty("--o", 0) }); }), { threshold: .8 }).observe(logo);
$$("[data-dialog]").forEach((a) => a.addEventListener("click", (e) => { const d = document.getElementById(a.dataset.dialog); if (d && d.showModal) { e.preventDefault(); d.showModal(); } }));
$$("[data-zu]").forEach((b) => b.addEventListener("click", () => b.closest("dialog").close()));

malen(); lauf(); if (!ruhig) AIF.buehne();
})();

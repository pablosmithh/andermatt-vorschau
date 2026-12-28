/* Bühne «Der Tag der Abnahme»: eine Kamera, eine Wohnung, gewischt wird mit der richtigen Handbewegung.
   Alles ist eine Funktion der Scrollstelle t (0 bis T); vor und zurück stimmt darum immer. */
window.AIF = (() => {
"use strict";
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const klemm = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, u) => a + (b - a) * u, zw = (t, a, b) => klemm((t - a) / (b - a));
const sanft = (u) => 0.5 - 0.5 * Math.cos(Math.PI * u), glatt = (u) => u * u * (3 - 2 * u), aus = (u) => 1 - Math.pow(1 - u, 4);
const ruhig = document.documentElement.classList.contains("ruhig");
const laden = (el) => { el.loading = "eager"; return el.decode ? el.decode().catch(() => {}) : new Promise((r) => { el.complete ? r() : (el.onload = r); }); };

/* ---------- Wischen: ein Bildpaar, eine Bahn, ein Werkzeug ---------- */
class Wisch {
  /* eck: gerade Gummilippe (Abzieher). korn: ausgefranste, deckende Kante (Schnee). rand: Wasserlippe oder Schatten an der Kante, [dx, dy, Farbe] */
  constructor({ v, n, bahn, pinsel, eck = false, feder = 0.03, fein = 560, korn = false, rand = [], nur = null }) { Object.assign(this, { v, n, bahn, pinsel, eck, feder, fein, korn, rand, nur }); this.saum = document.createElement("canvas"); this.maske = document.createElement("canvas"); this.hand = document.createElement("canvas"); this.o = document.createElement("canvas"); this.p = -1; this.neu = true; this.felder = new Set(); }
  masse(b, h) {                                                   // Pixelmass der Kachel
    b = Math.round(b); h = Math.round(h); if (this.b === b && this.h === h) return; this.b = b; this.h = h;
    this.mb = Math.min(this.fein, b); this.mh = Math.round(this.mb * h / b); [this.maske, this.hand, this.saum].forEach((c) => { c.width = this.mb; c.height = this.mh; }); this.o.width = b; this.o.height = h; if (this.korn) this.rausch = this.rauschen(this.mb, this.mh);
    const f = (img) => { const c = document.createElement("canvas"); c.width = b; c.height = h; const x = c.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(img, 0, 0, b, h);
      if (this.feder) { x.globalCompositeOperation = "destination-in"; for (const [x0, y0, x1, y1, d] of [[0, 0, b, 0, this.feder], [0, 0, 0, h, this.feder * b / h]]) { const g = x.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, "transparent"); g.addColorStop(d, "#000"); g.addColorStop(1 - d, "#000"); g.addColorStop(1, "transparent"); x.fillStyle = g; x.fillRect(0, 0, b, h); } } return c; };
    this.cv = f(this.v); this.cn = this.n ? f(this.n) : null; this.neu = true;
  }
  punkt(p) { const L = this.bahn, i = klemm(p) * (L.length - 1), k = Math.min(L.length - 2, Math.floor(i)), u = i - k; const a = L[k], b = L[k + 1]; return [mix(a[0], b[0], u), mix(a[1], b[1], u), Math.atan2((b[1] - a[1]) * this.h, (b[0] - a[0]) * this.b)]; }
  strich(x, y, x0, y0) {                                          // Strich von Hand (Kachelmass 0 bis 1)
    const c = this.hand.getContext("2d"); c.lineCap = c.lineJoin = "round"; c.lineWidth = this.pinsel * this.mb; c.beginPath(); c.moveTo((x0 ?? x) * this.mb, (y0 ?? y) * this.mh); c.lineTo(x * this.mb + 0.01, y * this.mh); if (this.korn) { c.globalCompositeOperation = "lighter"; c.globalAlpha = 1 / 9; for (let k = 0; k < 9; k++) { c.lineWidth = this.pinsel * this.mb * (1.36 - .09 * k); c.stroke(); } c.globalCompositeOperation = "source-over"; c.globalAlpha = 1; } else c.stroke(); this.neu = true;
    for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const a = Math.floor(x * 10) + i, b = Math.floor(y * 7) + j; if (a >= 0 && a < 10 && b >= 0 && b < 7) this.felder.add(a + b * 10); }
  }
  vonHand() { return this.felder.size / 70; }
  leeren() { if (!this.felder.size) return; this.felder.clear(); this.hand.width = this.hand.width; this.neu = true; }
  rechne(p) {
    if (p === this.p && !this.neu) return; this.p = p; this.neu = false; const m = this.maske.getContext("2d"), M = this.mb;
    m.clearRect(0, 0, M, this.mh); const rest = Math.max(zw(p, 0.86, 1), zw(this.vonHand(), 0.55, 0.8)), stufen = this.korn ? 9 : 1;
    if (p > 0) {                                                  // genau über die Ecken der Bahn, damit der Streifen gerade bleibt
      m.lineCap = this.eck ? "butt" : "round"; m.lineJoin = this.eck ? "miter" : "round"; m.beginPath(); const L = this.bahn, e = klemm(p) * (L.length - 1); L.forEach(([u, v], i) => { if (i < e || !i) m[i ? "lineTo" : "moveTo"](u * M, v * this.mh); }); const q = this.punkt(p); m.lineTo(q[0] * M, q[1] * this.mh);
      if (this.korn) { m.globalCompositeOperation = "lighter"; m.globalAlpha = 1 / stufen; } for (let k = 0; k < stufen; k++) { m.lineWidth = this.pinsel * M * (this.korn ? 1.36 - .09 * k : 1); m.stroke(); } m.globalCompositeOperation = "source-over"; m.globalAlpha = 1;
    }
    m.drawImage(this.hand, 0, 0);
    if (this.korn) { const D = m.getImageData(0, 0, M, this.mh), d = D.data, R = this.rausch, mehr = rest * 1.7; for (let i = 3, k = 0; i < d.length; i += 4, k++) { const w = (d[i] / 255 + mehr - .5 - R[k] * .5) * 9 + .5; d[i] = w <= 0 ? 0 : w >= 1 ? 255 : w * 255; } m.putImageData(D, 0, 0); }
    else if (rest > 0) { m.globalAlpha = rest; m.fillRect(0, 0, M, this.mh); m.globalAlpha = 1; }
    const x = this.o.getContext("2d"); x.globalCompositeOperation = "copy"; x.drawImage(this.cv, 0, 0); x.globalCompositeOperation = "destination-out"; x.imageSmoothingQuality = "high"; x.drawImage(this.maske, 0, 0, this.b, this.h); x.globalCompositeOperation = "source-over";
    if (this.rand.length && p + this.vonHand() > 0 && rest < 1) { const s = this.saum.getContext("2d"), H = this.mh; for (const [dx, dy, farbe] of this.rand) { s.globalCompositeOperation = "copy"; s.drawImage(this.maske, 0, 0); s.globalCompositeOperation = "source-in"; s.fillStyle = farbe; s.fillRect(0, 0, M, H); s.globalCompositeOperation = "destination-out"; s.drawImage(this.maske, dx, dy); s.fillStyle = "#000"; const g = 5; s.fillRect(0, 0, M, g); s.fillRect(0, H - g, M, g); s.fillRect(0, 0, g, H); s.fillRect(M - g, 0, g, H); if (this.nur) { s.globalCompositeOperation = "destination-in"; s.beginPath(); this.nur.forEach(([u, v], i) => s[i ? "lineTo" : "moveTo"](u * M, v * H)); s.closePath(); s.fill(); } x.globalAlpha = 1 - rest; x.drawImage(this.saum, 0, 0, this.b, this.h); x.globalAlpha = 1; } }
  }
  rauschen(b, h) {                                                // Werterauschen in drei Grössen, -1 bis 1
    const o = new Float32Array(b * h), z = (i, k, s) => { const v = Math.sin(i * 127.1 + k * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
    for (const [g, w] of [[34, .42], [13, .34], [4.5, .24]]) for (let y = 0; y < h; y++) { const v = y / g, j = Math.floor(v), f = glatt(v - j); for (let x = 0; x < b; x++) { const u = x / g, i = Math.floor(u), e = glatt(u - i); o[y * b + x] += w * 2 * (mix(mix(z(i, j, g), z(i + 1, j, g), e), mix(z(i, j + 1, g), z(i + 1, j + 1, g), e), f) - .5); } } return o;
  }
}

/* Bahnen: Schwamm in Kreisen, Tuch dem Rohr entlang, Abzieher in S-Zügen */
const reihen = (R, n) => { const o = []; R.forEach(([x0, y0, x1, y1]) => { for (let i = 0; i <= n; i++) o.push([mix(x0, x1, i / n), mix(y0, y1, i / n)]); }); return o; };
const kreise = (L, r, N, asp) => L.map(([x, y], i) => { const w = i / (L.length - 1) * N * 2 * Math.PI; return [x + r * Math.cos(w), y + r * asp * Math.sin(w)]; });
const BAHN = {
  ofen: kreise(reihen([[.10, .18, .84, .16], [.84, .36, .33, .34], [.33, .54, .84, .52], [.84, .72, .34, .70], [.34, .88, .82, .88]], 60), .035, 17, 1.5),
  kalk: reihen([[.40, .40, .42, .30], [.42, .30, .47, .23], [.47, .23, .62, .24], [.62, .24, .665, .34], [.665, .34, .67, .62], [.67, .62, .74, .52], [.74, .52, .76, .70], [.76, .70, .97, .66], [.97, .80, .45, .76], [.45, .88, .96, .93], [.96, .93, .10, .72], [.10, .72, .06, .9]], 10),
  fenster: [...reihen([[.165, .12, .47, .12]], 18), ...reihen([[.47, .12, .47, .50]], 10), ...reihen([[.47, .50, .315, .50]], 12), ...reihen([[.315, .50, .315, .88]], 10), ...reihen([[.315, .88, .49, .88]], 12)],   // nur auf der Scheibe, nie über Rahmen oder Griff
};

/* ---------- Bühne ---------- */
function buehne() {
  const palco = $("#top"), stage = $("#buehne"), A = $("#lageA"), B = $("#lageB"), a = A.getContext("2d"), b = B.getContext("2d"), welt = $("#welt"), brett = $("#brett");
  const w1 = $("#h1"), w2 = $("#wand2"), w3 = $("#wand3"), N = $("#raumN"), V = $("#raumV"), regler = $("#regler"), sN = $("#seiteN"), sV = $("#seiteV"), stift = $("#stift"), chaves = $("#chaves");
  const BW = 2528, BH = 1696, KART = [1390, 1000, 286, 400], BODEN = [1240, 1180, 760, 400], T = 8, WM = $("#raumW"), KA = $("#kartons"), KB = $("#kartBoden"), PF = $("#pflanze"), PFL = [648.2, 468.8, 455.8, 560.6], symbol = $("#symbol"); laden(KA); laden(KB); laden(WM); laden(PF); let glas = null;
  const Z = [
    { id: "ofen", r: [1871, 1011, 645, 430], f: .88, ax: 0, ay: .30, mob: .47, t: [1.0, 2.05], wz: $("#wz0"), gr: .17, ank: [.5, .5] },
    { id: "kalk", r: [1871, 771, 358.1, 233.8], f: .96, ax: .4, ay: .3, mob: .57, t: [2.82, 3.6], wz: $("#wz1"), gr: .2, ank: [.42, .3] },
    { id: "fenster", r: [126, 556, 570, 380], f: .90, ax: 0, ay: .35, mob: .40, t: [4.72, 5.5], wz: $("#wz2"), gr: .26, ank: [.5, .02] },
  ];
  Z.forEach((z, i) => { z.i = i; z.w = new Wisch({ v: $(`#z${i}v`), n: $(`#z${i}n`), bahn: BAHN[z.id], pinsel: [.26, .24, .30][i], eck: i === 2, fein: i === 2 ? 1100 : 560, rand: i === 2 ? [[2.4, 2.4, "rgba(255,255,255,.78)"], [-2.6, -2.6, "rgba(22,40,54,.42)"]] : [] }); });
  const blaetter = $$(".blatt").sort((x, y) => x.dataset.b - y.dataset.b), punkte = [1, 2, 3].map((i) => $$(".bl-punkte li", blaetter[i]));
  punkte.flat().forEach((li) => li.insertAdjacentHTML("afterbegin", '<svg viewBox="0 0 40 34" aria-hidden="true"><path pathLength="100" d="M4 19C8 21 11 26 13 31C17 20 25 9 37 3"/></svg>'));
  let VW = 1, VH = 1, dpr = 1, hochf = false, bw = 1, cam = {}, hs = 1, hx0 = 0, griff = { y: 0, r: 0 }, perl = [], RUHE = 1722;

  function layout() {
    VW = stage.clientWidth; VH = stage.clientHeight; hochf = VW / VH < 0.95; dpr = Math.min(devicePixelRatio || 1, VW > 1100 ? 1.5 : 2);
    [A, B].forEach((c) => { c.width = Math.round(VW * dpr); c.height = Math.round(VH * dpr); });
    const asp = VW / VH; bw = hochf ? (VW > 600 ? Math.min(VW * .82, 660) : VW * 1.07) : klemm(Math.min(VW * .262, VH * .58), 300, 500); brett.style.setProperty("--bw", bw + "px");
    const oben = (x, y, s) => ({ cx: x, cy: y + VH / 2 / s, w: VW / s });
    if (hochf) { const s0 = VW / 1219; cam.held = oben(1440, Math.min(1610 - .575 * VH / s0, 560 - 98 / s0), s0); const s1 = VW / 900; cam.ende = oben(1258, Math.min(1400 - .52 * VH / s1, 572 - 84 / s1), s1); const s2 = VW / 830; cam.wohnen = oben(1275, Math.min(1500 - .9 * VH / s2, 442 - 84 / s2), s2); }
    else { const w0 = Math.min(2200, BH * asp * .93), y0 = klemm(900, w0 / asp / 2, BH - w0 / asp / 2); cam.held = { cx: klemm(1240, w0 / 2, BW - w0 / 2), cy: y0, w: w0 }; const w1 = Math.min(2400, BH * asp * .97); cam.ende = { cx: klemm(1264, w1 / 2, BW - w1 / 2), cy: klemm(860, w1 / asp / 2, BH - w1 / asp / 2), w: w1 }; const w2 = w1 * .93; cam.wohnen = { cx: 1264, cy: klemm(880, w2 / asp / 2, BH - w2 / asp / 2), w: w2 }; }
    Z.forEach((z) => { const [x, y, w, h] = z.r; if (hochf) { const s = Math.max(.60 * VH / h, VW / w * 1.02), c = VW / s; cam[z.id] = oben(klemm(x + z.mob * w, x + c / 2, x + w - c / 2), y, s); } else { const c = Math.min(w * z.f, h * asp * .97), hh = c / asp; cam[z.id] = { cx: x + c / 2 + (w - c) * z.ax, cy: y + hh / 2 + (h - hh) * z.ay, w: c }; }
      const s = VW / cam[z.id].w * Math.min(dpr, 1.5), kb = Math.min(w * s, 2400); z.w.masse(kb, kb * h / w); });
    /* Ruhelage der Linie: hinter «putzen.», wo die geputzte Wohnung an die schmutzige Küche stösst */
    RUHE = hochf ? 1744 : 1722; hs = VW / cam.held.w; hx0 = VW / 2 - cam.held.cx * hs; const alt = st.ruhe; st.ruhe = (RUHE * hs + hx0) / VW; if (st.intro >= 3 && Math.abs(st.X / VW - alt) < .01) { st.X = st.ruhe * VW; st.Xziel = st.X; }
    const kopf = w1.offsetTop + 70; // Oberkante der Versalien, Weltmass (offsetTop: unabhängig vom Auftritt)
    griff = { y: hochf ? (94 + (kopf - (cam.held.cy - VH / 2 / hs)) * hs) / 2 + 4 : Math.max(76 + 72, VH * .262), r: 0 }; perlen();
    zeichne(true);
  }
  const reise = (p, q, u, buckel = 0) => { const lw = mix(Math.log(p.w), Math.log(q.w), u) + buckel * Math.sin(Math.PI * u), w = Math.exp(lw); let k = u; if (!buckel && Math.abs(p.w - q.w) > 40) k = (w - p.w) / (q.w - p.w); return { cx: mix(p.cx, q.cx, k), cy: mix(p.cy, q.cy, k), w }; };
  function kamera(t) {
    if (t < 1.1) return reise(cam.held, cam.ofen, sanft(zw(t, .3, 1.1)));
    if (t < 2.85) return reise(cam.ofen, cam.kalk, sanft(zw(t, 2.3, 2.85)), .5);
    if (t < 4.75) return reise(cam.kalk, cam.fenster, sanft(zw(t, 3.75, 4.75)), hochf ? .75 : 1.15);
    if (t < 6.45) return reise(cam.fenster, cam.ende, sanft(zw(t, 5.6, 6.45)));
    return reise(cam.ende, cam.wohnen, sanft(hochf ? zw(t, 6.72, 7.2) : zw(t, 6.9, 7.9)));
  }
  /* Klemmbrett: Lage je Station (Mitte in Anteilen der Bühne) */
  function lage(t) {
    const h = bw * 1.398, H = VH; let P;
    if (hochf) { const o = (y) => ({ x: .5, y: (y * H + h / 2) / H, r: 0 }); P = [[.0, o(.57)], [.3, o(.57)], [1.0, o(.585)], [5.6, o(.585)], [6.3, o(.49)], [7.02, o(.49)], [7.5, o(1.06)]]; }
    else { const L = { x: (bw * .5 + VW * .035) / VW, y: .535, r: -1.2 }, R = { x: 1 - (bw * .5 + VW * .035) / VW, y: .535, r: 1.3 }; const o = { x: L.x - .02, y: (H - bw * 1.1 + h / 2) / H, r: -1.4 }; P = [[0, o], [.3, o], [1.05, L], [3.8, L], [4.7, R], [5.6, R], [6.35, { x: R.x, y: .58, r: 2.4 }], [6.95, { x: R.x, y: .58, r: 2.4 }], [7.5, { x: R.x, y: 1.5, r: 9 }]]; }
    let i = 0; while (i < P.length - 2 && t > P[i + 1][0]) i++; const u = sanft(zw(t, P[i][0], P[i + 1][0])), p = P[i][1], q = P[i + 1][1]; return { x: mix(p.x, q.x, u), y: mix(p.y, q.y, u), r: mix(p.r, q.r, u) };
  }
  const WEND = [[.42, 1.0], [2.32, 2.8], [3.95, 4.55], [5.7, 6.3]];

  /* Zustand der Hand */
  const st = { X: -60, Xziel: null, ruhe: .42, mx: 0, hand: 0, hx: 0, hy: 0, lx: null, ly: null, an: false, intro: 0 };
  let t = 0, ziel = 0, bilder = 0, letzt = 0, sichtbar = true, bereit = false;
  const zone = (t) => Z.find((z) => t > z.t[0] - .12 && t < z.t[1] + .22);

  function kante(X, s, dir, zeit) {                                 // Wasserkante in Bildschirmpunkten, oben nach unten
    const o = []; for (let y = -10; y <= VH + 16; y += 14) { const k = y / VH; o.push([X + dir * (Math.sin(y * .021 + zeit * 1.1) * 3.2 + Math.sin(y * .0087 - zeit * .7) * 5 + Math.sin(k * 3.1) * 4 + Math.sin(y * .083 + zeit * .6) * 1.1) * (hochf ? .62 : 1), y]); } return o;
  }
  function pfad(c, L, R) { c.beginPath(); L.forEach(([x, y], i) => c[i ? "lineTo" : "moveTo"](x, y)); [...R].reverse().forEach(([x, y]) => c.lineTo(x, y)); c.closePath(); }
  const zufall = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
  const tropfen = Array.from({ length: 34 }, (_, i) => { const g = zufall(i, 1); return { y: zufall(i, 2), v: g > .72 ? .012 + zufall(i, 3) * .03 : 0, r: g > .72 ? 4.5 + zufall(i, 4) * 4 : 1.6 + zufall(i, 4) ** 2 * 5, d: 8 + zufall(i, 5) ** 2.2 * 74, n: i % 6 }; });
  /* Wassertropfen: Linse mit kopfstehendem Raum, dunkler Rand oben, Licht unten, Glanzpunkt vom Fenster */
  function linse(r, k, pfeile) {
    const c = document.createElement("canvas"), D = Math.min(dpr, 2), B = Math.round(r * 3.2), x = c.getContext("2d"); c.width = c.height = Math.round(B * D); x.scale(D, D); x.translate(B / 2, B / 2);
    const form = () => { x.beginPath(); for (let i = 0; i <= 40; i++) { const w = i / 40 * 2 * Math.PI, u = pfeile ? 1 : 1 + .10 * Math.sin(w * 2 + k * 1.7) + .07 * Math.sin(w * 3 + k * 2.9), h = pfeile ? 1.04 : 1.12 + .22 * zufall(k, 7); x[i ? "lineTo" : "moveTo"](Math.cos(w) * r * u, Math.sin(w) * r * u * h * (Math.sin(w) > 0 ? 1.06 : .96)); } x.closePath(); };
    x.save(); x.shadowColor = "rgba(48,24,8,.42)"; x.shadowBlur = r * .34 * D; x.shadowOffsetX = r * .16 * D; x.shadowOffsetY = r * .2 * D; form(); x.fillStyle = "#b9a48c"; x.fill(); x.restore();
    x.save(); form(); x.clip(); x.save(); x.rotate(Math.PI); x.imageSmoothingQuality = "high"; const bb = r * (pfeile ? 3.5 : 3.1); x.drawImage(N, -bb / 2, -bb * .67 / 2, bb, bb * .67 * 1.15); x.restore();
    let g = x.createRadialGradient(0, r * .16, r * .3, 0, 0, r * 1.12); g.addColorStop(0, "rgba(255,250,240,.10)"); g.addColorStop(.62, "rgba(20,38,54,.04)"); g.addColorStop(.9, "rgba(16,34,50,.40)"); g.addColorStop(1, "rgba(12,26,40,.62)"); x.fillStyle = g; x.fillRect(-r * 1.5, -r * 1.5, r * 3, r * 3);
    g = x.createLinearGradient(-r * .2, r * .25, r * .25, r * 1.05); g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(1, "rgba(255,248,232,.85)"); x.fillStyle = g; x.beginPath(); x.ellipse(r * .12, r * .62, r * .62, r * .3, .2, 0, 7); x.fill();
    if (pfeile) { x.fillStyle = "rgba(9,38,62,.34)"; x.fillRect(-r * 1.5, -r * 1.5, r * 3, r * 3); } x.restore();
    x.fillStyle = "rgba(255,255,255,.95)"; x.beginPath(); x.ellipse(-r * .4, -r * .5, r * .22, r * .13, -.7, 0, 7); x.fill();
    if (pfeile) { x.strokeStyle = "#fff"; x.lineWidth = 2.4; x.lineCap = x.lineJoin = "round"; for (const q of [-1, 1]) { x.beginPath(); x.moveTo(q * r * .26, -r * .24); x.lineTo(q * r * .52, 0); x.lineTo(q * r * .26, r * .24); x.stroke(); } }
    return c;
  }
  function perlen() { if (!glas) perl = Array.from({ length: 6 }, (_, k) => linse(18, k)); }

  function zeichne(sofort) {
    if (!bereit || !VW) return; const zeit = performance.now() / 1000, k = kamera(t), s = VW / k.w, ox = VW / 2 - k.cx * s, oy = VH / 2 - k.cy * s + (t < 1 ? st.py || 0 : 0), px = t < 1 ? (st.px || 0) * (1 - zw(t, .2, .8)) : 0, OX = ox + px;
    const sx = (x) => x * s + OX, sy = (y) => y * s + oy;
    /* welcher Teil ist noch schmutzig? links xL, rechts xR (Bildschirm) */
    const xw = (st.X - hx0) / hs, xe = xw > RUHE + 4 ? mix(xw, RUHE, glatt(zw(t, .02, .3))) : xw; // die Linie bleibt in der Wohnung stehen, die Kamera geht an ihr vorbei
    let xL = t < .95 ? sx(xe) : -80, xR = VW + 60;
    if (t >= 2.2) xR = sx(mix(980, 700, sanft(zw(t, 3.85, 4.6)))); if (t > 4.78) xR = -80;                 // Küche fertig: schmutzig ist nur noch die Fensterseite
    const schmutz = xR > xL + 1 && xR > -20 && xL < VW + 20, L = kante(xL, s, 1, zeit), R = kante(xR, s, -1, zeit);
    const wohn = zw(t, 6.98, 7.55), wX = mix(-40, VW + 60, sanft(wohn)), wK = wohn > 0 && wohn < 1 ? kante(wX, s, 1, zeit) : null;
    a.setTransform(dpr, 0, 0, dpr, 0, 0); a.imageSmoothingQuality = "high"; a.fillStyle = "#b98a5c"; a.fillRect(0, 0, VW, VH);
    const raum = (c, img) => { c.drawImage(img, sx(0), sy(0), BW * s, BH * s); const u = sy(BH); if (u < VH) { c.save(); c.translate(0, 2 * u - 1); c.scale(1, -1); c.drawImage(img, sx(0), sy(0), BW * s, BH * s); c.restore(); } };   // hohes Format: der Boden läuft unter dem Klemmbrett weiter
    raum(a, N); const auszug = t < 1.15; if (auszug && KB.complete) a.drawImage(KB, sx(BODEN[0]), sy(BODEN[1]), BODEN[2] * s, BODEN[3] * s);   // die gepackten Kartons stehen auch auf dem geputzten Boden
    if (schmutz) { a.save(); pfad(a, L, R); a.clip(); raum(a, V); a.globalCompositeOperation = "multiply"; a.fillStyle = "rgba(150,126,100,.30)"; a.fillRect(0, 0, VW, VH); a.globalCompositeOperation = "source-over"; if (auszug && KB.complete) { a.beginPath(); a.rect(sx(1672), sy(BODEN[1]), VW, VH); a.clip(); a.drawImage(KB, sx(BODEN[0]), sy(BODEN[1]), BODEN[2] * s, BODEN[3] * s); } a.restore(); }   // der Schlagschatten der Kartons läuft über die Linie weiter;   // Staubschleier: vor dem Putzen liegt ein Grauton auf allem
    if (wohn > 0 && WM.complete) { a.save(); if (wK) { pfad(a, [[-90, -10], [-90, VH + 20]], wK); a.clip(); } raum(a, WM); a.restore(); }
    welt.style.transform = `matrix(${s},0,0,${s},${OX},${oy})`;
    const o1 = 1 - zw(t, .62, .9), o2 = zw(t, 6.05, 6.4) * (1 - zw(t, 6.9, 7.1)), o3 = zw(t, 7.2, 7.55);
    w1.style.visibility = o1 > 0 ? "" : "hidden"; w1.style.opacity = o1; w2.style.opacity = o2; w2.style.visibility = o2 > 0 ? "visible" : "hidden"; w3.style.opacity = o3; w3.style.visibility = o3 > 0 ? "visible" : "hidden";
    w2.style.transform = `translateY(${(1 - aus(zw(t, 6.05, 6.45))) * 50}px)`; w3.style.transform = `translateY(${(1 - aus(zw(t, 7.2, 7.6))) * 50}px)`;

    b.setTransform(dpr, 0, 0, dpr, 0, 0); b.clearRect(0, 0, VW, VH);
    if ((schmutz || auszug) && KA.complete && sx(KART[0]) < VW && sx(KART[0] + KART[2]) > 0) { b.save(); if (!auszug) { pfad(b, L, R); b.clip(); } b.imageSmoothingQuality = "high"; b.drawImage(KA, sx(KART[0]), sy(KART[1]), KART[2] * s, KART[3] * s); b.restore(); }
    if (wohn > 0 && PF.complete) { b.save(); if (wK) { pfad(b, [[-90, -10], [-90, VH + 20]], wK); b.clip(); } b.imageSmoothingQuality = "high"; b.drawImage(PF, sx(PFL[0]), sy(PFL[1]), PFL[2] * s, PFL[3] * s); b.restore(); }
    const so = (1 - zw(t, .06, .2)) * zw(st.intro, 1.9, 2.5);
    const nass = (X, E, dir, img, so) => {
      const K = hochf ? .66 : 1, F = hochf ? .62 : 1, bei = (y) => E[klemm(Math.round((y + 10) / 14), 0, E.length - 1)][0];
      const lauf = tropfen.filter((q) => q.v && !(so > 0 && q.d > 16 && Math.abs(((q.y + zeit * q.v * .7) % 1.08) * VH - griff.y) < 22)).map((q) => { const y = ((q.y + zeit * q.v * .7) % 1.08) * VH; return [bei(y) - dir * q.d * K, y, q.r * K * .95, 1.12 + q.v * 9]; }); if (so > 0) lauf.unshift([bei(griff.y) - dir * 9 * K, griff.y, 13 * K * so, 1.25]);
      if (!glas || !glas.male(a, { X, dir, zeit, VH, F, K, D: hochf ? 3 : 2, s, ox: OX, oy, G: so > 0 ? griff.y : -99, tropfen: lauf, paarW: img === WM ? WM : null })) wasser(E, dir, zeit, raum, img);
    };
    if (schmutz) { if (xL > -30) nass(xL, L, 1, N, so); if (xR < VW + 30 && xR > -30 && t > 3.7) nass(xR, R, -1, N, 0); }
    if (wK) nass(wX, wK, 1, WM, 0);
    /* Nahaufnahmen */
    Z.forEach((z) => {
      const [x, y, w, h] = z.r, X = sx(x), Y = sy(y), W = w * s, H = h * s, al = zw(-k.w, -w * 1.75, -w * 1.15); z.al = al; z.box = [X, Y, W, H];
      if (al <= 0 || X > VW || Y > VH || X + W < 0 || Y + H < 0) return;
      const p = zw(t, z.t[0], z.t[1]); z.p = p; if (p <= 0 && t < z.t[0] - .3) z.w.leeren(); z.w.rechne(p);
      b.globalAlpha = al; b.imageSmoothingQuality = "high"; b.drawImage(z.w.cn, X, Y, W, H); b.drawImage(z.w.o, X, Y, W, H);
      if (p > 0 && p < 1 && !st.hand) spur(z, p, X, Y, W, H); b.globalAlpha = 1;
    });
    /* Werkzeug */
    Z.forEach((z) => {
      const p = zw(t, z.t[0], z.t[1]), akt = t > z.t[0] - .1 && t < z.t[1] + .08 && z.al > .6; let an = akt ? Math.min(zw(t, z.t[0] - .1, z.t[0] + .02), 1 - zw(t, z.t[1] - .04, z.t[1] + .08)) : 0; const el = z.wz;
      if (an <= 0) { if (el.style.opacity !== "0") el.style.opacity = "0"; return; }
      const g = klemm(z.gr * VW * (hochf ? 1.9 : 1), 120, 380), [bx, by, bW, bH] = z.box; let [qx, qy, wi] = z.w.punkt(p), X = bx + qx * bW, Y = by + qy * bH, r;
      if (st.hand) { X = st.hx; Y = st.hy; }
      if (z.i === 2) { const d = st.hand ? st.hr || 0 : wi; z.r0 = z.r0 === undefined ? d : z.r0 + Math.atan2(Math.sin(d - z.r0), Math.cos(d - z.r0)) * .22; r = z.r0 * 180 / Math.PI + 90; } else r = Math.sin(p * 60 + st.hx * .02) * 5 - 6;
      const hh = g * el.height / el.width; el.style.width = g + "px"; el.style.transformOrigin = `${z.ank[0] * 100}% ${z.ank[1] * 100}%`; el.style.transform = `translate(${X - g * z.ank[0]}px,${Y - hh * z.ank[1] + (1 - aus(an)) * VH * .35}px) rotate(${r}deg)`; el.style.opacity = an;
    });
    /* Klemmbrett */
    const l = lage(t), ein = aus(zw(st.intro, .3, 1.5)); brett.style.transform = `translate(${l.x * VW - bw / 2}px,${l.y * VH - bw * .699 + (1 - ein) * VH * .75}px) rotate(${l.r + (1 - ein) * 9}deg)`;
    if (hochf) symbol.style.transform = `translateY(${Math.min(l.y * VH - bw * .699, VH) - 28}px)`;
    let vorn = 0; blaetter.forEach((el, i) => { const f = i < 4 ? glatt(zw(t, ...WEND[i])) : 0; if (f >= .5) vorn = i + 1; el.style.setProperty("--f", f.toFixed(4)); el.style.visibility = f >= 1 ? "hidden" : ""; });
    blaetter.forEach((el, i) => { el.inert = i !== vorn; });
    Z.forEach((z, i) => haken(i + 1, (z.p >= .9 && t > z.t[0]) || (t > z.t[0] - .1 && z.w.vonHand() > .72)));
    haken(4, t > 6.4); chaves.classList.toggle("da", t > 6.55 && t < 7.6); stage.classList.toggle("nah", t > .4); stage.classList.toggle("links", t > 4.2);
    Z.forEach((z, i) => punkte[i].forEach((li, k) => li.classList.toggle("an", Math.max(t > z.t[0] ? z.p || 0 : 0, z.w.vonHand() * 1.2) > [.28, .56, .82][k])));
    /* Vorher und Nachher an der Linie */
    const gx = hochf ? 9 : 15, gm = L[klemm(Math.round((griff.y + 10) / 14), 0, L.length - 1)][0]; sN.style.opacity = gm > gx + (hochf ? 104 : 150) ? so : 0; sV.style.opacity = gm < VW - gx - (hochf ? 74 : 112) ? so : 0; if (so) { sN.style.transform = `translate(calc(${gm - gx - (hochf ? 24 : 34)}px - 100%),calc(${griff.y}px - 50%))`; sV.style.transform = `translate(${gm + gx}px,calc(${griff.y}px - 50%))`; }
  }
  /* Wasserwulst an der Kante: gewölbte Linse in Streifen (jeder Streifen bricht das Bild anders), Glanz in Stücken, Schatten an der Wand.
     Liegt auf der unteren Lage: die Schrift bleibt davor und lesbar. */
  function wasser(E, dir, zeit, raum, img) {                                             // Ersatz ohne WebGL
    const n = 7, bei = (y) => E[klemm(Math.round((y + 10) / 14), 0, E.length - 1)][0], dick = E.map((_, i) => (hochf ? 15 : 23) * (1 + .26 * Math.sin(i * .23 + zeit * .5) + .14 * Math.sin(i * .61 - zeit * .8)));
    const K = (k) => E.map(([x, y], i) => [x - dir * dick[i] * (1 - k), y]), zug = (P, w, f, d = 0) => { a.beginPath(); P.forEach(([x, y], i) => a[i ? "lineTo" : "moveTo"](x + d, y)); a.lineWidth = w; a.strokeStyle = f; a.stroke(); };
    zug(E, 11, "rgba(52,24,6,.07)", 7 * dir); zug(E, 5, "rgba(52,24,6,.13)", 3.4 * dir);
    a.imageSmoothingQuality = "low";
    for (let k = 0; k < n; k++) { const u = (k + .5) / n - .5; a.save(); pfad(a, K(k / n - .01), K((k + 1) / n + .02)); a.clip(); a.translate(-dir * u * (hochf ? 46 : 74), 7 * Math.cos(u * 3)); raum(a, img); a.restore(); }
    a.save(); pfad(a, K(0), E); a.clip(); a.fillStyle = "rgba(206,232,240,.15)"; a.fillRect(0, 0, VW, VH); zug(K(.0), 5, "rgba(18,40,58,.20)"); zug(K(1), 6, "rgba(18,40,58,.34)"); a.restore();
    const A1 = K(.30), A2 = K(.80); a.lineCap = "round";
    for (let i = 0; i < E.length - 1; i++) { const w = (.5 + .5 * Math.sin(i * .47 + zeit * .7)) * (.6 + .4 * Math.sin(i * .19 - zeit * .4)), v = .5 + .5 * Math.sin(i * .31 - zeit * .5 + 2);
      if (w > .2) { a.beginPath(); a.moveTo(...A1[i]); a.lineTo(...A1[i + 1]); a.lineWidth = 1 + 2.4 * w; a.strokeStyle = `rgba(255,253,248,${(.95 * w).toFixed(2)})`; a.stroke(); }
      if (v > .55) { a.beginPath(); a.moveTo(...A2[i]); a.lineTo(...A2[i + 1]); a.lineWidth = 1.1; a.strokeStyle = `rgba(255,240,214,${(.7 * v).toFixed(2)})`; a.stroke(); } }
    a.lineCap = "butt";
    /* Perlen, die an der geputzten Seite hängen bleiben und ablaufen */
    tropfen.forEach((q) => { const y = ((q.y + zeit * q.v) % 1.08) * VH; const x = bei(y) - dir * q.d * (hochf ? .7 : 1), r = q.r * (hochf ? .85 : 1), B = r * 3.2; if (q.v) { const g = a.createLinearGradient(0, y - r * 11, 0, y); g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(1, "rgba(255,255,255,.26)"); a.fillStyle = g; a.fillRect(x - r * .42, y - r * 11, r * .84, r * 11); } a.drawImage(perl[q.n], x - B / 2, y - B * .56, B, B * 1.12); });
  }
  function spur(z, p, X, Y, W, H) {                                 // was die Handbewegung hinterlässt: Schaum, feuchter Glanz, Wasserkante
    const d = .11;
    if (z.i === 0) for (let i = 0; i < 170; i++) {                  // feiner Seifenschaum: kleine Bläschen in Nestern, durchsichtig, Licht von links oben
      const nest = Math.floor(i / 7), u = nest / 25, pu = p - u * d * 1.4; if (pu < 0) break; const q = z.w.punkt(pu), s = (n) => Math.sin(n * 91.7) * .5 + .5, e = W * .05 * (.3 + s(nest) * .8), w = nest * 2.4, n = i % 7, k = W * .007 * (n ? 1 : 0);
      const x = X + q[0] * W + Math.cos(w) * e + Math.cos(i * 1.9) * k * (.6 + s(i)), y = Y + q[1] * H + Math.sin(w) * e + Math.sin(i * 1.9) * k * (.5 + s(i + 3)), r = W * (.0009 + s(i + 9) ** 2 * .0026) * (1 - u * .5), f = 1 - u;
      b.beginPath(); b.arc(x, y, r, 0, 7); b.fillStyle = `rgba(244,248,250,${.2 * f})`; b.fill(); b.lineWidth = Math.max(.5, r * .22); b.strokeStyle = `rgba(255,255,255,${.5 * f})`; b.stroke(); b.beginPath(); b.arc(x - r * .35, y - r * .35, r * .26, 0, 7); b.fillStyle = `rgba(255,255,255,${.85 * f})`; b.fill();
    }
  }                                                                 // Tuch und Abzieher lassen keinen Film zurück

  /* Handschrift: «i. O.» und Unterschrift, der Stift führt den Strich */
  const hand = blaetter.map((el) => { const p = $("path", $(".hand", el) || document.createElement("i")); if (!p) return null; const L = p.getTotalLength(); p.style.strokeDasharray = L; p.style.strokeDashoffset = L; return { p, L, u: 0, an: false, svg: $(".hand", el), el }; });
  const schatten = stift.cloneNode(); schatten.removeAttribute("id"); schatten.classList.add("stift-s"); stift.before(schatten);
  function haken(i, an) {
    const h = hand[i]; if (!h || h.an === an) return; h.an = an; const G = window.gsap; G.killTweensOf(h);
    G.to(h, { u: an ? 1 : 0, duration: an ? (i === 4 ? 1.9 : 1.05) : .3, delay: an ? .25 : 0, ease: an ? "sine.inOut" : "none", onStart: () => { if (an) stiftAn(h, true); }, onUpdate: () => { h.p.style.strokeDashoffset = h.L * (1 - h.u); if (an) stiftAn(h, true); }, onComplete: () => stiftAn(h, false) });
  }
  function stiftAn(h, an) {
    const P = h.p.getPointAtLength(h.L * h.u), vb = h.svg.viewBox.baseVal, bl = h.el, rel = (e) => { let x = 0, y = 0; while (e && e !== brett) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; } return [x, y]; };
    const eltern = h.svg.parentElement, [x0, y0] = rel(eltern), sr = h.svg.getBoundingClientRect(), er = eltern.getBoundingClientRect(), f = h.svg.clientWidth / vb.width, X = x0 + (sr.left - er.left) + P.x * f, Y = y0 + (sr.top - er.top) + P.y * f, g = bw * .62;
    const quer = h === hand[4], ort = `translate(${X - g * .081}px,${Y - g * .855}px) rotate(`;
    stift.style.width = schatten.style.width = g + "px"; stift.style.transform = `${ort}${quer ? 66 : 0}deg)`; schatten.style.transform = `${ort}${quer ? 74.6 : 25}deg) scale(${quer ? 1.35 : 1.06})`;   // ein Schatten, von der Spitze weg, Sonne vom Fenster links
    stift.classList.toggle("schreibt", an); schatten.classList.toggle("schreibt", an);
  }

  /* ---------- Schleife ---------- */
  const mass = () => { const r = palco.getBoundingClientRect(), H = palco.offsetHeight - VH; ziel = klemm(-r.top / H) * T; sichtbar = r.bottom > -20 && r.top < innerHeight + 20; };
  function bild(ms) {
    requestAnimationFrame(bild); mass(); if (!sichtbar || !bereit) return; const dt = Math.min(.05, (ms - letzt) / 1000 || .016); letzt = ms;
    const alt = t; t += (ziel - t) * (1 - Math.exp(-dt * 9)); if (Math.abs(ziel - t) < .0006) t = ziel;
    if (st.Xziel !== null) { st.X += (st.Xziel - st.X) * (1 - Math.exp(-dt * 11)); if (document.activeElement !== regler) regler.value = Math.round(klemm(st.X / VW) * 100); }
    const zx = st.mx * -16, zy = st.mz ? st.mz * -9 : 0; st.px = (st.px || 0) + (zx - (st.px || 0)) * .06; st.py = (st.py || 0) + (zy - (st.py || 0)) * .06;
    const lebt = t < .55 || (t > 3.7 && t < 4.8) || t !== alt || st.hand || bilder < 12 || Z.some((z) => z.w.neu); bilder++; if (lebt) { bilder = t !== alt ? 0 : bilder; zeichne(); }
  }

  /* ---------- Hand: Maus folgt, Finger zieht ---------- */
  const ort = (e) => { const r = stage.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  let handUhr = 0, gedrueckt = false;
  stage.addEventListener("pointerdown", (e) => { if (e.target.closest("a,button,.brett")) return; gedrueckt = true; st.lx = null; bewegt(e); if (e.pointerType === "mouse") e.preventDefault(); });
  stage.addEventListener("pointermove", (e) => bewegt(e));
  ["pointerup", "pointercancel", "pointerleave"].forEach((n) => stage.addEventListener(n, () => { gedrueckt = false; st.lx = null; }));
  function bewegt(e) {
    const [x, y] = ort(e), maus = e.pointerType === "mouse"; if (maus) { st.mx = x / VW - .5; st.mz = y / VH - .5; }
    if (!maus && !gedrueckt) return; if (e.target.closest && e.target.closest(".brett")) { st.lx = null; return; }
    if (t < .34) { if (st.intro < 2.6 && !gedrueckt) return; st.intro = Math.max(st.intro, 3); if (st.tl) { st.tl.progress(1); st.tl = null; } st.Xziel = klemm(x, VW * .02, VW * .985); return; }
    const z = zone(t); if (!z || z.al < .6) return; const [X, Y, W, H] = z.box, u = (x - X) / W, v = (y - Y) / H;
    if (st.lx !== null) { const d = Math.hypot(x - st.hx, y - st.hy); if (d < 3) return; st.hr = Math.atan2(y - st.hy, x - st.hx); }
    z.w.strich(u, v, st.lx, st.ly); st.lx = u; st.ly = v; st.hx = x; st.hy = y; st.hand = 1; clearTimeout(handUhr); handUhr = setTimeout(() => { st.hand = 0; st.lx = null; bilder = 0; }, 900);
  }
  regler.addEventListener("input", () => { st.Xziel = regler.value / 100 * VW; bilder = 0; });

  { const c = document.createElement("canvas"), x = c.getContext("2d"); c.width = c.height = 220; const d = x.createImageData(220, 220); for (let i = 0; i < d.data.length; i += 4) { const v = 128 + (Math.random() + Math.random() + Math.random() - 1.5) * 62; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } x.putImageData(d, 0, 0); $("#korn").style.backgroundImage = `url(${c.toDataURL()})`; }   // Filmkorn, bindet Foto und Requisiten
  Promise.all([N, V].map(laden)).then(async () => {
    await Promise.all(Z.flatMap((z) => [laden(z.w.v), laden(z.w.n)])); if (document.fonts) await document.fonts.ready;
    try { glas = window.WASSER ? window.WASSER(N, V) : null; } catch (e) { glas = null; }
    bereit = true; stage.classList.add("bereit"); A.dataset.pronto = "1"; mass(); t = ziel; layout(); addEventListener("resize", () => { if (stage.clientWidth !== VW || Math.abs(stage.clientHeight - VH) > 90) layout(); });
    const G = window.gsap; st.X = -40; st.Xziel = null;
    if (t > .3) { st.intro = 3; st.X = VW * st.ruhe; st.Xziel = st.X; document.documentElement.classList.add("offen"); }
    else { const q = { u: 0 }; st.tl = G.timeline({ onComplete: () => { st.Xziel = st.X; st.tl = null; } }).to(st, { intro: 3, duration: 3, ease: "none" }, 0).to(st, { X: VW * st.ruhe, duration: 1.9, ease: "power2.inOut" }, .3); requestAnimationFrame(() => document.documentElement.classList.add("offen")); }
    requestAnimationFrame(bild);
  });
  document.addEventListener("visibilitychange", () => { bilder = 0; });
}

return { $, $$, klemm, mix, zw, sanft, glatt, aus, ruhig, laden, Wisch, reihen, kreise, buehne };
})();

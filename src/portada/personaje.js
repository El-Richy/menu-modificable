/* Los personajes de la portada. Ninguna animación está grabada: cada parte va hacia su postura con un
   resorte, así que un gesto se encadena con el siguiente. El (0, 0) es el suelo, entre los pies. */
const { sin, abs, min, max, hypot, sqrt, random } = Math;
export const n2 = (v) => (Math.round(v * 100) / 100).toString();
const veces = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");

/* Cada tipo dibuja solo su cuerpo. Ojos, brazos, piernas y gestos son los mismos para todos. */
export const TIPOS = {
  /* Cuchara de palo: la cabeza es la pala y el mango se dobla. */
  cuchara: {
    alto: 208, mango: true, cadera: -32, cuello: -96, L: 27, hombro: [10, 0.72], pierna: 6, cara: [0, -57], sep: 16, ojo: [9.6, 11], reposo: "cruza",
    piel: "#d99a52", filo: "#7c4a20", limbo: "#e0a35a", animo: { parpado: 0.3, cejas: 0.62, boca: -0.55 }, boca: [2, 26],
    defs: (u) => `<radialGradient id="${u}a" cx=".34" cy=".2" r=".95"><stop offset="0" stop-color="#f7cf92"/><stop offset=".55" stop-color="#e4a75e"/><stop offset="1" stop-color="#b9702f"/></radialGradient>
      <linearGradient id="${u}b" x1=".2" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="#b8712f"/><stop offset=".3" stop-color="#d2904a"/><stop offset="1" stop-color="#eebb78"/></linearGradient>`,
    cuerpo: (u) => `<path d="M0 8C-17 6-48-19-48-58-48-91-27-112 0-112S48-91 48-58C48-19 17 6 0 8z" fill="url(#${u}a)" stroke="#7c4a20" stroke-width="2.2"/>
      <path d="M0-4C-13-6-39-26-39-58-39-86-22-103 0-103S39-86 39-58C39-26 13-6 0-4z" fill="url(#${u}b)"/>
      <path d="M-39-58C-39-86-22-103 0-103S39-86 39-58" fill="none" stroke="#8f5423" stroke-width="2" opacity=".55"/>
      <g fill="none" stroke="#9a5d28" stroke-width="1.3" stroke-linecap="round" opacity=".34"><path d="M-9-99C-14-86-15-82-14-78M8-99c3 9 4 12 3 18M-31-78c-3 8-4 14-3 22M31-80c3 9 4 16 2 25M-22-22c4 7 8 11 14 14M24-24c-4 7-8 11-13 14"/></g>
      <path d="M-43-66C-42-88-28-104-10-108" fill="none" stroke="#fff0d2" stroke-width="3.4" stroke-linecap="round" opacity=".85"/>`,
    delante: () => `<g data-p="cuelga"><path d="M4 6C10 14 9 24 14 32 8 33 3 31 0 27 1 20 0 13-1 8z" fill="var(--prenda)" stroke="var(--prenda-filo)" stroke-width="1.6" stroke-linejoin="round"/><path d="M-1 7C-5 14-11 18-13 26-9 29-4 29 0 27 1 20 2 13 3 8z" fill="var(--prenda)" stroke="var(--prenda-filo)" stroke-width="1.6" stroke-linejoin="round"/></g>
      <path d="M-15-4C-8 2 8 2 15-4 17 0 17 5 14 9 7 13-7 13-14 9-17 5-17 0-15-4z" fill="var(--prenda)" stroke="var(--prenda-filo)" stroke-width="1.8" stroke-linejoin="round"/><g fill="#fff" opacity=".9"><circle cx="-9" cy="4" r="1.5"/><circle cx="0" cy="6.200" r="1.5"/><circle cx="9" cy="4" r="1.5"/></g>`,
  },
  hamburguesa: {
    alto: 152, cadera: -20, L: 25, hombro: [53, -46], pierna: 20, cara: [0, -83], sep: 17, ojo: [10, 11.500], reposo: "jarra",
    piel: "#eda84f", filo: "#6b3413", limbo: "#eda84f", animo: { parpado: 0.12, cejas: -0.1, boca: 0.9 }, boca: [0, 21],
    defs: (u) => `<radialGradient id="${u}a" cx=".36" cy=".12" r="1"><stop offset="0" stop-color="#ffd58e"/><stop offset=".5" stop-color="#efa94f"/><stop offset="1" stop-color="#c9731f"/></radialGradient><linearGradient id="${u}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6c57c"/><stop offset="1" stop-color="#cf7d2a"/></linearGradient>`,
    cuerpo: (u) => `<path d="M-52-17H52C53-4 46 2 36 2H-36C-46 2-53-4-52-17z" fill="url(#${u}b)" stroke="#6b3413" stroke-width="2.200"/>
      <rect x="-57" y="-30" width="114" height="15" rx="7.500" fill="#6a341c" stroke="#3f1c0d" stroke-width="2"/><path d="M-46-26H20" stroke="#97563a" stroke-width="2.400" stroke-linecap="round"/>
      <path d="M-55-34H55L40-26 30-31 14-20 2-31-16-25-28-31-40-24z" fill="#ffc62e" stroke="#a86a08" stroke-width="1.600" stroke-linejoin="round"/>
      <rect x="-56" y="-46" width="112" height="14" rx="7" fill="#7a3d22" stroke="#3f1c0d" stroke-width="2"/><path d="M-44-42H4" stroke="#a5644a" stroke-width="2.400" stroke-linecap="round"/>
      <path d="M-60-50Q-54-56-46-55H46Q54-56 60-50 56-42 48-45 41-38 33-45 25-38 17-45 9-38 1-45-7-38-15-45-23-38-31-45-39-38-47-45-56-42-60-50z" fill="#6fb03a" stroke="#38691a" stroke-width="1.800" stroke-linejoin="round"/>
      <path d="M-54-56C-58-88-34-116 0-116S58-88 54-56C54-52 50-51 46-51H-46C-50-51-54-52-54-56z" fill="url(#${u}a)" stroke="#6b3413" stroke-width="2.200"/>
      <path d="M-43-84C-38-98-25-107-10-110" fill="none" stroke="#fff3d8" stroke-width="4" stroke-linecap="round" opacity=".8"/>
      <g fill="#fff1cf" stroke="#c9862f" stroke-width=".7">${[[-22, -106, 30], [4, -109, 5], [25, -103, -30], [39, -88, -50], [-38, -78, 50]].map(([x, y, g]) => `<ellipse cx="${x}" cy="${y}" rx="3.600" ry="2" transform="rotate(${g} ${x} ${y})"/>`).join("")}</g>`,
    delante: () => `<g transform="translate(14 -113) rotate(9)"><g data-p="cuelga"><path d="M0 2V-27" stroke="#6b3413" stroke-width="2.400" stroke-linecap="round"/><path d="M0-27C8-31 13-22 23-26V-11C13-7 8-16 0-12z" fill="var(--prenda)" stroke="var(--prenda-filo)" stroke-width="1.600" stroke-linejoin="round"/></g></g>`,
  },
  taza: {
    alto: 132, cadera: -20, L: 24, hombro: [42, -36], pierna: 17, cara: [0, -45], sep: 16, ojo: [9.500, 11.500], reposo: "jarra",
    piel: "#fdf6ea", filo: "#4a2a20", limbo: "#fdf6ea", animo: { parpado: 0, cejas: -0.35, boca: 0.75 }, boca: [0, 20],
    defs: (u) => `<linearGradient id="${u}a" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#fdf4e6"/><stop offset="1" stop-color="#e3cdb4"/></linearGradient>`,
    cuerpo: (u) => `<path d="M-40-66C-66-72-74-32-37-24" fill="none" stroke="#4a2a20" stroke-width="13.500" stroke-linecap="round"/><path d="M-40-66C-66-72-74-32-37-24" fill="none" stroke="#fdf6ea" stroke-width="9" stroke-linecap="round"/>
      <path d="M-45-82H45C46-44 42-16 27 0Q24 3 18 3H-18Q-24 3-27 0C-42-16-46-44-45-82z" fill="url(#${u}a)" stroke="#4a2a20" stroke-width="2.200" stroke-linejoin="round"/>
      <path d="M-39.500-22C-36-12-32-5-27 0Q-24 3-18 3H18Q24 3 27 0C32-5 36-12 39.500-22 14-15-14-15-39.500-22z" fill="var(--prenda)" stroke="var(--prenda-filo)" stroke-width="1.400"/>
      <ellipse cx="0" cy="-82" rx="45" ry="10.500" fill="#fffaf2" stroke="#4a2a20" stroke-width="2.200"/><ellipse cx="0" cy="-81" rx="38.500" ry="7.400" fill="#6b3a20"/><path d="M0-76.500C-14-79-12-86-4-84.500-1.500-84 0-82.600 0-82.600S1.500-84 4-84.500C12-86 14-79 0-76.500z" fill="#f3d9b4"/>`,
    delante: () => `<g data-p="cuelga" fill="none" stroke="#fff" stroke-linecap="round"><path d="M-13-92c-9-9 8-15 0-27" stroke-width="5" opacity=".85"/><path d="M4-94c-9-11 9-18 1-33" stroke-width="5.500" opacity=".95"/><path d="M20-92c-7-8 7-13 1-23" stroke-width="4.500" opacity=".75"/></g>`,
  },
  arepa: {
    alto: 140, cadera: -20, L: 25, hombro: [50, -44], pierna: 18, cara: [0, -62], sep: 17, ojo: [9, 10.500], reposo: "jarra",
    piel: "#f6d488", filo: "#7a4a14", limbo: "#f2c970", animo: { parpado: 0.2, cejas: 0.3, boca: 0.55 }, boca: [0, 23],
    defs: (u) => `<radialGradient id="${u}a" cx=".38" cy=".26" r=".85"><stop offset="0" stop-color="#fff0c0"/><stop offset=".6" stop-color="#f7d587"/><stop offset="1" stop-color="#e2a640"/></radialGradient>`,
    cuerpo: (u) => `<path d="M-50-50C-52-18-28 4 0 4S52-18 50-50z" fill="#cf8f2e" stroke="#7a4a14" stroke-width="2.200"/>
      <path d="M-47-34C-30-14 28-13 47-34 49-26 46-20 41-16 40-8 33-9 32-13 22-5 12-4 9-4 8 6-2 6-3-3-16-4-26-8-31-12-33-4-41-6-40-15-46-21-49-28-47-34z" fill="#fff6d8" stroke="#c79a3f" stroke-width="1.500"/>
      <ellipse cx="0" cy="-58" rx="53" ry="50" fill="url(#${u}a)" stroke="#7a4a14" stroke-width="2.200"/>
      <g fill="#b8702a" opacity=".42"><ellipse cx="-30" cy="-90" rx="9" ry="4.500" transform="rotate(-34 -30 -90)"/><ellipse cx="35" cy="-82" rx="7" ry="4" transform="rotate(42 35 -82)"/><ellipse cx="-39" cy="-40" rx="5" ry="3.500"/><ellipse cx="33" cy="-29" rx="8" ry="4" transform="rotate(-24 33 -29)"/><ellipse cx="3" cy="-99" rx="8" ry="3"/><circle cx="-12" cy="-94" r="2"/><circle cx="-24" cy="-24" r="2.500"/></g>
      <path d="M-44-70C-41-86-30-97-16-102" fill="none" stroke="#fffbe8" stroke-width="3.600" stroke-linecap="round" opacity=".9"/>`,
    delante: () => `<g transform="translate(31 -101)"><g data-p="cuelga">${veces(6, (i) => `<ellipse cx="0" cy="-8.500" rx="5" ry="7" transform="rotate(${i * 60})" fill="var(--prenda)" stroke="var(--prenda-filo)" stroke-width="1.300"/>`)}<circle r="5" fill="#ffd447" stroke="#8a5a10" stroke-width="1.300"/></g></g>`,
    lentes: true,
  },
};

const RESORTES = { x: [130, 9], y: [230, 13], giro: [120, 9], achate: [420, 15], miraX: [300, 28], miraY: [300, 28], parpado: [620, 42], abre: [520, 32], cejas: [300, 20], cuelga: [70, 5], pie: [600, 30] };
const CERO = { x: 0, y: 0, giro: 0, achate: 1, miraX: 0, miraY: 0, parpado: 0, cejas: 0, boca: 0, abre: 0, cuelga: 0, pie: 0, ax: 0.35, ay: 1.4, bx: 0.35, by: 1.4 };
/* Manos: [hacia afuera, hacia abajo] desde su hombro, en largos de brazo. a = izquierda, b = derecha. */
const POSES = {
  cruza: (t, p) => ({ ax: -1.05, ay: 0.62, bx: -1.02, by: 0.34, y: 1.2 * sin(t * 2.1), pie: p.golpea ? max(0, sin(t * 13)) : 0 }),
  jarra: (t) => ({ ax: 0.12, ay: 1, bx: 0.12, by: 1, y: 1.4 * sin(t * 2.4), giro: 1.2 * sin(t * 1.2) }),
  muestra: (t, p) => ({ ax: p.t.mango ? -0.62 : 0.12, ay: p.t.mango ? 0.8 : 1, bx: 1.5, by: -0.12 + 0.05 * sin(t * 2.1), y: 1.2 * sin(t * 2.1), giro: 1.5 * sin(t * 1.05), pie: p.golpea ? max(0, sin(t * 13)) : 0 }),
  lanza: () => ({ bx: 1.3, by: -1.5, ax: 0.7, ay: 0.6, achate: 1.07, giro: -4, miraX: 0.7, miraY: -1, parpado: 0, cejas: -0.7, abre: 0.35 }),
  espera: () => ({ bx: 1.55, by: -0.5, ax: 0.8, ay: 0.4, miraX: 0.8, miraY: -0.9, parpado: 0, cejas: -0.6 }),
  niega: (t, p) => ({ ...POSES[p.trae ? "muestra" : p.t.reposo](t, p), x: 7 * sin(t * 15), miraX: 0.75 * sin(t * 15), cejas: 1, parpado: 0.42, boca: -0.9, ax: 0.7 + 0.35 * sin(t * 15), ay: -0.9 }),
  feliz: (t, p) => ({ ax: 0.75, ay: -1.45, bx: p.trae ? 1.5 : 0.75, by: p.trae ? -0.5 : -1.45, boca: 1, abre: 0.85, cejas: -0.7, giro: 4 * sin(t * 11), parpado: 0 }),
  resignada: (t, p) => ({ ...POSES[p.trae ? "muestra" : p.t.reposo](t, p), y: 5, giro: 5, parpado: 0.52, cejas: 0.15, boca: -0.7, miraX: -0.4, miraY: 0.7 }),
  asoma: (t) => ({ ax: 0.55, ay: -0.5, bx: 0.55, by: -0.5, y: 1.5 * sin(t * 2) }),
};
let serie = 0;

export class Personaje {
  constructor(svg, tipo, quieto = () => false) {
    this.svg = svg; this.quieto = quieto; this.t0 = random() * 9; this.mirada = null; this.pose = "jarra"; this.gesto = null; this.trae = false; this.golpea = false;
    this.alza = 0; this.va = 0; this.pest = 1.5; this.s = {}; for (const c in CERO) this.s[c] = { x: CERO[c], v: 0 };
    this.poner(tipo);
  }
  poner(tipo) {
    const t = (this.t = TIPOS[tipo]), u = "p" + ++serie; this.tipo = tipo; const [rx, ry] = t.ojo, [bx, by] = t.boca;
    const limbo = (n, w) => `<path data-p="${n}" fill="none" stroke="${t.filo}" stroke-width="${w + 3.6}" stroke-linecap="round" stroke-linejoin="round"/><path data-p="${n}" fill="none" stroke="${t.limbo}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
    const ojo = (l) => `<g transform="translate(${l * t.sep} 0)"><g data-p="ojo${l}"><ellipse rx="${rx}" ry="${ry}" fill="#fff"/><g data-p="pupila"><circle r="${rx * 0.62}" fill="#24140c"/><circle cx="${rx * 0.22}" cy="${-rx * 0.26}" r="${rx * 0.2}" fill="#fff"/></g>
        <path data-p="parpado" clip-path="url(#${u}o)" fill="${t.piel}" stroke="${t.filo}" stroke-width="1.8"/><ellipse rx="${rx}" ry="${ry}" fill="none" stroke="${t.filo}" stroke-width="1.9"/></g>
        <path data-p="cerrado" fill="none" stroke="#24140c" stroke-width="3.2" stroke-linecap="round" visibility="hidden"/></g>`;
    this.svg.innerHTML = `<defs>${t.defs(u)}<clipPath id="${u}o"><ellipse rx="${rx}" ry="${ry}"/></clipPath></defs>
      <ellipse data-p="sombra" rx="${t.mango ? 34 : 52}" ry="5.5" cy="1" fill="#000" opacity=".2"/>
      <g data-p="todo"><g>${limbo("piernas", 6)}${[-1, 1].map((l) => `<g data-p="zapato${l}"><path d="M-6-1C-7-6-6-11-3-13H4C5-9 8-8 12-7 17-6 18-2 17 0H-5z" fill="var(--prenda)" stroke="var(--prenda-filo)" stroke-width="1.8" stroke-linejoin="round"/><path d="M-6 0H17" stroke="var(--prenda-filo)" stroke-width="3" stroke-linecap="round"/></g>`).join("")}</g>
      ${t.mango ? `<path data-p="mango" fill="none" stroke="${t.filo}" stroke-width="19.4" stroke-linecap="round"/><path data-p="mango" fill="none" stroke="#dd9f56" stroke-width="15" stroke-linecap="round"/><path data-p="brillo" fill="none" stroke="#f8d6a0" stroke-width="3" stroke-linecap="round" opacity=".8"/>` : ""}
      <g data-p="cuerpo">${t.cuerpo(u)}<g transform="translate(${t.cara[0]} ${t.cara[1]})"><g fill="#d8502f" opacity=".3"><ellipse cx="${-t.sep - rx * 0.9}" cy="${ry + 4}" rx="6" ry="3.6"/><ellipse cx="${t.sep + rx * 0.9}" cy="${ry + 4}" rx="6" ry="3.6"/></g>
        ${ojo(-1)}${ojo(1)}${t.lentes ? `<g fill="none" stroke="#4a2c0c" stroke-width="2.6"><circle cx="${-t.sep}" r="${rx + 4.6}"/><circle cx="${t.sep}" r="${rx + 4.6}"/><path d="M-3.600-3Q0-6 3.600-3M${-t.sep - rx - 4.6}-2L-44-8M${t.sep + rx + 4.6}-2L44-8"/></g>` : ""}
        <path data-p="cejas" fill="none" stroke="#24140c" stroke-width="5" stroke-linecap="round"/><g transform="translate(${bx} ${by})"><path data-p="boca" fill="#7b1f1a" stroke="#24140c" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path data-p="lengua" fill="#ef7a68"/></g></g>${t.delante(u)}</g>
      ${limbo("brazos", 6)}<g data-p="mano-1"><circle r="6.4" fill="${t.limbo}" stroke="${t.filo}" stroke-width="1.8"/></g><g data-p="mano1"><circle r="6.4" fill="${t.limbo}" stroke="${t.filo}" stroke-width="1.8"/></g></g>`;
    this.p = {}; this.svg.querySelectorAll("[data-p]").forEach((n) => (this.p[n.dataset.p] ??= []).push(n));
    this.s.achate.v = -4; this.pintar();
  }
  hacer(gesto, dura = 1.2) { this.gesto = [gesto, dura]; }
  saltar(v = 230) { if (!this.quieto() && this.alza <= 0) { this.va = v; this.s.achate.v += 3; } }
  empujar(x, y = 0) { if (this.quieto()) return; this.s.x.v += x; this.s.giro.v += x * 0.7; this.s.achate.v += y; }
  hombro(l) {
    const t = this.t, x = this.s.x.x;
    return t.mango ? [l * t.hombro[0] + x * 0.62, t.cadera + (t.cuello + this.s.y.x - t.cadera) * t.hombro[1]] : [l * t.hombro[0] + x * 0.35, t.cadera + t.hombro[1] + 14 + this.s.y.x * 0.6];
  }
  /* Punto de la mano que sostiene el plato, en unidades del dibujo. */
  mano(l = 1) { const [x, y] = this.hombro(l), L = this.t.L, s = this.s; return l > 0 ? [x + s.bx.x * L, y + s.by.x * L - this.alza] : [x - s.ax.x * L, y + s.ay.x * L - this.alza]; }
  paso(dt) {
    const q = this.quieto(); this.t0 += dt; const t = q ? 0.4 : this.t0;
    if (this.gesto && (this.gesto[1] -= dt) <= 0) this.gesto = null;
    const g = this.gesto?.[0], nombre = g || this.pose, a = this.t.animo, m = { ...CERO, ...a, ...POSES[nombre](t, this) };
    if (this.mirada && !["lanza", "espera", "niega"].includes(nombre)) { const [x, y] = this.mirada, l = max(1, hypot(x, y)); m.miraX = x / l; m.miraY = y / l; m.x += 5 * m.miraX; m.giro += 3.5 * m.miraX; m.y += 2 * m.miraY; }
    this.contento = nombre === "feliz";
    if (!q) { this.pest -= dt; if (this.pest < 0) m.parpado = 1; if (this.pest < -0.12) this.pest = random() < 0.2 ? 0.16 : 1.6 + random() * 3.4; }
    m.cuelga = -this.s.x.v * 0.22 - this.s.giro.v * 0.12 + 3 * sin(t * 1.7);
    if (this.alza > 0 || this.va > 0) { this.alza += this.va * dt; this.va -= 1050 * dt; if (this.alza <= 0) { this.alza = 0; this.s.achate.v -= min(9, abs(this.va) / 34); this.va = 0; } }
    for (const c in CERO) {
      const r = this.s[c]; if (q) { r.x = m[c]; r.v = 0; continue; }
      const [k, d] = RESORTES[c] || [250, 20];
      for (let i = 0; i < 2; i++) { r.v += ((m[c] - r.x) * k - r.v * d) * (dt / 2); r.x += r.v * (dt / 2); }
    }
    this.pintar();
  }
  pintar() {
    const t = this.t, s = {}; for (const c in CERO) s[c] = this.s[c].x;
    const pon = (n, a, v) => this.p[n]?.forEach((e) => e.setAttribute(a, v)), alt = max(0.6, s.achate), [rx, ry] = t.ojo;
    pon("sombra", "transform", `scale(${n2(max(0.45, 1 - this.alza / 150))})`);
    pon("todo", "transform", `translate(0 ${n2(-this.alza)}) scale(${n2(1 / sqrt(alt))} ${n2(alt)})`);
    const cad = t.cadera + s.y * 0.35, vuela = min(1, this.alza / 30), pie = (l) => l * (t.pierna + 5 - 3 * vuela);
    pon("piernas", "d", [-1, 1].map((l) => `M${n2(l * t.pierna * 0.8)} ${n2(cad)}Q${n2(l * (t.pierna + 5))} ${n2(cad / 2)} ${n2(pie(l))} -8`).join(""));
    [-1, 1].forEach((l) => pon("zapato" + l, "transform", `translate(${n2(pie(l))} 0) scale(${l * 0.86} .86) rotate(${n2(l > 0 ? -17 * s.pie + 16 * vuela : 16 * vuela)})`));
    if (t.mango) {
      const nx = s.x, ny = t.cuello + s.y, d = `M0 ${n2(cad)}Q${n2(nx * 0.1)} ${n2((cad + ny) / 2)} ${n2(nx)} ${n2(ny)}`;
      pon("mango", "d", d); pon("brillo", "d", `M-4 ${n2(cad - 3)}Q${n2(nx * 0.1 - 4)} ${n2((cad + ny) / 2)} ${n2(nx - 4)} ${n2(ny + 12)}`);
      pon("cuerpo", "transform", `translate(${n2(nx)} ${n2(ny)}) rotate(${n2(s.giro + s.x * 0.55)})`);
    } else pon("cuerpo", "transform", `translate(${n2(s.x * 0.35)} ${n2(cad)}) rotate(${n2(s.giro)}) skewX(${n2(-s.x * 0.5)})`);
    pon("cuelga", "transform", `rotate(${n2(max(-34, min(34, s.cuelga)))})`);
    let d = "";
    [-1, 1].forEach((l) => {
      const [x, y] = this.hombro(l), L = t.L, hx = x + l * (l < 0 ? s.ax : s.bx) * L, hy = y + (l < 0 ? s.ay : s.by) * L, dx = hx - x, dy = hy - y, dist = max(1, hypot(dx, dy)), h = sqrt(max(0, L * L - (dist * dist) / 4));
      let px = -dy / dist, py = dx / dist; if (px * l * 0.75 + py * 0.66 < 0) { px = -px; py = -py; }
      d += `M${n2(x)} ${n2(y)}Q${n2(x + dx / 2 + px * h * 1.7)} ${n2(y + dy / 2 + py * h * 1.7)} ${n2(hx)} ${n2(hy)}`; pon("mano" + l, "transform", `translate(${n2(hx)} ${n2(hy)})`);
    });
    pon("brazos", "d", d);
    const par = min(1, max(0, s.parpado)), feliz = this.contento, cerrado = feliz || par > 0.86, yl = -ry + 2 * ry * par;
    [-1, 1].forEach((l) => pon("ojo" + l, "visibility", cerrado ? "hidden" : "visible")); pon("cerrado", "visibility", cerrado ? "visible" : "hidden");
    pon("cerrado", "d", feliz ? `M${-rx} 3Q0 ${-ry} ${rx} 3` : `M${-rx} 1Q0 6 ${rx} 1`);
    pon("pupila", "transform", `translate(${n2(s.miraX * rx * 0.36)} ${n2(s.miraY * ry * 0.38 + par * 2)})`);
    pon("parpado", "d", par < 0.03 ? "" : `M${-rx - 3} ${-ry - 3}H${rx + 3}V${n2(yl)}Q0 ${n2(yl + 2.4)} ${-rx - 3} ${n2(yl)}z`);
    const c = s.cejas, yc = -ry - (t.lentes ? 10 : 6) + (c > 0 ? c * 3 : c * 5), i = t.sep - rx * 0.75, f = t.sep + rx * 0.95;
    pon("cejas", "d", [-1, 1].map((l) => `M${l * i} ${n2(yc + c * 5)}Q${l * t.sep} ${n2(yc - 2 - max(0, -c) * 3)} ${l * f} ${n2(yc - c * 3.5)}`).join(""));
    const ab = max(0, s.abre), b = s.boca, w = 9 + 2 * max(0, b);
    pon("boca", "d", `M${n2(-w)} ${n2(-b * 3)}Q0 ${n2(b * 8)} ${n2(w)} ${n2(-b * 3)}` + (ab > 0.1 ? `Q0 ${n2(max(0, b) * 8 + ab * 21)} ${n2(-w)} ${n2(-b * 3)}z` : "")); pon("boca", "fill-opacity", ab > 0.1 ? 1 : 0);
    pon("lengua", "d", ab > 0.45 ? `M-4.500 ${n2(b * 5 + ab * 7)}Q0 ${n2(b * 3 + ab * 4.5)} 4.500 ${n2(b * 5 + ab * 7)}Q0 ${n2(b * 5 + ab * 11)} -4.500 ${n2(b * 5 + ab * 7)}z` : "");
  }
}

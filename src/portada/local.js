import { n2 } from './personaje.js'
const { abs, exp, max, min, round } = Math

/* El local detrás del personaje: pared, riel con utensilios, lámpara, mesón y campana.
   Todo se pinta con tonos sacados del color del negocio, así que sirve para cualquier cliente sin dibujar nada nuevo. */
export const mezcla = (a, b, p) => "#" + [1, 3, 5].map((i) => round(parseInt(a.slice(i, i + 2), 16) * (1 - p) + parseInt(b.slice(i, i + 2), 16) * p).toString(16).padStart(2, "0")).join("");
const TRAZO = 'stroke="var(--t0)" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"';
const PIEZAS = {
  sarten: `<path d="M-5 6Q0 1 5 6L6.500 56H-6.500z" fill="var(--t1)" ${TRAZO}/><circle cy="88" r="35" fill="var(--t2)" ${TRAZO}/><circle cy="88" r="27" fill="var(--t1)"/><path d="M-19 80A21 21 0 0 1-3 68" fill="none" stroke="var(--t3)" stroke-width="4" stroke-linecap="round"/>`,
  sartencita: `<path d="M-4 6Q0 1 4 6L5 42H-5z" fill="var(--t1)" ${TRAZO}/><circle cy="64" r="24" fill="var(--t2)" ${TRAZO}/><circle cy="64" r="17" fill="var(--t1)"/><path d="M-12 58A14 14 0 0 1-2 50" fill="none" stroke="var(--t3)" stroke-width="3.500" stroke-linecap="round"/>`,
  cucharon: `<path d="M-3.500 5Q0 1 3.500 5V84H-3.500z" fill="var(--t2)" ${TRAZO}/><path d="M-20 84H20C20 100 11 110 0 110S-20 100-20 84z" fill="var(--t2)" ${TRAZO}/><path d="M-13 90Q-11 99-5 102" fill="none" stroke="var(--t3)" stroke-width="3.500" stroke-linecap="round"/>`,
  espumadera: `<path d="M-3.500 5Q0 1 3.500 5V68H-3.500z" fill="var(--t2)" ${TRAZO}/><ellipse cy="88" rx="21" ry="23" fill="var(--t2)" ${TRAZO}/><g fill="var(--t0)">${[[-8, 78], [0, 75], [8, 78], [-11, 88], [-3.500, 87], [4.500, 87], [12, 88], [-7, 98], [0, 100], [7, 98]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.300"/>`).join("")}</g>`,
  espatula: `<path d="M-5 5Q0 1 5 5V44H-5z" fill="var(--t1)" ${TRAZO}/><path d="M-2.500 44H2.500V62H-2.500z" fill="var(--t2)" ${TRAZO}/><path d="M-15 62H15L20 108H-20z" fill="var(--t2)" ${TRAZO}/><path d="M-7 73L-8.500 97M0 73V97M7 73L8.500 97" stroke="var(--t0)" stroke-width="3.600" stroke-linecap="round"/>`,
  pinzas: `<path d="M0 6C-7 10-9 40-13 88Q-13 98-7 102L-3 92C-3 60-1 30 0 18 1 30 3 60 3 92L7 102Q13 98 13 88C9 40 7 10 0 6z" fill="var(--t2)" ${TRAZO}/>`,
  ajos: `<path d="M0 2V14" stroke="var(--t3)" stroke-width="4" stroke-linecap="round"/>${[[0, 100], [-11, 82], [11, 82], [-12, 60], [12, 60], [-10, 38], [10, 38], [0, 72], [0, 50], [0, 28]].map(([x, y]) => `<g transform="translate(${x} ${y})"><path d="M0-14C3-8 13-5 13 4 13 11 7 13 0 13S-13 11-13 4C-13-5-3-8 0-14z" fill="var(--t3)" ${TRAZO}/><path d="M-4-3Q-7 4-4 10M4-3Q7 4 4 10" fill="none" stroke="var(--t1)" stroke-width="1.800" stroke-linecap="round"/></g>`).join("")}`,
  hierbas: `<path d="M-7 4L-3 34M0 2V34M7 4L3 34" stroke="var(--t2)" stroke-width="3" stroke-linecap="round"/>${[[-20, 62, 28], [20, 62, -28], [-10, 78, 12], [10, 78, -12], [0, 88, 0], [-24, 44, 48], [24, 44, -48], [0, 60, 0]].map(([x, y, g]) => `<path transform="translate(${x} ${y}) rotate(${g})" d="M0-20C11-12 11 8 0 20-11 8-11-12 0-20z" fill="var(--t2)" ${TRAZO}/>`).join("")}<path d="M-8 26H8V34H-8z" fill="var(--t3)" ${TRAZO}/>`,
  colador: `<path d="M-4 5Q0 1 4 5L5 46H-5z" fill="var(--t1)" ${TRAZO}/><circle cy="74" r="29" fill="var(--t1)" ${TRAZO}/><path d="M-20 62L12 98M-27 72L-2 102M-12 50L25 88M-1 46L29 76M20 62L-12 98M27 72L2 102M12 50L-25 88M1 46L-29 76" stroke="var(--t2)" stroke-width="1.700"/><circle cy="74" r="29" fill="none" stroke="var(--t2)" stroke-width="5"/>`,
  taza: `<path d="M0 3C-12 6-15 26-6 33" fill="none" stroke="var(--t0)" stroke-width="10" stroke-linecap="round"/><path d="M0 3C-12 6-15 26-6 33" fill="none" stroke="var(--t3)" stroke-width="5.500" stroke-linecap="round"/><g transform="translate(6 40) rotate(66)"><path d="M-21-22H21L17 14Q16 20 10 20H-10Q-16 20-17 14z" fill="var(--t3)" ${TRAZO}/><path d="M-18.700 0H18.700L17.600 9H-17.600z" fill="var(--t1)"/><ellipse cy="-22" rx="21" ry="5.500" fill="var(--t1)" ${TRAZO}/></g>`,
  jarrita: `<path d="M4 3C18 8 20 34 12 44" fill="none" stroke="var(--t0)" stroke-width="10" stroke-linecap="round"/><path d="M4 3C18 8 20 34 12 44" fill="none" stroke="var(--t2)" stroke-width="5.500" stroke-linecap="round"/><path d="M-26 28L-14 24H12L10 38Q20 52 16 66 14 76 4 76H-14Q-24 76-25 66-27 50-17 40z" fill="var(--t2)" ${TRAZO}/><path d="M-17 58Q-17 50-12 45" fill="none" stroke="var(--t3)" stroke-width="3.500" stroke-linecap="round"/>`,
};
const linea = 'fill="none" stroke="#fff" stroke-opacity=".17" stroke-width="1.500"';
const flor = (x, y) => `<g transform="translate(${x} ${y})" fill="#fff" fill-opacity=".15"><circle r="4.500"/>${[0, 90, 180, 270].map((g) => `<path transform="rotate(${g})" d="M0-7C8-12 7-20 0-24-7-20-8-12 0-7z"/><path transform="rotate(${g + 45})" d="M0-12C3-17 2-23 0-27-2-23-3-17 0-12z"/>`).join("")}</g>`;
/* [ancho, alto, dibujo] de cada azulejo */
const PAREDES = {
  azulejo: [180, 180, `<path d="M0 .75H180M0 60.750H180M0 120.750H180M.75 0V180M60.750 0V180M120.750 0V180" ${linea}/>${flor(30, 90)}${flor(150, 30)}${flor(90, 150)}`],
  metro: [84, 60, `<path d="M0 .75H84M0 30.750H84M.75 0V30M42.750 30V60" ${linea}/><path d="M6 6H34M48 36H76" stroke="#fff" stroke-opacity=".08" stroke-width="3" stroke-linecap="round"/>`],
  tablas: [92, 260, `<path d="M.75 0V260M46.750 0V260" ${linea}/><path d="M0 92H46M46 214H92" ${linea}/><path d="M14 20Q20 56 13 84M30 120Q24 170 32 240M66 20Q60 100 68 190" fill="none" stroke="#fff" stroke-opacity=".07" stroke-width="2"/>`],
  rombos: [72, 72, `<path d="M36 0L72 36 36 72 0 36z" ${linea}/><circle cx="36" cy="36" r="6" fill="#fff" fill-opacity=".15"/><circle r="4" fill="#fff" fill-opacity=".15"/><circle cx="72" r="4" fill="#fff" fill-opacity=".15"/><circle cy="72" r="4" fill="#fff" fill-opacity=".15"/><circle cx="72" cy="72" r="4" fill="#fff" fill-opacity=".15"/>`],
};
/* Un local = una pared, unas piezas colgadas y un mesón. */
export const LOCALES = {
  cocina: { n: "Cocina", pared: "azulejo", cuelga: ["cucharon", "sarten", "ajos", "espumadera", "hierbas", "colador", "sartencita"], canto: ["#fff8ea", "#f1e2c6", "#c9a878"], frente: "tablas" },
  parrilla: { n: "Parrilla", pared: "metro", cuelga: ["espatula", "sarten", "pinzas", "sartencita", "espatula", "colador", "pinzas"], canto: ["#fdfdfb", "#e4e2dc", "#a9a59b"], frente: "damero" },
  cafeteria: { n: "Cafetería", pared: "tablas", cuelga: ["taza", "jarrita", "taza", "colador", "taza", "jarrita", "taza"], canto: ["#e9b983", "#c98a4e", "#7b4520"], frente: "tablas" },
  casa: { n: "Casa", pared: "rombos", cuelga: ["ajos", "sarten", "hierbas", "cucharon", "ajos", "sartencita", "hierbas"], canto: ["#fffaf0", "#efe3cd", "#bfa77f"], frente: "mantel" },
};

/* La pared de un local como imagen de fondo: la carta la repite en sus tarjetas. */
export const fondoPared = (local) => { const [w, h, d] = PAREDES[LOCALES[local].pared]; return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${d}</svg>`)}")`; };

export class Local {
  constructor(caja) {
    this.caja = caja; this.p = []; this.toque = 0;
    caja.innerHTML = `<div class="pared"><svg class="muro" aria-hidden="true"></svg></div><div class="riel"><i></i></div><div class="lampara"><b></b><svg viewBox="-60 0 120 78"><path d="M-9 2H9V16H-9z" fill="#2b2019"/><path d="M-50 62C-50 30-27 14 0 14S50 30 50 62z" fill="var(--acento)" stroke="#2b2019" stroke-width="2.600" stroke-linejoin="round"/><path d="M-39 52C-37 34-24 24-10 21" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".65"/><path d="M-16 63A16 13 0 0 0 16 63z" fill="#fffbe6"/><path d="M-53 62H53" stroke="#2b2019" stroke-width="5" stroke-linecap="round"/></svg></div><div class="cono"></div><div class="meson"><div class="canto"></div><div class="frente"></div></div>`;
    this.riel = caja.querySelector(".riel"); this.lampara = caja.querySelector(".lampara"); this.cono = caja.querySelector(".cono"); this.pared = caja.querySelector(".pared");
  }
  poner(tipo) {
    const l = (this.l = LOCALES[tipo]), [w, h, d] = PAREDES[l.pared], s = this.caja.style; this.tipo = tipo; this.caja.parentElement.dataset.frente = l.frente;
    this.caja.querySelector(".muro").innerHTML = `<defs><pattern id="muro" width="${w}" height="${h}" patternUnits="userSpaceOnUse">${d}</pattern></defs><rect width="100%" height="100%" fill="url(#muro)"/>`;
    l.canto.forEach((c, i) => s.setProperty("--canto" + i, c)); this.riel.querySelectorAll(".pieza").forEach((n) => n.remove()); this.p = []; if (this.m) this.medir(this.m);
  }
  /* m: ancho, y del riel, desde dónde hay piezas, escala, x de la lámpara, y de la lámpara, centro de la luz, suelo */
  medir(m) {
    this.m = m; const k = m.k, paso = 84 * k, n = min(9, Math.floor((m.w - m.x0 - 8) / paso)), sobra = (m.w - m.x0 - n * paso) / 2, L = this.l.cuelga;
    if (this.p.length !== n) {
      this.riel.querySelectorAll(".pieza").forEach((x) => x.remove());
      this.p = Array.from({ length: n }, (_, i) => { const e = document.createElement("div"); e.className = "pieza"; e.innerHTML = `<svg viewBox="-42 -8 84 134"><path d="M0 5C6 4 6-5 0-5" fill="none" stroke="var(--t3)" stroke-width="3" stroke-linecap="round"/>${PIEZAS[L[i % L.length]]}</svg>`; this.riel.append(e); return { e, a: 0, v: 0, w: 5.2 + ((i * 7) % 5) * 0.42 }; });
    }
    this.riel.style.top = m.riel + "px"; this.riel.style.left = m.x0 + "px"; this.p.forEach((p, i) => { p.x = m.x0 + sobra + (i + 0.5) * paso; p.e.style.cssText = `width:${84 * k}px;height:${134 * k}px;left:${sobra + i * paso}px;top:${-5 * k}px;transform-origin:50% ${8 * k}px`; });
    const a = 104 * k * m.kl; this.lampara.style.cssText = `width:${a}px;left:${m.lx - a / 2}px;height:${m.ly}px`; this.caja.style.setProperty("--suelo", m.suelo + "px");
    this.lampara.hidden = !m.luz; const d = 330 * k * m.kl; this.cono.style.cssText = `width:${d}px;height:${d}px;left:${m.luzX - d / 2}px;bottom:${m.luzY - d / 2}px`; this.pinta();
  }
  soplo(f, x) { this.p.forEach((p, i) => { p.v += x === undefined ? f * (0.75 + 0.5 * ((i * 5) % 3) / 2) : f * exp(-(((p.x - x) / 46) ** 2)); }); }
  paso(dt) { let vivo = 0; for (const p of this.p) { p.v += (-p.w * p.w * p.a - 1.15 * p.v) * dt; p.v = max(-150, min(150, p.v)); p.a += p.v * dt; vivo += abs(p.v) + abs(p.a); } if (vivo > 0.4 || this.sucio) this.pinta(); this.sucio = vivo > 0.4; }
  pinta() { for (const p of this.p) p.e.style.transform = `rotate(${n2(p.a)}deg)`; }
  /* Al bajar, el fondo se queda un poco atrás. */
  baja(px) { const t = (f) => `translate3d(0,${n2(px * f)}px,0)`; this.pared.style.transform = t(0.22); this.riel.style.transform = t(0.3); this.lampara.style.transform = this.cono.style.transform = t(0.12); }
}

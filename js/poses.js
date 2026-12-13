// Poses de los personajes para cocinar, utensilios sobre el mesón y la regla que convierte el texto de un paso en una acción.
// Para cambiar el motor de animación (por ejemplo Rive) basta reemplazar este módulo: la interfaz es POSES[accion](contexto) → SVG.
import { normalizar } from './util.js';

const brazoSVG = (c, sx, ex, ey, hx, hy, extra = '', clase = '') =>
  `<g class="brazo-act ${clase}" style="transform-origin:${sx}px 280px">${c.brazo(`M${sx} 280Q${ex} ${ey} ${hx} ${hy}`, [hx, hy], c.piel, c.ropa, extra)}</g>`;
// Las poses se dibujan mirando a la derecha; el personaje de la derecha se espeja.
const espejo = (c, s) => (c.lado < 0 ? `<g transform="scale(-1 1)">${s}</g>` : s);
const A = brazoSVG;
const hoja = (x1, y1, x2, y2, color = '#B9B2AB') => `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${color}" stroke-width="3.2" stroke-linecap="round"/>`;

export const POSES = {
  cortar: c => espejo(c, A(c, -24, -22, 296, 12, 306, '<circle cx="14" cy="310" r="4.5" fill="#C98770"/>') +
    A(c, 24, 34, 290, 30, 304, `${hoja(30, 304, 47, 301)}<path d="M30 304l-3 1" stroke="#493B35" stroke-width="3" stroke-linecap="round"/>`, 'm-cortar')),
  lavar: c => espejo(c, A(c, -24, -20, 296, -9, 304, '', 'm-lavar') + A(c, 24, 20, 296, 9, 304, '', 'm-lavar')),
  mezclar: c => espejo(c, A(c, -24, -26, 298, -17, 308) + A(c, 24, 28, 288, 10, 296, hoja(10, 296, 2, 313, '#B48A6A'), 'm-mezclar')),
  saltear: c => espejo(c, A(c, 24, 26, 292, 14, 304, '', 'm-saltear') + A(c, -24, -24, 292, -6, 300, hoja(-6, 300, 2, 310), 'm-mezclar')),
  hervir: c => espejo(c, A(c, -24, -30, 296, -21, 302) +
    A(c, 24, 26, 282, 14, 288, `${hoja(14, 288, 5, 302)}<circle cx="4" cy="304" r="3.4" fill="#B9B2AB"/>`, 'm-hervir')),
  hornear: c => espejo(c, `<g class="brazo-act m-hornear" style="transform-origin:0px 300px">` +
    c.brazo('M-24 282Q-34 300 -26 314', [-26, 314], c.piel, c.ropa, '<circle cx="-26" cy="315" r="7.5" fill="#C98770"/>') +
    c.brazo('M24 282Q34 300 26 314', [26, 314], c.piel, c.ropa, '<circle cx="26" cy="315" r="7.5" fill="#C98770"/>') +
    '<rect x="-34" y="313" width="68" height="5" rx="2" fill="#8B817A"/><ellipse cx="0" cy="311" rx="24" ry="4.5" fill="#E3B66F"/><circle cx="-8" cy="309" r="3" fill="#C98770"/></g>'),
  emplatar: c => espejo(c, A(c, -24, -22, 298, -12, 310) +
    A(c, 24, 30, 286, 16, 296, `${hoja(16, 296, 7, 308)}<circle cx="6" cy="309" r="3.6" fill="#C98770"/>`, 'm-emplatar')),
  preparar: c => espejo(c, A(c, -24, -24, 298, -10, 308, '', 'm-preparar') + A(c, 24, 24, 298, 10, 308, '', 'm-preparar')),
  espera: c => espejo(c, c.relajado(-1) + c.relajado(1)),
  ayudar: c => espejo(c, c.relajado(-1) + A(c, 24, 38, 284, 36, 294, '<circle cx="40" cy="290" r="5" fill="#A8B5A0"/>', 'm-ayudar')),
};

// Utensilios sobre el mesón, delante de quien cocina (dibujados mirando a la derecha).
// Las capas .pg-* avanzan con el tiempo del paso (variables --D duración y --E transcurrido, definidas en la escena).
const trozos = Array.from({ length: 8 }, (_, i) => `<rect class="pg pg-pop" style="--k0:${(0.12 + i * 0.105).toFixed(3)}" x="${-21 + i * 6.2}" y="312" width="4.2" height="4.2" rx="1.2" fill="${['#C98770', '#A8B5A0', '#E8C9C6'][i % 3]}"/>`).join('');
export const propsSVG = (cx, lado) => `<g class="props" transform="translate(${cx} 0) scale(${lado} 1)">
  <g class="pr pr-cortar"><rect x="-26" y="308" width="56" height="10" rx="3" fill="#E3C9A8"/><rect x="-26" y="316" width="56" height="2" fill="#000" opacity=".08"/>
    <g class="pg pg-out" style="--kd:.85"><circle cx="-8" cy="305" r="4.6" fill="#C98770"/><circle cx="4" cy="306" r="4" fill="#A8B5A0"/><circle cx="16" cy="306" r="4" fill="#E8C9C6"/></g>${trozos}</g>
  <g class="pr pr-lavar"><path d="M-24 304h48c0 12-10 14-24 14s-24-2-24-14z" fill="#FFFDF9" stroke="#E2D6C8"/><ellipse cx="0" cy="304" rx="24" ry="4" fill="#BFD7E3"/>
    <circle cx="-8" cy="303" r="5" fill="#A89A86"/><circle cx="8" cy="303" r="5" fill="#9AA391"/>
    <g class="pg pg-in"><circle cx="-8" cy="303" r="5" fill="#C98770"/><circle cx="8" cy="303" r="5" fill="#A8B5A0"/></g>
    <g class="gotas"><circle cx="-6" cy="288" r="2" fill="#9CC3D8"/><circle cx="7" cy="284" r="2" fill="#9CC3D8"/></g></g>
  <g class="pr pr-mezclar"><path d="M-24 300h48c0 14-10 18-24 18s-24-4-24-18z" fill="#FFFDF9" stroke="#E2D6C8"/><ellipse cx="0" cy="300" rx="24" ry="4.5" fill="#F4EEE0"/><path d="M-15 300q5-3 10 0M2 301q5-3 10 0" stroke="#E3B66F" stroke-width="2" fill="none" stroke-linecap="round"/>
    <ellipse class="pg pg-in" cx="0" cy="300" rx="24" ry="4.5" fill="#E8C98E"/></g>
  <g class="pr pr-preparar"><path d="M-20 306h40c0 10-8 12-20 12s-20-2-20-12z" fill="#FFFDF9" stroke="#E2D6C8"/>
    <circle class="pg pg-pop" style="--k0:.1" cx="-6" cy="305" r="4.4" fill="#C98770"/><circle class="pg pg-pop" style="--k0:.4" cx="6" cy="305" r="4" fill="#A8B5A0"/><circle class="pg pg-pop" style="--k0:.7" cx="0" cy="303" r="3.4" fill="#E8C9C6"/></g>
  <g class="pr pr-saltear"><rect x="16" y="315" width="50" height="4" rx="2" fill="#3E322D"/><path d="M22 307h38l-3 8H25z" fill="#3E322D"/><ellipse cx="41" cy="307" rx="19" ry="4.4" fill="#5A4A43"/>
    <circle cx="35" cy="306" r="3" fill="#E8D8B0"/><circle cx="46" cy="305" r="3" fill="#E8D8B0"/><circle cx="41" cy="307" r="2.6" fill="#E8D8B0"/>
    <g class="pg pg-in"><circle cx="35" cy="306" r="3" fill="#C98E3D"/><circle cx="46" cy="305" r="3" fill="#B9733F"/><circle cx="41" cy="307" r="2.6" fill="#D9A26A"/></g>
    <path d="M22 308l-8 -4" stroke="#3E322D" stroke-width="3" stroke-linecap="round"/><g class="burbujas" fill="#E3B66F"><circle cx="34" cy="299" r="1.5"/><circle cx="45" cy="297" r="1.5"/><circle cx="52" cy="300" r="1.5"/></g></g>
  <g class="pr pr-hervir"><rect x="-21" y="288" width="42" height="30" rx="5" fill="#8B817A"/><rect x="-24" y="286" width="48" height="5" rx="2.5" fill="#6F665F"/><ellipse cx="0" cy="289" rx="20" ry="3" fill="#C9B6A4"/>
    <ellipse class="pg pg-in" cx="0" cy="289" rx="19" ry="2.6" fill="#E3B66F"/><rect x="-30" y="298" width="9" height="4" rx="2" fill="#6F665F"/>
    <g class="pg pg-in" style="--o0:.2"><g class="vapor" stroke="#BFAE9C" stroke-width="2.2" fill="none" stroke-linecap="round"><path d="M-8 280q-5 -7 0 -14"/><path d="M2 280q5 -7 0 -14"/><path d="M12 280q-5 -7 0 -14"/></g></g></g>
  <g class="pr pr-emplatar"><ellipse cx="6" cy="316" rx="24" ry="5" fill="#FFFDF9" stroke="#E2D6C8"/>
    <g class="pg pg-esc"><path d="M-8 314c4-14 24-14 30 0z" fill="#C98770"/><circle cx="4" cy="304" r="4" fill="#F2DC7A"/></g></g>
</g>`;

// Cuánto dura un paso en la escena: lo que dice su temporizador o, si no tiene, un estimado según la acción.
const ESTIMADO = { lavar: 45, cortar: 75, mezclar: 60, saltear: 90, hervir: 120, hornear: 120, emplatar: 50, preparar: 45 };
export const duracionPaso = (accion, min) => (min ? min * 60 : ESTIMADO[accion] || 60);

// ¿Quién cocina activamente en este instante o espera? t = segundos desde que empezó el paso, d = duración.
// Hornear: meten la bandeja, esperan y la sacan. Hervir: revuelven de vez en cuando. Sartén: casi siempre revolviendo.
const PLAN = {
  hornear: (t, d) => t < 6 || d - t < 6,
  hervir: (t) => t < 8 || t % 50 < 8,
  saltear: (t) => t % 40 < 30,
};
export const estaActivo = (accion, t, d) => (t >= d ? false : PLAN[accion] ? PLAN[accion](t, d) : true);

// ---- Del texto del paso a la acción: gana el verbo que aparece primero ----
const REGLAS = [
  ['lavar', /\b(lav|enjuag|remoj|desinfect|limpi)\w*/],
  ['cortar', /\b(cort|pel[ao]s?\b|pic[ae]\b|picad|lamin|rebana|trocea|ralla)\w*/],
  ['hervir', /\b(hierv|hervir|cuec|cuez|cocin|blanque|derrit)\w*/],
  ['saltear', /\b(sofri|frie|fria|fri[ae]\b|saltea|dora|doren|plancha|sell[ae]|tuest|sarten)\w*/],
  ['mezclar', /\b(mezcl|bat[ei]|revuelv|une\b|unir|incorpor|licu|muel|amas|junt|integr|agrega)\w*/],
  ['hornear', /\b(hornea|gratin|precalient)\w*/],
  ['emplatar', /\b(sirv|emplat)\w*/],
];
// Verbos de acabado: solo deciden si el paso no tiene ninguna otra acción ("espolvorea y hornea" es hornear).
const ACABADO = /\b(acompan|decor|espolvore|arma\b|armar|reparte|rellena|coloca|retira)\w*/;
// Reglas: gana el verbo que aparece primero, con tres criterios más:
//  1) si el paso tiene temporizador, manda la cocción (hervir, sartén u horno) porque es lo que se espera;
//  2) "cocina…" en sartén o plancha es sartén, no olla;
//  3) los verbos de acabado (espolvorea, arma…) solo deciden si no hay otra acción.
const COCCION = new Set(['hervir', 'saltear', 'hornear']);
export function accionDe(texto, min = 0) {
  const t = normalizar(texto);
  const hallazgos = [];
  for (const [accion, re] of REGLAS) { const m = re.exec(t); if (m) hallazgos.push({ accion, i: m.index }); }
  hallazgos.sort((x, y) => x.i - y.i);
  let elegido = hallazgos[0];
  if (min) elegido = hallazgos.find(h => COCCION.has(h.accion)) || elegido;
  if (!elegido) return ACABADO.test(t) ? 'emplatar' : 'preparar';   // sin acción reconocible: genérica
  if (elegido.accion === 'hervir' && /\b(sarten|plancha)/.test(t) && !/\b(hierv|cuec|cuez|agua|caldo)/.test(t)) return 'saltear';
  return elegido.accion;
}

// La acción explícita del paso (campo `accion`) manda; si no la tiene o no existe esa pose, se lee del texto.
export const accionDePaso = paso => (paso.accion && Object.hasOwn(POSES, paso.accion) ? paso.accion : accionDe(paso.t, paso.min));
export const VERBO = { lavar: 'lava', cortar: 'corta', hervir: 'cuece', saltear: 'saltea', mezclar: 'mezcla', hornear: 'hornea', emplatar: 'sirve', preparar: 'prepara' };
export const hayPose = rol => Object.hasOwn(POSES, rol);

// Repisa de platos: cada receta distinta que cocinan sube un plato, del color de su comida.
// Se usa en Nuestra Cocina (repisas grandes) y en la escena de cocinar (una repisa a cada lado).
import { esc } from './util.js';

// Una entrada por receta, del plato más antiguo al más nuevo. regs viene ordenado del más reciente al más antiguo.
export function platosCocinados(regs, recetas, nuevoId = null) {
  const primeros = new Map();
  for (const g of [...regs].reverse()) if (!primeros.has(g.recetaId)) primeros.set(g.recetaId, g);
  return [...primeros.values()].map(g => {
    const r = recetas.find(x => x.id === g.recetaId);
    return {
      id: g.recetaId, nombre: r?.nombre || g.nombre, tono: r?.tono || '#C98770',
      // Solo se anima como "nuevo" si es la primera vez que cocinan esa receta.
      nuevo: nuevoId === g.recetaId && regs.filter(x => x.recetaId === g.recetaId).length === 1,
    };
  });
}

function plato(x, y, p, enlace) {
  const cuerpo = `<title>${esc(p.nombre)}</title><circle cx="${x}" cy="${y - 10}" r="10" fill="#FFFDF9" stroke="#E2D6C8"/><circle cx="${x}" cy="${y - 10}" r="6.2" fill="${esc(p.tono)}"/><path d="M${x - 4} ${y - 13}q3-3 6-2" stroke="#fff" stroke-opacity=".65" stroke-width="1.4" fill="none" stroke-linecap="round"/>`;
  const clase = `plato${p.nuevo ? ' plato-nuevo' : ''}${p.fantasma ? ' plato-fantasma' : ''}`;
  return enlace
    ? `<g class="${clase}"><a href="#/receta/${encodeURIComponent(p.id)}" aria-label="${esc(p.nombre)}">${cuerpo}</a></g>`
    : `<g class="${clase}">${cuerpo}</g>`;
}

const tablon = (x1, x2, y) => `<path d="M${x1} ${y}H${x2}" stroke="#C4B09D" stroke-width="4" stroke-linecap="round"/><path d="M${x1} ${y + 3}H${x2}" stroke="#000" stroke-opacity=".06" stroke-width="4"/>`;

// Nuestra Cocina: cuatro tramos de repisa con 5 platos cada uno (los 20 más recientes; el resto queda en la colección).
export function repisasCocina(platos, enlaces = true) {
  const tramos = [[14, 122, 48], [258, 366, 48], [14, 122, 88], [258, 366, 88]];
  const visibles = platos.slice(-20);
  let html = tramos.map(([x1, x2, y]) => tablon(x1, x2, y)).join('');
  visibles.forEach((p, i) => {
    const [x1, , y] = tramos[Math.floor(i / 5)];
    html += plato(x1 + 18 + (i % 5) * 21, y, p, enlaces);
  });
  return html;
}

// Escena de cocinar: dos repisas con 3 platos cada una. Si se pasa `fantasma`, esa receta queda como plato "por subir".
export function repisasCocinar(platos, fantasma = null) {
  const ya = fantasma && platos.some(p => p.id === fantasma.id);
  let lista = platos.map(p => (ya && p.id === fantasma.id ? { ...p, nuevo: true } : p));
  if (fantasma && !ya) lista = [...lista.slice(-5), { ...fantasma, fantasma: true }];
  lista = lista.slice(-6);
  const xs = [[86, 134], [108, 134], [130, 134], [272, 134], [294, 134], [316, 134]];
  return tablon(72, 144, 134) + tablon(258, 338, 134) + lista.map((p, i) => plato(xs[i][0], xs[i][1], p, false)).join('');
}

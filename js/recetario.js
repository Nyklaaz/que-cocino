// Nuestro recetario: favoritas, por probar, propias, cocinadas, para repetir y etiquetas.
import { todasLasRecetas, marcas, registros, mapaFotos, urlsPara, esPropia } from './datos.js';
import { tarjetaReceta, estrellas } from './tarjeta.js';
import { icono } from './iconos.js';
import { esc } from './util.js';

export async function vistaRecetario(params) {
  const [recetas, mapaMarcas, regs] = await Promise.all([todasLasRecetas(), marcas(), registros()]);
  const porReceta = new Map();
  for (const g of regs) { if (!porReceta.has(g.recetaId)) porReceta.set(g.recetaId, []); porReceta.get(g.recetaId).push(g); }
  const m = id => mapaMarcas.get(id) || { etiquetas: [] };

  const PESTANAS = [
    ['favoritas', 'Favoritas', r => m(r.id).favorita, 'Toquen el corazón en una receta para guardarla aquí.'],
    ['probar', 'Por probar', r => m(r.id).pendiente, 'Marquen "Por probar" en las recetas que quieran hacer.'],
    ['nuestras', 'Nuestras', esPropia, 'Creen su primera receta con el botón de arriba.'],
    ['cocinadas', 'Cocinadas', r => porReceta.has(r.id), 'Cuando registren que cocinaron algo, aparecerá aquí.'],
    ['repetir', 'Para repetir', r => porReceta.get(r.id)?.[0]?.repetir || m(r.id).etiquetas.includes('Para repetir'), 'Las recetas que dijeron que repetirían.'],
  ];
  const etiquetas = [...new Set([...mapaMarcas.values()].flatMap(x => x.etiquetas || []))].sort((a, b) => a.localeCompare(b, 'es'));
  const actual = params.get('ver') || 'favoritas';
  const etq = params.get('etiqueta');
  const pest = PESTANAS.find(p => p[0] === actual) || PESTANAS[0];
  const lista = recetas.filter(r => (etq ? m(r.id).etiquetas?.includes(etq) : pest[2](r)));
  const fotos = await urlsPara(lista.map(r => r.id), mapaFotos(recetas, regs));

  const extra = r => {
    const gs = porReceta.get(r.id);
    if (!gs) return '';
    const prom = Math.round(gs.reduce((s, g) => s + g.estrellas, 0) / gs.length);
    return `<p class="memoria-mini">${estrellas(prom)} Cocinada ${gs.length} ${gs.length === 1 ? 'vez' : 'veces'}</p>`;
  };

  return {
    titulo: 'Recetario',
    html: `
    <div class="top"><div><div class="fecha">Nuestro recetario</div><h1>Nuestro libro de cocina</h1></div></div>
    <a class="b b-osc crear" href="#/editar/nueva">${icono.libro}Crear una receta</a>
    <div class="chips" role="tablist" aria-label="Secciones del recetario">
      ${PESTANAS.map(p => `<a class="chip" role="tab" href="#/recetario?ver=${p[0]}" aria-selected="${!etq && p[0] === pest[0]}" aria-pressed="${!etq && p[0] === pest[0]}">${p[1]}</a>`).join('')}
    </div>
    ${etiquetas.length ? `<div class="chips etiquetas" aria-label="Etiquetas">${etiquetas.map(e =>
      `<a class="chip suave" href="#/recetario?etiqueta=${encodeURIComponent(e)}" aria-pressed="${e === etq}">#${esc(e)}</a>`).join('')}</div>` : ''}
    <p class="conteo">${etq ? `Etiqueta: ${esc(etq)} · ` : ''}${lista.length} ${lista.length === 1 ? 'receta' : 'recetas'}</p>
    <div class="recetas">${lista.length ? lista.map(r => tarjetaReceta(r, { url: fotos.get(r.id), extra: extra(r) })).join('')
      : `<div class="tarjeta vacio"><div class="ic">${icono.libro}</div><div><b>Aún no hay recetas aquí</b><p>${esc(etq ? 'Ninguna receta tiene esta etiqueta.' : pest[3])}</p></div></div>`}</div>`,
  };
}

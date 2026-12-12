// Buscador global: recetas, notas de lo que cocinaron, planes, despensa y compras. Guarda las últimas búsquedas en este teléfono.
import { todasLasRecetas, registros } from './datos.js';
import { todos, obtener, guardarLocal } from './db.js';
import { icono } from './iconos.js';
import { esc, normalizar } from './util.js';

const fecha = f => new Intl.DateTimeFormat('es-CL', { day: 'numeric', month: 'short' }).format(new Date(`${f}T12:00`));

async function guardarBusqueda(q) {
  const h = (await obtener('ajustes', 'busquedas'))?.lista || [];
  await guardarLocal('ajustes', { id: 'busquedas', lista: [q, ...h.filter(x => normalizar(x) !== normalizar(q))].slice(0, 8) });
}

export async function vistaBuscar(params) {
  const q = (params.get('q') || '').trim();
  const historial = (await obtener('ajustes', 'busquedas'))?.lista || [];
  let resultados = '';
  if (q) {
    await guardarBusqueda(q);
    const n = normalizar(q);
    const [recetas, regs, plan, despensa, compras] = await Promise.all([todasLasRecetas(), registros(), todos('plan'), todos('despensa'), todos('compras')]);
    const grupos = [
      ['Recetas', recetas.filter(r => normalizar(`${r.nombre} ${r.descripcion} ${r.categorias.join(' ')} ${r.ingredientes.map(x => x.n).join(' ')}`).includes(n))
        .map(r => `<a href="#/receta/${encodeURIComponent(r.id)}"><b>${esc(r.nombre)}</b><small>${esc(r.categorias[0] || r.tipo)}</small></a>`)],
      ['Lo que cocinaron', regs.filter(g => normalizar(`${g.nombre} ${g.comentario} ${g.cambiaria}`).includes(n))
        .map(g => `<a href="#/receta/${encodeURIComponent(g.recetaId)}"><b>${esc(g.nombre)}</b><small>${esc(fecha(g.fecha))}${g.comentario ? ` · ${esc(g.comentario)}` : ''}</small></a>`)],
      ['Planificado', plan.filter(p => normalizar(`${p.nombre} ${p.comentario}`).includes(n))
        .map(p => `<a href="#/calendario?vista=mes&fecha=${p.fecha}"><b>${esc(p.nombre)}</b><small>${esc(p.comida)} · ${esc(fecha(p.fecha))}</small></a>`)],
      ['En la despensa', despensa.filter(d => normalizar(d.nombre).includes(n)).map(d => `<a href="#/compras?ver=despensa"><b>${esc(d.nombre)}</b><small>${esc(d.categoria)}</small></a>`)],
      ['En la lista de compras', compras.filter(c => normalizar(c.nombre).includes(n)).map(c => `<a href="#/compras"><b>${esc(c.nombre)}</b><small>${c.comprado ? 'Comprado' : 'Por comprar'}</small></a>`)],
    ].filter(([, l]) => l.length);
    resultados = grupos.length
      ? grupos.map(([t, l]) => `<section><h2 class="grupo-t">${t} (${l.length})</h2><div class="tarjeta resultados">${l.slice(0, 20).join('')}</div></section>`).join('')
      : `<div class="tarjeta vacio"><div class="ic">${icono.descubrir}</div><div><b>Sin resultados para "${esc(q)}"</b><p>Prueben con otra palabra o un ingrediente.</p></div></div>`;
  }

  const html = `
    <a class="volver" href="#/inicio">${icono.flecha}<span>Inicio</span></a>
    <div class="fecha">Buscar</div><h1>¿Qué buscan?</h1>
    <form id="f-buscar" role="search"><label class="buscador">${icono.descubrir}<span class="visualmente-oculto">Buscar en toda la app</span>
      <input name="q" type="search" value="${esc(q)}" placeholder="Recetas, ingredientes, notas…" autocomplete="off" enterkeyhint="search"></label></form>
    ${!q && historial.length ? `<div class="sec"><h2>Búsquedas recientes</h2><button class="b-texto" id="borrar-hist" type="button">Borrar</button></div>
      <div class="chips envolver">${historial.map(h => `<a class="chip suave" href="#/buscar?q=${encodeURIComponent(h)}">${esc(h)}</a>`).join('')}</div>` : ''}
    <div class="lista-resultados">${resultados}</div>`;

  const montar = raiz => {
    const f = raiz.querySelector('#f-buscar');
    if (!q) f.q.focus();
    f.addEventListener('submit', e => { e.preventDefault(); const v = f.q.value.trim(); if (v) location.hash = `#/buscar?q=${encodeURIComponent(v)}`; });
    raiz.querySelector('#borrar-hist')?.addEventListener('click', async () => { await guardarLocal('ajustes', { id: 'busquedas', lista: [] }); window.dispatchEvent(new HashChangeEvent('hashchange')); });
  };
  return { html, montar, titulo: 'Buscar' };
}

// Libro de recuerdos: una vista que se arma sola con los registros de lo que cocinaron. No guarda datos propios,
// salvo el ♥ opcional (`destacado`) dentro del propio registro.
import { registros, todasLasRecetas, marcas, urlFoto } from './datos.js';
import { guardar } from './db.js';
import { imagen, estrellas } from './tarjeta.js';
import { icono } from './iconos.js';
import { esc, aviso, claveFecha } from './util.js';

const MES = new Intl.DateTimeFormat('es-CL', { month: 'long', year: 'numeric' });
const DIA = new Intl.DateTimeFormat('es-CL', { weekday: 'short', day: 'numeric', month: 'short' });
const mayus = s => s[0].toUpperCase() + s.slice(1);
const aFecha = f => new Date(`${f}T12:00`);
const FILTROS = [['todo', 'Todo'], ['destacados', 'Destacados'], ['fotos', 'Con foto'], ['favoritos', 'Favoritos']];
const VACIOS = {
  todo: ['Aún no hay recuerdos', 'Cada receta que cocinen y guarden en su memoria aparecerá aquí, con su foto y su comentario.'],
  destacados: ['Todavía no destacaron ninguno', 'Toquen el corazón de un recuerdo para guardarlo aquí.'],
  fotos: ['Ningún recuerdo con foto', 'Al registrar una receta pueden agregar una foto del plato.'],
  favoritos: ['Ninguno de sus platos favoritos se ha cocinado aún', 'Marquen una receta como favorita y, cuando la cocinen, aparecerá aquí.'],
};

export async function vistaRecuerdos(params, perfil) {
  const [regs, recetas, marcasPorId] = await Promise.all([registros(), todasLasRecetas(), marcas()]);   // regs: del más reciente al más antiguo
  const ver = FILTROS.some(f => f[0] === params.get('ver')) ? params.get('ver') : 'todo';
  const [a, b] = perfil.integrantes;
  const quien = { juntos: 'cocinaron juntos', a: `cocinó ${a.nombre}`, b: `cocinó ${b.nombre}` };
  const hoy = new Date(), anio = String(hoy.getFullYear());
  const pasa = g => ver === 'destacados' ? !!g.destacado : ver === 'fotos' ? !!g.fotoId : ver === 'favoritos' ? !!marcasPorId.get(g.recetaId)?.favorita : true;
  const lista = regs.filter(pasa);

  // "Un día como hoy": el recuerdo más reciente de esta misma fecha en un año anterior.
  const mesDia = claveFecha(hoy).slice(5);
  const pasado = regs.find(g => g.fecha.slice(5) === mesDia && g.fecha.slice(0, 4) < anio);

  const tarjeta = g => {
    const r = recetas.find(x => x.id === g.recetaId) || { id: g.recetaId, nombre: g.nombre, visual: 'plato', categorias: [] };
    return `<article class="rc-card" data-reg="${esc(g.id)}">
      <div class="rc-foto" data-foto="${esc(g.fotoId || '')}" data-nombre="${esc(r.nombre)}">
        <div class="rc-img">${imagen(r, null)}</div>
        <span class="rc-etq">${esc(mayus(DIA.format(aFecha(g.fecha)).replace('.', '')))} · ${esc(quien[g.quien] || quien.juntos)}</span>
        <button type="button" class="rc-dest" data-id="${esc(g.id)}" aria-pressed="${!!g.destacado}" aria-label="Destacar el recuerdo de ${esc(r.nombre)}">${icono.corazon}</button>
      </div>
      <div class="rc-cuerpo">
        <h3><a href="#/receta/${encodeURIComponent(r.id)}">${esc(r.nombre)}</a></h3>
        <div class="rc-linea">${estrellas(g.estrellas)}<span>${g.repetir ? 'La repetirían' : 'No la repetirían'}</span>${g.fotoId ? '<span>Con foto</span>' : ''}</div>
        ${g.comentario ? `<blockquote>${esc(g.comentario)}</blockquote>` : ''}
        ${g.cambiaria ? `<p class="rc-cambio">Cambiarían: ${esc(g.cambiaria)}</p>` : ''}
      </div></article>`;
  };

  let cuerpo = '';
  if (!lista.length) {
    const [t, p] = VACIOS[regs.length ? ver : 'todo'];
    cuerpo = `<div class="tarjeta vacio" style="margin-top:18px"><div class="ic">${icono.libro}</div><div><b>${esc(t)}</b><p>${esc(p)}</p></div></div>`;
  } else {
    const porMes = new Map();
    for (const g of lista) { const k = g.fecha.slice(0, 7); porMes.set(k, [...(porMes.get(k) || []), g]); }
    cuerpo = [...porMes].map(([k, gs]) => `<section class="rc-mes" data-mes="${k}"><h2>${esc(mayus(MES.format(aFecha(`${k}-15`))))}<small>${gs.length} ${gs.length === 1 ? 'plato' : 'platos'}</small></h2>${gs.map(tarjeta).join('')}</section>`).join('');
  }

  const delAnio = regs.filter(g => g.fecha.startsWith(anio));
  const promedio = delAnio.length ? (delAnio.reduce((s, g) => s + g.estrellas, 0) / delAnio.length).toFixed(1).replace('.', ',') : '—';
  const resumen = regs.length ? `<div class="rc-resumen"><div><b>${delAnio.length}</b>${delAnio.length === 1 ? 'plato' : 'platos'} en ${anio}</div><div><b>${regs.filter(g => g.destacado).length}</b>destacados</div><div><b>${promedio}${delAnio.length ? ' ★' : ''}</b>promedio ${anio}</div></div>` : '';

  const html = `
    <a class="volver" href="#/cocina">${icono.flecha}<span>Nuestra cocina</span></a>
    <div class="fecha">Nuestro libro</div><h1>Recuerdos</h1>
    <p class="sub">Todo lo que han cocinado juntos.</p>
    <div class="chips envolver" role="tablist" aria-label="Filtrar recuerdos">
      ${FILTROS.map(([k, n]) => `<a class="chip" role="tab" href="#/recuerdos${k === 'todo' ? '' : `?ver=${k}`}" aria-selected="${k === ver}" aria-pressed="${k === ver}">${n}</a>`).join('')}
    </div>
    ${pasado && ver === 'todo' ? `<a class="rc-hoy" href="#/receta/${encodeURIComponent(pasado.recetaId)}"><small>Un día como hoy · ${esc(pasado.fecha.slice(0, 4))}</small><b>${esc(pasado.nombre)}</b>
      <span>${esc(pasado.comentario ? `“${pasado.comentario}”` : `${'★'.repeat(pasado.estrellas)} ${pasado.repetir ? 'Dijeron que la repetirían.' : 'No la repetirían.'}`)}</span></a>` : ''}
    ${cuerpo}${resumen}`;

  const montar = raiz => {
    // Las fotos se cargan cuando el recuerdo está por aparecer en pantalla.
    const obs = new IntersectionObserver(async entradas => {
      for (const e of entradas) {
        if (!e.isIntersecting) continue;
        obs.unobserve(e.target);
        const url = await urlFoto(e.target.dataset.foto);
        if (url) e.target.querySelector('.rc-img').innerHTML = `<img class="portada foto" src="${url}" alt="Foto de ${esc(e.target.dataset.nombre)}" loading="lazy">`;
      }
    }, { rootMargin: '300px' });
    raiz.querySelectorAll('.rc-foto[data-foto]:not([data-foto=""])').forEach(el => obs.observe(el));
    window.addEventListener('hashchange', () => obs.disconnect(), { once: true });

    raiz.addEventListener('click', async e => {
      const boton = e.target.closest('.rc-dest');
      if (!boton) return;
      const g = regs.find(x => x.id === boton.dataset.id);
      if (!g) return;
      boton.disabled = true;
      try {
        g.destacado = !g.destacado;
        await guardar('registros', g);   // se sincroniza con la pareja como cualquier otro cambio
        boton.setAttribute('aria-pressed', String(g.destacado));
        const total = raiz.querySelector('.rc-resumen div:nth-child(2) b');
        if (total) total.textContent = regs.filter(x => x.destacado).length;   // el resumen se actualiza al instante
        aviso(g.destacado ? 'Recuerdo destacado.' : 'Ya no está destacado.');
        if (ver === 'destacados' && !g.destacado) {
          const mes = boton.closest('.rc-mes');
          boton.closest('.rc-card').remove();
          const quedan = mes.querySelectorAll('.rc-card').length;
          if (!quedan) mes.remove(); else mes.querySelector('small').textContent = `${quedan} ${quedan === 1 ? 'plato' : 'platos'}`;
        }
      } catch (err) { g.destacado = !g.destacado; aviso(`No se pudo guardar: ${err.message}`); }
      boton.disabled = false;
    });
  };
  return { html, montar, titulo: 'Recuerdos' };
}

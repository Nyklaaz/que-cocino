import { RECETAS_BASE, CATEGORIAS } from './recetas-base.js';
import { todasLasRecetas, registros, mapaFotos, urlsPara } from './datos.js';
import { tarjetaReceta } from './tarjeta.js';
import { icono } from './iconos.js';
import { todos } from './db.js';
import { esc, normalizar } from './util.js';

// Filtros vigentes mientras la app está abierta.
const filtro = { texto: '', categoria: '', tipo: '', tiempo: '', dificultad: '', presupuesto: '', cocina: '', dieta: '', ocasion: '', tengo: '' };

const ANTOJO = {
  rapido: { titulo: 'Algo rápido', prueba: r => r.antojos.includes('rapido') || r.prep + r.coccion <= 30 },
  saludable: { titulo: 'Algo saludable', prueba: r => r.antojos.includes('saludable') },
  especial: { titulo: 'Algo especial', prueba: r => r.antojos.includes('especial') },
  economico: { titulo: 'Algo económico', prueba: r => r.presupuesto === 'Bajo' },
  diferente: { titulo: 'Algo diferente', prueba: r => r.antojos.includes('diferente') },
  dulce: { titulo: 'Algo dulce', prueba: r => r.antojos.includes('dulce') },
  compartir: { titulo: 'Algo para compartir', prueba: r => r.antojos.includes('compartir') },
  despensa: { titulo: 'Con lo que tenemos', prueba: () => true },
};

const opciones = campo => [...new Set(RECETAS_BASE.flatMap(r => [].concat(r[campo])))].filter(Boolean).sort((a, b) => a.localeCompare(b, 'es'));

const SELECTS = [
  ['tipo', 'Tipo de comida', opciones('tipo')],
  ['tiempo', 'Tiempo total', [['20', 'Hasta 20 min'], ['40', 'Hasta 40 min'], ['60', 'Hasta 1 hora']]],
  ['dificultad', 'Dificultad', ['Fácil', 'Media', 'Difícil']],
  ['presupuesto', 'Presupuesto', ['Bajo', 'Medio', 'Alto']],
  ['cocina', 'Tipo de cocina', opciones('cocina')],
  ['dieta', 'Preferencia', opciones('dieta')],
  ['ocasion', 'Ocasión', opciones('ocasion')],
];

function coincidencias(r, tengo) {
  const principales = r.ingredientes.filter(x => x.p);
  const n = principales.filter(x => tengo.some(t => normalizar(x.n).includes(t))).length;
  return { n, total: principales.length };
}

function filtrar(recetas, antojo) {
  const texto = normalizar(filtro.texto);
  const tengo = normalizar(filtro.tengo).split(/[,;]+/).map(s => s.trim()).filter(s => s.length > 2);
  let lista = recetas.map(r => ({ r, m: tengo.length ? coincidencias(r, tengo) : null }))
    .filter(({ r, m }) =>
      (!antojo || antojo.prueba({ antojos: [], ...r })) &&
      (!texto || normalizar(`${r.nombre} ${r.descripcion} ${r.ingredientes.map(x => x.n).join(' ')}`).includes(texto)) &&
      (!filtro.categoria || r.categorias.includes(filtro.categoria)) &&
      (!filtro.tipo || r.tipo === filtro.tipo) &&
      (!filtro.tiempo || r.prep + r.coccion <= +filtro.tiempo) &&
      (!filtro.dificultad || r.dificultad === filtro.dificultad) &&
      (!filtro.presupuesto || r.presupuesto === filtro.presupuesto) &&
      (!filtro.cocina || r.cocina === filtro.cocina) &&
      (!filtro.dieta || (r.dieta || []).includes(filtro.dieta)) &&
      (!filtro.ocasion || r.ocasion === filtro.ocasion) &&
      (!m || m.n > 0));
  if (tengo.length) lista.sort((a, b) => b.m.n / b.m.total - a.m.n / a.m.total);
  return lista;
}

let fotos = new Map();
const tarjeta = ({ r, m }) => tarjetaReceta(r, { url: fotos.get(r.id),
  extra: m ? `<p class="coincide">Tienen ${m.n} de sus ${m.total} ingredientes principales</p>` : '' });

const activos = () => SELECTS.filter(([k]) => filtro[k]).length + (filtro.tengo ? 1 : 0);

export async function vistaDescubrir(params) {
  const clave = params.get('antojo');
  if (clave === 'sorpresa') {
    const todas = await todasLasRecetas();
    const r = todas[Math.floor(Math.random() * todas.length)];
    location.replace(`#/receta/${encodeURIComponent(r.id)}`);
    return '';
  }
  const antojo = ANTOJO[clave];
  const recetas = await todasLasRecetas();
  const despensa = clave === 'despensa' ? await todos('despensa') : [];
  if (clave === 'despensa' && !filtro.tengo && despensa.length) filtro.tengo = despensa.map(d => d.nombre).join(', ');
  fotos = await urlsPara(recetas.map(r => r.id), mapaFotos(recetas, await registros()));
  const html = `
    <div class="fecha">Descubrir</div>
    <h1>${antojo ? esc(antojo.titulo) : 'Recetas para hoy'}</h1>
    ${antojo ? `<a class="quitar" href="#/descubrir">Ver todas las recetas</a>` : ''}
    <label class="buscador">${icono.descubrir}<span class="visualmente-oculto">Buscar recetas</span>
      <input id="q" type="search" placeholder="Buscar por plato o ingrediente" value="${esc(filtro.texto)}" autocomplete="off"></label>
    <div class="chips" role="group" aria-label="Categorías">
      <button class="chip" data-cat="" aria-pressed="${!filtro.categoria}">Todas</button>
      ${CATEGORIAS.map(c => `<button class="chip" data-cat="${esc(c)}" aria-pressed="${filtro.categoria === c}">${esc(c)}</button>`).join('')}
    </div>
    <details class="filtros"${clave === 'despensa' || activos() ? ' open' : ''}>
      <summary>Filtros <span id="n-filtros">${activos() ? `(${activos()})` : ''}</span></summary>
      <label class="campo"><span>Ingredientes que tenemos</span>
        <input id="tengo" placeholder="Ej.: pollo, papas, limón" value="${esc(filtro.tengo)}" autocomplete="off"></label>
      ${clave === 'despensa' ? `<p class="ayuda">${despensa.length ? 'Cargamos lo que tienen en la despensa. Pueden editarlo.' : 'La despensa está vacía: escriban lo que tienen separado por comas o <a href="#/compras?ver=despensa">anótenlo en la despensa</a>.'}</p>` : ''}
      <div class="grilla-filtros">
        ${SELECTS.map(([k, n, ops]) => `<label class="campo"><span>${n}</span><select data-f="${k}"><option value="">Cualquiera</option>
          ${ops.map(o => { const [v, t] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(v)}"${filtro[k] === v ? ' selected' : ''}>${esc(t)}</option>`; }).join('')}</select></label>`).join('')}
      </div>
      <button class="b b-claro" id="limpiar" type="button">Limpiar filtros</button>
    </details>
    <p class="conteo" id="conteo" aria-live="polite"></p>
    <div class="recetas" id="lista"></div>`;

  const montar = raiz => {
    const lista = raiz.querySelector('#lista'), conteo = raiz.querySelector('#conteo');
    const pintar = () => {
      const res = filtrar(recetas, antojo);
      conteo.textContent = `${res.length} ${res.length === 1 ? 'receta' : 'recetas'}`;
      lista.innerHTML = res.length ? res.map(tarjeta).join('')
        : `<div class="tarjeta vacio"><div class="ic">${icono.descubrir}</div><div><b>No encontramos recetas</b><p>Prueben con menos filtros u otra búsqueda.</p></div></div>`;
      raiz.querySelector('#n-filtros').textContent = activos() ? `(${activos()})` : '';
    };
    raiz.querySelector('#q').addEventListener('input', e => { filtro.texto = e.target.value; pintar(); });
    raiz.querySelector('#tengo').addEventListener('input', e => { filtro.tengo = e.target.value; pintar(); });
    raiz.querySelectorAll('select[data-f]').forEach(s => s.addEventListener('change', () => { filtro[s.dataset.f] = s.value; pintar(); }));
    raiz.querySelectorAll('.chip').forEach(b => b.addEventListener('click', () => {
      filtro.categoria = b.dataset.cat;
      raiz.querySelectorAll('.chip').forEach(x => x.setAttribute('aria-pressed', x === b));
      pintar();
    }));
    raiz.querySelector('#limpiar').addEventListener('click', () => {
      Object.keys(filtro).forEach(k => { if (k !== 'texto' && k !== 'categoria') filtro[k] = ''; });
      raiz.querySelectorAll('select[data-f]').forEach(s => { s.value = ''; });
      raiz.querySelector('#tengo').value = '';
      pintar();
    });
    if (clave === 'despensa') raiz.querySelector('#tengo').focus();
    pintar();
  };
  return { html, montar };
}

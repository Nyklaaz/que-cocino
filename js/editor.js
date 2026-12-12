// Crear, editar o duplicar una receta propia.
import { CATEGORIAS } from './recetas-base.js';
import { obtenerReceta, esPropia, guardarFoto, nuevoId, urlFoto } from './datos.js';
import { guardar, borrar } from './db.js';
import { icono } from './iconos.js';
import { esc, aviso } from './util.js';

const UNIDADES = { kg: 'kg', g: 'g', gr: 'g', gramos: 'g', ml: 'ml', l: 'l', litro: 'l', litros: 'l', cda: 'cda', cdas: 'cda', cucharada: 'cda', cucharadas: 'cda',
  cdta: 'cdta', cdtas: 'cdta', cucharadita: 'cdta', cucharaditas: 'cdta', taza: 'taza', tazas: 'taza', unidad: 'unidad', unidades: 'unidad',
  diente: 'diente', dientes: 'diente', pizca: 'pizca', pizcas: 'pizca', rama: 'rama', ramas: 'rama', hoja: 'hoja', hojas: 'hoja' };
const TONOS = ['#C98770', '#E3B66F', '#A8B5A0', '#D9A26A', '#E8C9C6', '#D9786A'];

const numero = s => {
  if (!s) return null;
  if (s.includes('/')) { const [x, y] = s.split('/').map(Number); return y ? x / y : null; }
  return Number(s.replace(',', '.'));
};

// "200 g de harina" → { n: 'Harina', c: 200, u: 'g' }
export function leerIngrediente(linea) {
  const m = linea.trim().match(/^(\d+(?:[.,]\d+)?|\d+\/\d+)?\s*([a-záéíóúñ]+)?\.?\s+(?:de\s+)?(.+)$/i);
  if (!m) { const n = linea.trim(); return { n: n[0].toUpperCase() + n.slice(1), c: null, u: '' }; }
  let [, c, u, n] = m;
  if (u && !UNIDADES[u.toLowerCase()]) { n = `${u} ${n}`; u = ''; }
  const nombre = n.trim();
  return { n: nombre[0].toUpperCase() + nombre.slice(1), c: numero(c), u: u ? UNIDADES[u.toLowerCase()] : (c ? 'unidad' : '') };
}
const escribirIngrediente = x => [x.c != null ? String(+x.c.toFixed(2)).replace('.', ',') : '', x.u && x.u !== 'unidad' ? x.u : '', x.n].filter(Boolean).join(' ');

// "Hornear 20 min" → { t, min: 20 }
const leerPaso = t => { const m = t.match(/(\d+)\s*min/i); return { t: t.trim(), ...(m ? { min: +m[1] } : {}) }; };
const lineas = s => String(s || '').split('\n').map(x => x.trim()).filter(Boolean);

const sel = (nombre, ops, valor) => `<select name="${nombre}">${ops.map(o => `<option${o === valor ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select>`;

export async function vistaEditor(id, params) {
  const desde = params.get('desde');
  const original = id !== 'nueva' ? await obtenerReceta(id) : desde ? await obtenerReceta(desde) : null;
  if (id !== 'nueva' && !esPropia(original)) return '<p class="tarjeta">Solo se pueden editar las recetas creadas por ustedes. Usen "Hacer nuestra versión" para copiarla.</p>';
  const editando = id !== 'nueva';
  const r = original || { nombre: '', descripcion: '', categorias: [], tipo: 'Almuerzo', cocina: 'Casera', dificultad: 'Fácil', presupuesto: 'Medio', ocasion: 'Día a día', dieta: [], prep: 15, coccion: 20, porciones: 2, ingredientes: [], pasos: [], consejos: [], sustituciones: [], utensilios: [] };
  const fotoActual = editando ? await urlFoto(r.fotoId) : null;

  const html = `
    <a class="volver" href="${original ? `#/receta/${encodeURIComponent(original.id)}` : '#/recetario'}">${icono.flecha}<span>Volver</span></a>
    <div class="fecha">${editando ? 'Editar receta' : desde ? 'Nuestra versión' : 'Nueva receta'}</div>
    <h1>${editando ? esc(r.nombre) : desde ? `${esc(r.nombre)}, a nuestra manera` : 'Una receta nuestra'}</h1>
    <form id="f-ed" class="formulario" novalidate>
      <label class="campo"><span>Nombre *</span><input name="nombre" maxlength="80" required value="${esc(desde && !editando ? `${r.nombre} (nuestra versión)` : r.nombre)}"></label>
      <label class="campo"><span>Descripción</span><textarea name="descripcion" rows="2" maxlength="300">${esc(r.descripcion)}</textarea></label>
      <fieldset class="campo"><legend>Categorías</legend><div class="chips envolver">
        ${CATEGORIAS.map(c => `<label class="chip-check"><input type="checkbox" name="categorias" value="${esc(c)}"${r.categorias.includes(c) ? ' checked' : ''}><span>${esc(c)}</span></label>`).join('')}</div></fieldset>
      <div class="grilla-filtros">
        <label class="campo"><span>Tipo de comida</span>${sel('tipo', ['Desayuno', 'Almuerzo', 'Once', 'Cena', 'Postre'], r.tipo)}</label>
        <label class="campo"><span>Dificultad</span>${sel('dificultad', ['Fácil', 'Media', 'Difícil'], r.dificultad)}</label>
        <label class="campo"><span>Preparación (min)</span><input type="number" name="prep" min="0" max="600" value="${r.prep}"></label>
        <label class="campo"><span>Cocción (min)</span><input type="number" name="coccion" min="0" max="900" value="${r.coccion}"></label>
        <label class="campo"><span>Porciones</span><input type="number" name="porciones" min="1" max="20" value="${r.porciones}"></label>
        <label class="campo"><span>Presupuesto</span>${sel('presupuesto', ['Bajo', 'Medio', 'Alto'], r.presupuesto)}</label>
        <label class="campo"><span>Tipo de cocina</span><input name="cocina" maxlength="30" value="${esc(r.cocina)}"></label>
        <label class="campo"><span>Ocasión</span>${sel('ocasion', ['Día a día', 'Para compartir', 'Ocasión especial'], r.ocasion)}</label>
      </div>
      <label class="chip-check solo"><input type="checkbox" name="vegetariana"${(r.dieta || []).includes('Vegetariana') ? ' checked' : ''}><span>Vegetariana</span></label>
      <label class="campo"><span>Ingredientes * <small>(uno por línea, ej.: "200 g harina", "2 huevos", "sal")</small></span>
        <textarea name="ingredientes" rows="7">${esc(r.ingredientes.map(escribirIngrediente).join('\n'))}</textarea></label>
      <label class="campo"><span>Preparación * <small>(un paso por línea; si escriben "10 min", el paso tendrá temporizador)</small></span>
        <textarea name="pasos" rows="7">${esc(r.pasos.map(p => p.t).join('\n'))}</textarea></label>
      <label class="campo"><span>Consejos <small>(uno por línea)</small></span><textarea name="consejos" rows="2">${esc((r.consejos || []).join('\n'))}</textarea></label>
      <label class="campo"><span>Sustituciones <small>(una por línea)</small></span><textarea name="sustituciones" rows="2">${esc((r.sustituciones || []).join('\n'))}</textarea></label>
      <label class="campo"><span>Utensilios <small>(separados por coma)</small></span><input name="utensilios" value="${esc((r.utensilios || []).join(', '))}"></label>
      <label class="campo"><span>Foto ${fotoActual ? '(ya tiene una; elijan otra para cambiarla)' : '(opcional)'}</span><input type="file" name="foto" accept="image/*"></label>
      ${fotoActual ? `<img class="miniatura" src="${fotoActual}" alt="Foto actual">` : ''}
      <p class="error" id="error" role="alert"></p>
      <button class="b b-osc ancho" type="submit">${editando ? 'Guardar cambios' : 'Guardar receta'}</button>
    </form>`;

  const montar = raiz => {
    const f = raiz.querySelector('#f-ed');
    f.addEventListener('submit', async e => {
      e.preventDefault();
      const err = raiz.querySelector('#error');
      const d = new FormData(f);
      const nombre = d.get('nombre').trim();
      const ingredientes = lineas(d.get('ingredientes')).map(leerIngrediente);
      const pasos = lineas(d.get('pasos')).map(leerPaso);
      const ent = (k, min, max) => Math.min(max, Math.max(min, Math.round(+d.get(k) || 0)));
      if (!nombre) { err.textContent = 'Escriban el nombre de la receta.'; return; }
      if (!ingredientes.length || !pasos.length) { err.textContent = 'Agreguen al menos un ingrediente y un paso.'; return; }
      ingredientes.forEach((x, n) => { x.p = n < 4; });
      const boton = f.querySelector('button[type=submit]');
      boton.disabled = true;
      try {
        const archivo = d.get('foto');
        let fotoId = editando ? r.fotoId || null : null;
        if (archivo && archivo.size) { const nueva = await guardarFoto(archivo); if (fotoId) await borrar('fotos', fotoId); fotoId = nueva; }
        const receta = {
          id: editando ? r.id : nuevoId('p'), origen: 'propia', visual: r.visual || 'plato', tono: r.tono || TONOS[Math.floor(Math.random() * TONOS.length)],
          nombre, descripcion: d.get('descripcion').trim(), categorias: d.getAll('categorias'), tipo: d.get('tipo'), cocina: d.get('cocina').trim() || 'Casera',
          antojos: original?.antojos || [], ocasion: d.get('ocasion'), presupuesto: d.get('presupuesto'), dieta: d.get('vegetariana') ? ['Vegetariana'] : [],
          prep: ent('prep', 0, 600), coccion: ent('coccion', 0, 900), dificultad: d.get('dificultad'), porciones: ent('porciones', 1, 20),
          ingredientes, pasos, consejos: lineas(d.get('consejos')), sustituciones: lineas(d.get('sustituciones')),
          utensilios: d.get('utensilios').split(',').map(x => x.trim()).filter(Boolean), fotoId,
          creado: editando ? r.creado : new Date().toISOString(), actualizado: new Date().toISOString(),
        };
        await guardar('recetas', receta);
        aviso(editando ? 'Cambios guardados.' : 'Receta guardada en su recetario.');
        location.hash = `#/receta/${encodeURIComponent(receta.id)}`;
      } catch (ex) {
        err.textContent = `No se pudo guardar: ${ex.message}`;
        boton.disabled = false;
      }
    });
  };
  return { html, montar, titulo: editando ? 'Editar receta' : 'Nueva receta' };
}

// Planificar una receta para un día y una comida, o editar un plan existente.
import { todasLasRecetas, obtenerReceta, nuevoId, esPropia } from './datos.js';
import { obtener, guardar } from './db.js';
import { icono } from './iconos.js';
import { esc, aviso, claveFecha } from './util.js';

export const COMIDAS = ['Desayuno', 'Almuerzo', 'Cena', 'Postre'];

export async function vistaPlanificar(id, params) {
  const plan = params.get('plan') ? await obtener('plan', params.get('plan')) : null;
  const recetaId = plan?.recetaId || (id !== 'nueva' ? id : '');
  const receta = recetaId ? await obtenerReceta(recetaId) : null;
  const recetas = receta ? [] : (await todasLasRecetas()).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  const fecha = plan?.fecha || params.get('fecha') || claveFecha(new Date());
  const comida = plan?.comida || params.get('comida') || (receta?.tipo && COMIDAS.includes(receta.tipo) ? receta.tipo : 'Almuerzo');
  const volver = `#/calendario?vista=semana&fecha=${fecha}`;

  const html = `
    <a class="volver" href="${receta && !plan ? `#/receta/${encodeURIComponent(receta.id)}` : volver}">${icono.flecha}<span>Volver</span></a>
    <div class="fecha">${plan ? 'Editar plan' : 'Planificar'}</div>
    <h1>${receta ? esc(receta.nombre) : '¿Qué quieren cocinar?'}</h1>
    <form id="f-plan" class="formulario" novalidate>
      ${receta ? `<input type="hidden" name="receta" value="${esc(receta.id)}">` : `<label class="campo"><span>Receta *</span><select name="receta" required>
        <option value="">Elijan una receta</option>
        <optgroup label="Nuestras">${recetas.filter(esPropia).map(r => `<option value="${esc(r.id)}">${esc(r.nombre)}</option>`).join('')}</optgroup>
        <optgroup label="Recetas de la app">${recetas.filter(r => !esPropia(r)).map(r => `<option value="${esc(r.id)}">${esc(r.nombre)}</option>`).join('')}</optgroup>
      </select></label>`}
      <label class="campo"><span>Día *</span><input type="date" name="fecha" value="${fecha}" required></label>
      <fieldset class="campo"><legend>Comida</legend><div class="segmentos">
        ${COMIDAS.map(c => `<label class="seg"><input type="radio" name="comida" value="${c}"${c === comida ? ' checked' : ''}><span>${c}</span></label>`).join('')}</div></fieldset>
      <label class="campo"><span>Comentario</span><textarea name="comentario" rows="2" maxlength="300" placeholder="Ej.: comprar el pescado el viernes">${esc(plan?.comentario || '')}</textarea></label>
      <p class="error" id="error" role="alert"></p>
      <button class="b b-osc ancho" type="submit">${plan ? 'Guardar cambios' : 'Agregar al calendario'}</button>
    </form>`;

  const montar = raiz => {
    const f = raiz.querySelector('#f-plan');
    f.addEventListener('submit', async e => {
      e.preventDefault();
      const d = new FormData(f);
      const err = raiz.querySelector('#error');
      if (!d.get('receta')) { err.textContent = 'Elijan una receta.'; return; }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(d.get('fecha') || '')) { err.textContent = 'Elijan un día válido.'; return; }
      const r = await obtenerReceta(d.get('receta'));
      await guardar('plan', {
        id: plan?.id || nuevoId('pl'), recetaId: r.id, nombre: r.nombre, fecha: d.get('fecha'), comida: d.get('comida') || 'Almuerzo',
        comentario: d.get('comentario').trim(), creado: plan?.creado || new Date().toISOString(),
      });
      aviso(plan ? 'Plan actualizado.' : 'Agregada al calendario.');
      location.hash = `#/calendario?vista=semana&fecha=${d.get('fecha')}`;
    });
  };
  return { html, montar, titulo: 'Planificar' };
}

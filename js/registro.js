// Registrar que cocinaron una receta: fecha, calificación, opinión y foto.
import { obtenerReceta, guardarFoto, nuevoId } from './datos.js';
import { guardar, borrar } from './db.js';
import { icono } from './iconos.js';
import { esc, aviso } from './util.js';

const hoy = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

const opcion = (nombre, valor, texto, marcado = false) =>
  `<label class="seg"><input type="radio" name="${nombre}" value="${valor}"${marcado ? ' checked' : ''}><span>${esc(texto)}</span></label>`;

export async function vistaRegistro(id, perfil, params = new URLSearchParams()) {
  const r = await obtenerReceta(id);
  if (!r) return '<p class="tarjeta">No encontramos esta receta.</p>';
  const [a, b] = perfil.integrantes;
  const fechaIni = /^\d{4}-\d{2}-\d{2}$/.test(params.get('fecha') || '') && params.get('fecha') <= hoy() ? params.get('fecha') : hoy();
  const planId = params.get('plan');
  const html = `
    <a class="volver" href="#/receta/${encodeURIComponent(r.id)}">${icono.flecha}<span>${esc(r.nombre)}</span></a>
    <div class="fecha">Memoria gastronómica</div>
    <h1>¿Cómo les quedó?</h1>
    <form id="f-reg" class="formulario" novalidate>
      <label class="campo"><span>¿Cuándo la cocinaron?</span><input type="date" name="fecha" value="${fechaIni}" max="${hoy()}" required></label>
      <fieldset class="campo"><legend>Calificación</legend>
        <div class="estrellas-input">${[5, 4, 3, 2, 1].map(n => `<input type="radio" id="e${n}" name="estrellas" value="${n}"><label for="e${n}" title="${n} de 5">★</label>`).join('')}</div>
      </fieldset>
      <fieldset class="campo"><legend>¿Les gustó?</legend><div class="segmentos">${opcion('gusto', 'si', 'Nos gustó')}${opcion('gusto', 'no', 'No tanto')}</div></fieldset>
      <fieldset class="campo"><legend>¿La prepararían de nuevo?</legend><div class="segmentos">${opcion('repetir', 'si', 'Sí')}${opcion('repetir', 'no', 'No')}</div></fieldset>
      <fieldset class="campo"><legend>¿Quién cocinó?</legend><div class="segmentos">${opcion('quien', 'juntos', 'Juntos', true)}${opcion('quien', 'a', a.nombre)}${opcion('quien', 'b', b.nombre)}</div></fieldset>
      <label class="campo"><span>¿Qué cambiarían?</span><textarea name="cambiaria" rows="2" maxlength="500" placeholder="Ej.: menos sal, más tiempo en el horno"></textarea></label>
      <label class="campo"><span>Comentarios</span><textarea name="comentario" rows="3" maxlength="1000"></textarea></label>
      <label class="campo"><span>Foto del resultado (opcional)</span><input type="file" name="foto" accept="image/*"></label>
      <p class="error" id="error" role="alert"></p>
      <button class="b b-osc ancho" type="submit">Guardar en nuestra memoria</button>
    </form>`;

  const montar = raiz => {
    const f = raiz.querySelector('#f-reg');
    f.addEventListener('submit', async e => {
      e.preventDefault();
      const err = raiz.querySelector('#error');
      const d = new FormData(f);
      if (!d.get('fecha') || d.get('fecha') > hoy()) { err.textContent = 'Revisen la fecha: no puede ser futura.'; return; }
      if (!d.get('estrellas')) { err.textContent = 'Elijan una calificación de 1 a 5 estrellas.'; return; }
      if (!d.get('gusto') || !d.get('repetir')) { err.textContent = 'Respondan si les gustó y si la repetirían.'; return; }
      const boton = f.querySelector('button[type=submit]');
      boton.disabled = true;
      try {
        const archivo = d.get('foto');
        const fotoId = archivo && archivo.size ? await guardarFoto(archivo) : null;
        await guardar('registros', {
          id: nuevoId('g'), recetaId: r.id, nombre: r.nombre, fecha: d.get('fecha'), estrellas: +d.get('estrellas'),
          gusto: d.get('gusto') === 'si', repetir: d.get('repetir') === 'si', quien: d.get('quien'),
          cambiaria: d.get('cambiaria').trim(), comentario: d.get('comentario').trim(), fotoId, creado: new Date().toISOString(),
        });
        if (planId) await borrar('plan', planId);
        aviso('Guardado en su memoria gastronómica.');
        location.hash = `#/cocina?celebrar=${encodeURIComponent(r.id)}`;
      } catch (ex) {
        err.textContent = `No se pudo guardar: ${ex.message}`;
        boton.disabled = false;
      }
    });
  };
  return { html, montar, titulo: 'Registrar' };
}

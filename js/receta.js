import { buscarReceta } from './recetas-base.js';
import { portada } from './portadas.js';
import { icono } from './iconos.js';
import { obtener, guardar } from './db.js';
import { esc, aviso } from './util.js';

const PLURAL = { unidad: 'unidades', diente: 'dientes', hoja: 'hojas', rama: 'ramas', trozo: 'trozos', rebanada: 'rebanadas', 'porción': 'porciones', taza: 'tazas', pizca: 'pizcas' };
const FRAC = { 0.25: '¼', 0.5: '½', 0.75: '¾' };

function cantidad(c, u, factor) {
  if (c == null) return 'a gusto';
  let q = c * factor;
  if (u === 'g' || u === 'ml') q = q >= 50 ? Math.round(q / 5) * 5 : Math.round(q);
  else if (u === 'kg') q = Math.round(q * 100) / 100;
  else q = Math.max(0.25, Math.round(q * 4) / 4);
  const entero = Math.floor(q), resto = +(q - entero).toFixed(2);
  const num = u === 'g' || u === 'ml' || u === 'kg' ? String(q).replace('.', ',') : `${entero || ''}${FRAC[resto] || (resto ? String(resto).slice(1).replace('.', ',') : '')}` || '0';
  if (!u || u === 'unidad') return num;
  return `${num} ${q > 1 && PLURAL[u] ? PLURAL[u] : u}`;
}

// ---- Temporizador: uno a la vez, sigue visible aunque cambien de pantalla ----
let reloj;
function sonar() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [0, 0.35, 0.7].forEach(t => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = 880; g.gain.setValueAtTime(0.25, ctx.currentTime + t); g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + 0.3);
      o.connect(g).connect(ctx.destination); o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + 0.3);
    });
  } catch { /* sin audio disponible */ }
  navigator.vibrate?.([300, 150, 300, 150, 300]);
}
export function iniciarTemporizador(min, etiqueta) {
  clearInterval(reloj?.id);
  let el = document.getElementById('temporizador');
  if (!el) { el = Object.assign(document.createElement('div'), { id: 'temporizador', className: 'temporizador' }); el.setAttribute('role', 'timer'); document.body.append(el); }
  const fin = Date.now() + min * 60000;
  el.innerHTML = `<span class="t-etq">${esc(etiqueta)}</span><b id="t-resta"></b><button type="button" id="t-cerrar" aria-label="Cancelar temporizador">✕</button>`;
  el.hidden = false;
  el.querySelector('#t-cerrar').onclick = () => { clearInterval(reloj.id); el.hidden = true; };
  const tic = () => {
    const s = Math.max(0, Math.round((fin - Date.now()) / 1000));
    el.querySelector('#t-resta').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    if (s === 0) { clearInterval(reloj.id); el.classList.add('listo'); el.querySelector('.t-etq').textContent = `¡Listo! ${etiqueta}`; sonar(); setTimeout(() => el.classList.remove('listo'), 4000); }
  };
  el.classList.remove('listo');
  reloj = { id: setInterval(tic, 1000) };
  tic();
}

export async function vistaReceta(id) {
  const r = buscarReceta(id);
  if (!r) return `<div class="tarjeta vacio"><div class="ic">${icono.descubrir}</div><div><b>No encontramos esta receta</b><p><a href="#/descubrir">Volver a Descubrir</a></p></div></div>`;
  const favs = (await obtener('ajustes', 'favoritas'))?.ids || [];
  let esFav = favs.includes(r.id);
  let porciones = r.porciones;

  const listaIngredientes = () => r.ingredientes.map((x, n) => `<li><label class="check"><input type="checkbox" data-ing="${n}">
      <span class="nombre">${esc(x.n)}</span><span class="cant">${esc(cantidad(x.c, x.u, porciones / r.porciones))}</span></label></li>`).join('');

  const html = `
    <a class="volver" href="#/descubrir">${icono.flecha}<span>Recetas</span></a>
    <div class="ficha-portada">${portada(r, 'grande')}</div>
    <span class="receta-cat">${esc(r.categorias.join(' · '))}</span>
    <h1 class="ficha-titulo">${esc(r.nombre)}</h1>
    <p class="sub">${esc(r.descripcion)}</p>
    <dl class="datos">
      <div><dt>Preparación</dt><dd>${r.prep} min</dd></div>
      <div><dt>Cocción</dt><dd>${r.coccion ? `${r.coccion} min` : 'Sin cocción'}</dd></div>
      <div><dt>Dificultad</dt><dd>${esc(r.dificultad)}</dd></div>
      <div><dt>Cocina</dt><dd>${esc(r.cocina)}</dd></div>
    </dl>
    <div class="acciones">
      <button class="accion" id="fav" aria-pressed="${esFav}">${icono.corazon}<span>${esFav ? 'Favorita' : 'Guardar'}</span></button>
      <button class="accion" data-etapa="5">${icono.calendario}<span>Calendario</span></button>
      <button class="accion" data-etapa="6">${icono.compras}<span>Compras</span></button>
      <button class="accion" data-etapa="4">${icono.olla}<span>La cocinamos</span></button>
    </div>

    <section aria-labelledby="t-ing">
      <div class="sec"><h2 id="t-ing">Ingredientes</h2>
        <div class="porciones" role="group" aria-label="Porciones">
          <button type="button" id="menos" aria-label="Menos porciones">−</button><output id="porc" aria-live="polite">${porciones} porc.</output><button type="button" id="mas" aria-label="Más porciones">+</button>
        </div></div>
      <ul class="lista-ing tarjeta" id="ing">${listaIngredientes()}</ul>
    </section>

    <section aria-labelledby="t-ut"><div class="sec"><h2 id="t-ut">Utensilios</h2></div>
      <p class="tarjeta texto">${esc(r.utensilios.join(' · '))}</p></section>

    <section aria-labelledby="t-pasos"><div class="sec"><h2 id="t-pasos">Preparación</h2></div>
      <ol class="pasos">${r.pasos.map((p, n) => `<li class="paso tarjeta"><label class="check"><input type="checkbox" data-paso="${n}"><span class="num">${n + 1}</span><span>${esc(p.t)}</span></label>
        ${p.min ? `<button type="button" class="b b-claro t-btn" data-min="${p.min}" data-n="${n + 1}">${icono.rapido}Temporizador ${p.min} min</button>` : ''}</li>`).join('')}</ol>
    </section>

    ${r.consejos?.length ? `<section aria-labelledby="t-con"><div class="sec"><h2 id="t-con">Consejos</h2></div><ul class="tarjeta notas">${r.consejos.map(c => `<li>${esc(c)}</li>`).join('')}</ul></section>` : ''}
    ${r.sustituciones?.length ? `<section aria-labelledby="t-sus"><div class="sec"><h2 id="t-sus">Sustituciones</h2></div><ul class="tarjeta notas">${r.sustituciones.map(c => `<li>${esc(c)}</li>`).join('')}</ul></section>` : ''}
    <section aria-labelledby="t-nut"><div class="sec"><h2 id="t-nut">Información nutricional</h2></div>
      <p class="tarjeta texto apagado">No tenemos información nutricional confiable para esta receta, así que no la mostramos.</p></section>`;

  const montar = raiz => {
    const ing = raiz.querySelector('#ing'), out = raiz.querySelector('#porc');
    const cambiar = d => {
      porciones = Math.min(20, Math.max(1, porciones + d));
      const marcados = [...ing.querySelectorAll('input:checked')].map(x => x.dataset.ing);
      ing.innerHTML = listaIngredientes();
      marcados.forEach(n => { ing.querySelector(`[data-ing="${n}"]`).checked = true; });
      out.textContent = `${porciones} porc.`;
    };
    raiz.querySelector('#menos').onclick = () => cambiar(-1);
    raiz.querySelector('#mas').onclick = () => cambiar(1);
    raiz.querySelectorAll('.t-btn').forEach(b => b.onclick = () => iniciarTemporizador(+b.dataset.min, `Paso ${b.dataset.n} · ${r.nombre}`));
    raiz.querySelectorAll('[data-etapa]').forEach(b => b.onclick = () => aviso(`Esta acción llega en la etapa ${b.dataset.etapa}.`));
    const fav = raiz.querySelector('#fav');
    fav.onclick = async () => {
      const actuales = (await obtener('ajustes', 'favoritas'))?.ids || [];
      esFav = !actuales.includes(r.id);
      await guardar('ajustes', { id: 'favoritas', ids: esFav ? [...actuales, r.id] : actuales.filter(x => x !== r.id) });
      fav.setAttribute('aria-pressed', esFav);
      fav.querySelector('span').textContent = esFav ? 'Favorita' : 'Guardar';
      aviso(esFav ? 'Guardada en favoritas.' : 'Quitada de favoritas.');
    };
  };
  return { html, montar, titulo: r.nombre };
}

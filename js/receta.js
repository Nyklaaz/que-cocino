import { obtenerReceta, esPropia, marca, guardarMarca, registros, mapaFotos, urlFoto, eliminarRecetaPropia } from './datos.js';
import { imagen, estrellas } from './tarjeta.js';
import { icono } from './iconos.js';
import { agregarALista, ingredientesFaltantes } from './compras.js';
import { esc, aviso } from './util.js';
import { obtener, guardarLocal } from './db.js';

const PLURAL = { unidad: 'unidades', diente: 'dientes', hoja: 'hojas', rama: 'ramas', trozo: 'trozos', rebanada: 'rebanadas', 'porción': 'porciones', taza: 'tazas', pizca: 'pizcas' };
const FRAC = { 0.25: '¼', 0.5: '½', 0.75: '¾' };

// Equivalencias de volumen y peso (estándar: 1 taza = 240 ml, 1 cda = 15 ml, 1 cdta = 5 ml).
const METRICO = { taza: [240, 'ml'], cda: [15, 'ml'], cdta: [5, 'ml'], kg: [1000, 'g'], l: [1000, 'ml'] };
function cantidad(c, u, factor, metrico = false) {
  if (c == null) return 'a gusto';
  let q = c * factor;
  if (metrico && METRICO[u]) { q *= METRICO[u][0]; u = METRICO[u][1]; }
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

const fechaLarga = f => new Intl.DateTimeFormat('es-CL', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(`${f}T12:00`));

export async function vistaReceta(id, perfil) {
  const r = await obtenerReceta(id);
  if (r) {
    const prev = (await obtener('ajustes', 'recientes'))?.ids || [];
    await guardarLocal('ajustes', { id: 'recientes', ids: [r.id, ...prev.filter(x => x !== r.id)].slice(0, 10) });
  }
  if (!r) return `<div class="tarjeta vacio"><div class="ic">${icono.descubrir}</div><div><b>No encontramos esta receta</b><p><a href="#/descubrir">Volver a Descubrir</a></p></div></div>`;
  const m = await marca(r.id);
  m.etiquetas ||= [];
  const regs = (await registros()).filter(g => g.recetaId === r.id);
  const url = await urlFoto(mapaFotos([r], regs).get(r.id));
  const fotosHist = new Map();
  for (const g of regs.slice(0, 5)) if (g.fotoId) fotosHist.set(g.id, await urlFoto(g.fotoId));
  const [a, b] = perfil.integrantes;
  const ETIQUETAS = ['Nos encantó', 'Para repetir', 'Para ocasiones especiales', 'Fácil y rápida', `Favorita de ${a.nombre}`, `Favorita de ${b.nombre}`];
  const todasEtq = [...new Set([...ETIQUETAS, ...m.etiquetas])];
  const quien = { juntos: 'juntos', a: a.nombre, b: b.nombre };
  let porciones = r.porciones;
  let metrico = false;
  const convertibles = r.ingredientes.some(x => x.c != null && METRICO[x.u]);

  const listaIngredientes = () => r.ingredientes.map((x, n) => `<li><label class="check"><input type="checkbox" data-ing="${n}">
      <span class="nombre">${esc(x.n)}</span><span class="cant">${esc(cantidad(x.c, x.u, porciones / r.porciones, metrico))}</span></label></li>`).join('');
  const prom = regs.length ? Math.round(regs.reduce((s, g) => s + g.estrellas, 0) / regs.length * 10) / 10 : 0;
  const enlace = encodeURIComponent(r.id);

  const html = `
    <a class="volver" href="javascript:history.back()">${icono.flecha}<span>Volver</span></a>
    <div class="ficha-portada">${imagen(r, url, 'grande')}</div>
    <span class="receta-cat">${esPropia(r) ? 'Receta nuestra · ' : ''}${esc((r.categorias.length ? r.categorias : [r.tipo]).join(' · '))}</span>
    <h1 class="ficha-titulo">${esc(r.nombre)}</h1>
    ${r.descripcion ? `<p class="sub">${esc(r.descripcion)}</p>` : ''}
    <dl class="datos">
      <div><dt>Preparación</dt><dd>${r.prep} min</dd></div>
      <div><dt>Cocción</dt><dd>${r.coccion ? `${r.coccion} min` : 'Sin cocción'}</dd></div>
      <div><dt>Dificultad</dt><dd>${esc(r.dificultad)}</dd></div>
      <div><dt>Cocina</dt><dd>${esc(r.cocina)}</dd></div>
    </dl>
    <div class="acciones cinco">
      <button class="accion" id="fav" aria-pressed="${!!m.favorita}">${icono.corazon}<span>${m.favorita ? 'Favorita' : 'Guardar'}</span></button>
      <button class="accion" id="pend" aria-pressed="${!!m.pendiente}">${icono.libro}<span>Por probar</span></button>
      <a class="accion" href="#/planificar/${enlace}">${icono.calendario}<span>Planificar</span></a>
      <button class="accion" id="a-compras">${icono.compras}<span>A compras</span></button>
      <a class="accion destacada" href="#/cocinamos/${enlace}">${icono.olla}<span>La cocinamos</span></a>
    </div>

    <section aria-labelledby="t-mem"><div class="sec"><h2 id="t-mem">Nuestra memoria</h2></div>
      ${regs.length ? `<div class="tarjeta memoria">
        <p class="resumen">${estrellas(Math.round(prom))} <b>${String(prom).replace('.', ',')}</b> · cocinada ${regs.length} ${regs.length === 1 ? 'vez' : 'veces'} · última el ${esc(fechaLarga(regs[0].fecha))}</p>
        <ul class="historial">${regs.slice(0, 5).map(g => `<li>
          ${fotosHist.get(g.id) ? `<img src="${fotosHist.get(g.id)}" alt="Foto del ${esc(fechaLarga(g.fecha))}" loading="lazy">` : ''}
          <div><b>${esc(fechaLarga(g.fecha))}</b> ${estrellas(g.estrellas)}<br>
          <small>${g.gusto ? 'Les gustó' : 'No tanto'} · ${g.repetir ? 'La repetirían' : 'No la repetirían'} · cocinó ${esc(quien[g.quien] || 'juntos')}</small>
          ${g.cambiaria ? `<p><i>Cambiarían:</i> ${esc(g.cambiaria)}</p>` : ''}${g.comentario ? `<p>${esc(g.comentario)}</p>` : ''}</div></li>`).join('')}</ul></div>`
      : `<div class="tarjeta vacio"><div class="ic">${icono.olla}</div><div><b>Todavía no la cocinan</b><p>Cuando la preparen, toquen "La cocinamos" para guardar su calificación y una foto.</p></div></div>`}
    </section>

    <section aria-labelledby="t-etq"><div class="sec"><h2 id="t-etq">Etiquetas</h2></div>
      <div class="chips envolver" id="etqs">${todasEtq.map(e => `<button type="button" class="chip suave" data-etq="${esc(e)}" aria-pressed="${m.etiquetas.includes(e)}">#${esc(e)}</button>`).join('')}</div>
      <form class="nueva-etq" id="f-etq"><input name="e" maxlength="30" placeholder="Nueva etiqueta" aria-label="Nueva etiqueta"><button class="b b-claro" type="submit">Agregar</button></form>
    </section>

    <section aria-labelledby="t-ing">
      <div class="sec"><h2 id="t-ing">Ingredientes</h2>
        <div class="porciones" role="group" aria-label="Porciones">
          <button type="button" id="menos" aria-label="Menos porciones">−</button><output id="porc" aria-live="polite">${porciones} porc.</output><button type="button" id="mas" aria-label="Más porciones">+</button>
        </div></div>
      ${convertibles ? '<button class="b-texto" id="metrico" type="button" aria-pressed="false">Ver tazas y cucharadas en g/ml</button>' : ''}
      <ul class="lista-ing tarjeta" id="ing">${listaIngredientes()}</ul>
    </section>

    ${r.utensilios?.length ? `<section aria-labelledby="t-ut"><div class="sec"><h2 id="t-ut">Utensilios</h2></div><p class="tarjeta texto">${esc(r.utensilios.join(' · '))}</p></section>` : ''}

    <section aria-labelledby="t-pasos"><div class="sec"><h2 id="t-pasos">Preparación</h2><button class="b b-claro chico" id="modo-cocina" type="button">${icono.olla}Modo cocina</button></div>
      <ol class="pasos">${r.pasos.map((p, n) => `<li class="paso tarjeta"><label class="check"><input type="checkbox" data-paso="${n}"><span class="num">${n + 1}</span><span>${esc(p.t)}</span></label>
        ${p.min ? `<button type="button" class="b b-claro t-btn" data-min="${p.min}" data-n="${n + 1}">${icono.rapido}Temporizador ${p.min} min</button>` : ''}</li>`).join('')}</ol>
    </section>

    ${r.consejos?.length ? `<section aria-labelledby="t-con"><div class="sec"><h2 id="t-con">Consejos</h2></div><ul class="tarjeta notas">${r.consejos.map(c => `<li>${esc(c)}</li>`).join('')}</ul></section>` : ''}
    ${r.sustituciones?.length ? `<section aria-labelledby="t-sus"><div class="sec"><h2 id="t-sus">Sustituciones</h2></div><ul class="tarjeta notas">${r.sustituciones.map(c => `<li>${esc(c)}</li>`).join('')}</ul></section>` : ''}
    <section aria-labelledby="t-nut"><div class="sec"><h2 id="t-nut">Información nutricional</h2></div>
      <p class="tarjeta texto apagado">No tenemos información nutricional confiable para esta receta, así que no la mostramos.</p></section>

    <div class="mas-acciones">
      ${esPropia(r) ? `<a class="b b-claro" href="#/editar/${enlace}">Editar</a>` : ''}
      <a class="b b-claro" href="#/editar/nueva?desde=${enlace}">${esPropia(r) ? 'Duplicar' : 'Hacer nuestra versión'}</a>
      ${esPropia(r) ? '<button class="b b-peligro" id="eliminar" type="button">Eliminar</button>' : ''}
    </div>`;

  const montar = raiz => {
    const ing = raiz.querySelector('#ing'), out = raiz.querySelector('#porc');
    const cambiar = d => {
      porciones = Math.min(20, Math.max(1, porciones + d));
      const marcados = [...ing.querySelectorAll('input:checked')].map(x => x.dataset.ing);
      ing.innerHTML = listaIngredientes();
      marcados.forEach(n => { ing.querySelector(`[data-ing="${n}"]`).checked = true; });
      out.textContent = `${porciones} porc.`;
    };
    raiz.querySelector('#metrico')?.addEventListener('click', e => {
      metrico = !metrico;
      e.target.setAttribute('aria-pressed', metrico);
      e.target.textContent = metrico ? 'Ver medidas originales' : 'Ver tazas y cucharadas en g/ml';
      cambiar(0);
    });
    raiz.querySelector('#modo-cocina').onclick = () => modoCocina(r);
    raiz.querySelector('#menos').onclick = () => cambiar(-1);
    raiz.querySelector('#mas').onclick = () => cambiar(1);
    raiz.querySelectorAll('.t-btn').forEach(b => b.onclick = () => iniciarTemporizador(+b.dataset.min, `Paso ${b.dataset.n} · ${r.nombre}`));
    raiz.querySelector('#a-compras').onclick = async () => {
      const faltan = await ingredientesFaltantes(r, porciones);
      if (!faltan.length) { aviso('Tienen todo en la despensa.'); return; }
      await agregarALista(faltan, `receta:${r.id}`);
      aviso(`${faltan.length} ingredientes agregados a la lista de compras.`);
    };
    const alternar = (boton, campo, si, no) => boton.onclick = async () => {
      m[campo] = !m[campo];
      await guardarMarca(m);
      boton.setAttribute('aria-pressed', m[campo]);
      if (campo === 'favorita') boton.querySelector('span').textContent = m[campo] ? 'Favorita' : 'Guardar';
      aviso(m[campo] ? si : no);
    };
    alternar(raiz.querySelector('#fav'), 'favorita', 'Guardada en favoritas.', 'Quitada de favoritas.');
    alternar(raiz.querySelector('#pend'), 'pendiente', 'Agregada a "Por probar".', 'Quitada de "Por probar".');
    const contEtq = raiz.querySelector('#etqs');
    contEtq.addEventListener('click', async e => {
      const b = e.target.closest('[data-etq]');
      if (!b) return;
      const etq = b.dataset.etq;
      m.etiquetas = m.etiquetas.includes(etq) ? m.etiquetas.filter(x => x !== etq) : [...m.etiquetas, etq];
      await guardarMarca(m);
      b.setAttribute('aria-pressed', m.etiquetas.includes(etq));
    });
    raiz.querySelector('#f-etq').addEventListener('submit', async e => {
      e.preventDefault();
      const etq = e.target.e.value.trim().replace(/^#/, '');
      if (!etq) return;
      if (!m.etiquetas.includes(etq)) { m.etiquetas.push(etq); await guardarMarca(m); }
      if (!contEtq.querySelector(`[data-etq="${CSS.escape(etq)}"]`)) contEtq.insertAdjacentHTML('beforeend', `<button type="button" class="chip suave" data-etq="${esc(etq)}" aria-pressed="true">#${esc(etq)}</button>`);
      e.target.reset();
      aviso('Etiqueta agregada.');
    });
    raiz.querySelector('#eliminar')?.addEventListener('click', async () => {
      if (!confirm(`¿Eliminar "${r.nombre}"? También se borra su historial y sus fotos. No se puede deshacer.`)) return;
      await eliminarRecetaPropia(r.id);
      aviso('Receta eliminada.');
      location.hash = '#/recetario?ver=nuestras';
    });
  };
  return { html, montar, titulo: r.nombre };
}

// ---- Modo cocina: un paso a la vez, letra grande y pantalla siempre encendida ----
async function modoCocina(r) {
  let n = 0, bloqueo = null;
  try { bloqueo = await navigator.wakeLock?.request('screen'); } catch { /* sin permiso o no disponible */ }
  const el = document.createElement('div');
  el.className = 'modo-cocina';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-label', `Modo cocina: ${r.nombre}`);
  document.body.append(el);
  const cerrar = () => { bloqueo?.release?.(); el.remove(); document.removeEventListener('keydown', tecla); };
  const tecla = e => { if (e.key === 'Escape') cerrar(); if (e.key === 'ArrowRight') ir(1); if (e.key === 'ArrowLeft') ir(-1); };
  const ir = d => { n = Math.min(r.pasos.length - 1, Math.max(0, n + d)); pintar(); };
  const pintar = () => {
    const p = r.pasos[n];
    el.innerHTML = `<div class="mc-top"><span>${esc(r.nombre)}</span><button type="button" class="mc-cerrar" aria-label="Salir del modo cocina">✕</button></div>
      <p class="mc-num">Paso ${n + 1} de ${r.pasos.length}</p>
      <p class="mc-texto">${esc(p.t)}</p>
      ${p.min ? `<button type="button" class="b b-claro mc-timer">${icono.rapido}Temporizador ${p.min} min</button>` : ''}
      <div class="mc-nav"><button type="button" class="b b-claro" data-d="-1"${n === 0 ? ' disabled' : ''}>Anterior</button>
        ${n === r.pasos.length - 1 ? `<a class="b b-osc" href="#/cocinamos/${encodeURIComponent(r.id)}">Terminamos</a>` : '<button type="button" class="b b-osc" data-d="1">Siguiente</button>'}</div>
      <p class="ayuda">${bloqueo ? 'La pantalla no se apagará mientras cocinan.' : ''}</p>`;
    el.querySelector('.mc-cerrar').onclick = cerrar;
    el.querySelectorAll('[data-d]').forEach(b => b.onclick = () => ir(+b.dataset.d));
    el.querySelector('.mc-timer')?.addEventListener('click', () => iniciarTemporizador(p.min, `Paso ${n + 1} · ${r.nombre}`));
    el.querySelector('a.b-osc')?.addEventListener('click', cerrar);
    el.querySelector('.mc-texto').focus?.();
  };
  document.addEventListener('keydown', tecla);
  window.addEventListener('hashchange', cerrar, { once: true });
  pintar();
}

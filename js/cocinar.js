// Modo cocinar: la cocina con los dos personajes reacciona al paso actual de la receta.
// Cada paso se convierte en una acción (cortar, hervir, hornear…); uno cocina y el otro ayuda, y se turnan.
import { personaje, avatarDe } from './avatar.js';
import { accionDePaso, hayPose, VERBO, propsSVG, duracionPaso, estaActivo } from './poses.js';
import { iniciarTemporizador } from './temporizador.js';
import { cantidad } from './cantidades.js';
import { portada } from './portadas.js';
import { icono } from './iconos.js';
import { esc, normalizar } from './util.js';
import { avisoMovimiento, enlazarAvisoMovimiento, movimientoFrenado } from './animaciones.js';
import { registros, todasLasRecetas } from './datos.js';
import { platosCocinados, repisasCocinar } from './repisa.js';

const CX = { a: 186, b: 268 };

function escenaSVG(tono, repisa = '') {
  return `<svg class="mc-svg" viewBox="70 108 272 218" data-horno="false" data-fin="false" role="img" aria-label="Cocina con los dos personajes">
  <defs>
    <radialGradient id="mc-muro" cx="50%" cy="15%" r="85%"><stop offset="0" stop-color="#FBF5EC"/><stop offset="1" stop-color="#EFE4D6"/></radialGradient>
    <linearGradient id="mc-piso" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E6D8C7"/><stop offset="1" stop-color="#D8C6B1"/></linearGradient>
    <linearGradient id="mc-rayo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF6E2" stop-opacity=".9"/><stop offset="1" stop-color="#FFF6E2" stop-opacity="0"/></linearGradient>
    <linearGradient id="mc-refri" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FFFDF9"/><stop offset="1" stop-color="#EDE4D9"/></linearGradient>
    <linearGradient id="mc-meson" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E2CDB7"/><stop offset="1" stop-color="#C9B09A"/></linearGradient>
    <linearGradient id="mc-mueble" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFDF9"/><stop offset="1" stop-color="#F0E7DC"/></linearGradient>
    <linearGradient id="mc-olla" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#D99A82"/><stop offset=".55" stop-color="#C98770"/><stop offset="1" stop-color="#A86B56"/></linearGradient>
    <filter id="suave" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="4"/></filter>
  </defs>
  <rect x="-20" y="-20" width="420" height="460" fill="url(#mc-muro)"/>
  <path d="M150 40a40 40 0 0 1 80 0v80h-80z" fill="#E7EEE4" stroke="#D9CFC3" stroke-width="3"/><circle cx="212" cy="44" r="10" fill="#F6E1C6"/><path d="M190 0v120M150 70h80" stroke="#D9CFC3" stroke-width="2"/>
  <path class="rayo" d="M150 120h80l60 210h-210z" fill="url(#mc-rayo)" opacity=".6"/>
  <g id="mc-repisa">${repisa}</g>
  <rect x="-20" y="330" width="420" height="110" fill="url(#mc-piso)"/>
  <rect x="12" y="150" width="62" height="180" rx="10" fill="url(#mc-refri)" stroke="#DCCDBD" stroke-width="2"/><path d="M12 210h62M64 166v30M64 222v40" stroke="#D3C3B1" stroke-width="2" stroke-linecap="round"/>
  <g id="mc-chars"></g>
  <g id="mc-manchas"></g>
  <rect x="80" y="318" width="310" height="14" rx="3" fill="url(#mc-meson)"/>
  <rect x="86" y="332" width="300" height="80" fill="url(#mc-mueble)" stroke="#E2D6C8"/><path d="M182 332v80M280 332v80" stroke="#E2D6C8"/>
  <rect x="200" y="346" width="64" height="40" rx="6" fill="#3E322D"/>
  <rect x="296" y="286" width="44" height="32" rx="6" fill="#FFFDF9" stroke="#DCCDBD" stroke-width="1.5"/><rect x="302" y="293" width="27" height="18" rx="3" fill="#3E322D"/><circle cx="334" cy="298" r="2.2" fill="#C9B6A4"/><circle cx="334" cy="306" r="2.2" fill="#C9B6A4"/>
  <g class="horno-glow"><rect x="302" y="293" width="27" height="18" rx="3" fill="#F2B968"/><path d="M302 302h27" stroke="#C98770" stroke-width="1.4"/><ellipse cx="315" cy="306" rx="10" ry="3.2" fill="#EAD9B5"/><ellipse class="pg pg-in" cx="315" cy="306" rx="10" ry="3.2" fill="#C9873D"/></g>
  <rect x="96" y="300" width="56" height="20" rx="4" fill="#3E322D"/><rect x="100" y="282" width="48" height="22" rx="6" fill="url(#mc-olla)"/>
  ${propsSVG(CX.a, 1)}${propsSVG(CX.b, -1)}
  <g class="res"><ellipse cx="227" cy="318" rx="34" ry="7" fill="#FFFDF9" stroke="#E2D6C8"/><path d="M204 316c6-22 40-22 46 0z" fill="${esc(tono || '#D9A26A')}"/><circle cx="220" cy="304" r="5" fill="#F2DC7A"/><circle cx="236" cy="306" r="4" fill="#A8B5A0"/></g>
  <g class="chispas-g"><g class="chispas" fill="#E3B66F"><path d="M150 180l3 7 7 3-7 3-3 7-3-7-7-3 7-3z"/><path d="M228 160l2.5 6 6 2.5-6 2.5-2.5 6-2.5-6-6-2.5 6-2.5z"/><path d="M310 190l3 7 7 3-7 3-3 7-3-7-7-3 7-3z"/><path d="M188 150l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/></g></g>
</svg>`;
}

// Ingredientes que el texto del paso menciona (por la primera palabra del nombre).
function ingredientesDelPaso(r, texto) {
  const t = normalizar(texto);
  return r.ingredientes.filter(x => {
    const base = normalizar(x.n).split(' ')[0].replace(/s$/, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (base.length < 3) return false;
    return new RegExp(base.length <= 3 ? `\\b${base}\\b` : `\\b${base}`).test(t);
  });
}

export async function modoCocina(r, { perfil, porciones = r.porciones, metrico = false, alPaso = () => {}, alCerrar = () => {}, enlaceFinal } = {}) {
  const [a, b] = perfil.integrantes;
  const nombres = { a: a.nombre, b: b.nombre };
  const av = { a: avatarDe(perfil, 'a'), b: avatarDe(perfil, 'b') };
  const total = r.pasos.length;
  const factor = porciones / r.porciones;
  const previo = document.activeElement;
  const platos = platosCocinados(await registros(), await todasLasRecetas());
  const yaEnRepisa = platos.some(p => p.id === r.id);
  let n = 0, fin = false, bloqueo = null;
  // Reloj de la escena: cada paso dura lo que su temporizador (o un estimado) y avanza solo, sin depender de los botones.
  let accion = 'preparar', activo = 'a', dur = 60, t0 = Date.now(), reloj = null, activoAhora = null, transicion = null;

  const el = document.createElement('div');
  el.className = 'modo-cocina';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-label', `Cocinando ${r.nombre}`);
  el.innerHTML = `<div class="mc-caja">
    <div class="mc-top"><button class="mc-cerrar" type="button" aria-label="Salir del modo cocina">✕</button>
      <div class="mc-titulo"><b>${esc(r.nombre)}</b><span id="mc-prog"></span></div><span class="mc-esp"></span></div>
    ${avisoMovimiento()}
    <div class="mc-escena">${escenaSVG(r.tono, repisasCocinar(platos))}</div>
    <div class="mc-reloj" aria-hidden="true"><i id="mc-reloj-i"></i></div>
    <p class="mc-quien" id="mc-quien" aria-live="polite"></p>
    <div class="mc-panel" id="mc-panel" tabindex="-1"></div>
    <div class="mc-puntos" id="mc-puntos" aria-hidden="true"></div>
    <div class="mc-pie"><button type="button" class="b b-claro" id="mc-ant">Anterior</button><button type="button" class="b b-claro" id="mc-ing">Ingredientes</button><button type="button" class="b b-osc" id="mc-sig">Siguiente</button></div>
    <div class="mc-sheet" id="mc-sheet" role="region" aria-label="Ingredientes" hidden>
      <div class="mc-sheet-t"><h2>Ingredientes</h2><button type="button" class="b b-claro" id="mc-sheet-x">Cerrar</button></div>
      <p class="ayuda">${porciones} ${porciones === 1 ? 'porción' : 'porciones'} · los del paso actual van destacados</p>
      <ul id="mc-lista"></ul></div>
  </div>`;
  document.body.append(el);
  const $ = s => el.querySelector(s);
  const svg = $('.mc-svg');
  enlazarAvisoMovimiento(el);
  const tempo = document.getElementById('temporizador');
  if (tempo && !tempo.hidden) $('.mc-caja').append(tempo);

  const pedirBloqueo = async () => { try { bloqueo = await navigator.wakeLock?.request('screen'); } catch { bloqueo = null; } };
  pedirBloqueo();

  const ok = x => (x === 'celebrar' || x === 'ayudar' || x === 'espera' || hayPose(x) ? x : 'preparar');   // sin pose propia: genérica
  const rep = () => { svg.dataset.fin = String(fin); };
  function pintarPersonajes(rolA, rolB) {
    $('#mc-chars').innerHTML = personaje(av.a, { x: CX.a, rol: ok(rolA), id: 'a' }) + personaje(av.b, { x: CX.b, rol: ok(rolB), id: 'b' });
  }
  // Utensilios del paso y manchas de los delantales: la cocina va quedando más usada a medida que avanza la receta.
  const MANCHAS = [[176, 286, 3.4, 2.4, .05, 'a'], [192, 298, 2.6, 2, .2, 'a'], [182, 311, 4, 2.6, .38, 'a'], [198, 316, 2.4, 1.8, .6, 'a'],
    [259, 288, 3.2, 2.2, .1, 'b'], [275, 300, 2.6, 2, .26, 'b'], [264, 312, 4, 2.6, .46, 'b'], [280, 317, 2.4, 1.8, .72, 'b']];
  function pintarManchas() {
    const g0 = fin ? 1 : n / total, g1 = fin ? 1 : (n + 1) / total, c = x => Math.max(0, Math.min(1, x));
    $('#mc-manchas').innerHTML = MANCHAS.map(([x, y, rx, ry, u]) =>
      `<ellipse class="pg pg-mancha" cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${esc(r.tono || '#C98770')}" style="--a0:${c((g0 - u) / .15).toFixed(2)};--a1:${c((g1 - u) / .15).toFixed(2)}"/>`).join('');
  }
  function reiniciarProgreso() {
    const els = el.querySelectorAll('.pg, #mc-reloj-i');
    els.forEach(e => { e.style.animation = 'none'; });
    void svg.getBoundingClientRect();
    els.forEach(e => { e.style.animation = ''; });
  }
  function tic() {
    if (fin) return;
    const act = estaActivo(accion, (Date.now() - t0) / 1000, dur);
    if (act === activoAhora) return;
    activoAhora = act;
    if (act) pintarPersonajes(activo === 'a' ? accion : 'ayudar', activo === 'b' ? accion : 'ayudar');
    else pintarPersonajes('espera', 'espera');
  }
  // Arranca la escena del paso actual: los personajes cocinan y la comida avanza durante toda su duración.
  function escenaDelPaso() {
    clearInterval(reloj);
    if (fin) {
      rep();
      svg.querySelectorAll('.pr.on').forEach(p => p.classList.remove('on'));
      svg.dataset.horno = 'false';
      pintarManchas();
      pintarPersonajes('celebrar', 'celebrar');
      reiniciarProgreso();
      return;
    }
    const paso = r.pasos[n];
    accion = accionDePaso(paso);
    activo = n % 2 === 0 ? 'a' : 'b';
    dur = duracionPaso(accion, paso.min);
    t0 = Date.now();
    el.style.setProperty('--D', `${dur}s`);
    el.style.setProperty('--E', '0s');
    rep();
    const grupos = svg.querySelectorAll('.props');
    [[grupos[0], 'a'], [grupos[1], 'b']].forEach(([g, quien]) => g.querySelectorAll('.pr').forEach(p => p.classList.toggle('on', quien === activo && p.classList.contains(`pr-${accion}`))));
    svg.dataset.horno = String(accion === 'hornear');
    pintarManchas();
    activoAhora = null;
    tic();
    reiniciarProgreso();
    reloj = setInterval(tic, 1000);
  }
  // Al cambiar de paso, la escena se difumina y reaparece ya más adelantada.
  function cambiarEscena() {
    clearTimeout(transicion);
    const caja = $('.mc-escena');
    if (movimientoFrenado()) { escenaDelPaso(); return; }
    caja.classList.add('difumina');
    transicion = setTimeout(() => { escenaDelPaso(); requestAnimationFrame(() => caja.classList.remove('difumina')); }, 300);
  }

  function pintar(primera = false) {
    $('#mc-puntos').innerHTML = r.pasos.map((_, i) => `<i class="${fin || i < n ? 'ok' : i === n ? 'ahora' : ''}"></i>`).join('');
    alPaso(fin ? total : n);
    $('#mc-repisa').innerHTML = repisasCocinar(platos, fin ? { id: r.id, nombre: r.nombre, tono: r.tono || '#C98770' } : null);
    if (primera) escenaDelPaso(); else cambiarEscena();
    if (fin) {
      $('#mc-prog').textContent = '¡Listo!';
      $('#mc-quien').innerHTML = `<b>${esc(a.nombre)} y ${esc(b.nombre)}</b> terminaron juntos`;
      $('#mc-panel').innerHTML = `<div class="mc-fin"><span class="mc-num">Receta terminada</span><h2>¡Terminaron ${esc(r.nombre)}!</h2>
        <div class="mc-resultado">${portada(r)}</div>
        <p>${yaEnRepisa ? 'Ese plato ya está en su repisa: al guardarlo suma otra vez a su memoria.' : 'Su plato ya está listo para subir a la repisa: se queda allí cuando lo guarden en su memoria con calificación y una foto.'}</p>
        <a class="b b-osc" id="mc-guardar" href="${esc(enlaceFinal || `#/cocinamos/${encodeURIComponent(r.id)}`)}">Guardar en nuestra memoria</a></div>`;
      $('#mc-sig').textContent = 'Cerrar';
      $('#mc-ant').disabled = false;
      return;
    }
    const paso = r.pasos[n];
    const acc = accionDePaso(paso);
    const act = n % 2 === 0 ? 'a' : 'b', ayuda = act === 'a' ? 'b' : 'a';
    $('#mc-prog').textContent = `Paso ${n + 1} de ${total}`;
    $('#mc-quien').innerHTML = `<i class="mc-pt mc-pt-${act}"></i><b>${esc(nombres[act])}</b> ${VERBO[acc]} · ${esc(nombres[ayuda])} ayuda`;
    const usa = ingredientesDelPaso(r, paso.t);
    $('#mc-panel').innerHTML = `<span class="mc-num">Paso ${n + 1}</span><p class="mc-texto">${esc(paso.t)}</p>
      ${paso.min ? `<div class="mc-fila"><button type="button" class="b b-claro" id="mc-timer">${icono.rapido}Temporizador ${paso.min} min</button></div>` : ''}
      ${usa.length ? `<div class="mc-chips"><small>Para este paso</small>${usa.map(x => `<span class="chip">${esc(x.n)} · ${esc(cantidad(x.c, x.u, factor, metrico))}</span>`).join('')}</div>` : ''}`;
    $('#mc-timer')?.addEventListener('click', () => {
      iniciarTemporizador(paso.min, `Paso ${n + 1} · ${r.nombre}`);
      // El temporizador y la escena corren juntos: al iniciarlo, la comida parte desde el principio.
      t0 = Date.now(); el.style.setProperty('--E', '0s'); activoAhora = null; tic(); reiniciarProgreso();
    });
    $('#mc-sig').textContent = n === total - 1 ? 'Terminamos' : 'Siguiente';
    $('#mc-ant').disabled = n === 0;
    $('#mc-lista').innerHTML = r.ingredientes.map(x => `<li class="${usa.includes(x) ? 'en-paso' : ''}"><span>${esc(x.n)}</span><b>${esc(cantidad(x.c, x.u, factor, metrico))}</b></li>`).join('');
  }

  const cerrar = () => {
    bloqueo?.release?.();
    clearInterval(reloj);
    clearTimeout(transicion);
    const temp = document.getElementById('temporizador');
    if (temp && el.contains(temp)) document.body.append(temp);   // el temporizador sigue corriendo fuera del modo cocina
    el.remove();
    document.removeEventListener('keydown', tecla);
    document.removeEventListener('visibilitychange', visibilidad);
    window.removeEventListener('hashchange', cerrar);
    alCerrar();
    if (previo?.isConnected) previo.focus?.();
  };
  const ir = d => {
    if (fin) { if (d < 0) { fin = false; n = total - 1; } else return cerrar(); }
    else if (d > 0 && n === total - 1) fin = true;
    else n = Math.min(total - 1, Math.max(0, n + d));
    pintar();
  };
  const tecla = e => { if (e.key === 'Escape') cerrar(); else if (e.key === 'ArrowRight') ir(1); else if (e.key === 'ArrowLeft') ir(-1); };
  // El sistema suelta el bloqueo de pantalla al ocultar la app: se vuelve a pedir al volver.
  const visibilidad = () => { el.classList.toggle('pausa', document.hidden); if (!document.hidden) { pedirBloqueo(); tic(); } };

  $('.mc-cerrar').onclick = cerrar;
  $('#mc-sig').onclick = () => ir(1);
  $('#mc-ant').onclick = () => ir(-1);
  $('#mc-ing').onclick = () => { $('#mc-sheet').hidden = !$('#mc-sheet').hidden; };
  $('#mc-sheet-x').onclick = () => { $('#mc-sheet').hidden = true; $('#mc-ing').focus(); };
  el.addEventListener('click', e => { if (e.target.closest('#mc-guardar')) cerrar(); });
  document.addEventListener('keydown', tecla);
  document.addEventListener('visibilitychange', visibilidad);
  window.addEventListener('hashchange', cerrar);
  pintar(true);
  $('.mc-cerrar').focus();
}

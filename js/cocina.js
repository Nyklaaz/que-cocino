// Nuestra Cocina: escena 2.5D con los dos personajes, logros por eventos reales, colección de platos y editor de avatares.
import { obtener, guardar, todos } from './db.js';
import { registros, todasLasRecetas, mapaFotos, urlsPara, esPropia, obtenerReceta } from './datos.js';
import { personaje, retrato, avatarDe, PIELES, PELOS, ROPAS, PEINADOS, BARBAS, ACCESORIOS, CONTEXTURAS } from './avatar.js';
import { imagen } from './tarjeta.js';
import { icono } from './iconos.js';
import { esc, aviso, claveFecha } from './util.js';
import { platosCocinados, repisasCocina } from './repisa.js';
import { avisoMovimiento, enlazarAvisoMovimiento } from './animaciones.js';

// ---- Logros: solo con datos registrados de verdad ----
function logros(regs, recetas, fotos) {
  const porId = new Map(recetas.map(r => [r.id, r]));
  const chilenas = regs.filter(g => porId.get(g.recetaId)?.categorias.includes('Preparaciones chilenas')).length;
  const juntos = new Set(regs.filter(g => g.quien === 'juntos').map(g => g.fecha)).size;
  const cats = new Set(regs.flatMap(g => porId.get(g.recetaId)?.categorias || [])).size;
  const propias = recetas.filter(esPropia).length;
  const conFoto = regs.filter(g => g.fotoId).length + (fotos ? 0 : 0);
  const L = (id, titulo, valor, meta, deco) => ({ id, titulo, valor: Math.min(valor, meta), meta, logrado: valor >= meta, deco });
  return [
    L('primera', 'Primera preparación', regs.length, 1, 'planta'),
    L('cinco', '5 platos cocinados', regs.length, 5, 'cuadro'),
    L('chilenas', '5 preparaciones chilenas', chilenas, 5, 'ristra'),
    L('propia', 'Primera receta propia', propias, 1, 'libro'),
    L('foto', 'Primera foto de un plato', conFoto, 1, 'marco'),
    L('juntos', '3 días cocinando juntos', juntos, 3, 'corazon'),
    L('diez', '10 platos cocinados', regs.length, 10, 'lampara'),
    L('variedad', '7 categorías distintas', cats, 7, 'frascos'),
    L('veinticinco', '25 platos cocinados', regs.length, 25, 'guirnalda'),
    L('cincuenta', '50 platos cocinados', regs.length, 50, 'gato'),
  ];
}

const DECOS = {
  planta: '<path d="M300 130q-4 22 -16 30M318 130q4 26 18 34M310 130q0 20 -2 36" stroke="#8FA087" stroke-width="2" fill="none"/><ellipse cx="284" cy="160" rx="6" ry="4" fill="#A8B5A0"/><ellipse cx="336" cy="164" rx="6" ry="4" fill="#A8B5A0"/><ellipse cx="308" cy="166" rx="6" ry="4" fill="#A8B5A0"/><path d="M296 112h28l-4 18h-20z" fill="url(#olla)"/>',
  cuadro: '<rect x="96" y="96" width="40" height="30" rx="3" fill="#FFFDF9" stroke="#C4B09D" stroke-width="3"/><path d="M100 122l10-12 8 8 6-6 8 10z" fill="#A8B5A0"/><circle cx="126" cy="104" r="3" fill="#E3B66F"/>',
  ristra: '<path d="M246 0v70" stroke="#B48A6A" stroke-width="2"/>' + [14, 26, 38, 50, 62].map((y, i) => `<path d="M246 ${y}c-6 2-8 8-6 14 4-2 6-6 6-14zM246 ${y}c6 2 8 8 6 14-4-2-6-6-6-14z" fill="${i % 2 ? '#C9563C' : '#D9786A'}"/>`).join(''),
  libro: '<rect x="342" y="300" width="9" height="18" fill="#6E7FA0"/><rect x="352" y="304" width="9" height="14" fill="#C98770"/><rect x="362" y="298" width="9" height="20" fill="#A8B5A0"/>',
  marco: '<rect x="244" y="92" width="26" height="32" rx="2" fill="#FFFDF9" stroke="#C4B09D" stroke-width="3"/><circle cx="257" cy="104" r="5" fill="#E8C9C6"/><path d="M249 120c2-6 14-6 16 0z" fill="#E8C9C6"/>',
  corazon: '<path d="M190 150c-6-8-18-2-12 8l12 10 12-10c6-10-6-16-12-8z" fill="#E8A99B" opacity=".9"/>',
  lampara: '<path d="M190 0v26" stroke="#493B35" stroke-width="1.5"/><path d="M176 26h28l6 14h-40z" fill="#C98770"/><ellipse cx="190" cy="44" rx="40" ry="8" fill="#FFF6E2" opacity=".5"/>',
  frascos: '<path d="M262 128h100" stroke="#C4B09D" stroke-width="4" stroke-linecap="round"/>' + [272, 288, 304, 320, 336].map((x, i) => `<rect x="${x}" y="112" width="11" height="16" rx="2" fill="${['#E8C9C6', '#A8B5A0', '#E3B66F', '#C98770', '#D9D2C8'][i]}"/>`).join(''),
  guirnalda: '<path d="M0 18q95 30 190 0t190 0" stroke="#8B817A" stroke-width="1.2" fill="none"/>' + [30, 70, 110, 150, 230, 270, 310, 350].map((x, i) => `<circle cx="${x}" cy="${18 + Math.sin(x / 60) * 9 + 6}" r="3.5" fill="${['#F2DC7A', '#E8C9C6', '#A8B5A0'][i % 3]}"/>`).join(''),
  gato: '<ellipse cx="44" cy="146" rx="20" ry="9" fill="#493B35"/><circle cx="60" cy="140" r="8" fill="#493B35"/><path d="M55 134l2-7 4 5M63 134l2-6 2 6" fill="#493B35"/><path d="M24 148q-10-2-8-10" stroke="#493B35" stroke-width="4" fill="none" stroke-linecap="round"/>',
};

function escena(avA, avB, rolA, rolB, decos, celebrar, platos = [], enlaces = true) {
  return `<svg class="escena-svg" viewBox="0 0 380 420" role="img" aria-label="Nuestra cocina: los dos personajes ${rolA === 'quieto' ? 'en la cocina' : 'cocinando'}">
    <defs>
      <radialGradient id="muro" cx="50%" cy="15%" r="85%"><stop offset="0" stop-color="#FBF5EC"/><stop offset="1" stop-color="#EFE4D6"/></radialGradient>
      <linearGradient id="piso" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E6D8C7"/><stop offset="1" stop-color="#D8C6B1"/></linearGradient>
      <linearGradient id="rayo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF6E2" stop-opacity=".9"/><stop offset="1" stop-color="#FFF6E2" stop-opacity="0"/></linearGradient>
      <linearGradient id="refri" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FFFDF9"/><stop offset="1" stop-color="#EDE4D9"/></linearGradient>
      <linearGradient id="meson" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E2CDB7"/><stop offset="1" stop-color="#C9B09A"/></linearGradient>
      <linearGradient id="mueble" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFDF9"/><stop offset="1" stop-color="#F0E7DC"/></linearGradient>
      <linearGradient id="olla" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#D99A82"/><stop offset=".55" stop-color="#C98770"/><stop offset="1" stop-color="#A86B56"/></linearGradient>
      <filter id="suave" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="4"/></filter>
    </defs>
    <g class="capa" data-prof="4">
      <rect x="-20" y="-20" width="420" height="460" fill="url(#muro)"/>
      <path d="M150 40a40 40 0 0 1 80 0v80h-80z" fill="#E7EEE4" stroke="#D9CFC3" stroke-width="3"/><circle cx="212" cy="44" r="10" fill="#F6E1C6"/>
      <path d="M190 0v120M150 70h80" stroke="#D9CFC3" stroke-width="2"/>
      <path class="rayo" d="M150 120h80l60 210h-210z" fill="url(#rayo)" opacity=".6"/>
      ${repisasCocina(platos, enlaces)}
      ${decos.map(d => DECOS[d] || '').join('')}
      <rect x="-20" y="330" width="420" height="110" fill="url(#piso)"/>
      <rect x="12" y="150" width="62" height="180" rx="10" fill="url(#refri)" stroke="#DCCDBD" stroke-width="2"/>
      <path d="M12 210h62M64 166v30M64 222v40" stroke="#D3C3B1" stroke-width="2" stroke-linecap="round"/>
    </g>
    <g class="capa" data-prof="9">${personaje(avA, { x: 186, rol: rolA, id: 'a' })}${personaje(avB, { x: 268, rol: rolB, id: 'b' })}</g>
    <g class="capa" data-prof="14">
      <rect x="80" y="318" width="310" height="14" rx="3" fill="url(#meson)"/>
      <rect x="86" y="332" width="300" height="80" fill="url(#mueble)" stroke="#E2D6C8"/><path d="M182 332v80M280 332v80" stroke="#E2D6C8"/>
      <rect x="200" y="346" width="64" height="40" rx="6" fill="#3E322D"/>
      <rect x="96" y="300" width="56" height="20" rx="4" fill="#3E322D"/><rect x="100" y="282" width="48" height="22" rx="6" fill="url(#olla)"/>
      ${rolA === 'revolver' || rolB === 'revolver' ? '<g class="vapor" stroke="#BFAE9C" stroke-width="2.2" fill="none" stroke-linecap="round"><path d="M114 276q-5 -7 0 -14"/><path d="M124 276q5 -7 0 -14"/><path d="M134 276q-5 -7 0 -14"/></g>' : ''}
      <rect x="240" y="306" width="70" height="12" rx="3" fill="#E3C9A8"/>
      <circle cx="258" cy="302" r="6" fill="#C98770"/><circle cx="292" cy="303" r="5" fill="#E8C9C6"/>
      ${celebrar ? '<g class="chispas" fill="#E3B66F"><path d="M150 180l3 7 7 3-7 3-3 7-3-7-7-3 7-3z"/><path d="M228 160l2.5 6 6 2.5-6 2.5-2.5 6-2.5-6-6-2.5 6-2.5z"/><path d="M310 190l3 7 7 3-7 3-3 7-3-7-7-3 7-3z"/><path d="M188 150l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/></g>' : ''}
    </g>
  </svg>`;
}

// Escena compacta para el inicio.
export async function miniCocina(perfil) {
  const regs = await registros();
  const recetas = await todasLasRecetas();
  const decos = logros(regs, recetas).filter(l => l.logrado).map(l => l.deco);
  return escena(avatarDe(perfil, 'a'), avatarDe(perfil, 'b'), 'quieto', 'quieto', decos, false, platosCocinados(regs, recetas), false);
}

export async function vistaCocina(params, perfil) {
  const [regs, recetas, planes] = await Promise.all([registros(), todasLasRecetas(), todos('plan')]);
  const hoy = claveFecha(new Date());
  const lista = logros(regs, recetas);
  const decos = lista.filter(l => l.logrado).map(l => l.deco);
  const celebrarId = params.get('celebrar');
  const recetaCelebrada = celebrarId ? await obtenerReceta(celebrarId) : null;
  const planHoy = planes.find(p => p.fecha === hoy);
  const regHoy = regs.find(g => g.fecha === hoy);
  let rolA = 'quieto', rolB = 'quieto', estado;
  if (recetaCelebrada) { rolA = rolB = 'celebrar'; estado = `<b>¡Terminaron ${esc(recetaCelebrada.nombre)}!</b><span>Quedó guardado en su memoria.</span>`; }
  else if (planHoy) { rolA = 'revolver'; rolB = 'picar'; estado = `<b>Hoy preparan ${esc(planHoy.nombre)}</b><a class="b b-osc chico" href="#/cocinar/${encodeURIComponent(planHoy.recetaId)}?fecha=${hoy}&plan=${encodeURIComponent(planHoy.id)}">Cocinar juntos</a>`; }
  else if (regHoy) { rolA = rolB = 'servir'; estado = `<b>Hoy cocinaron ${esc(regHoy.nombre)}</b><span>¡Buen provecho!</span>`; }
  else estado = `<b>Hoy no hay nada planificado</b><a class="b b-claro chico" href="#/planificar/nueva?fecha=${hoy}">Planificar</a>`;

  const cocinadas = [...new Map(regs.map(g => [g.recetaId, g])).values()];
  const fotos = await urlsPara(cocinadas.map(g => g.recetaId), mapaFotos(recetas, regs));
  const veces = id => regs.filter(g => g.recetaId === id).length;
  const [a, b] = perfil.integrantes;

  const html = `
    <a class="volver" href="#/inicio">${icono.flecha}<span>Inicio</span></a>
    <div class="fecha">Nuestra cocina</div><h1>${recetaCelebrada ? '¡A celebrar!' : rolA === 'quieto' ? 'Nuestra cocina' : 'Cocinando juntos'}</h1>
    ${avisoMovimiento()}
    <div class="escena" id="escena">${escena(avatarDe(perfil, 'a'), avatarDe(perfil, 'b'), rolA, rolB, decos, !!recetaCelebrada, platosCocinados(regs, recetas, celebrarId))}</div>
    <div class="estado-cocina">${estado}</div>
    <a class="rc-entrada" href="#/recuerdos"><span>${icono.libro}</span><div><b>Libro de recuerdos</b><small>Todo lo que han cocinado, mes a mes, con sus fotos y comentarios.</small></div></a>
    <div class="btns editar-av">
      <a class="b b-claro chico" href="#/cocina/editar?quien=a">Editar a ${esc(a.nombre)}</a>
      <a class="b b-claro chico" href="#/cocina/editar?quien=b">Editar a ${esc(b.nombre)}</a>
    </div>

    <div class="sec"><h2>Logros</h2><span class="apagado">${lista.filter(l => l.logrado).length} de ${lista.length}</span></div>
    <ul class="logros-lista">${lista.map(l => `<li class="tarjeta${l.logrado ? ' ok' : ''}">
      <span class="logro-ic">${l.logrado ? '★' : '☆'}</span><div><b>${esc(l.titulo)}</b>
      <small>${l.logrado ? 'Desbloqueó una decoración en la cocina' : `${l.valor} de ${l.meta}`}</small>
      ${l.logrado ? '' : `<span class="barra"><i style="width:${Math.round(l.valor / l.meta * 100)}%"></i></span>`}</div></li>`).join('')}</ul>

    <div class="sec"><h2>Colección de platos</h2><span class="apagado">${cocinadas.length} ${cocinadas.length === 1 ? 'plato' : 'platos'}</span></div>
    ${cocinadas.length ? `<div class="coleccion">${cocinadas.map(g => {
      const r = recetas.find(x => x.id === g.recetaId) || { id: g.recetaId, nombre: g.nombre, visual: 'plato', categorias: [] };
      return `<a href="#/receta/${encodeURIComponent(r.id)}">${imagen(r, fotos.get(r.id))}<b>${esc(r.nombre)}</b><small>${veces(r.id)} ${veces(r.id) === 1 ? 'vez' : 'veces'}</small></a>`;
    }).join('')}</div>` : `<div class="tarjeta vacio"><div class="ic">${icono.olla}</div><div><b>La colección está vacía</b><p>Cada receta que registren como cocinada se suma aquí.</p></div></div>`}`;

  const montar = raiz => {
    enlazarAvisoMovimiento(raiz);
    const esc_ = raiz.querySelector('#escena'), capas = [...esc_.querySelectorAll('.capa')];
    const mover = (x, y) => capas.forEach(c => { const p = +c.dataset.prof; c.style.transform = `translate(${(-x * p).toFixed(1)}px,${(-y * p * 0.5).toFixed(1)}px)`; });
    esc_.addEventListener('pointermove', e => { const r = esc_.getBoundingClientRect(); mover((e.clientX - r.left) / r.width - 0.5, (e.clientY - r.top) / r.height - 0.5); });
    esc_.addEventListener('pointerleave', () => mover(0, 0));
    const inclinar = e => { if (e.gamma != null) mover(Math.max(-1, Math.min(1, e.gamma / 30)) * 0.5, Math.max(-1, Math.min(1, (e.beta - 45) / 30)) * 0.5); };
    window.addEventListener('deviceorientation', inclinar);
    window.addEventListener('hashchange', () => window.removeEventListener('deviceorientation', inclinar), { once: true });
  };
  return { html, montar, titulo: 'Nuestra cocina' };
}

export async function vistaEditorAvatar(params, perfil, alCambiarPerfil) {
  const quien = params.get('quien') === 'b' ? 'b' : 'a';
  const nombre = perfil.integrantes.find(i => i.id === quien).nombre;
  const av = avatarDe(perfil, quien);
  const swatches = (campo, colores) => `<div class="swatches" role="radiogroup">${colores.map(c => `<button type="button" class="sw" data-campo="${campo}" data-valor="${c}" style="background:${c}" role="radio" aria-checked="${av[campo] === c}" aria-label="Color ${c}"></button>`).join('')}</div>`;
  const opciones = (campo, ops) => `<div class="chips envolver" role="radiogroup">${ops.map(([v, t]) => `<button type="button" class="chip" data-campo="${campo}" data-valor="${v}" role="radio" aria-checked="${av[campo] === v}" aria-pressed="${av[campo] === v}">${esc(t)}</button>`).join('')}</div>`;

  const html = `
    <a class="volver" href="#/cocina">${icono.flecha}<span>Nuestra cocina</span></a>
    <div class="fecha">Editar personaje</div><h1>${esc(nombre)}</h1>
    <div class="editor-av">
      <div class="preview-av tarjeta" id="preview">${retrato(av)}</div>
      <div class="controles">
        <h2 class="grupo-t">Piel</h2>${swatches('piel', PIELES)}
        <h2 class="grupo-t">Peinado</h2>${opciones('pelo', PEINADOS)}
        <h2 class="grupo-t">Color de pelo</h2>${swatches('colorPelo', PELOS)}
        <h2 class="grupo-t">Barba</h2>${opciones('barba', BARBAS)}
        <h2 class="grupo-t">Ropa</h2>${swatches('ropa', ROPAS)}
        <h2 class="grupo-t">Accesorio</h2>${opciones('accesorio', ACCESORIOS)}
        <h2 class="grupo-t">Contextura</h2>${opciones('contextura', CONTEXTURAS)}
      </div>
    </div>
    <p class="ayuda">Todas las opciones están disponibles para los dos.</p>
    <button class="b b-osc ancho" id="guardar-av" type="button">Guardar personaje</button>`;

  const montar = raiz => {
    raiz.querySelectorAll('[data-campo]').forEach(b => b.addEventListener('click', () => {
      av[b.dataset.campo] = b.dataset.valor;
      raiz.querySelectorAll(`[data-campo="${b.dataset.campo}"]`).forEach(x => { const s = x === b; x.setAttribute('aria-checked', s); if (x.classList.contains('chip')) x.setAttribute('aria-pressed', s); });
      const prev = raiz.querySelector('#preview');
      prev.innerHTML = retrato(av, 'celebrar');
      clearTimeout(prev._t);
      prev._t = setTimeout(() => { if (prev.isConnected) prev.innerHTML = retrato(av); }, 900);
    }));
    raiz.querySelector('#guardar-av').addEventListener('click', async () => {
      const actual = await obtener('ajustes', 'perfil');
      await guardar('ajustes', { ...actual, avatares: { ...(actual.avatares || {}), [quien]: av } });
      alCambiarPerfil();
      aviso('Personaje guardado.');
      location.hash = '#/cocina';
    });
  };
  return { html, montar, titulo: `Personaje de ${nombre}` };
}

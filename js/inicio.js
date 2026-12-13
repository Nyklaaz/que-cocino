import { todos } from './db.js';
import { todasLasRecetas, registros as leerRegistros, urlFoto, mapaFotos, urlsPara } from './datos.js';
import { recomendar, explicar } from './recomendar.js';
import { miniCocina } from './cocina.js';
import { obtener } from './db.js';
import { imagen, estrellas } from './tarjeta.js';
import { icono } from './iconos.js';
import { esc } from './util.js';
import { avisoInstalar, enlazarAvisoInstalar } from './instalar.js';

const ANTOJOS = [
  ['rapido', 'Rápido'], ['saludable', 'Saludable'], ['especial', 'Especial'], ['economico', 'Económico'],
  ['diferente', 'Diferente'], ['dulce', 'Dulce'], ['compartir', 'Compartir'], ['sorpresa', 'Sorpresa'],
];

const clave = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

function saludo(h) {
  if (h < 6) return 'Buenas noches';
  if (h < 12) return 'Buenos días';
  if (h < 20) return 'Buenas tardes';
  return 'Buenas noches';
}

function semana(hoy, hechos, planes) {
  const lunes = new Date(hoy);
  lunes.setDate(hoy.getDate() - ((hoy.getDay() + 6) % 7));
  const corto = new Intl.DateTimeFormat('es-CL', { weekday: 'short' });
  const largo = new Intl.DateTimeFormat('es-CL', { weekday: 'long', day: 'numeric', month: 'long' });
  let html = '';
  for (let i = 0; i < 7; i++) {
    const d = new Date(lunes);
    d.setDate(lunes.getDate() + i);
    const k = clave(d);
    const estado = hechos.has(k) ? 'hecho' : planes.has(k) ? 'plan' : 'nada';
    const texto = { hecho: 'cocinaron', plan: 'planificado', nada: 'sin registro' }[estado];
    const nombre = corto.format(d).replace('.', '');
    html += `<div class="dia${k === clave(hoy) ? ' hoy' : ''}" aria-label="${esc(largo.format(d))}: ${texto}">
      ${esc(nombre[0].toUpperCase() + nombre.slice(1, 3))}<b>${d.getDate()}</b><span class="pt ${estado}"></span></div>`;
  }
  return html;
}

export async function vistaInicio(perfil) {
  const [recetas, registros, plan, todas] = await Promise.all([todos('recetas'), leerRegistros(), todos('plan'), todasLasRecetas()]);
  const hoy = new Date();
  const fecha = new Intl.DateTimeFormat('es-CL', { weekday: 'long', day: 'numeric', month: 'long' }).format(hoy);
  const [a, b] = perfil.integrantes;
  const mes = clave(hoy).slice(0, 7);
  const delMes = registros.filter(r => r.fecha?.startsWith(mes)).length;
  const sub = delMes ? `Llevan ${delMes} ${delMes === 1 ? 'preparación' : 'preparaciones'} este mes.`
    : recetas.length ? 'Este mes aún no registran preparaciones.' : 'Empiecen guardando su primera receta.';
  const hechos = new Set(registros.map(r => r.fecha));
  const planes = new Set(plan.map(p => p.fecha));
  const ultimos = registros.slice(0, 6);
  const dia = new Intl.DateTimeFormat('es-CL', { weekday: 'long', day: 'numeric', month: 'short' });
  const tarjetas = [];
  for (const g of ultimos) {
    const r = todas.find(x => x.id === g.recetaId) || { id: g.recetaId, nombre: g.nombre, visual: 'plato' };
    const url = await urlFoto(g.fotoId);
    tarjetas.push(`<a class="ult" href="#/receta/${encodeURIComponent(r.id)}">${imagen(r, url)}<b>${esc(r.nombre)}</b>${estrellas(g.estrellas)}<small>${esc(dia.format(new Date(`${g.fecha}T12:00`)))}</small></a>`);
  }

  const planHoy = plan.find(p => p.fecha === clave(hoy));
  const { conHistorial, lista: recos } = await recomendar(3);
  const fotos = await urlsPara(recos.map(x => x.receta.id), mapaFotos(todas, registros));
  const recoHtml = recos.map(({ receta: r, razones }) => `<a class="reco" href="#/receta/${encodeURIComponent(r.id)}">
      <div class="reco-img">${imagen(r, fotos.get(r.id))}</div>
      <div><h3>${esc(r.nombre)}</h3><div class="meta"><span>${icono.rapido}${(r.prep || 0) + (r.coccion || 0)} min</span><span>${esc(r.dificultad)}</span></div>
      <p class="porque">${esc(explicar(razones))}</p></div></a>`).join('');
  const vistos = ((await obtener('ajustes', 'recientes'))?.ids || []).map(id => todas.find(r => r.id === id)).filter(Boolean).slice(0, 6);

  const avisoIos = await avisoInstalar();
  const html = `
  ${avisoIos}
  <header class="top">
    <div><div class="fecha">${esc(fecha)}</div>
      <h1>${saludo(hoy.getHours())},<br><em>${esc(a.nombre)} y ${esc(b.nombre)}</em></h1></div>
    <div class="top-acc"><a class="buscar-ic" href="#/buscar" aria-label="Buscar">${icono.descubrir}</a>
    <a class="avatares" href="#/hogar" aria-label="Nuestro hogar y modo pareja"><span>${esc(a.nombre[0].toUpperCase())}</span><span>${esc(b.nombre[0].toUpperCase())}</span></a></div>
  </header>
  <p class="sub">${sub}</p>

  <section class="hero" aria-labelledby="t-hoy"><div class="txt">
    <small>Para hoy</small><h2 id="t-hoy">¿Qué cocinamos hoy?</h2>
    <div class="btns">
      ${planHoy ? `<a class="b b1 principal" href="#/cocinar/${encodeURIComponent(planHoy.recetaId)}?fecha=${planHoy.fecha}&plan=${encodeURIComponent(planHoy.id)}">${icono.olla}Cocinar ${esc(planHoy.nombre)}</a>` : ''}
      <a class="b ${planHoy ? 'b2' : 'b1'}" href="#/descubrir?antojo=sorpresa">${icono.azar}Sorpréndenos</a>
      <a class="b b2" href="#/descubrir?antojo=despensa">${icono.compras}Con lo que tenemos</a>
    </div>
  </div></section>

  <section aria-labelledby="t-coc">
    <div class="sec"><h2 id="t-coc">Nuestra cocina</h2><a href="#/cocina">Entrar</a></div>
    <a class="mini-cocina" href="#/cocina" aria-label="Entrar a Nuestra cocina">${await miniCocina(perfil)}</a>
  </section>

  <section aria-labelledby="t-antojo">
    <div class="sec"><h2 id="t-antojo">¿Qué se nos antoja?</h2></div>
    <div class="antojos">
      ${ANTOJOS.map(([k, n]) => `<a class="an${k === 'sorpresa' ? ' destacado' : ''}" href="#/descubrir?antojo=${k}">${icono[k]}${n}</a>`).join('')}
    </div>
  </section>

  <section aria-labelledby="t-reco">
    <div class="sec"><h2 id="t-reco">${conHistorial ? 'Recomendadas para ustedes' : 'Para empezar'}</h2></div>
    ${conHistorial ? '' : '<p class="ayuda">Aún no los conocemos: mientras más recetas califiquen, mejores serán estas sugerencias.</p>'}
    <div class="recos">${recoHtml}</div>
  </section>

  ${vistos.length ? `<section aria-labelledby="t-vis"><div class="sec"><h2 id="t-vis">Vistas hace poco</h2></div>
    <div class="chips envolver">${vistos.map(r => `<a class="chip" href="#/receta/${encodeURIComponent(r.id)}">${esc(r.nombre)}</a>`).join('')}</div></section>` : ''}

  <section aria-labelledby="t-ult">
    <div class="sec"><h2 id="t-ult">Lo último que cocinamos</h2><a href="#/calendario">Calendario</a></div>
    ${ultimos.length ? `<div class="carrusel">${tarjetas.join('')}</div>` : `<div class="tarjeta vacio"><div class="ic">${icono.olla}</div>
      <div><b>Todavía no hay preparaciones</b><p>Cuando registren algo que cocinaron, aparecerá aquí con su foto y calificación.</p></div></div>`}
  </section>

  <section aria-labelledby="t-sem">
    <div class="sec"><h2 id="t-sem">Esta semana</h2><a href="#/calendario?vista=semana">Planificar</a></div>
    <div class="semana">${semana(hoy, hechos, planes)}</div>
    <div class="leyenda"><span><i class="pt hecho"></i>Cocinado</span><span><i class="pt plan"></i>Planificado</span><span><i class="pt nada"></i>Sin registro</span></div>
  </section>`;
  return { html, montar: raiz => enlazarAvisoInstalar(raiz) };
}

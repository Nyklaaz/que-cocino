// Calendario gastronómico: vista mensual, vista semanal por comidas, día seleccionado y estadísticas.
import { todos, guardar, borrar } from './db.js';
import { registros, todasLasRecetas, urlFoto } from './datos.js';
import { COMIDAS } from './planificar.js';
import { estrellas } from './tarjeta.js';
import { icono } from './iconos.js';
import { esc, aviso, claveFecha, fechaDe } from './util.js';

const MESES = new Intl.DateTimeFormat('es-CL', { month: 'long', year: 'numeric' });
const LARGA = new Intl.DateTimeFormat('es-CL', { weekday: 'long', day: 'numeric', month: 'long' });
const CORTO = new Intl.DateTimeFormat('es-CL', { weekday: 'short', day: 'numeric' });
const mayus = s => s[0].toUpperCase() + s.slice(1);
const lunesDe = d => { const x = new Date(d); x.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return x; };
const sumar = (d, n) => { const x = new Date(d); x.setDate(d.getDate() + n); return x; };
const agrupar = (lista, clave) => lista.reduce((m, x) => m.set(x[clave], [...(m.get(x[clave]) || []), x]), new Map());

function estadisticas(regsMes, recetas) {
  if (!regsMes.length) return `<div class="tarjeta vacio"><div class="ic">${icono.calendario}</div><div><b>Sin preparaciones este mes</b><p>Las estadísticas aparecen cuando registren lo que cocinan.</p></div></div>`;
  const veces = [...agrupar(regsMes, 'recetaId')].map(([id, gs]) => ({ id, nombre: gs[0].nombre, n: gs.length, prom: gs.reduce((s, g) => s + g.estrellas, 0) / gs.length }));
  const masRepetido = [...veces].sort((a, b) => b.n - a.n)[0];
  const mejor = [...veces].sort((a, b) => b.prom - a.prom || b.n - a.n)[0];
  const cats = new Map();
  for (const g of regsMes) { const c = recetas.find(r => r.id === g.recetaId)?.categorias?.[0]; if (c) cats.set(c, (cats.get(c) || 0) + 1); }
  const cat = [...cats].sort((a, b) => b[1] - a[1])[0];
  const juntos = new Set(regsMes.filter(g => g.quien === 'juntos').map(g => g.fecha)).size;
  const dato = (n, t) => `<div class="stat"><b>${n}</b><span>${t}</span></div>`;
  return `<div class="stats">
    ${dato(regsMes.length, regsMes.length === 1 ? 'preparación' : 'preparaciones')}
    ${dato(juntos, juntos === 1 ? 'día cocinando juntos' : 'días cocinando juntos')}
    ${dato(esc(masRepetido.nombre), masRepetido.n > 1 ? `la más repetida (${masRepetido.n} veces)` : 'la más repetida')}
    ${dato(esc(mejor.nombre), `la mejor calificada (${String(Math.round(mejor.prom * 10) / 10).replace('.', ',')} ★)`)}
    ${cat ? dato(esc(cat[0]), 'la categoría más preparada') : ''}
  </div>`;
}

function itemPlan(p) {
  return `<li class="plan-item" data-plan="${esc(p.id)}">
    <div><span class="comida">${esc(p.comida)}</span><a href="#/receta/${encodeURIComponent(p.recetaId)}"><b>${esc(p.nombre)}</b></a>
      ${p.comentario ? `<p>${esc(p.comentario)}</p>` : ''}</div>
    <div class="plan-acc">
      <a class="b b-osc" href="#/cocinamos/${encodeURIComponent(p.recetaId)}?fecha=${p.fecha}&plan=${encodeURIComponent(p.id)}">La cocinamos</a>
      <label class="b b-claro mover">Mover<input type="date" data-mover="${esc(p.id)}" value="${p.fecha}" aria-label="Mover a otro día"></label>
      <a class="b b-claro" href="#/planificar/${encodeURIComponent(p.recetaId)}?plan=${encodeURIComponent(p.id)}">Editar</a>
      <button class="b b-peligro" type="button" data-quitar="${esc(p.id)}">Quitar</button>
    </div></li>`;
}

async function panelDia(fecha, regsDia, planesDia) {
  const items = [];
  for (const g of regsDia) {
    const url = await urlFoto(g.fotoId);
    items.push(`<li class="hecho-item">${url ? `<img src="${url}" alt="" loading="lazy">` : `<span class="ic-hecho">${icono.olla}</span>`}
      <div><a href="#/receta/${encodeURIComponent(g.recetaId)}"><b>${esc(g.nombre)}</b></a> ${estrellas(g.estrellas)}
      ${g.comentario ? `<p>${esc(g.comentario)}</p>` : ''}</div></li>`);
  }
  const orden = p => COMIDAS.indexOf(p.comida);
  return `<section class="tarjeta dia-panel" aria-live="polite">
    <h2>${esc(mayus(LARGA.format(fechaDe(fecha))))}</h2>
    ${items.length ? `<h3>Cocinaron</h3><ul class="dia-lista">${items.join('')}</ul>` : ''}
    ${planesDia.length ? `<h3>Planificado</h3><ul class="dia-lista">${[...planesDia].sort((a, b) => orden(a) - orden(b)).map(itemPlan).join('')}</ul>` : ''}
    ${!items.length && !planesDia.length ? '<p class="apagado">Sin registros este día.</p>' : ''}
    <a class="b b-claro" href="#/planificar/nueva?fecha=${fecha}">${icono.calendario}Planificar algo</a>
  </section>`;
}

export async function vistaCalendario(params) {
  const hoy = new Date();
  const vista = params.get('vista') === 'semana' ? 'semana' : 'mes';
  const sel = /^\d{4}-\d{2}-\d{2}$/.test(params.get('fecha') || '') ? params.get('fecha') : claveFecha(hoy);
  const dSel = fechaDe(sel);
  const [regs, planes, recetas] = await Promise.all([registros(), todos('plan'), todasLasRecetas()]);
  const regsPorDia = agrupar(regs, 'fecha'), planesPorDia = agrupar(planes, 'fecha');
  const url = (f, v = vista) => `#/calendario?vista=${v}&fecha=${f}`;

  let cuerpo;
  if (vista === 'mes') {
    const primero = new Date(dSel.getFullYear(), dSel.getMonth(), 1);
    const inicio = lunesDe(primero);
    const finMes = new Date(dSel.getFullYear(), dSel.getMonth() + 1, 0);
    const semanas = Math.ceil((((primero.getDay() + 6) % 7) + finMes.getDate()) / 7);
    let celdas = '';
    for (let n = 0; n < semanas * 7; n++) {
      const d = sumar(inicio, n), k = claveFecha(d);
      const fuera = d.getMonth() !== dSel.getMonth();
      const gs = regsPorDia.get(k) || [], ps = planesPorDia.get(k) || [];
      const foto = !fuera && gs.find(g => g.fotoId) ? await urlFoto(gs.find(g => g.fotoId).fotoId) : null;
      const estado = gs.length ? 'hecho' : ps.length ? 'plan' : 'nada';
      celdas += `<a class="celda ${estado}${fuera ? ' fuera' : ''}${k === claveFecha(hoy) ? ' hoy' : ''}${k === sel ? ' sel' : ''}" href="${url(k)}"
        aria-label="${esc(LARGA.format(d))}: ${{ hecho: 'cocinaron', plan: 'planificado', nada: 'sin registro' }[estado]}"${k === sel ? ' aria-current="date"' : ''}>
        ${foto ? `<img src="${foto}" alt="">` : ''}<span>${d.getDate()}</span>${!foto && estado !== 'nada' ? '<i class="pt"></i>' : ''}</a>`;
    }
    const mesAnt = claveFecha(new Date(dSel.getFullYear(), dSel.getMonth() - 1, 1)), mesSig = claveFecha(new Date(dSel.getFullYear(), dSel.getMonth() + 1, 1));
    const mesClave = sel.slice(0, 7);
    cuerpo = `
      <div class="cal-nav"><a href="${url(mesAnt)}" aria-label="Mes anterior">‹</a><h2>${esc(mayus(MESES.format(dSel)))}</h2><a href="${url(mesSig)}" aria-label="Mes siguiente">›</a></div>
      <div class="mes" role="grid">${['L', 'M', 'M', 'J', 'V', 'S', 'D'].map(x => `<span class="dsem">${x}</span>`).join('')}${celdas}</div>
      <div class="leyenda"><span><i class="pt hecho"></i>Cocinado</span><span><i class="pt plan"></i>Planificado</span><span><i class="pt nada"></i>Sin registro</span></div>
      ${await panelDia(sel, regsPorDia.get(sel) || [], planesPorDia.get(sel) || [])}
      <div class="sec"><h2>Este mes</h2></div>
      ${estadisticas(regs.filter(g => g.fecha.startsWith(mesClave)), recetas)}`;
  } else {
    const lunes = lunesDe(dSel);
    let filas = '';
    for (let n = 0; n < 7; n++) {
      const d = sumar(lunes, n), k = claveFecha(d);
      const gs = regsPorDia.get(k) || [], ps = planesPorDia.get(k) || [];
      filas += `<div class="sem-dia${k === claveFecha(hoy) ? ' hoy' : ''}"><a class="sem-fecha" href="${url(k, 'mes')}">${esc(mayus(CORTO.format(d).replace('.', '')))}</a>
        <div class="sem-slots">${COMIDAS.map(c => {
          const p = ps.filter(x => x.comida === c);
          return `<div class="slot"><span class="slot-c">${c}</span>${p.map(x => `<a class="slot-r" href="${url(k, 'mes')}">${esc(x.nombre)}</a>`).join('')
            || `<a class="slot-mas" href="#/planificar/nueva?fecha=${k}&comida=${c}" aria-label="Planificar ${c.toLowerCase()} del ${esc(LARGA.format(d))}">+</a>`}</div>`;
        }).join('')}</div>
        ${gs.length ? `<p class="sem-hecho">${icono.olla}Cocinaron: ${gs.map(g => esc(g.nombre)).join(', ')}</p>` : ''}</div>`;
    }
    cuerpo = `
      <div class="cal-nav"><a href="${url(claveFecha(sumar(lunes, -7)))}" aria-label="Semana anterior">‹</a>
        <h2>Semana del ${lunes.getDate()} al ${sumar(lunes, 6).getDate()} de ${esc(new Intl.DateTimeFormat('es-CL', { month: 'long' }).format(sumar(lunes, 6)))}</h2>
        <a href="${url(claveFecha(sumar(lunes, 7)))}" aria-label="Semana siguiente">›</a></div>
      <div class="semana-plan">${filas}</div>`;
  }

  const html = `
    <div class="fecha">Calendario</div><h1>Nuestra mesa</h1>
    <div class="vistas" role="tablist">
      <a class="chip" role="tab" href="${url(sel, 'mes')}" aria-pressed="${vista === 'mes'}" aria-selected="${vista === 'mes'}">Mes</a>
      <a class="chip" role="tab" href="${url(sel, 'semana')}" aria-pressed="${vista === 'semana'}" aria-selected="${vista === 'semana'}">Semana</a>
      ${sel !== claveFecha(hoy) ? `<a class="chip suave" href="${url(claveFecha(hoy))}">Hoy</a>` : ''}
    </div>
    ${cuerpo}`;

  const montar = raiz => {
    raiz.querySelectorAll('[data-quitar]').forEach(b => b.onclick = async () => {
      await borrar('plan', b.dataset.quitar);
      aviso('Quitado del calendario.');
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    });
    raiz.querySelectorAll('[data-mover]').forEach(inp => inp.onchange = async () => {
      if (!inp.value) return;
      const p = planes.find(x => x.id === inp.dataset.mover);
      await guardar('plan', { ...p, fecha: inp.value });
      aviso('Movido de día.');
      location.hash = url(inp.value);
    });
  };
  return { html, montar, titulo: 'Calendario' };
}

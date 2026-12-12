// Despensa digital y lista de compras.
import { todos, guardar, borrar } from './db.js';
import { obtenerReceta, nuevoId } from './datos.js';
import { icono } from './iconos.js';
import { esc, aviso, normalizar, claveFecha, fechaDe } from './util.js';

export const CATEGORIAS_COMPRA = ['Verduras y frutas', 'Carnes y pescados', 'Lácteos y huevos', 'Panadería', 'Abarrotes', 'Especias y condimentos', 'Otros'];
const UNIDADES = ['unidad', 'g', 'kg', 'ml', 'l', 'taza', 'cda', 'cdta', 'diente', 'paquete', 'lata', 'atado'];
const CLAVES = [
  ['Especias y condimentos', ['sal', 'pimienta', 'comino', 'oregano', 'aji de color', 'pimenton', 'curry', 'canela', 'vainilla', 'eneldo', 'romero', 'albahaca', 'cilantro', 'perejil', 'menta', 'jengibre', 'polvos de hornear', 'mostaza', 'soya', 'vinagre']],
  ['Carnes y pescados', ['carne', 'pollo', 'trutro', 'pechuga', 'lomo', 'posta', 'salmon', 'reineta', 'merluza', 'machas', 'camaron', 'tocino', 'panceta', 'osobuco']],
  ['Lácteos y huevos', ['leche', 'huevo', 'yema', 'queso', 'mantequilla', 'crema', 'manjar', 'yogur']],
  ['Panadería', ['pan', 'marraqueta', 'tortilla']],
  ['Verduras y frutas', ['choclo', 'zapallo', 'papa', 'cebolla', 'ajo', 'tomate', 'zanahoria', 'poroto', 'arveja', 'lechuga', 'pepino', 'palta', 'limon', 'pimenton rojo', 'champinon', 'platano', 'espinaca', 'camote']],
  ['Abarrotes', ['arroz', 'harina', 'azucar', 'aceite', 'pasta', 'spaghetti', 'tallarin', 'quinoa', 'pasas', 'aceituna', 'nuez', 'nueces', 'leche de coco', 'caldo', 'vino', 'mayonesa', 'manteca']],
];
export function categorizar(nombre) {
  const n = normalizar(nombre);
  for (const [cat, palabras] of CLAVES) if (palabras.some(p => n.includes(p))) return cat;
  return 'Otros';
}

const num = c => (c == null ? '' : String(Math.round(c * 100) / 100).replace('.', ','));
const mismo = (a, b) => normalizar(a.nombre) === normalizar(b.nombre) && (a.unidad || '') === (b.unidad || '');

// Agrega ingredientes a la lista sumando los repetidos.
export async function agregarALista(items, origen) {
  const lista = await todos('compras');
  for (const it of items) {
    const ya = lista.find(x => !x.comprado && mismo(x, it));
    if (ya) {
      ya.cantidad = ya.cantidad != null && it.cantidad != null ? ya.cantidad + it.cantidad : ya.cantidad ?? it.cantidad;
      ya.origen = [...new Set([...(ya.origen || []), origen])];
      if (it.nota && !ya.nota) ya.nota = it.nota;
      await guardar('compras', ya);
    } else {
      const nuevo = { id: nuevoId('c'), nombre: it.nombre, cantidad: it.cantidad, unidad: it.unidad, categoria: categorizar(it.nombre), comprado: false, origen: [origen], nota: it.nota || '', creado: new Date().toISOString() };
      lista.push(nuevo);
      await guardar('compras', nuevo);
    }
  }
}

// Ingredientes de una receta escalados, descontando lo que hay en la despensa.
// Si se pasa `despensa`, lo usado se descuenta de esa copia (para varias recetas seguidas).
export async function ingredientesFaltantes(receta, porciones = receta.porciones, despensa = null) {
  despensa ??= (await todos('despensa')).map(d => ({ ...d }));
  const f = porciones / receta.porciones;
  const res = [];
  for (const x of receta.ingredientes) {
    const it = { nombre: x.n, cantidad: x.c == null ? null : x.c * f, unidad: x.c == null ? '' : x.u || 'unidad' };
    const hay = despensa.filter(d => (d.cantidad == null || d.cantidad > 0) && normalizar(d.nombre) === normalizar(it.nombre) || normalizar(it.nombre).includes(normalizar(d.nombre)) && normalizar(d.nombre).length > 3);
    if (hay.length) {
      const igual = hay.find(d => (d.unidad || '') === it.unidad && d.cantidad != null && it.cantidad != null);
      if (igual) {
        const usa = Math.min(igual.cantidad, it.cantidad);
        igual.cantidad -= usa;
        it.cantidad -= usa;
        if (it.cantidad <= 0) continue;
      }
      else { if (it.cantidad == null) continue; it.nota = 'Tienen algo en la despensa'; }
    }
    res.push(it);
  }
  return res;
}

function vence(d) {
  if (!d.vence) return '';
  const dias = Math.round((fechaDe(d.vence) - fechaDe(claveFecha(new Date()))) / 86400000);
  if (dias < 0) return '<span class="vence mal">Vencido</span>';
  if (dias <= 3) return `<span class="vence">Vence ${dias === 0 ? 'hoy' : dias === 1 ? 'mañana' : `en ${dias} días`}</span>`;
  return `<span class="vence ok">Vence el ${esc(new Intl.DateTimeFormat('es-CL', { day: 'numeric', month: 'short' }).format(fechaDe(d.vence)))}</span>`;
}

function formAgregar(tipo) {
  return `<form class="tarjeta agregar" id="f-add" novalidate>
    <label class="campo"><span>${tipo === 'despensa' ? 'Ingrediente que tienen' : 'Producto'} *</span><input name="nombre" maxlength="60" required autocomplete="off"></label>
    <div class="grilla-filtros tres">
      <label class="campo"><span>Cantidad</span><input name="cantidad" inputmode="decimal" placeholder="Ej.: 2"></label>
      <label class="campo"><span>Unidad</span><select name="unidad">${UNIDADES.map(u => `<option>${u}</option>`).join('')}</select></label>
      <label class="campo"><span>Categoría</span><select name="categoria"><option value="">Automática</option>${CATEGORIAS_COMPRA.map(c => `<option>${c}</option>`).join('')}</select></label>
      ${tipo === 'despensa' ? '<label class="campo"><span>Vence (opcional)</span><input type="date" name="vence"></label>' : ''}
    </div>
    <p class="error" id="error" role="alert"></p>
    <button class="b b-osc" type="submit">Agregar</button>
  </form>`;
}

export async function vistaCompras(params) {
  const ver = params.get('ver') === 'despensa' ? 'despensa' : 'lista';
  const almacen = ver === 'despensa' ? 'despensa' : 'compras';
  const items = await todos(almacen);
  const porCat = CATEGORIAS_COMPRA.map(c => [c, items.filter(x => (x.categoria || 'Otros') === c)
    .sort((a, b) => (a.comprado - b.comprado) || a.nombre.localeCompare(b.nombre, 'es'))]).filter(([, l]) => l.length);
  const comprados = items.filter(x => x.comprado).length;

  const fila = x => `<li class="item${x.comprado ? ' comprado' : ''}" data-id="${esc(x.id)}">
    ${ver === 'lista' ? `<label class="check"><input type="checkbox" data-comprado${x.comprado ? ' checked' : ''}><span class="nombre">${esc(x.nombre)}</span></label>` : `<span class="nombre">${esc(x.nombre)}</span>`}
    ${x.nota ? `<small class="nota-item">${esc(x.nota)}</small>` : ''}${ver === 'despensa' ? vence(x) : ''}
    <input class="cant-input" data-cant value="${esc(num(x.cantidad))}" inputmode="decimal" aria-label="Cantidad de ${esc(x.nombre)}" placeholder="—">
    <span class="unidad">${esc(x.cantidad == null ? '' : x.unidad === 'unidad' ? 'u.' : x.unidad || '')}</span>
    <button class="quitar-item" type="button" data-borrar aria-label="Eliminar ${esc(x.nombre)}">✕</button></li>`;

  const html = `
    <div class="fecha">${ver === 'despensa' ? 'Despensa' : 'Lista de compras'}</div>
    <h1>${ver === 'despensa' ? 'Lo que tenemos' : 'Para comprar'}</h1>
    <div class="vistas" role="tablist">
      <a class="chip" role="tab" href="#/compras" aria-pressed="${ver === 'lista'}" aria-selected="${ver === 'lista'}">Lista de compras</a>
      <a class="chip" role="tab" href="#/compras?ver=despensa" aria-pressed="${ver === 'despensa'}" aria-selected="${ver === 'despensa'}">Despensa</a>
    </div>
    ${ver === 'lista' ? `<div class="btns acciones-lista">
      <button class="b b-claro" id="generar" type="button">${icono.calendario}Desde lo planificado (7 días)</button>
      ${comprados ? `<button class="b b-claro" id="a-despensa" type="button">${icono.compras}Pasar comprados a la despensa (${comprados})</button>` : ''}
    </div>` : `<a class="b b-claro" href="#/descubrir?antojo=despensa">${icono.descubrir}Ver recetas con lo que tenemos</a>`}
    ${formAgregar(ver)}
    ${porCat.length ? porCat.map(([c, l]) => `<section class="grupo"><h2 class="grupo-t">${esc(c)}</h2><ul class="tarjeta items">${l.map(fila).join('')}</ul></section>`).join('')
      : `<div class="tarjeta vacio"><div class="ic">${icono.compras}</div><div><b>${ver === 'despensa' ? 'La despensa está vacía' : 'La lista está vacía'}</b>
        <p>${ver === 'despensa' ? 'Anoten lo que tienen en casa para que la app les proponga recetas con eso.' : 'Agreguen productos, súmenlos desde una receta o generen la lista desde lo planificado.'}</p></div></div>`}
    ${ver === 'lista' && comprados ? '<button class="b b-peligro" id="limpiar-comprados" type="button">Borrar los comprados</button>' : ''}`;

  const montar = raiz => {
    const recargar = () => window.dispatchEvent(new HashChangeEvent('hashchange'));
    raiz.querySelector('#f-add').addEventListener('submit', async e => {
      e.preventDefault();
      const d = new FormData(e.target);
      const nombre = d.get('nombre').trim();
      const c = d.get('cantidad').trim() ? Number(d.get('cantidad').replace(',', '.')) : null;
      if (!nombre) { raiz.querySelector('#error').textContent = 'Escriban el nombre.'; return; }
      if (c != null && (!isFinite(c) || c <= 0)) { raiz.querySelector('#error').textContent = 'La cantidad debe ser un número mayor que cero.'; return; }
      const item = { nombre: nombre[0].toUpperCase() + nombre.slice(1), cantidad: c, unidad: c == null ? '' : d.get('unidad'), categoria: d.get('categoria') || categorizar(nombre) };
      if (ver === 'despensa') {
        const ya = items.find(x => mismo(x, item));
        if (ya && ya.cantidad != null && c != null) await guardar('despensa', { ...ya, cantidad: ya.cantidad + c, vence: d.get('vence') || ya.vence || '' });
        else await guardar('despensa', { id: nuevoId('d'), ...item, vence: d.get('vence') || '', creado: new Date().toISOString() });
      } else {
        await guardar('compras', { id: nuevoId('c'), ...item, comprado: false, origen: ['manual'], nota: '', creado: new Date().toISOString() });
      }
      aviso('Agregado.');
      recargar();
    });
    raiz.querySelectorAll('.item').forEach(li => {
      const x = items.find(i => i.id === li.dataset.id);
      li.querySelector('[data-borrar]').onclick = async () => { await borrar(almacen, x.id); recargar(); };
      li.querySelector('[data-cant]').onchange = async e => {
        const v = e.target.value.trim();
        const c = v ? Number(v.replace(',', '.')) : null;
        if (c != null && (!isFinite(c) || c < 0)) { e.target.value = num(x.cantidad); aviso('Cantidad no válida.'); return; }
        if (c === 0 && ver === 'despensa') { await borrar('despensa', x.id); aviso('Se acabó: quitado de la despensa.'); recargar(); return; }
        await guardar(almacen, { ...x, cantidad: c, unidad: c == null ? '' : x.unidad || 'unidad' });
      };
      const chk = li.querySelector('[data-comprado]');
      if (chk) chk.onchange = async () => { await guardar('compras', { ...x, comprado: chk.checked }); recargar(); };
    });
    raiz.querySelector('#generar')?.addEventListener('click', async () => {
      const desde = claveFecha(new Date()), hasta = claveFecha(new Date(Date.now() + 6 * 86400000));
      const planes = (await todos('plan')).filter(p => p.fecha >= desde && p.fecha <= hasta);
      if (!planes.length) { aviso('No hay comidas planificadas para los próximos 7 días.'); return; }
      // Rehace lo generado antes desde planes (sin tocar lo agregado a mano ni lo ya comprado).
      for (const x of await todos('compras')) if (!x.comprado && x.origen?.length && x.origen.every(o => o.startsWith('plan:'))) await borrar('compras', x.id);
      const reserva = (await todos('despensa')).map(d => ({ ...d }));
      let n = 0;
      for (const p of planes) {
        const r = await obtenerReceta(p.recetaId);
        if (!r) continue;
        await agregarALista(await ingredientesFaltantes(r, r.porciones, reserva), `plan:${p.id}`);
        n++;
      }
      aviso(`Lista actualizada con ${n} ${n === 1 ? 'receta planificada' : 'recetas planificadas'}.`);
      recargar();
    });
    raiz.querySelector('#a-despensa')?.addEventListener('click', async () => {
      const despensa = await todos('despensa');
      for (const x of items.filter(i => i.comprado)) {
        const ya = despensa.find(d => mismo(d, x));
        if (ya && ya.cantidad != null && x.cantidad != null) await guardar('despensa', { ...ya, cantidad: ya.cantidad + x.cantidad });
        else if (!ya) await guardar('despensa', { id: nuevoId('d'), nombre: x.nombre, cantidad: x.cantidad, unidad: x.unidad, categoria: x.categoria, vence: '', creado: new Date().toISOString() });
        await borrar('compras', x.id);
      }
      aviso('Comprados pasados a la despensa.');
      recargar();
    });
    raiz.querySelector('#limpiar-comprados')?.addEventListener('click', async () => {
      for (const x of items.filter(i => i.comprado)) await borrar('compras', x.id);
      recargar();
    });
  };
  return { html, montar, titulo: ver === 'despensa' ? 'Despensa' : 'Compras' };
}

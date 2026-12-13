// Respaldo en un archivo: se descarga todo lo compartido (con o sin fotos) y se puede restaurar sin borrar nada.
import { todos, guardar } from './db.js';
import { recetaValida } from './datos.js';

const ALMACENES = ['ajustes', 'recetas', 'registros', 'plan', 'despensa', 'compras', 'marcas', 'fotos'];
const SOLO_LOCAL = new Set(['sesion', 'nube', 'dispositivo', 'recientes', 'busquedas']);   // nunca van al respaldo (la sesión es privada)
export const VERSION_RESPALDO = 1;

const aTexto = blob => new Promise((ok, mal) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => mal(r.error); r.readAsDataURL(blob); });

export async function crearRespaldo({ fotos = true } = {}) {
  const datos = { app: 'que-cocino', version: VERSION_RESPALDO, creado: new Date().toISOString(), almacenes: {} };
  for (const a of ALMACENES) {
    let lista = await todos(a);
    if (a === 'ajustes') lista = lista.filter(x => !SOLO_LOCAL.has(x.id));
    if (a === 'fotos') lista = fotos ? await Promise.all(lista.filter(f => f.blob).map(async f => ({ id: f.id, creado: f.creado, imagen: await aTexto(f.blob) }))) : [];
    datos.almacenes[a] = lista;
  }
  return new Blob([JSON.stringify(datos)], { type: 'application/json' });
}

export function descargar(blob, nombre) {
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: nombre });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

export async function leerRespaldo(archivo) {
  let d;
  try { d = JSON.parse(await archivo.text()); } catch { throw new Error('El archivo no es un respaldo válido.'); }
  if (d?.app !== 'que-cocino' || typeof d.almacenes !== 'object') throw new Error('Este archivo no es un respaldo de ¿Qué Cocino?.');
  if (d.version > VERSION_RESPALDO) throw new Error('Este respaldo viene de una versión más nueva de la app. Actualicen la app y vuelvan a intentarlo.');
  return d;
}

export const resumenRespaldo = d => ({
  recetas: d.almacenes.recetas?.length || 0, registros: d.almacenes.registros?.length || 0, plan: d.almacenes.plan?.length || 0,
  despensa: d.almacenes.despensa?.length || 0, compras: d.almacenes.compras?.length || 0, fotos: d.almacenes.fotos?.length || 0,
  total: ALMACENES.reduce((s, a) => s + (d.almacenes[a]?.length || 0), 0), fecha: d.creado,
});

// Agrega o reemplaza elementos con el mismo identificador; no borra nada. Lo restaurado se sincroniza con la pareja.
export async function restaurar(d) {
  let n = 0;
  for (const a of ALMACENES) {
    for (const x of d.almacenes[a] || []) {
      if (!x?.id || (a === 'ajustes' && SOLO_LOCAL.has(x.id))) continue;
      if (a === 'recetas' && !recetaValida(x)) continue;   // no se restauran recetas incompletas
      if (a === 'fotos') {
        if (!x.imagen) continue;
        await guardar('fotos', { id: x.id, creado: x.creado, blob: await (await fetch(x.imagen)).blob() });
      } else await guardar(a, x);
      n++;
    }
  }
  return n;
}

// Acceso a recetas (base + propias), marcas, fotos y registros.
import { RECETAS_BASE } from './recetas-base.js';
import { obtener, todos, guardar, borrar } from './db.js';

export const esPropia = r => r?.origen === 'propia';
export const nuevoId = p => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

// Una receta propia con datos incompletos (respaldo dañado, otra versión de la app) no debe romper las pantallas: se omite.
export const recetaValida = r => !!r && typeof r.id === 'string' && typeof r.nombre === 'string'
  && Array.isArray(r.ingredientes) && Array.isArray(r.pasos) && Array.isArray(r.categorias) && Number.isFinite(r.porciones);
const registroValido = g => !!g && typeof g.id === 'string' && typeof g.recetaId === 'string' && typeof g.fecha === 'string' && Number.isFinite(g.estrellas);
const descartar = (que, x) => { console.warn(`${que} con datos incompletos, se omite:`, x?.id); return false; };

export async function todasLasRecetas() {
  const propias = (await todos('recetas')).filter(r => recetaValida(r) || descartar('Receta propia', r));
  return [...propias, ...RECETAS_BASE];
}
export async function obtenerReceta(id) {
  const base = RECETAS_BASE.find(r => r.id === id);
  if (base) return base;
  const propia = await obtener('recetas', id);
  return recetaValida(propia) ? propia : null;
}

// ---- Marcas por receta: favorita, por probar y etiquetas ----
export async function marcas() {
  return new Map((await todos('marcas')).map(m => [m.id, m]));
}
export async function marca(id) {
  return (await obtener('marcas', id)) || { id, favorita: false, pendiente: false, etiquetas: [] };
}
export const guardarMarca = m => guardar('marcas', m);

// Las favoritas de la etapa 3 vivían en ajustes; se pasan a marcas una sola vez.
export async function migrar() {
  const viejas = await obtener('ajustes', 'favoritas');
  if (!viejas) return;
  for (const id of viejas.ids) { const m = await marca(id); m.favorita = true; await guardarMarca(m); }
  await borrar('ajustes', 'favoritas');
}

// ---- Fotos: se comprimen y se guardan en el teléfono ----
const urls = [];
export function liberarUrls() { urls.splice(0).forEach(u => URL.revokeObjectURL(u)); }

export async function urlFoto(id) {
  if (!id) return null;
  const f = await obtener('fotos', id);
  // Foto subida por la pareja: se baja la primera vez que se necesita.
  const blob = f?.blob || (f && navigator.onLine ? await (await import('./nube.js')).bajarFoto(id) : null);
  if (!blob) return null;
  const u = URL.createObjectURL(blob);
  urls.push(u);
  return u;
}

async function comprimir(archivo, max = 1280, calidad = 0.8) {
  const img = await createImageBitmap(archivo);
  const s = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * s);
  c.height = Math.round(img.height * s);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  img.close?.();
  return new Promise((ok, mal) => c.toBlob(b => (b ? ok(b) : mal(new Error('No se pudo procesar la foto'))), 'image/jpeg', calidad));
}

export async function guardarFoto(archivo) {
  if (!archivo?.type?.startsWith('image/')) throw new Error('El archivo no es una imagen');
  const blob = await comprimir(archivo);
  const id = nuevoId('f');
  await guardar('fotos', { id, blob, creado: new Date().toISOString() });
  return id;
}

// ---- Registros de lo que cocinaron ----
export async function registros() {
  return (await todos('registros')).filter(g => registroValido(g) || descartar('Registro', g)).sort((a, b) => `${b.fecha}${b.creado}`.localeCompare(`${a.fecha}${a.creado}`));
}

// Foto más reciente de cada receta: la de su último registro con foto o la de la receta propia.
export function mapaFotos(recetas, regs) {
  const m = new Map();
  for (const r of recetas) if (r.fotoId) m.set(r.id, r.fotoId);
  for (const g of [...regs].reverse()) if (g.fotoId) m.set(g.recetaId, g.fotoId);
  return m;
}
export async function urlsPara(ids, mapa) {
  const res = new Map();
  for (const id of ids) if (mapa.has(id)) res.set(id, await urlFoto(mapa.get(id)));
  return res;
}

export async function eliminarRecetaPropia(id) {
  const r = await obtener('recetas', id);
  if (!esPropia(r)) return;
  const regs = (await todos('registros')).filter(g => g.recetaId === id);
  for (const g of regs) { if (g.fotoId) await borrar('fotos', g.fotoId); await borrar('registros', g.id); }
  if (r.fotoId) await borrar('fotos', r.fotoId);
  await borrar('marcas', id);
  await borrar('recetas', id);
}

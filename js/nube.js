// Modo pareja: cuenta, hogar compartido y sincronización con Supabase (sin dependencias, vía su API REST).
import { obtener, guardarLocal, borrarLocal, aplicarRemoto, borrarRemoto, pendientes, quitarPendiente, marcarTodoPendiente, alCambiar } from './db.js';

// El perfil (nombres) de quien se une lo trae el hogar: se descarta el cambio local pendiente.
async function descartarPerfilLocal() {
  const p = await obtener('pendientes', 'ajustes|perfil');
  if (p) await quitarPendiente(p);
}

// La clave publicable está hecha para ir en apps públicas; la seguridad la dan las reglas RLS del servidor.
export const NUBE = { url: 'https://baxgyjkcbufksqtottdf.supabase.co', clave: 'sb_publishable_-nYKh0wXmzTq5QPYzkbwCQ_0XCPcA2E' };

const MENSAJES = [
  [/invalid login credentials/i, 'Correo o contraseña incorrectos.'],
  [/already registered|already exists/i, 'Ese correo ya tiene cuenta: usen "Entrar".'],
  [/password should be at least|weak password/i, 'La contraseña es muy corta o débil: usen al menos 8 caracteres.'],
  [/signups not allowed|signup is disabled/i, 'Ya no se permiten cuentas nuevas en este hogar.'],
  [/unable to validate email|invalid email/i, 'Revisen el correo: no es válido.'],
  [/Código no válido/i, 'Ese código no existe. Revisen las 6 letras.'],
  [/ya tiene dos integrantes/i, 'Ese hogar ya tiene dos integrantes.'],
  [/Ya pertenece a un hogar/i, 'Esta cuenta ya pertenece a un hogar.'],
  [/rate limit|too many/i, 'Demasiados intentos. Esperen un momento.'],
];
const traducir = m => (MENSAJES.find(([re]) => re.test(m))?.[1]) || m;

async function pedir(ruta, { metodo = 'GET', cuerpo, cabeceras = {}, token, crudo = false } = {}) {
  let r;
  try {
    r = await fetch(NUBE.url + ruta, {
      method: metodo,
      headers: { apikey: NUBE.clave, ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(cuerpo !== undefined && !(cuerpo instanceof Blob) ? { 'Content-Type': 'application/json' } : {}), ...cabeceras },
      body: cuerpo === undefined ? undefined : cuerpo instanceof Blob ? cuerpo : JSON.stringify(cuerpo),
    });
  } catch {
    throw new Error('Sin conexión con el servidor.');
  }
  if (crudo && r.ok) return r;
  const texto = await r.text();
  const datos = texto ? (() => { try { return JSON.parse(texto); } catch { return texto; } })() : null;
  if (!r.ok) throw new Error(traducir(datos?.msg || datos?.message || datos?.error_description || datos?.error || `Error ${r.status}`));
  return datos;
}

// ---- Sesión ----
async function guardarSesion(d) {
  const s = { id: 'sesion', access_token: d.access_token, refresh_token: d.refresh_token, expira: Date.now() + (d.expires_in || 3600) * 1000, usuario: { id: d.user?.id, email: d.user?.email } };
  await guardarLocal('ajustes', s);
  return s;
}
export async function sesion() {
  let s = await obtener('ajustes', 'sesion');
  if (!s) return null;
  if (Date.now() > s.expira - 60000) {
    try {
      s = await guardarSesion({ ...(await pedir('/auth/v1/token?grant_type=refresh_token', { metodo: 'POST', cuerpo: { refresh_token: s.refresh_token } })), user: s.usuario });
    } catch (e) {
      if (/conexión/.test(e.message)) return null;
      await borrarLocal('ajustes', 'sesion');
      return null;
    }
  }
  return s;
}
export async function registrar(email, clave) {
  const d = await pedir('/auth/v1/signup', { metodo: 'POST', cuerpo: { email, password: clave } });
  if (!d?.access_token) throw new Error('La cuenta se creó, pero el servidor pide confirmar el correo. Revisen que "Confirm email" esté desactivado.');
  return guardarSesion(d);
}
export async function entrar(email, clave) {
  return guardarSesion(await pedir('/auth/v1/token?grant_type=password', { metodo: 'POST', cuerpo: { email, password: clave } }));
}
export async function salir() {
  const s = await obtener('ajustes', 'sesion');
  if (s) pedir('/auth/v1/logout', { metodo: 'POST', token: s.access_token }).catch(() => {});
  await borrarLocal('ajustes', 'sesion');
  await borrarLocal('ajustes', 'nube');
}

// ---- Hogar ----
export const estadoNube = () => obtener('ajustes', 'nube');

async function rpc(nombre, cuerpo = {}) {
  const s = await sesion();
  if (!s) throw new Error('Inicien sesión primero.');
  return pedir(`/rest/v1/rpc/${nombre}`, { metodo: 'POST', cuerpo, token: s.access_token });
}

// Si la cuenta ya pertenece a un hogar (por ejemplo, en un teléfono nuevo), lo recupera.
export async function recuperarHogar() {
  const s = await sesion();
  if (!s) return null;
  const m = await pedir(`/rest/v1/miembros?user_id=eq.${s.usuario.id}&select=hogar_id,integrante,hogares(codigo)`, { token: s.access_token });
  if (!m?.length) return null;
  const nube = { id: 'nube', hogarId: m[0].hogar_id, codigo: m[0].hogares?.codigo, integrante: m[0].integrante, marca: null, ultima: null };
  await guardarLocal('ajustes', nube);
  await descartarPerfilLocal();
  await marcarTodoPendiente(['ajustes|perfil']);
  return nube;
}
export async function crearHogar() {
  const h = await rpc('crear_hogar');
  const nube = { id: 'nube', hogarId: h.id, codigo: h.codigo, integrante: 'a', marca: null, ultima: null };
  await guardarLocal('ajustes', nube);
  await marcarTodoPendiente();
  return nube;
}
export async function unirseHogar(codigo) {
  const hogarId = await rpc('unirse_hogar', { p_codigo: codigo.trim().toUpperCase() });
  const nube = { id: 'nube', hogarId, codigo: codigo.trim().toUpperCase(), integrante: 'b', marca: null, ultima: null };
  await guardarLocal('ajustes', nube);
  await descartarPerfilLocal();
  await marcarTodoPendiente(['ajustes|perfil']);
  return nube;
}
export async function miembros() {
  const s = await sesion(), n = await estadoNube();
  if (!s || !n) return [];
  return pedir(`/rest/v1/miembros?hogar_id=eq.${n.hogarId}&select=integrante`, { token: s.access_token });
}

// ---- Fotos en el almacenamiento privado del hogar ----
const rutaFoto = (n, id) => `/storage/v1/object/fotos/${n.hogarId}/${encodeURIComponent(id)}.jpg`;
export async function bajarFoto(id) {
  const s = await sesion(), n = await estadoNube();
  if (!s || !n) return null;
  try {
    const r = await pedir(rutaFoto(n, id).replace('/object/', '/object/authenticated/'), { token: s.access_token, crudo: true });
    const blob = await r.blob();
    const meta = (await obtener('fotos', id)) || { id };
    await aplicarRemoto('fotos', { ...meta, blob });
    return blob;
  } catch { return null; }
}

// ---- Utilidades de sincronización ----
// Texto estable de un objeto, con las claves ordenadas (Postgres devuelve el JSON con otro orden de claves).
export const canon = x => JSON.stringify(x, (_, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map(k => [k, v[k]])) : v));
// Se pide un poco antes de la última marca: la hora la pone el servidor al empezar cada operación y un cambio podría llegar tarde.
export const MARGEN_MS = 10000;
export const atras = (iso, ms = MARGEN_MS) => { const f = Date.parse(iso); return Number.isNaN(f) ? iso : new Date(f - ms).toISOString(); };

async function anotarEstado(error) {
  const n = await estadoNube();
  if (!n) return;
  const nuevo = error ? { msg: String(error).slice(0, 200), hora: new Date().toISOString() } : null;
  if (canon(nuevo?.msg) !== canon(n.error?.msg)) await guardarLocal('ajustes', { ...n, error: nuevo });
}

// ---- Sincronización ----
let enCurso = null;
export function sincronizar() {
  enCurso ??= sincronizarAhora().finally(() => { enCurso = null; });
  return enCurso;
}

async function sincronizarAhora() {
  const s = await sesion(), n = await estadoNube();
  if (!s || !n || !navigator.onLine) return { estado: 'sin-conexion' };
  const token = s.access_token;
  const pend = new Map((await pendientes()).map(p => [p.id, p]));
  let bajados = 0;

  // 1) Bajar lo que cambió en el servidor desde la última vez (si algo local está pendiente, gana lo local).
  //    Solo cuenta como "recibido" lo que de verdad es distinto de lo que ya hay aquí.
  let marca = n.marca;
  let desde = n.marca ? atras(n.marca) : null;
  for (;;) {
    const filtro = desde ? `&actualizado=gt.${encodeURIComponent(desde)}` : '';
    const lote = await pedir(`/rest/v1/documentos?hogar_id=eq.${n.hogarId}${filtro}&select=almacen,id,datos,borrado,actualizado&order=actualizado.asc&limit=500`, { token });
    for (const d of lote) {
      marca = desde = d.actualizado;
      if (pend.has(`${d.almacen}|${d.id}`)) continue;
      const local = await obtener(d.almacen, d.id);
      if (d.borrado) { if (local) { await borrarRemoto(d.almacen, d.id); bajados++; } continue; }
      if (d.almacen === 'fotos') {
        if (local && canon({ id: local.id, creado: local.creado }) === canon(d.datos)) continue;
        await aplicarRemoto('fotos', { ...d.datos, blob: local?.blob });
      } else {
        if (local && canon(local) === canon(d.datos)) continue;
        await aplicarRemoto(d.almacen, d.datos);
      }
      bajados++;
    }
    if (lote.length < 500) break;
  }

  // 2) Subir lo pendiente.
  const filas = [], hechos = [];
  for (const p of pend.values()) {
    const obj = p.borrado ? null : await obtener(p.almacen, p.docId);
    if (p.almacen === 'fotos') {
      if (obj?.blob) await pedir(rutaFoto(n, p.docId), { metodo: 'POST', cuerpo: obj.blob, cabeceras: { 'Content-Type': 'image/jpeg', 'x-upsert': 'true' }, token });
      else if (!obj) await pedir(rutaFoto(n, p.docId), { metodo: 'DELETE', token }).catch(() => {});
    }
    const datos = obj ? (p.almacen === 'fotos' ? { id: obj.id, creado: obj.creado } : obj) : null;
    filas.push({ hogar_id: n.hogarId, almacen: p.almacen, id: p.docId, datos, borrado: !obj });
    hechos.push(p);
  }
  for (let i = 0; i < filas.length; i += 200) {
    await pedir('/rest/v1/documentos', { metodo: 'POST', cuerpo: filas.slice(i, i + 200), cabeceras: { Prefer: 'resolution=merge-duplicates,return=minimal' }, token });
  }
  for (const p of hechos) await quitarPendiente(p);

  await guardarLocal('ajustes', { ...(await estadoNube()), marca, ultima: new Date().toISOString(), error: null });
  return { estado: 'ok', bajados, subidos: filas.length };
}

// Sincroniza al abrir, al volver a la app, al recuperar conexión, cada minuto y poco después de cada cambio.
export function iniciarSincronizacion(alTraerCambios) {
  let espera;
  const correr = async () => {
    try {
      const r = await sincronizar();
      if (r?.bajados) alTraerCambios?.(r);
    } catch (e) { console.warn('Sincronización:', e.message); await anotarEstado(e.message).catch(() => {}); }
  };
  alCambiar(() => { clearTimeout(espera); espera = setTimeout(correr, 2500); });
  window.addEventListener('online', correr);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') correr(); });
  setInterval(() => { if (document.visibilityState === 'visible') correr(); }, 60000);
  correr();
}

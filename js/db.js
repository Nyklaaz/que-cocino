// Persistencia local en IndexedDB. Cada cambio local queda anotado en "pendientes" para sincronizarlo con la pareja.
const NOMBRE = 'que-cocino';
const VERSION = 3;
const ALMACENES = ['ajustes', 'recetas', 'registros', 'plan', 'despensa', 'compras', 'marcas', 'fotos', 'pendientes'];
// Ajustes que nunca salen del teléfono.
const SOLO_LOCAL = new Set(['sesion', 'nube', 'dispositivo', 'recientes', 'busquedas']);
export const SINCRONIZADOS = ['recetas', 'registros', 'plan', 'despensa', 'compras', 'marcas', 'fotos', 'ajustes'];
export const seSincroniza = (almacen, id) => SINCRONIZADOS.includes(almacen) && !(almacen === 'ajustes' && SOLO_LOCAL.has(id));

let conexion;
const oyentes = new Set();
export const alCambiar = fn => oyentes.add(fn);

function abrir() {
  conexion ??= new Promise((ok, mal) => {
    const r = indexedDB.open(NOMBRE, VERSION);
    r.onupgradeneeded = () => {
      const db = r.result;
      for (const a of ALMACENES) if (!db.objectStoreNames.contains(a)) db.createObjectStore(a, { keyPath: 'id' });
    };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => mal(r.error);
  });
  return conexion;
}

async function operar(almacenes, modo, accion) {
  const db = await abrir();
  return new Promise((ok, mal) => {
    const t = db.transaction(almacenes, modo);
    const peticion = accion(t);
    t.oncomplete = () => ok(peticion?.result);
    t.onerror = () => mal(t.error);
    t.onabort = () => mal(t.error);
  });
}

export const obtener = (almacen, id) => operar(almacen, 'readonly', t => t.objectStore(almacen).get(id));
export const todos = almacen => operar(almacen, 'readonly', t => t.objectStore(almacen).getAll());

function anotar(t, almacen, id, borrado) {
  if (seSincroniza(almacen, id)) t.objectStore('pendientes').put({ id: `${almacen}|${id}`, almacen, docId: id, borrado, t: Date.now() });
}
const avisar = () => oyentes.forEach(fn => fn());

// Cambios hechos por la pareja en este teléfono: se guardan y quedan pendientes de subir.
export async function guardar(almacen, objeto) {
  const r = await operar([almacen, 'pendientes'], 'readwrite', t => { anotar(t, almacen, objeto.id, false); return t.objectStore(almacen).put(objeto); });
  if (seSincroniza(almacen, objeto.id)) avisar();
  return r;
}
export async function borrar(almacen, id) {
  const r = await operar([almacen, 'pendientes'], 'readwrite', t => { anotar(t, almacen, id, true); return t.objectStore(almacen).delete(id); });
  if (seSincroniza(almacen, id)) avisar();
  return r;
}

// Cambios que llegan de la nube: se aplican sin volver a marcarlos como pendientes.
export const aplicarRemoto = (almacen, objeto) => operar(almacen, 'readwrite', t => t.objectStore(almacen).put(objeto));
export const borrarRemoto = (almacen, id) => operar(almacen, 'readwrite', t => t.objectStore(almacen).delete(id));
export const guardarLocal = aplicarRemoto;
export const borrarLocal = borrarRemoto;

export const pendientes = () => todos('pendientes');
export async function quitarPendiente(p) {
  const actual = await obtener('pendientes', p.id);
  if (actual && actual.t === p.t) await operar('pendientes', 'readwrite', t => t.objectStore('pendientes').delete(p.id));
}
// Al unirse a un hogar: todo lo local se sube una vez.
export async function marcarTodoPendiente(excepto = []) {
  for (const a of SINCRONIZADOS) {
    for (const o of await todos(a)) {
      if (!seSincroniza(a, o.id) || excepto.includes(`${a}|${o.id}`)) continue;
      await operar('pendientes', 'readwrite', t => { anotar(t, a, o.id, false); });
    }
  }
}

// Pide al navegador que no borre los datos si falta espacio.
export const pedirPersistencia = () => navigator.storage?.persist?.() ?? Promise.resolve(false);

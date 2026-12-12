// Persistencia local en IndexedDB. Todo queda en el teléfono; la sincronización de pareja llega en la etapa 7.
const NOMBRE = 'que-cocino';
const VERSION = 2;
const ALMACENES = ['ajustes', 'recetas', 'registros', 'plan', 'despensa', 'compras', 'marcas', 'fotos'];
let conexion;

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

async function operar(almacen, modo, accion) {
  const db = await abrir();
  return new Promise((ok, mal) => {
    const t = db.transaction(almacen, modo);
    const peticion = accion(t.objectStore(almacen));
    t.oncomplete = () => ok(peticion?.result);
    t.onerror = () => mal(t.error);
    t.onabort = () => mal(t.error);
  });
}

export const obtener = (almacen, id) => operar(almacen, 'readonly', s => s.get(id));
export const todos = almacen => operar(almacen, 'readonly', s => s.getAll());
export const guardar = (almacen, objeto) => operar(almacen, 'readwrite', s => s.put(objeto));
export const borrar = (almacen, id) => operar(almacen, 'readwrite', s => s.delete(id));

// Pide al navegador que no borre los datos si falta espacio.
export const pedirPersistencia = () => navigator.storage?.persist?.() ?? Promise.resolve(false);

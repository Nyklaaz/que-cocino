// Valida el catálogo de recetas. Debe pasar antes de publicar recetas nuevas.
//   node pruebas/recetas.mjs
import { RECETAS_BASE as R, CATEGORIAS } from '../js/recetas-base.js';
import { accionDePaso, POSES } from '../js/poses.js';
import { normalizar } from '../js/util.js';

const errores = [], avisos = [];
const TIPOS = ['Desayuno', 'Almuerzo', 'Once', 'Cena', 'Postre'], DIF = ['Fácil', 'Media', 'Difícil'], PRES = ['Bajo', 'Medio', 'Alto'], OCA = ['Día a día', 'Para compartir', 'Ocasión especial'];
const VISUALES = ['plato', 'olla', 'horno', 'pasta', 'ensalada', 'postre', 'pan', 'pescado', 'mariscos', 'huevo'];
const ANTOJOS = ['rapido', 'saludable', 'especial', 'economico', 'diferente', 'dulce', 'compartir'];
const UNIDADES = ['', 'unidad', 'g', 'kg', 'ml', 'l', 'taza', 'cda', 'cdta', 'diente', 'hoja', 'rama', 'trozo', 'rebanada', 'porción', 'pizca', 'lata', 'atado', 'paquete', 'loncha', 'tira'];
const CARNES = /\b(carne|pollo|pechuga|trutro|vacuno|cerdo|tocino|panceta|jamon|chorizo|vienesa|salchicha|atun|salmon|reineta|merluza|corvina|pescado|camaron|machas|marisco|osobuco|posta|lomo|caldo de pollo|caldo de carne|gelatina)s?\b/;
const ids = new Set();

for (const r of R) {
  const n = `${r.id || '(sin id)'}`;
  const e = m => errores.push(`${n}: ${m}`), a = m => avisos.push(`${n}: ${m}`);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(r.id || '')) e('id inválido (minúsculas, números y guiones)');
  if (ids.has(r.id)) e('id repetido'); ids.add(r.id);
  if (!r.nombre?.trim()) e('falta el nombre');
  if (!(r.descripcion?.length >= 25 && r.descripcion.length <= 220)) e(`descripción de ${r.descripcion?.length || 0} caracteres (25 a 220)`);
  if (!Array.isArray(r.categorias) || !r.categorias.length || r.categorias.some(c => !CATEGORIAS.includes(c))) e('categorías vacías o inexistentes');
  if (!TIPOS.includes(r.tipo)) e(`tipo inválido: ${r.tipo}`);
  if (!DIF.includes(r.dificultad)) e(`dificultad inválida: ${r.dificultad}`);
  if (!PRES.includes(r.presupuesto)) e(`presupuesto inválido: ${r.presupuesto}`);
  if (!OCA.includes(r.ocasion)) e(`ocasión inválida: ${r.ocasion}`);
  if (!VISUALES.includes(r.visual)) e(`ilustración inexistente: ${r.visual}`);
  if (!/^#[0-9A-Fa-f]{6}$/.test(r.tono || '')) e('tono inválido');
  if (!r.cocina?.trim()) e('falta el tipo de cocina');
  if (!Number.isInteger(r.porciones) || r.porciones < 1 || r.porciones > 20) e('porciones fuera de 1 a 20');
  if (!(r.prep >= 0 && r.coccion >= 0 && r.prep + r.coccion > 0 && r.prep + r.coccion <= 480)) e('tiempos fuera de rango');
  if ((r.antojos || []).some(x => !ANTOJOS.includes(x))) e('antojo inexistente');
  if (!r.fuente?.trim()) e('falta la fuente');
  if (!Array.isArray(r.dieta) || r.dieta.some(d => d !== 'Vegetariana')) e('dieta inválida');
  // ingredientes
  if (!Array.isArray(r.ingredientes) || r.ingredientes.length < 3) e('menos de 3 ingredientes');
  else {
    if (!r.ingredientes.some(x => x.p)) e('ningún ingrediente principal');
    if (r.ingredientes.filter(x => x.p).length > 6) a('más de 6 ingredientes principales');
    const vistos = new Set();
    for (const x of r.ingredientes) {
      if (!x.n?.trim()) e('ingrediente sin nombre');
      if (vistos.has(normalizar(x.n))) e(`ingrediente repetido: ${x.n}`); vistos.add(normalizar(x.n));
      if (!UNIDADES.includes(x.u ?? '')) e(`unidad desconocida "${x.u}" en ${x.n}`);
      if (x.c !== null && !(typeof x.c === 'number' && x.c > 0)) e(`cantidad inválida en ${x.n}`);
      if (typeof x.c === 'number') {
        const tope = { g: 3000, ml: 3000, kg: 5, l: 5, taza: 12, cda: 20, cdta: 20, unidad: 40 }[x.u];
        if (tope && x.c > tope) e(`cantidad dudosa: ${x.c} ${x.u} de ${x.n}`);
      }
      if (x.c !== null && !x.u && x.c > 0) a(`cantidad sin unidad en ${x.n}`);
    }
    if (r.dieta?.includes('Vegetariana') && r.ingredientes.some(x => CARNES.test(normalizar(x.n)))) e('marcada vegetariana pero lleva carne o pescado');
    if (!r.dieta?.includes('Vegetariana') && !r.ingredientes.some(x => CARNES.test(normalizar(x.n))) && !/\bhuevo|queso|mantequilla|leche|crema/.test(normalizar(r.ingredientes.map(x => x.n).join(' ')))) a('sin carne ni lácteos: ¿es vegetariana?');
  }
  // pasos
  if (!Array.isArray(r.pasos) || r.pasos.length < 3) e('menos de 3 pasos');
  else r.pasos.forEach((p, k) => {
    const cual = `paso ${k + 1}`;
    if (!(p.t?.trim().length >= 15)) e(`${cual}: texto muy corto`);
    if (p.min != null && !(p.min > 0 && p.min <= 600)) e(`${cual}: minutos fuera de rango`);
    if (p.accion && !Object.hasOwn(POSES, p.accion)) e(`${cual}: acción inexistente "${p.accion}"`);
    if (!p.accion && accionDePaso(p) === 'preparar') e(`${cual}: cae en la animación genérica sin acción explícita → "${p.t.slice(0, 50)}"`);
  });
  // coherencia entre ingredientes principales y pasos
  const texto = normalizar((r.pasos || []).map(p => p.t).join(' '));
  for (const x of (r.ingredientes || []).filter(x => x.p)) {
    const palabras = normalizar(x.n).split(/\s+/).filter(w => w.length > 3 && !['cocido', 'cocida', 'molida', 'fresco', 'fresca', 'rallado', 'rallada', 'desgranado', 'desgranados', 'pelada', 'picada', 'cocidos'].includes(w));
    if (palabras.length && !palabras.some(w => texto.includes(w.replace(/s$/, '').slice(0, Math.max(4, w.length - 2))))) a(`el ingrediente principal "${x.n}" no aparece en los pasos`);
  }
  if (!Array.isArray(r.consejos) || !Array.isArray(r.sustituciones) || !Array.isArray(r.utensilios)) e('consejos, sustituciones y utensilios deben ser listas');
  else if (!r.utensilios.length) a('sin utensilios');
}

const cuenta = c => R.filter(r => r.categorias.includes(c)).length;
console.log(`Recetas: ${R.length}`);
console.log('Por categoría:', Object.fromEntries(CATEGORIAS.map(c => [c, cuenta(c)])));
console.log('Por cocina:', Object.fromEntries([...new Set(R.map(r => r.cocina))].map(c => [c, R.filter(r => r.cocina === c).length])));
console.log(`Vegetarianas: ${R.filter(r => r.dieta.includes('Vegetariana')).length} · rápidas (≤30 min): ${R.filter(r => r.prep + r.coccion <= 30).length} · presupuesto bajo: ${R.filter(r => r.presupuesto === 'Bajo').length}`);
if (avisos.length) console.log(`\nAvisos (${avisos.length}):\n - ${avisos.join('\n - ')}`);
if (errores.length) { console.error(`\nERRORES (${errores.length}):\n - ${errores.join('\n - ')}`); process.exit(1); }
console.log('\nOK: catálogo válido.');

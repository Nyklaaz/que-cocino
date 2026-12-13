// Revisa qué animación recibe cada paso de cada receta base.
//   node pruebas/acciones.mjs          → comprueba y resume (sale con error si algo está mal)
//   node pruebas/acciones.mjs --md     → además escribe pruebas/acciones-revision.md para revisarlo a ojo
import { accionDePaso, accionDe, POSES } from '../js/poses.js';
import { RECETAS_BASE } from '../js/recetas-base.js';
import { writeFileSync } from 'node:fs';

const problemas = [];
const filas = [];
const cuenta = {};
for (const r of RECETAS_BASE) {
  r.pasos.forEach((p, i) => {
    const cual = `${r.id} · paso ${i + 1}`;
    if (!p.t?.trim()) problemas.push(`${cual}: paso vacío`);
    if (p.accion && !Object.hasOwn(POSES, p.accion)) problemas.push(`${cual}: la acción explícita "${p.accion}" no existe`);
    const accion = accionDePaso(p);
    const origen = p.accion ? 'explícita' : accion === 'preparar' ? 'genérica sin revisar' : 'texto';
    if (origen === 'genérica sin revisar') problemas.push(`${cual}: cae en la animación genérica sin acción explícita → "${p.t.slice(0, 60)}"`);
    cuenta[accion] = (cuenta[accion] || 0) + 1;
    filas.push([r.nombre, i + 1, p.t, accion, origen, p.min || '']);
  });
}

console.log(`Recetas: ${RECETAS_BASE.length} · pasos: ${filas.length}`);
console.log('Pasos por acción:', cuenta);
console.log('Explícitas:', filas.filter(f => f[4] === 'explícita').length, '· por texto:', filas.filter(f => f[4] === 'texto').length);
if (process.argv.includes('--md')) {
  const md = ['# Acciones por paso (revisión)', '', 'Generado por `node pruebas/acciones.mjs --md`. Revisa la columna **Acción**: si un paso muestra algo que no corresponde, avísalo o agrégale `accion` en la receta.', '',
    '| Receta | Paso | Texto | Acción | Origen | Min |', '|---|---|---|---|---|---|',
    ...filas.map(([n, i, t, a, o, m]) => `| ${n} | ${i} | ${t.replace(/\|/g, '/')} | **${a}** | ${o} | ${m} |`)].join('\n');
  writeFileSync(new URL('./acciones-revision.md', import.meta.url), md + '\n');
  console.log('Tabla escrita en pruebas/acciones-revision.md');
}
if (problemas.length) { console.error('\nPROBLEMAS:\n - ' + problemas.join('\n - ')); process.exit(1); }
console.log('OK: ningún paso cae en la animación genérica por accidente.');

// Comprueba que ningún módulo JS falte en la precarga de index.html ni en la caché sin conexión del service worker.
//   node pruebas/archivos.mjs
import { readdirSync, readFileSync, existsSync } from 'node:fs';
const js = readdirSync(new URL('../js/', import.meta.url)).filter(f => f.endsWith('.js'));
const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const problemas = [];
for (const f of js) {
  if (!sw.includes(`'js/${f}'`)) problemas.push(`sw.js no lista js/${f} (no funcionaría sin conexión)`);
  if (!html.includes(`href="js/${f}"`)) problemas.push(`index.html no precarga js/${f}`);
}
for (const m of sw.matchAll(/'((?:js|css|iconos)\/[^']+|manifest\.json|index\.html)'/g)) {
  if (!existsSync(new URL(`../${m[1]}`, import.meta.url))) problemas.push(`sw.js lista un archivo que no existe: ${m[1]}`);
}
console.log(`${js.length} módulos revisados`);
if (problemas.length) { console.error(problemas.join('\n')); process.exit(1); }
console.log('OK: sw.js e index.html están al día con la carpeta js/');

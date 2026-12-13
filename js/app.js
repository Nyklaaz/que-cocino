import { obtener, guardar, pedirPersistencia } from './db.js';
import { icono } from './iconos.js';
import { vistaInicio } from './inicio.js';
import { esc } from './util.js';
import { vistaDescubrir } from './descubrir.js';
import { vistaReceta } from './receta.js';
import { vistaRecetario } from './recetario.js';
import { vistaEditor } from './editor.js';
import { vistaRegistro } from './registro.js';
import { migrar, liberarUrls } from './datos.js';
import { vistaCalendario } from './calendario.js';
import { vistaPlanificar } from './planificar.js';
import { vistaCompras } from './compras.js';
import { vistaHogar } from './hogar.js';
import { vistaBuscar } from './buscar.js';
import { vistaCocina, vistaEditorAvatar } from './cocina.js';
import { obtener as leerAjuste } from './db.js';
import { iniciarSincronizacion } from './nube.js';
import { aviso } from './util.js';


const vista = document.getElementById('vista');
const nav = document.getElementById('nav');

const SECCIONES = [
  { ruta: 'inicio', nombre: 'Inicio' },
  { ruta: 'descubrir', nombre: 'Descubrir' },
  { ruta: 'recetario', nombre: 'Recetario' },
  { ruta: 'calendario', nombre: 'Calendario' },
  { ruta: 'compras', nombre: 'Compras' },
];

// Pantallas que todavía no existen: se dice con claridad en qué etapa llegan, sin simular nada.
const PROXIMAS = {
};

const ANTOJOS = { rapido: 'Algo rápido', saludable: 'Algo saludable', especial: 'Algo especial', economico: 'Algo económico', diferente: 'Algo diferente', dulce: 'Algo dulce', compartir: 'Algo para compartir', sorpresa: 'Sorpréndenos', despensa: 'Con lo que tenemos' };

function pintarNav(actual) {
  nav.hidden = false;
  nav.innerHTML = SECCIONES.map(s =>
    `<a href="#/${s.ruta}"${s.ruta === actual ? ' aria-current="page"' : ''}>${icono[s.ruta]}${s.nombre}</a>`).join('');
}

function vistaProxima(ruta, params) {
  const p = PROXIMAS[ruta];
  const antojo = ANTOJOS[params.get('antojo')];
  return `<div class="fecha">${esc(p.titulo)}</div>
    <h1>${ruta === 'descubrir' && antojo ? esc(antojo) : esc(p.titulo)}</h1>
    <section class="tarjeta proxima">
      <div class="ic">${icono[p.icono]}</div>
      <h2>Esta sección está en construcción</h2>
      <p>${esc(p.texto)}</p>
      <span class="etiqueta">Llega en la etapa ${p.etapa}</span>
    </section>`;
}

function vistaBienvenida() {
  nav.hidden = true;
  vista.innerHTML = `<form class="bienvenida entrar" id="form-perfil" novalidate>
      <img class="marca" src="iconos/icono.svg" alt="">
      <h1>Bienvenidos a<br><em>¿Qué Cocino?</em></h1>
      <p class="sub">Su libro de cocina para dos. Para empezar, ¿cómo se llaman?</p>
      <label class="campo"><span>Nombre o apodo de uno</span><input name="a" maxlength="30" autocomplete="off" required></label>
      <label class="campo"><span>Nombre o apodo del otro</span><input name="b" maxlength="30" autocomplete="off" required></label>
      <p class="error" id="error" role="alert"></p>
      <button class="b b-osc" type="submit">Empezar ${icono.flecha}</button>
      <p class="ayuda">Todo se guarda en este teléfono. Podrán cambiar los nombres más adelante.</p>
    </form>`;
  const form = document.getElementById('form-perfil');
  form.a.focus();
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const a = form.a.value.trim(), b = form.b.value.trim();
    if (!a || !b) { document.getElementById('error').textContent = 'Escriban los dos nombres para continuar.'; return; }
    await guardar('ajustes', { id: 'perfil', integrantes: [{ id: 'a', nombre: a }, { id: 'b', nombre: b }], creado: new Date().toISOString() });
    pedirPersistencia();
    location.hash = '#/inicio';
    enrutar();
  });
}

let perfil;
async function enrutar() {
  perfil ??= await obtener('ajustes', 'perfil');
  if (!perfil) return vistaBienvenida();
  const [ruta = 'inicio', consulta = ''] = location.hash.replace(/^#\/?/, '').split('?');
  const [ruta0, id] = ruta.split('/');
  const params = new URLSearchParams(consulta);
  const SUB = { hogar: 'inicio', buscar: 'inicio', cocina: 'inicio', receta: 'descubrir', editar: 'recetario', cocinamos: 'recetario', cocinar: 'recetario', planificar: 'calendario' };
  const seccion = SUB[ruta0] || (SECCIONES.some(s => s.ruta === ruta0) ? ruta0 : 'inicio');
  pintarNav(seccion);
  let v;
  liberarUrls();
  const idDec = id && decodeURIComponent(id);
  if (ruta0 === 'receta') v = await vistaReceta(idDec, perfil);
  else if (ruta0 === 'editar') v = await vistaEditor(idDec || 'nueva', params);
  else if (ruta0 === 'cocinar') v = await vistaReceta(idDec, perfil, params, true);
  else if (ruta0 === 'cocinamos') v = await vistaRegistro(idDec, perfil, params);
  else if (ruta0 === 'cocina') v = id === 'editar' ? await vistaEditorAvatar(params, perfil, () => { perfil = null; }) : await vistaCocina(params, perfil);
  else if (ruta0 === 'buscar') v = await vistaBuscar(params);
  else if (ruta0 === 'hogar') v = await vistaHogar(params, () => { perfil = null; });
  else if (ruta0 === 'planificar') v = await vistaPlanificar(idDec || 'nueva', params);
  else if (seccion === 'inicio') v = await vistaInicio(perfil);
  else if (seccion === 'descubrir') v = await vistaDescubrir(params);
  else if (seccion === 'recetario') v = await vistaRecetario(params);
  else if (seccion === 'calendario') v = await vistaCalendario(params);
  else if (seccion === 'compras') v = await vistaCompras(params);
  else v = vistaProxima(seccion, params);
  if (typeof v === 'string') v = { html: v };
  if (!v.html) return;
  vista.innerHTML = `<div class="entrar">${v.html}</div>`;
  v.montar?.(vista);
  const nombre = v.titulo || (seccion === 'inicio' ? '' : SECCIONES.find(s => s.ruta === seccion).nombre);
  document.title = nombre ? `${nombre} · ¿Qué Cocino?` : '¿Qué Cocino?';
  window.scrollTo(0, 0);
}

// Preferencia de animaciones de este teléfono: automático (según el sistema), siempre o nunca.
export async function aplicarAnimaciones() {
  const a = (await leerAjuste('ajustes', 'dispositivo'))?.animaciones || 'auto';
  document.documentElement.classList.toggle('anim-siempre', a === 'siempre');
  document.documentElement.classList.toggle('anim-nunca', a === 'nunca');
}
aplicarAnimaciones();

window.addEventListener('hashchange', enrutar);
migrar().then(enrutar).then(() => iniciarSincronizacion(() => {
  // Llegaron cambios de la pareja: se refresca la pantalla, salvo si están llenando un formulario.
  perfil = null;
  const ruta = location.hash.replace(/^#\/?/, '').split(/[/?]/)[0];
  if (['editar', 'cocinamos', 'cocinar', 'planificar', 'hogar'].includes(ruta) || location.hash.includes('cocina/editar') || document.activeElement?.matches('input, textarea, select')) return;
  enrutar();
  aviso('Llegaron cambios de su pareja.');
})).catch(err => {
  console.error(err);
  vista.innerHTML = '<p class="tarjeta">No se pudieron leer los datos guardados. Revisen que el navegador permita el almacenamiento.</p>';
});

if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js');

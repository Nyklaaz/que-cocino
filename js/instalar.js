// Instalación en la pantalla de inicio: detección de plataforma y guía para iPhone.
// Las funciones reciben `nav` y `mm` para poder probarlas con navegadores simulados.
import { obtener, guardarLocal } from './db.js';

export const esIOS = (nav = navigator) => /iPhone|iPad|iPod/.test(nav.userAgent) || (nav.platform === 'MacIntel' && nav.maxTouchPoints > 1);   // iPadOS se presenta como Mac
export const esAndroid = (nav = navigator) => /Android/i.test(nav.userAgent);
export const esStandalone = (nav = navigator, mm = window.matchMedia?.bind(window)) => nav.standalone === true || !!mm?.('(display-mode: standalone)').matches;

export function guiaIPhone({ abierta = false } = {}) {
  return `<details class="tarjeta guia" id="guia-ios"${abierta ? ' open' : ''}>
    <summary>Instalar en iPhone</summary>
    <ol>
      <li>Abre <b>¿Qué Cocino?</b> en <b>Safari</b>. Si la abriste desde WhatsApp, Instagram u otra app, copia el enlace y ábrelo en Safari.</li>
      <li>Toca <b>Compartir</b> (el cuadrado con la flecha hacia arriba).</li>
      <li>Elige <b>Añadir a pantalla de inicio</b>.</li>
      <li>Si aparece <b>«Abrir como aplicación web»</b>, actívalo.</li>
      <li>Toca <b>Añadir</b> y abre la app desde el ícono nuevo.</li>
    </ol>
    <p class="ayuda">Instalada, la app se abre a pantalla completa y el iPhone cuida mejor sus datos que en una pestaña de Safari.</p>
  </details>`;
}

// Aviso de la portada: solo en iPhone/iPad, en el navegador y mientras no lo descarten.
export async function avisoInstalar(nav = navigator, mm) {
  if (!esIOS(nav) || esStandalone(nav, mm)) return '';
  if ((await obtener('ajustes', 'dispositivo'))?.avisoIos === 'cerrado') return '';
  return `<div class="aviso-ios" id="aviso-ios"><span>Instálala en tu iPhone para abrirla a pantalla completa y cuidar mejor tus datos.</span>
    <span class="aviso-ios-acc"><a class="b b-osc chico" href="#/hogar?guia=ios">Ver cómo</a><button type="button" class="b b-claro chico" id="cerrar-aviso-ios">Ahora no</button></span></div>`;
}
export function enlazarAvisoInstalar(raiz) {
  raiz.querySelector('#cerrar-aviso-ios')?.addEventListener('click', async () => {
    const d = (await obtener('ajustes', 'dispositivo')) || {};
    await guardarLocal('ajustes', { ...d, id: 'dispositivo', avisoIos: 'cerrado' });
    raiz.querySelector('#aviso-ios')?.remove();
  });
}

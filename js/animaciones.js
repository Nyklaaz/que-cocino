// Preferencia de animaciones de este teléfono: automático (según el sistema), siempre o nunca.
import { obtener, guardarLocal } from './db.js';

const raiz = document.documentElement;

export async function aplicarAnimaciones() {
  const a = (await obtener('ajustes', 'dispositivo'))?.animaciones || 'auto';
  raiz.classList.toggle('anim-siempre', a === 'siempre');
  raiz.classList.toggle('anim-nunca', a === 'nunca');
}

// El sistema pide reducir el movimiento y la persona no ha elegido otra cosa en la app.
export const movimientoFrenado = () =>
  matchMedia('(prefers-reduced-motion: reduce)').matches && !raiz.classList.contains('anim-siempre') && !raiz.classList.contains('anim-nunca');

export async function activarMovimiento() {
  const d = (await obtener('ajustes', 'dispositivo')) || {};
  await guardarLocal('ajustes', { ...d, id: 'dispositivo', animaciones: 'siempre' });
  raiz.classList.add('anim-siempre');
  raiz.classList.remove('anim-nunca');
}

// Aviso con botón para las pantallas con personajes; devuelve '' si no hace falta.
export const avisoMovimiento = () => (movimientoFrenado()
  ? `<div class="mc-aviso" id="aviso-mov"><span>Tu equipo tiene el movimiento reducido, por eso los personajes están quietos.</span><button type="button" class="b b-osc chico" id="act-mov">Activar movimiento</button></div>`
  : '');
export function enlazarAvisoMovimiento(raizEl) {
  raizEl.querySelector('#act-mov')?.addEventListener('click', async () => { await activarMovimiento(); raizEl.querySelector('#aviso-mov')?.remove(); });
}

import { esc, aviso } from './util.js';

// Temporizador: uno a la vez; sigue visible aunque cambien de pantalla. Dentro del modo cocina se muestra en esa pantalla.
let reloj;
function sonar() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [0, 0.35, 0.7].forEach(t => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = 880; g.gain.setValueAtTime(0.25, ctx.currentTime + t); g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + 0.3);
      o.connect(g).connect(ctx.destination); o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + 0.3);
    });
  } catch { /* sin audio disponible */ }
  navigator.vibrate?.([300, 150, 300, 150, 300]);
}
export function iniciarTemporizador(min, etiqueta) {
  clearInterval(reloj?.id);
  let el = document.getElementById('temporizador');
  if (!el) { el = Object.assign(document.createElement('div'), { id: 'temporizador', className: 'temporizador' }); el.setAttribute('role', 'timer'); }
  const destino = document.querySelector('.mc-caja') || document.body;
  if (el.parentNode !== destino) destino.append(el);
  const fin = Date.now() + min * 60000;
  el.innerHTML = `<span class="t-etq">${esc(etiqueta)}</span><b id="t-resta"></b><button type="button" id="t-cerrar" aria-label="Cancelar temporizador">✕</button>`;
  el.hidden = false;
  el.querySelector('#t-cerrar').onclick = () => { clearInterval(reloj.id); reloj.tic = null; el.hidden = true; };
  let terminado = false;
  const tic = () => {
    if (terminado) return;
    const s = Math.max(0, Math.round((fin - Date.now()) / 1000));
    el.querySelector('#t-resta').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    if (s === 0) { terminado = true; clearInterval(reloj.id); el.classList.add('listo'); el.querySelector('.t-etq').textContent = `¡Listo! ${etiqueta}`; sonar(); aviso(`¡Listo! ${etiqueta}`); setTimeout(() => el.classList.remove('listo'), 4000); }
  };
  el.classList.remove('listo');
  reloj = { id: setInterval(tic, 1000), tic };
  tic();
}

// Con la app en segundo plano (sobre todo en iPhone) los intervalos se frenan: al volver se recalcula con la hora real.
document.addEventListener('visibilitychange', () => { if (!document.hidden) reloj?.tic?.(); });

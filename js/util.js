// Utilidades compartidas.
export const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Minúsculas y sin tildes, para comparar textos.
export const normalizar = t => String(t ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();

// Aviso breve en pantalla.
export function aviso(texto) {
  let el = document.getElementById('aviso');
  if (!el) { el = Object.assign(document.createElement('div'), { id: 'aviso', className: 'aviso' }); el.setAttribute('role', 'status'); document.body.append(el); }
  el.textContent = texto;
  el.classList.add('ver');
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove('ver'), 2600);
}

// Fechas locales como "AAAA-MM-DD" (sin desfase de zona horaria).
export const claveFecha = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const fechaDe = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };

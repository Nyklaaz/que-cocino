// Cantidades escaladas por porciones y conversión a medidas métricas.
const PLURAL = { unidad: 'unidades', diente: 'dientes', hoja: 'hojas', rama: 'ramas', trozo: 'trozos', rebanada: 'rebanadas', 'porción': 'porciones', taza: 'tazas', pizca: 'pizcas' };
const FRAC = { 0.25: '¼', 0.5: '½', 0.75: '¾' };

// Equivalencias de volumen y peso (estándar: 1 taza = 240 ml, 1 cda = 15 ml, 1 cdta = 5 ml).
export const METRICO = { taza: [240, 'ml'], cda: [15, 'ml'], cdta: [5, 'ml'], kg: [1000, 'g'], l: [1000, 'ml'] };
export function cantidad(c, u, factor, metrico = false) {
  if (c == null) return 'a gusto';
  let q = c * factor;
  if (metrico && METRICO[u]) { q *= METRICO[u][0]; u = METRICO[u][1]; }
  if (u === 'g' || u === 'ml') q = q >= 50 ? Math.round(q / 5) * 5 : Math.round(q);
  else if (u === 'kg') q = Math.round(q * 100) / 100;
  else q = Math.max(0.25, Math.round(q * 4) / 4);
  const entero = Math.floor(q), resto = +(q - entero).toFixed(2);
  const num = u === 'g' || u === 'ml' || u === 'kg' ? String(q).replace('.', ',') : `${entero || ''}${FRAC[resto] || (resto ? String(resto).slice(1).replace('.', ',') : '')}` || '0';
  if (!u || u === 'unidad') return num;
  return `${num} ${q > 1 && PLURAL[u] ? PLURAL[u] : u}`;
}

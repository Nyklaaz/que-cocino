import { POSES } from './poses.js';

// Personajes 2.5D en SVG por capas: piel, peinado, barba, ropa, accesorios y contextura, con poses animadas por CSS.
// Las opciones no dependen del género: cada integrante puede elegir cualquiera.

export const PIELES = ['#F2D2B8', '#E8C1A0', '#D9AE87', '#C9976F', '#B07E59', '#8A5A3C', '#6B4430'];
export const PELOS = ['#1E1916', '#3B2A20', '#6B4A3A', '#9C6B43', '#C9A46B', '#8B817A', '#D9D2C8'];
export const ROPAS = ['#7C8F78', '#C98770', '#493B35', '#6E7FA0', '#D9A26A', '#A86B8A', '#E8C9C6'];
export const PEINADOS = [['corto', 'Corto'], ['rapado', 'Muy corto'], ['ondulado', 'Ondulado'], ['melena', 'Melena'], ['largo', 'Largo'], ['cola', 'Cola'], ['mono', 'Moño']];
export const BARBAS = [['ninguna', 'Sin barba'], ['fina', 'Barba fina'], ['completa', 'Barba completa'], ['bigote', 'Bigote']];
export const ACCESORIOS = [['ninguno', 'Ninguno'], ['lentes', 'Lentes'], ['aros', 'Aros'], ['panuelo', 'Pañuelo'], ['gorro', 'Gorro de chef']];
export const CONTEXTURAS = [['delgada', 'Delgada'], ['media', 'Media']];

// Valores iniciales según la descripción de la pareja; se cambian en el editor.
export const AVATAR_INICIAL = {
  a: { piel: '#B07E59', pelo: 'corto', colorPelo: '#1E1916', barba: 'fina', ropa: '#7C8F78', accesorio: 'ninguno', contextura: 'delgada' },
  b: { piel: '#D9AE87', pelo: 'largo', colorPelo: '#1E1916', barba: 'ninguna', ropa: '#C98770', accesorio: 'aros', contextura: 'delgada' },
};
export const avatarDe = (perfil, quien) => ({ ...AVATAR_INICIAL[quien], ...(perfil?.avatares?.[quien] || {}) });

const oscurecer = (hex, f = 0.82) => '#' + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * f).toString(16).padStart(2, '0')).join('');

const PELO_ATRAS = {
  largo: 'M-28 214c-6 30 -2 64 6 78h44c8-14 12-48 6-78z',
  melena: 'M-30 212c-4 24 0 40 5 46h50c5-6 9-22 5-46z',
};
const PELO_FRENTE = {
  corto: 'M-26 214c0-22 14-32 28-32s26 10 24 28c-6-8-18-10-28-10-10 0-18 6-24 14z',
  rapado: 'M-25 207c4-18 16-25 25-25s22 7 25 25c-8-6-16-9-25-9s-17 3-25 9z',
  ondulado: 'M-27 214c-4-26 12-36 27-36 18 0 30 12 26 32-4-6-8-8-12-6-4-6-10-6-14-2-6-4-12-2-14 2-4-2-10 2-13 10z',
  melena: 'M-26 216c0-24 14-34 28-34 16 0 28 12 26 34-10-4-22-16-26-22-6 10-16 18-28 22z',
  largo: 'M-26 216c0-24 14-34 28-34 16 0 28 12 26 34-10-4-22-16-26-22-6 10-16 18-28 22z',
  cola: 'M-26 212c0-22 14-30 28-30s26 10 24 26c-8-6-20-10-28-10-10 0-18 6-24 14z',
  mono: 'M-26 216c0-24 14-34 28-34 16 0 28 12 26 34-10-4-22-16-26-22-6 10-16 18-28 22z',
};

function brazo(d, mano, piel, ropa, extra = '') {
  return `<path d="${d}" stroke="${ropa}" stroke-width="12" stroke-linecap="round" fill="none"/><circle cx="${mano[0]}" cy="${mano[1]}" r="6" fill="${piel}"/>${extra}`;
}

// rol: quieto | revolver | picar | servir | celebrar. x: centro del personaje en la escena.
export function personaje(av, { x = 0, rol = 'quieto', id = 'p' } = {}) {
  const ancho = av.contextura === 'media' ? 34 : 30;
  const piel = av.piel, sombraPiel = oscurecer(av.piel), ropa = av.ropa, pelo = av.colorPelo;
  const o = (lx, ly) => `transform-origin:${lx}px ${ly}px`;
  const relajado = (lado) => brazo(`M${lado * (ancho - 6)} 284q${lado * 6} 20 ${lado * 4} 38`, [lado * (ancho - 2), 322], piel, ropa);
  let brazos;
  if (POSES[rol]) brazos = POSES[rol]({ ancho, piel, ropa, brazo, relajado, lado: id === 'b' ? -1 : 1 });
  else if (rol === 'revolver') brazos = relajado(1) + `<g class="brazo-act" style="${o(-24, 280)}">${brazo('M-24 280q-24 10 -42 14', [-67, 294], piel, ropa, '<path d="M-67 294l8 -26" stroke="#B48A6A" stroke-width="3" stroke-linecap="round"/>')}</g>`;
  else if (rol === 'picar') brazos = relajado(-1) + `<g class="brazo-act" style="${o(10, 282)}">${brazo('M10 282q12 16 22 22', [34, 304], piel, ropa, '<path d="M36 302l14 -4" stroke="#8B817A" stroke-width="3" stroke-linecap="round"/>')}</g>`;
  else if (rol === 'servir') brazos = relajado(1) + `<g class="brazo-act" style="${o(-20, 284)}">${brazo('M-20 284q10 14 26 14', [8, 298], piel, ropa, '<ellipse cx="16" cy="300" rx="18" ry="5" fill="#FFFDF9" stroke="#E2D6C8"/><ellipse cx="16" cy="296" rx="9" ry="4" fill="#C98770"/>')}</g>`;
  else if (rol === 'celebrar') brazos = brazo(`M-${ancho - 4} 278q-14-20-12-44`, [-(ancho + 8), 232], piel, ropa) + brazo(`M${ancho - 4} 278q14-20 12-44`, [ancho + 8, 232], piel, ropa);
  else brazos = relajado(-1) + relajado(1);

  const barba = {
    fina: '<path d="M-22 222q2 18 22 20q20-2 22-20q-4 12-22 13q-18-1-22-13z" fill="#1E1916" opacity=".28"/><path d="M-8 228q8-4 16 0" stroke="#1E1916" stroke-width="2.2" opacity=".55" fill="none" stroke-linecap="round"/>',
    completa: `<path d="M-23 218q0 26 23 28q23-2 23-28q-6 14-23 15q-17-1-23-15z" fill="${pelo}" opacity=".9"/><path d="M-9 228q9-5 18 0" stroke="${pelo}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`,
    bigote: `<path d="M-9 228q9-5 18 0" stroke="${pelo}" stroke-width="3.2" fill="none" stroke-linecap="round"/>`,
  }[av.barba] || '';
  const accesorio = {
    lentes: '<g fill="none" stroke="#493B35" stroke-width="1.8"><circle cx="-8" cy="219" r="6"/><circle cx="10" cy="219" r="6"/><path d="M-2 219h6M-14 218l-10-2M16 218l10-2"/></g>',
    aros: '<circle cx="-25" cy="230" r="2.6" fill="#E3B66F"/><circle cx="27" cy="230" r="2.6" fill="#E3B66F"/>',
    panuelo: '<path d="M-27 202c10-11 44-11 54 0l-2 7c-14-7-36-7-50 0z" fill="#E8C9C6"/><circle cx="24" cy="206" r="3" fill="#E8C9C6"/>',
    gorro: '<path d="M-22 198h44v-10c9-4 8-22-6-21-2-10-14-12-20-5-6-7-18-5-20 5-14-1-15 17-6 21z" fill="#FFFDF9" stroke="#E2D6C8" stroke-width="1.5"/><path d="M-22 192h44" stroke="#E2D6C8"/>',
  }[av.accesorio] || '';
  const extraPelo = av.pelo === 'cola' ? `<path d="M22 200c14 4 18 30 8 48-2-16-6-30-14-38z" fill="${pelo}"/>` : av.pelo === 'mono' ? `<circle cx="16" cy="186" r="9" fill="${pelo}"/>` : '';

  return `<g transform="translate(${x} 0)"><g class="pj pj-${rol} pj-${id}">
    <ellipse cx="0" cy="332" rx="${ancho + 4}" ry="6" fill="#493B35" opacity=".22" filter="url(#suave)"/>
    <g class="cuerpo" style="${o(0, 330)}">
      ${PELO_ATRAS[av.pelo] ? `<path class="cabeza" style="${o(0, 244)}" d="${PELO_ATRAS[av.pelo]}" fill="${pelo}"/>` : ''}
      <path d="M-${ancho} 330c0-50 6-78 ${ancho}-78s${ancho} 28 ${ancho} 78z" fill="${ropa}"/>
      <path d="M-${ancho} 330c0-50 6-78 ${ancho}-78" fill="none" stroke="#fff" stroke-opacity=".12" stroke-width="6"/>
      <path d="M-18 268h36v62h-36z" fill="#FFFDF9" opacity=".95"/><path d="M-14 268q14 9 28 0" stroke="#E2D6C8" stroke-width="2" fill="none"/>
      <rect x="-6" y="236" width="12" height="18" rx="5" fill="${sombraPiel}"/>
      ${brazos}
      <g class="cabeza" style="${o(0, 244)}">
        <circle cx="0" cy="216" r="26" fill="${piel}"/><path d="M-26 216a26 26 0 0 0 52 0" fill="${sombraPiel}" opacity=".25"/>
        ${extraPelo}<path d="${PELO_FRENTE[av.pelo] || PELO_FRENTE.corto}" fill="${pelo}"/>
        <ellipse class="ojo" cx="-8" cy="219" rx="2.3" ry="2.6" fill="#2E2420"/><ellipse class="ojo" cx="10" cy="219" rx="2.3" ry="2.6" fill="#2E2420"/>
        <ellipse cx="-14" cy="228" rx="3.6" ry="2.2" fill="#E8A99B" opacity=".45"/><ellipse cx="16" cy="228" rx="3.6" ry="2.2" fill="#E8A99B" opacity=".45"/>
        <path d="M-4 233q4 ${rol === 'celebrar' ? 5 : 2.5} 8 0" stroke="#493B35" stroke-width="1.6" fill="none" stroke-linecap="round"/>
        ${barba}${accesorio}
      </g>
    </g>
  </g></g>`;
}

// Solo un personaje, para el editor y miniaturas.
export const retrato = (av, rol = 'quieto') => `<svg class="retrato" viewBox="-60 160 120 180" role="img" aria-label="Vista previa del personaje">
  <defs><filter id="suave" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="4"/></filter></defs>${personaje(av, { rol })}</svg>`;

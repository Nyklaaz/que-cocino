// Portadas ilustradas en SVG: un motivo por tipo de plato, coloreado con el tono de la receta.
// Si la pareja sube una foto del plato (etapa 4), la foto reemplaza esta ilustración.

const MOTIVOS = {
  plato: t => `<circle cx="200" cy="160" r="96" fill="#FFFDF9"/><circle cx="200" cy="160" r="72" fill="none" stroke="#EEE7DE" stroke-width="3"/>
    <path d="M150 170c10-34 40-50 62-44s38 30 38 50c-30 14-72 14-100-6z" fill="${t}"/><circle cx="178" cy="140" r="7" fill="#A8B5A0"/><circle cx="226" cy="150" r="5" fill="#A8B5A0"/><circle cx="206" cy="132" r="4" fill="#FFFDF9" opacity=".7"/>`,
  olla: t => `<ellipse cx="200" cy="208" rx="110" ry="14" fill="#493B35" opacity=".12"/><path d="M98 140h204c0 52-44 78-102 78S98 192 98 140z" fill="#FFFDF9"/>
    <ellipse cx="200" cy="140" rx="102" ry="26" fill="${t}"/><circle cx="170" cy="136" r="10" fill="#E3B66F"/><circle cx="214" cy="146" r="8" fill="#A8B5A0"/><circle cx="236" cy="132" r="6" fill="#C98770"/>
    <path d="M176 104q-8-12 0-24M200 100q8-12 0-24M224 104q-8-12 0-24" stroke="#FFFDF9" stroke-width="4" fill="none" stroke-linecap="round" opacity=".8"/>`,
  horno: t => `<rect x="92" y="112" width="216" height="104" rx="18" fill="#FFFDF9"/><rect x="106" y="124" width="188" height="80" rx="12" fill="${t}"/>
    <path d="M118 150q20-14 40 0t40 0 40 0 40 0" stroke="#FFFDF9" stroke-width="5" fill="none" opacity=".45" stroke-linecap="round"/><circle cx="150" cy="178" r="6" fill="#B9733F" opacity=".5"/><circle cx="246" cy="172" r="7" fill="#B9733F" opacity=".45"/>
    <rect x="76" y="148" width="22" height="12" rx="6" fill="#FFFDF9"/><rect x="302" y="148" width="22" height="12" rx="6" fill="#FFFDF9"/>`,
  pasta: t => `<circle cx="200" cy="160" r="96" fill="#FFFDF9"/><g fill="none" stroke="${t}" stroke-width="7" stroke-linecap="round">
    <path d="M150 160c0-28 22-46 50-46s50 18 50 46-22 40-50 40-40-16-40-36 16-30 36-30 30 12 30 26-10 20-22 20"/><path d="M160 130c20 10 60 10 80 0M156 186c24 12 64 12 88 0"/></g>
    <circle cx="186" cy="150" r="6" fill="#C98770"/><circle cx="222" cy="174" r="5" fill="#A8B5A0"/>`,
  ensalada: t => `<path d="M96 150h208c0 50-46 74-104 74S96 200 96 150z" fill="#FFFDF9"/>
    <path d="M118 150c6-30 30-44 46-36 8-22 40-26 52-6 18-14 50-4 52 20 14 4 22 12 20 22z" fill="${t}"/>
    <circle cx="162" cy="138" r="9" fill="#D9786A"/><circle cx="236" cy="134" r="8" fill="#D9786A"/><path d="M196 124l10 18M212 120l-6 22" stroke="#7C8F78" stroke-width="4" stroke-linecap="round"/>`,
  postre: t => `<ellipse cx="200" cy="206" rx="104" ry="18" fill="#FFFDF9"/><path d="M146 200l14-74h80l14 74z" fill="#F4E4C8"/>
    <path d="M160 126h80l3 16h-86z" fill="${t}"/><path d="M164 142c8 10 16 10 22 0 6 10 14 10 22 0 6 10 16 10 26 0" stroke="${t}" stroke-width="6" fill="none" stroke-linecap="round"/>
    <circle cx="200" cy="114" r="9" fill="#C98770"/>`,
  pan: t => `<ellipse cx="200" cy="200" rx="112" ry="16" fill="#493B35" opacity=".1"/><circle cx="160" cy="160" r="46" fill="${t}"/><circle cx="244" cy="166" r="40" fill="${t}" opacity=".85"/>
    <g fill="#FFFDF9" opacity=".55"><circle cx="150" cy="150" r="3"/><circle cx="168" cy="164" r="3"/><circle cx="156" cy="176" r="3"/><circle cx="240" cy="158" r="3"/><circle cx="252" cy="174" r="3"/></g>`,
  pescado: t => `<circle cx="200" cy="160" r="96" fill="#FFFDF9"/><path d="M136 164c24-34 84-42 122-12l26-18-6 32 6 32-26-18c-38 28-98 20-122-16z" fill="${t}"/>
    <circle cx="160" cy="158" r="5" fill="#493B35" opacity=".6"/><circle cx="232" cy="204" r="16" fill="#F2DC7A"/><circle cx="232" cy="204" r="10" fill="none" stroke="#FFFDF9" stroke-width="2"/>`,
  mariscos: t => `<circle cx="200" cy="160" r="96" fill="#FFFDF9"/>${[[160, 140], [236, 140], [198, 196]].map(([x, y]) =>
    `<path d="M${x - 30} ${y + 10}c4-26 18-40 30-40s26 14 30 40z" fill="${t}"/><path d="M${x - 16} ${y + 8}l12-30M${x} ${y + 8}v-32M${x + 16} ${y + 8}l-12-30" stroke="#FFFDF9" stroke-width="2" opacity=".6"/><ellipse cx="${x}" cy="${y + 4}" rx="18" ry="7" fill="#F4E4C8"/>`).join('')}`,
  huevo: t => `<rect x="110" y="120" width="180" height="96" rx="20" fill="#E3C9A8"/><rect x="122" y="130" width="156" height="76" rx="14" fill="#A8B5A0"/>
    <path d="M150 168c0-22 22-30 40-26 20-10 46 0 48 20 14 6 12 30-6 30h-70c-14 0-18-14-12-24z" fill="#FFFDF9"/><circle cx="196" cy="166" r="14" fill="${t}"/>`,
};

export function portada(receta, clase = '') {
  const t = receta.tono || '#C98770';
  const motivo = (MOTIVOS[receta.visual] || MOTIVOS.plato)(t);
  return `<svg class="portada ${clase}" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Ilustración: ${receta.nombre}">
    <defs><linearGradient id="g-${receta.id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${t}" stop-opacity=".28"/><stop offset="1" stop-color="${t}" stop-opacity=".55"/></linearGradient></defs>
    <rect width="400" height="300" fill="#F6EFE6"/><rect width="400" height="300" fill="url(#g-${receta.id})"/>
    <circle cx="340" cy="40" r="70" fill="#FFFDF9" opacity=".25"/><circle cx="50" cy="270" r="60" fill="#FFFDF9" opacity=".18"/>
    ${motivo}</svg>`;
}

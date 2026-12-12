// Tarjeta de receta compartida por Descubrir y el Recetario.
import { portada } from './portadas.js';
import { icono } from './iconos.js';
import { esc } from './util.js';

export const imagen = (r, url, clase = '') => url
  ? `<img class="portada foto ${clase}" src="${url}" alt="Foto de ${esc(r.nombre)}" loading="lazy">`
  : portada(r, clase);

export const estrellas = n => `<span class="est" aria-label="${n} de 5 estrellas">${'★'.repeat(n)}<i>${'★'.repeat(5 - n)}</i></span>`;

export function tarjetaReceta(r, { url, extra = '' } = {}) {
  const principales = r.ingredientes.filter(x => x.p).slice(0, 4).map(x => x.n.toLowerCase()).join(', ');
  return `<a class="receta" href="#/receta/${encodeURIComponent(r.id)}">
    ${imagen(r, url)}
    <div class="receta-txt">
      <span class="receta-cat">${r.origen === 'propia' ? 'Receta nuestra · ' : ''}${esc(r.categorias[0] || r.tipo || '')}</span>
      <h3>${esc(r.nombre)}</h3>
      ${r.descripcion ? `<p>${esc(r.descripcion)}</p>` : ''}
      <div class="meta"><span>${icono.rapido}${(r.prep || 0) + (r.coccion || 0)} min</span><span>${esc(r.dificultad)}</span><span>${r.porciones} porc.</span></div>
      ${principales ? `<p class="principales">${esc(principales)}</p>` : ''}
      ${extra}
    </div></a>`;
}

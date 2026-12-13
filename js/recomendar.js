// Recomendaciones basadas en reglas y en el historial real de la pareja.
// Diseño preparado para sumar otro "proveedor" (por ejemplo, una IA) que reciba el mismo contexto y devuelva { receta, razones }.
import { todasLasRecetas, registros, marcas } from './datos.js';
import { todos } from './db.js';
import { normalizar, claveFecha } from './util.js';

const principales = r => r.ingredientes.filter(x => x.p).map(x => normalizar(x.n));

export async function contexto() {
  const [recetas, regs, m, despensa] = await Promise.all([todasLasRecetas(), registros(), marcas(), todos('despensa')]);
  return { recetas, regs, marcas: m, despensa, ahora: new Date() };
}

// Gustos aprendidos: puntaje por categoría e ingrediente según estrellas y "les gustó".
function aprender(ctx) {
  const porId = new Map(ctx.recetas.map(r => [r.id, r]));
  const cat = new Map(), ing = new Map();
  const sumar = (mapa, k, v) => mapa.set(k, (mapa.get(k) || 0) + v);
  for (const g of ctx.regs) {
    const r = porId.get(g.recetaId);
    if (!r) continue;
    const v = (g.estrellas - 3) + (g.gusto ? 0.5 : -1);
    r.categorias.forEach(c => sumar(cat, c, v));
    principales(r).forEach(i => sumar(ing, i, v));
  }
  return { cat, ing };
}

const reglas = {
  nombre: 'reglas',
  async recomendar(ctx, cantidad = 3) {
    const { cat, ing } = aprender(ctx);
    const hace7 = claveFecha(new Date(ctx.ahora.getTime() - 7 * 86400000));
    const recientes = new Set(ctx.regs.filter(g => g.fecha >= hace7).map(g => g.recetaId));
    const catRecientes = new Map();
    for (const g of ctx.regs.filter(x => x.fecha >= hace7)) {
      const r = ctx.recetas.find(x => x.id === g.recetaId);
      r?.categorias.forEach(c => catRecientes.set(c, (catRecientes.get(c) || 0) + 1));
    }
    const enCasa = ctx.despensa.map(d => normalizar(d.nombre)).filter(n => n.length > 2);
    const finDeSemana = [0, 6].includes(ctx.ahora.getDay());
    const veces = new Map();
    ctx.regs.forEach(g => veces.set(g.recetaId, (veces.get(g.recetaId) || 0) + 1));

    const puntuadas = ctx.recetas.map(r => {
      const razones = [];
      let p = Math.random() * 0.6; // un poco de azar para no repetir siempre lo mismo
      const m = ctx.marcas.get(r.id);
      const pr = principales(r);

      const mejorCat = r.categorias.map(c => [c, cat.get(c) || 0]).sort((a, b) => b[1] - a[1])[0];
      if (mejorCat && mejorCat[1] > 0) { p += Math.min(3, mejorCat[1]); razones.push(`les gustaron otras recetas de ${mejorCat[0].toLowerCase()}`); }
      if (mejorCat && mejorCat[1] < 0) p += Math.max(-3, mejorCat[1]);

      const ingGusta = pr.filter(i => (ing.get(i) || 0) > 1);
      const ingNo = pr.filter(i => (ing.get(i) || 0) < -1);
      if (ingGusta.length) { p += ingGusta.length; razones.push(`lleva ${ingGusta.slice(0, 2).join(' y ')}, que les suele gustar`); }
      if (ingNo.length) p -= 2 * ingNo.length;

      if (enCasa.length && pr.length) {
        const tienen = pr.filter(i => enCasa.some(c => i.includes(c) || c.includes(i))).length;
        if (tienen) { p += 3 * tienen / pr.length; if (tienen / pr.length >= 0.5) razones.push(tienen === pr.length ? (pr.length === 1 ? 'tienen su ingrediente principal en casa' : 'tienen todos los ingredientes principales en casa') : `tienen ${tienen} de sus ${pr.length} ingredientes principales en casa`); }
      }
      if (m?.pendiente) { p += 2; razones.push('la marcaron "Por probar"'); }
      if (m?.favorita && !recientes.has(r.id)) { p += 1; razones.push('es una de sus favoritas'); }
      if (recientes.has(r.id)) p -= 4;
      r.categorias.forEach(c => { p -= (catRecientes.get(c) || 0) * 0.7; });
      if (!veces.has(r.id) && ctx.regs.length >= 5) { p += 0.8; razones.push('nunca la han preparado'); }
      const total = (r.prep || 0) + (r.coccion || 0);
      if (!finDeSemana && total <= 30) { p += 0.8; razones.push('se hace rápido para un día de semana'); }
      if (finDeSemana && r.ocasion !== 'Día a día') { p += 0.6; razones.push('es buena para el fin de semana'); }
      return { receta: r, puntaje: p, razones };
    });

    const elegidas = [];
    for (const x of puntuadas.sort((a, b) => b.puntaje - a.puntaje)) {
      if (elegidas.length >= cantidad) break;
      // Variedad: no repetir la categoría principal dentro de la misma tanda.
      if (elegidas.some(e => e.receta.categorias[0] === x.receta.categorias[0])) continue;
      elegidas.push(x);
    }
    return elegidas;
  },
};

const proveedor = reglas;
export const explicar = razones => (razones.length ? `Porque ${razones.slice(0, 2).join(' y ')}.` : 'Una idea para variar.');
export async function recomendar(cantidad = 3) {
  const ctx = await contexto();
  const conHistorial = ctx.regs.length > 0 || ctx.despensa.length > 0 || [...ctx.marcas.values()].some(m => m.pendiente || m.favorita);
  return { conHistorial, lista: await proveedor.recomendar(ctx, cantidad) };
}

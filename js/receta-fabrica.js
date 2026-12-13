// Ayudas para escribir las recetas del catálogo con la misma forma.
// Ingrediente: n = nombre, c = cantidad (null = a gusto), u = unidad, p = ingrediente principal.
export const i = (n, c, u = '', p = false) => ({ n, c, u, p });

export const FUENTE = 'Receta tradicional; redacción propia de ¿Qué Cocino?';

// Completa lo opcional para que todas las recetas tengan los mismos campos.
export const receta = r => ({ antojos: [], dieta: [], consejos: [], sustituciones: [], utensilios: [], fuente: FUENTE, ...r });

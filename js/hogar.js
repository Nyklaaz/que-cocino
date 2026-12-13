// Nuestro hogar: cuenta, código para la pareja, estado de sincronización y nombres.
import { obtener, guardar, guardarLocal, pendientes } from './db.js';
import { crearRespaldo, descargar, leerRespaldo, resumenRespaldo, restaurar } from './respaldo.js';
import { sesion, registrar, entrar, salir, estadoNube, crearHogar, unirseHogar, recuperarHogar, miembros, sincronizar } from './nube.js';
import { icono } from './iconos.js';
import { esc, aviso } from './util.js';
import { guiaIPhone, esAndroid } from './instalar.js';

const hace = iso => {
  if (!iso) return 'nunca';
  const s = Math.round((Date.now() - new Date(iso)) / 1000);
  if (s < 60) return 'hace un momento';
  if (s < 3600) return `hace ${Math.round(s / 60)} min`;
  return new Intl.DateTimeFormat('es-CL', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(iso));
};

export async function vistaHogar(params, alCambiarPerfil) {
  const s = await sesion();
  let n = await estadoNube();
  if (s && !n) n = await recuperarHogar().catch(() => null);
  const perfil = await obtener('ajustes', 'perfil');
  const disp = await obtener('ajustes', 'dispositivo');
  const [a, b] = perfil.integrantes;
  const modo = params.get('modo') === 'entrar' ? 'entrar' : 'crear';
  const ms = n ? await miembros().catch(() => null) : null;
  const porEnviar = n ? (await pendientes()).length : 0;

  let cuerpo;
  if (!s) {
    cuerpo = `
      <p class="sub">Con una cuenta para cada uno, el recetario, el calendario y las compras quedan sincronizados entre sus dos teléfonos.</p>
      <div class="vistas" role="tablist">
        <a class="chip" role="tab" href="#/hogar?modo=crear" aria-pressed="${modo === 'crear'}">Crear cuenta</a>
        <a class="chip" role="tab" href="#/hogar?modo=entrar" aria-pressed="${modo === 'entrar'}">Ya tengo cuenta</a>
      </div>
      <form class="tarjeta formulario" id="f-cuenta" novalidate>
        <label class="campo"><span>Correo</span><input type="email" name="email" autocomplete="email" required></label>
        <label class="campo"><span>Contraseña ${modo === 'crear' ? '<small>(mínimo 8 caracteres)</small>' : ''}</span>
          <input type="password" name="clave" autocomplete="${modo === 'crear' ? 'new-password' : 'current-password'}" minlength="8" required></label>
        <p class="error" id="error" role="alert"></p>
        <button class="b b-osc ancho" type="submit">${modo === 'crear' ? 'Crear mi cuenta' : 'Entrar'}</button>
        <p class="ayuda">La contraseña va directo al servidor de Supabase; la app solo guarda la sesión en este teléfono.</p>
      </form>`;
  } else if (!n) {
    cuerpo = `
      <p class="sub">Sesión iniciada como <b>${esc(s.usuario.email)}</b>.</p>
      <section class="tarjeta">
        <h2 class="t-tarjeta">¿Primera vez?</h2>
        <p class="apagado">Uno de los dos crea el hogar y le pasa el código al otro.</p>
        <button class="b b-osc" id="crear" type="button">Crear nuestro hogar</button>
      </section>
      <form class="tarjeta formulario" id="f-unirse" novalidate>
        <h2 class="t-tarjeta">Unirme con un código</h2>
        <label class="campo"><span>Código de 6 caracteres</span><input name="codigo" maxlength="6" autocomplete="off" autocapitalize="characters" class="codigo-input" required></label>
        <p class="ayuda">Al unirse, los nombres y datos del hogar llegan a este teléfono, y lo que ya tengan aquí se suma.</p>
        <p class="error" id="error" role="alert"></p>
        <button class="b b-osc" type="submit">Unirme</button>
      </form>
      <button class="b b-claro" id="salir" type="button">Cerrar sesión</button>`;
  } else {
    const yo = n.integrante === 'a' ? a : b;
    const completo = ms && ms.length >= 2;
    cuerpo = `
      <section class="tarjeta hogar-estado">
        <p class="apagado">Código del hogar</p>
        <p class="codigo">${esc(n.codigo || '—')}</p>
        <p>${ms == null ? 'No se pudo consultar el hogar ahora.' : completo ? `${icono.compartir} Están los dos conectados.` : 'Esperando a tu pareja: que cree su cuenta y se una con este código.'}</p>
        <p class="apagado">En este teléfono eres <b>${esc(yo.nombre)}</b> · ${esc(s.usuario.email)}</p>
        <p class="apagado" id="ultima">Última sincronización: ${esc(hace(n.ultima))}</p>
        <p class="apagado" id="por-enviar">${porEnviar ? `${porEnviar} ${porEnviar === 1 ? 'cambio por enviar' : 'cambios por enviar'}: se envían solos cuando hay conexión.` : 'Todo enviado.'}</p>
        ${n.error ? `<p class="error" role="alert">La última sincronización falló (${esc(hace(n.error.hora))}): ${esc(n.error.msg)}. Se reintenta sola.</p>` : ''}
        <button class="b b-osc" id="sync" type="button">Sincronizar ahora</button>
      </section>
      <button class="b b-claro" id="salir" type="button">Cerrar sesión en este teléfono</button>
      <p class="ayuda">Al cerrar sesión, los datos quedan en este teléfono, pero dejan de sincronizarse.</p>`;
  }

  const html = `
    <a class="volver" href="#/inicio">${icono.flecha}<span>Inicio</span></a>
    <div class="fecha">Modo pareja</div>
    <h1>Nuestro hogar</h1>
    ${cuerpo}
    ${esAndroid() ? '' : guiaIPhone({ abierta: params.get('guia') === 'ios' })}
    <form class="tarjeta formulario" id="f-nombres" novalidate>
      <h2 class="t-tarjeta">Nombres</h2>
      <label class="campo"><span>${n?.integrante === 'b' ? 'Tu pareja' : n ? 'Tú' : 'Uno'}</span><input name="a" maxlength="30" value="${esc(a.nombre)}" required></label>
      <label class="campo"><span>${n?.integrante === 'b' ? 'Tú' : n ? 'Tu pareja' : 'El otro'}</span><input name="b" maxlength="30" value="${esc(b.nombre)}" required></label>
      <button class="b b-claro" type="submit">Guardar nombres</button>
    </form>
    <section class="tarjeta formulario" id="respaldo">
      <h2 class="t-tarjeta">Respaldo</h2>
      <p class="ayuda">Un archivo con sus recetas, registros, planes, despensa, compras y nombres. Sirve para guardarlo o para recuperar todo si se pierde algo.</p>
      <label class="chip-check solo"><input type="checkbox" id="resp-fotos" checked><span>Incluir fotos (el archivo pesa más)</span></label>
      <div class="btns" style="margin-top:12px">
        <button class="b b-claro" id="resp-bajar" type="button">Descargar respaldo</button>
        <button class="b b-claro" id="resp-subir" type="button">Restaurar desde un archivo</button>
        <input type="file" id="resp-archivo" accept="application/json,.json" hidden>
      </div>
      <p class="ayuda">Restaurar agrega o reemplaza elementos con el mismo identificador y no borra nada.</p>
    </section>
    <section class="tarjeta formulario">
      <h2 class="t-tarjeta">Este teléfono</h2>
      <label class="campo"><span>Animaciones</span><select id="animaciones">
        ${[['auto', 'Automático (según el sistema)'], ['siempre', 'Siempre'], ['nunca', 'Nunca']].map(([v, l]) => `<option value="${v}"${(disp?.animaciones || 'auto') === v ? ' selected' : ''}>${l}</option>`).join('')}
      </select></label>
      <p class="ayuda">Si el teléfono tiene activado "reducir movimiento", Automático apaga las animaciones.</p>
    </section>`;

  const montar = raiz => {
    if (params.get('guia') === 'ios') raiz.querySelector('#guia-ios')?.scrollIntoView({ block: 'start' });
    const recargar = () => window.dispatchEvent(new HashChangeEvent('hashchange'));
    const error = t => { const e = raiz.querySelector('#error'); if (e) e.textContent = t; };
    const conBoton = async (boton, fn) => { boton.disabled = true; try { await fn(); } catch (e) { error(e.message); aviso(e.message); } finally { boton.disabled = false; } };

    raiz.querySelector('#f-cuenta')?.addEventListener('submit', e => {
      e.preventDefault();
      const f = e.target, email = f.email.value.trim(), clave = f.clave.value;
      if (!/^\S+@\S+\.\S+$/.test(email)) return error('Escriban un correo válido.');
      if (clave.length < 8) return error('La contraseña debe tener al menos 8 caracteres.');
      conBoton(f.querySelector('button[type=submit]'), async () => {
        await (modo === 'crear' ? registrar(email, clave) : entrar(email, clave));
        aviso('Sesión iniciada.');
        location.hash = '#/hogar';
        recargar();
      });
    });
    raiz.querySelector('#crear')?.addEventListener('click', e => conBoton(e.target, async () => {
      await crearHogar();
      await sincronizar();
      aviso('Hogar creado. Pásenle el código a su pareja.');
      recargar();
    }));
    raiz.querySelector('#f-unirse')?.addEventListener('submit', e => {
      e.preventDefault();
      const codigo = e.target.codigo.value.trim();
      if (!/^[0-9a-z]{6}$/i.test(codigo)) return error('El código tiene 6 letras o números.');
      conBoton(e.target.querySelector('button[type=submit]'), async () => {
        await unirseHogar(codigo);
        await sincronizar();
        alCambiarPerfil();
        aviso('¡Listo! Ya están conectados.');
        recargar();
      });
    });
    raiz.querySelector('#sync')?.addEventListener('click', e => conBoton(e.target, async () => {
      const r = await sincronizar();
      if (r?.estado === 'sin-conexion') throw new Error('Sin conexión: se sincronizará cuando vuelva internet.');
      alCambiarPerfil();
      aviso(`Sincronizado: ${r.subidos} enviados, ${r.bajados} recibidos.`);
      recargar();
    }));
    raiz.querySelector('#salir')?.addEventListener('click', async () => {
      if (!confirm('¿Cerrar sesión en este teléfono? Los datos se quedan aquí, pero dejan de sincronizarse.')) return;
      await salir();
      aviso('Sesión cerrada.');
      recargar();
    });
    raiz.querySelector('#animaciones').addEventListener('change', async e => {
      await guardarLocal('ajustes', { ...(disp || {}), id: 'dispositivo', animaciones: e.target.value });
      document.documentElement.classList.toggle('anim-siempre', e.target.value === 'siempre');
      document.documentElement.classList.toggle('anim-nunca', e.target.value === 'nunca');
      aviso('Preferencia guardada.');
    });
    raiz.querySelector('#resp-bajar').addEventListener('click', async e => {
      e.target.disabled = true;
      try {
        const blob = await crearRespaldo({ fotos: raiz.querySelector('#resp-fotos').checked });
        descargar(blob, `respaldo-que-cocino-${new Date().toISOString().slice(0, 10)}.json`);
        aviso(`Respaldo listo (${(blob.size / 1048576).toFixed(1).replace('.', ',')} MB).`);
      } catch (err) { aviso(`No se pudo crear el respaldo: ${err.message}`); }
      e.target.disabled = false;
    });
    const archivo = raiz.querySelector('#resp-archivo');
    raiz.querySelector('#resp-subir').addEventListener('click', () => archivo.click());
    archivo.addEventListener('change', async () => {
      const f = archivo.files[0];
      archivo.value = '';
      if (!f) return;
      try {
        const d = await leerRespaldo(f), r = resumenRespaldo(d);
        if (!confirm(`Respaldo del ${new Intl.DateTimeFormat('es-CL', { dateStyle: 'long' }).format(new Date(r.fecha))}: ${r.recetas} recetas propias, ${r.registros} registros, ${r.plan} planes, ${r.despensa} de despensa, ${r.compras} de compras y ${r.fotos} fotos.\n\n¿Restaurar? Se agregan o reemplazan elementos y no se borra nada.`)) return;
        const n = await restaurar(d);
        aviso(`Restaurado: ${n} elementos.`);
        window.dispatchEvent(new HashChangeEvent('hashchange'));
      } catch (err) { aviso(err.message); }
    });
    raiz.querySelector('#f-nombres').addEventListener('submit', async e => {
      e.preventDefault();
      const na = e.target.a.value.trim(), nb = e.target.b.value.trim();
      if (!na || !nb) return aviso('Escriban los dos nombres.');
      await guardar('ajustes', { ...perfil, integrantes: [{ id: 'a', nombre: na }, { id: 'b', nombre: nb }] });
      alCambiarPerfil();
      aviso('Nombres guardados.');
    });
  };
  return { html, montar, titulo: 'Nuestro hogar' };
}

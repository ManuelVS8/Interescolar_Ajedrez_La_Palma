/* Panel del árbitro. Creado por Manuel J. Ventura */
'use strict';
let T = torneoNuevo(), listo = false;
let usuario = undefined, permiso = false, parar = null;   // undefined = aún no sabemos quién es
const auth = PRUEBAS ? null : firebase.auth();
Nube.db?.enablePersistence({ synchronizeTabs: true }).catch(() => {});   // permite seguir si falla el wifi
/* No se espera al servidor: sin wifi el cambio queda guardado y se envía al volver */
const fallo = e => toast(e.code === 'permission-denied' ? 'No permitido' : 'No se ha podido guardar');
const guardar = cambios => Nube.cambiar(cambios).catch(fallo);
const guardarEquipos = () => guardar({ equipos: T.equipos });

const PANT = {
  inicio() {
    const cal = calendario(T), pr = progreso(T);
    if (!T.sorteo) return `<div class="caja centro"><h2>Sorteo</h2>
      <p>${T.equipos.length} equipos · ${T.tableros} mesas</p>
      <div class="fila"><button class="btn rojo" data-acc="sortear">Sortear</button></div></div>`;
    let h = `<p class="gris">${pr.hechos} de ${pr.total} partidas</p>` + cal.map((ronda, r) => {
      const ms = ronda.map((enc, m) => marcador(T, r, m, enc));
      const hechas = ms.reduce((s, x) => s + x.hechos, 0), total = ronda.length * T.tableros;
      return `<button class="caja clasif" data-ir="ronda" data-x="${r}"><span class="pos">${r + 1}</span><span class="nom"><b>Ronda ${r + 1} · ${esc(T.horas[r] || '')}</b><small>${ronda.map(enc => esc(equipo(T, enc[0]).corto) + ' – ' + esc(equipo(T, enc[1]).corto)).join(' · ')}</small></span><span class="tag ${hechas === total ? 'ok' : ''}">${hechas}/${total}</span></button>`;
    }).join('');
    if (pr.fin && clasificacion(T).some(f => f.empatado))
      h += `<div class="caja centro"><b>Hay un empate total</b><div class="fila"><button class="btn rojo" data-acc="lotes">Sortear puesto</button></div></div>`;
    return h;
  },
  ronda(x) {
    const r = Number(x), ronda = calendario(T)[r];
    if (!ronda) return PANT.inicio();
    const total = calendario(T).length;
    return `<h2>Ronda ${r + 1}</h2>` + ronda.map((enc, m) => {
      const s = marcador(T, r, m, enc), a = equipo(T, enc[0]), b = equipo(T, enc[1]);
      let h = `<div class="caja"><div class="encuentro"><span class="eq">${logo(a)}${esc(a.corto)}</span><span class="res">${num(s.a)} – ${num(s.b)}</span><span class="eq">${logo(b)}${esc(b.corto)}</span></div>`;
      for (let i = 0; i < T.tableros; i++) {
        const [w, n] = colores(enc, i).map(id => equipo(T, id)), k = `${r}-${m}-${i}`, res = T.resultados[k];
        const op = (v, txt, cls = '') => `<button class="${cls} ${res === v ? 'on' : ''}" aria-pressed="${res === v}" data-acc="res" data-k="${k}" data-v="${v}">${txt}</button>`;
        h += `<div class="mesa" style="grid-template-columns:22px 1fr 1fr"><b>${i + 1}</b>
          <span class="jug"><i class="ficha"></i>${esc(w.jugadores[i])}<br><small class="gris">${esc(w.corto)}</small></span>
          <span class="jug der">${esc(n.jugadores[i])}<i class="ficha n"></i><br><small class="gris">${esc(n.corto)}</small></span>
          <div class="opciones">${op('1-0','1–0')}${op('=','½')}${op('0-1','0–1')}${op('+-','1–0 inc.','inc')}${op('-+','0–1 inc.','inc')}${op('--','0–0 inc.','inc')}</div></div>`;
      }
      return h + '</div>';
    }).join('') + `<div class="fila">${r > 0 ? `<button class="btn claro" data-ir="ronda" data-x="${r - 1}">Anterior</button>` : ''}${r < total - 1 ? `<button class="btn" data-ir="ronda" data-x="${r + 1}">Siguiente</button>` : ''}</div>`;
  },
  clasificacion() {
    return T.sorteo ? tablaClasificacion(T) : '<div class="caja centro">El sorteo aún no se ha celebrado</div>';
  },
  equipos() {
    const libre = !T.sorteo;
    return `<div class="rejilla">` + T.equipos.map(e => `<button class="caja clasif" data-ir="equipo" data-x="${e.id}">${logo(e)}<span class="nom"><b>${esc(e.nombre)}</b></span></button>`).join('') + '</div>' +
      (libre ? `<div class="fila">${T.equipos.length < 8 ? '<button class="btn" data-acc="alta">Añadir equipo</button>' : ''}</div>` : '');
  },
  equipo(id) {
    const e = T.equipos.find(q => q.id === id);
    if (!e) return PANT.equipos();
    return `<div class="caja centro">${logo(e, 'g')}<div class="fila"><label class="btn claro" style="color:var(--azul)">Logo<input type="file" accept="image/*" id="fLogo" data-id="${e.id}" hidden></label></div></div>
      <div class="caja"><label>Nombre<input type="text" data-campo="nombre" data-id="${e.id}" value="${esc(e.nombre)}"></label>
      <label>Nombre corto<input type="text" maxlength="14" data-campo="corto" data-id="${e.id}" value="${esc(e.corto)}"></label></div>
      <div class="caja">${Array.from({ length: T.tableros }, (_, i) => `<label>Mesa ${i + 1}<input type="text" placeholder="Nombre y primer apellido" data-jug="${i}" data-id="${e.id}" value="${esc(e.jugadores[i] || '')}"></label>`).join('')}</div>
      ${!T.sorteo && T.equipos.length > 3 ? `<div class="fila"><button class="btn rojo" data-acc="baja" data-id="${e.id}">Quitar equipo</button></div>` : ''}`;
  },
  ajustes() {
    const rondas = 2 * berger(T.equipos.length).length;
    return `<div class="caja"><label>Título<input type="text" data-aj="titulo" value="${esc(T.titulo)}"></label>
      <label>Fecha<input type="date" data-aj="fecha" value="${esc(T.fecha)}"></label>
      <label>Lugar<input type="text" data-aj="lugar" value="${esc(T.lugar)}"></label>
      <label>Mesas por equipo<input type="number" min="2" max="10" data-aj="tableros" value="${T.tableros}" ${T.sorteo ? 'disabled' : ''}></label></div>
      <div class="caja"><h2>Horario</h2><div class="rejilla">${Array.from({ length: rondas }, (_, i) => `<label>Ronda ${i + 1}<input type="time" data-hora="${i}" value="${esc(T.horas[i] || '')}"></label>`).join('')}
      <label>Recreo<input type="time" data-aj="recreo" value="${esc(T.recreo[0])}"></label></div></div>
      ${PRUEBAS
        ? `<div class="fila"><button class="btn rojo" data-acc="reiniciar">Reiniciar pruebas</button></div>
      <div class="fila"><button class="btn claro" data-acc="csv">Descargar resultados</button></div>`
        : `<div class="fila"><button class="btn rojo" data-acc="vaciar">Borrar torneo</button></div>
      <div class="fila"><button class="btn claro" data-acc="csv">Descargar resultados</button><button class="btn claro" data-acc="salir">Salir</button></div>
      <p class="gris" style="text-align:center">${esc(usuario.email)}</p>`}`;
  }
};

/* Entrada con Google. La de correo queda de reserva en admin.html?correo */
const VISTA_ACCESO = () => !new URLSearchParams(location.search).has('correo')
  ? '<div class="caja acceso centro"><h2>Acceso de árbitros</h2><div class="fila"><button class="btn" data-acc="google">Entrar con Google</button></div></div>'
  : `<form class="caja acceso" id="fAcceso">
  <label>Correo<input type="email" id="correo" autocomplete="username" required></label>
  <label>Contraseña<span class="clave"><input type="password" id="clave" autocomplete="current-password" required>
  <button type="button" data-acc="ojo" aria-label="Ver contraseña" aria-pressed="false">👁</button></span></label>
  <div class="fila"><button class="btn">Entrar</button></div></form>`;

function pintar(v) {
  $('#sub').textContent = T.titulo;
  if (!usuario || !permiso || !listo) {
    $('#menu').innerHTML = '';
    if (usuario === null) { if (!$('.acceso')) $('#main').innerHTML = VISTA_ACCESO(); }
    else if (usuario && !permiso) $('#main').innerHTML = `<div class="caja centro"><h2>Sin permiso</h2><p>${esc(usuario.email)}</p><div class="fila"><button class="btn claro" data-acc="salir">Salir</button></div></div>`;
    else $('#main').innerHTML = '<p class="gris" style="text-align:center">Cargando…</p>';
    return;
  }
  const base = { ronda:'inicio', equipo:'equipos' }[v.p] || v.p;
  $('#menu').innerHTML = [['inicio','Rondas','rondas'],['clasificacion','Clasificación','inicio'],['equipos','Equipos','equipos'],['ajustes','Ajustes','ajustes']].map(([p, t, i]) => `<button class="${p === base ? 'on' : ''}" data-ir="${p}">${icono(i)}${t}</button>`).join('') +
    `<button data-acc="visor">${icono('visor')}Visor</button>`;
  $('#main').innerHTML = PANT[v.p](v.x);
}
const repintar = () => { const y = scrollY; pintar(Nav.actual()); scrollTo(0, y); };

const ACC = {
  visor() { location.href = PRUEBAS ? 'index.html?pruebas' : 'index.html'; },
  sortear() {
    const vacio = T.equipos.find(e => Array.from({ length: T.tableros }, (_, i) => e.jugadores[i]).some(j => !j?.trim()));
    if (vacio) return toast('Faltan jugadores en ' + vacio.corto);
    Ventana.abrir('<h2>¿Hacer el sorteo?</h2><p>Se verá en directo y no se puede repetir.</p>', [
      { txt:'Cancelar', cls:'claro' },
      { txt:'Sortear', cls:'rojo', fn() {
        Nube.sortear().then(hecho => toast(hecho ? 'Sorteo hecho' : 'Ya estaba sorteado'))
          .catch(() => toast('No se ha podido sortear. Revisa la conexión'));
      } }
    ]);
  },
  res(b) {
    const k = b.dataset.k, v = b.dataset.v;
    const aplicar = nuevo => Nube.anotar(k, nuevo).catch(fallo);
    const antes = T.resultados[k];
    if (!antes) return aplicar(v);
    Ventana.abrir(`<h2>${antes === v ? '¿Borrar el resultado?' : '¿Cambiar el resultado?'}</h2>`, [
      { txt:'No', cls:'claro' }, { txt:'Sí', cls:'rojo', fn: () => aplicar(antes === v ? null : v) }
    ]);
  },
  lotes() {
    guardar({ desempate: { orden: azar(T.equipos.map(e => e.id)), ts: Date.now() } });
  },
  alta() {
    const id = 'e' + Date.now();
    T.equipos.push({ id, nombre: 'Nuevo equipo', corto: 'Nuevo', logo: '', color: '#7a4fb5', jugadores: Array(T.tableros).fill('') });
    guardarEquipos(); Nav.ir('equipo', id);
  },
  baja(b) {
    Ventana.abrir('<h2>¿Quitar este equipo?</h2>', [{ txt:'No', cls:'claro' }, { txt:'Quitar', cls:'rojo', fn() {
      T.equipos = T.equipos.filter(e => e.id !== b.dataset.id); guardarEquipos(); history.back();
    } }]);
  },
  reiniciar() {
    Ventana.abrir('<h2>¿Reiniciar las pruebas?</h2><p>Todo vuelve como al principio.</p>', [{ txt:'No', cls:'claro' }, { txt:'Reiniciar', cls:'rojo', fn() {
      Nube.reiniciar(); toast('Pruebas reiniciadas');
    } }]);
  },
  google() {
    const p = new firebase.auth.GoogleAuthProvider();
    p.setCustomParameters({ prompt: 'select_account' });
    auth.signInWithPopup(p).catch(x => {
      if (['auth/popup-closed-by-user', 'auth/cancelled-popup-request'].includes(x.code)) return;
      toast({ 'auth/operation-not-allowed': 'Falta activar Google en Firebase', 'auth/unauthorized-domain': 'Falta autorizar el dominio en Firebase',
        'auth/popup-blocked': 'Permite las ventanas emergentes', 'auth/network-request-failed': 'Sin conexión' }[x.code] || 'No se ha podido entrar');
    });
  },
  vaciar() {
    Ventana.abrir('<h2>¿Borrar el torneo?</h2><p>Se borran nombres, sorteo y resultados. <b>No se puede recuperar.</b></p>', [{ txt:'No', cls:'claro' }, { txt:'Borrar', cls:'rojo', fn() {
      T.equipos.forEach(e => e.jugadores = Array(T.tableros).fill(''));
      guardar({ equipos: T.equipos, sorteo: null, resultados: {}, desempate: null }); toast('Torneo borrado');
    } }]);
  },
  salir() {
    Ventana.abrir('<h2>¿Salir?</h2>', [{ txt:'No', cls:'claro' }, { txt:'Salir', cls:'rojo', fn() {
      try { localStorage.removeItem('interaj_arbitro'); } catch (e) {}
      auth.signOut();
    } }]);
  },
  ojo(b) {
    const c = $('#clave'), ver = c.type === 'password';
    c.type = ver ? 'text' : 'password'; b.setAttribute('aria-pressed', ver);
  },
  csv() {
    // Las celdas que empiezan por =+-@ se protegen para que la hoja no las lea como fórmulas
    const celda = v => { let s = String(v ?? ''); if (/^[=+\-@]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
    const f = [['Ronda','Mesa','Equipo blancas','Blancas','Resultado','Negras','Equipo negras']];
    const R = { '1-0':'1-0', '0-1':'0-1', '=':'½-½', '+-':'1-0 incomparecencia', '-+':'0-1 incomparecencia', '--':'0-0 incomparecencia' };
    calendario(T).forEach((ronda, r) => ronda.forEach((enc, m) => {
      for (let i = 0; i < T.tableros; i++) {
        const [w, n] = colores(enc, i).map(id => equipo(T, id));
        f.push([r + 1, i + 1, w.nombre, w.jugadores[i], R[T.resultados[`${r}-${m}-${i}`]] || '', n.jugadores[i], n.nombre]);
      }
    }));
    f.push([], ['Puesto','Equipo','Puntos de encuentro','Puntos de partida','Sonneborn-Berger']);
    if (T.sorteo) clasificacion(T).forEach(c => f.push([c.pos, equipo(T, c.id).nombre, c.mp, String(c.gp).replace('.', ','), String(c.sb).replace('.', ',')]));
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\ufeff' + f.map(l => l.map(celda).join(';')).join('\r\n')], { type: 'text/csv' }));
    a.download = 'resultados_torneo.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
};

document.addEventListener('click', e => {
  const a = e.target.closest('[data-acc]');
  if (a) return ACC[a.dataset.acc](a);
  const b = e.target.closest('[data-ir]');
  if (b) return b.dataset.ir === 'ronda' ? abrirRonda(b.dataset.x) : Nav.ir(b.dataset.ir, b.dataset.x);
});
function abrirRonda(x) {
  const r = Number(x), v = Nav.actual(), ir = () => Nav.ir('ronda', x);
  if (v.p === 'ronda' && r < Number(v.x)) return ir();          // volver atrás no avisa
  const faltan = calendario(T).slice(0, r).map((ronda, k) => ({ k, n: ronda.length * T.tableros - ronda.reduce((s, enc, m) => s + marcador(T, k, m, enc).hechos, 0) })).find(f => f.n);
  if (!faltan) return ir();
  Ventana.abrir(`<h2>Faltan resultados</h2><p>Ronda ${faltan.k + 1}: ${faltan.n} sin escribir.</p>`, [
    { txt: 'Seguir', cls: 'claro', fn: ir },
    { txt: 'Completar', fn: () => Nav.ir('ronda', String(faltan.k)) }
  ]);
}
document.addEventListener('change', e => {
  const x = e.target, d = x.dataset;
  if (x.id === 'fLogo') {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, 160 / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      T.equipos.find(q => q.id === d.id).logo = c.toDataURL('image/png');
      URL.revokeObjectURL(img.src); guardarEquipos(); repintar();
    };
    img.onerror = () => toast('No es una imagen válida');
    img.src = URL.createObjectURL(x.files[0]); return;
  }
  if (x.closest('#fAcceso')) return;
  const v = x.value.trim();
  if (d.campo) T.equipos.find(q => q.id === d.id)[d.campo] = v;
  else if (d.jug !== undefined) T.equipos.find(q => q.id === d.id).jugadores[d.jug] = v;
  else if (d.hora !== undefined) T.horas[d.hora] = v;
  else if (d.aj === 'tableros') { if (!T.sorteo) T.tableros = Math.min(10, Math.max(2, parseInt(v, 10) || 6)); x.value = T.tableros; }
  else if (d.aj === 'recreo') T.recreo[0] = v;
  else if (d.aj) T[d.aj] = v || T[d.aj];
  else return;
  if (d.campo || d.jug !== undefined) guardarEquipos();
  else if (d.hora !== undefined) guardar({ horas: T.horas });
  else if (d.aj === 'recreo') guardar({ recreo: T.recreo });
  else guardar({ [d.aj]: T[d.aj] });
  toast('Guardado');
});
document.addEventListener('submit', e => {
  e.preventDefault();
  if (e.target.id !== 'fAcceso') return;
  auth.signInWithEmailAndPassword($('#correo').value.trim(), $('#clave').value)
    .catch(x => toast(x.code === 'auth/network-request-failed' ? 'Sin conexión' : x.code === 'auth/too-many-requests' ? 'Demasiados intentos. Espera un poco' : 'Correo o contraseña incorrectos'));
});

const aviso = txt => { $('#aviso').textContent = txt; $('#aviso').hidden = !txt; };
const escribiendo = () => document.activeElement?.matches('#main input[type=text], #main input[type=number], #main input[type=time], #main input[type=date]');
let huella = '';
function recibir(nuevo, info) {
  aviso(info.pendiente ? 'Sin enviar: se mandará al volver la conexión' : info.cache ? 'Sin conexión' : '');
  if (!info.existe) { Nube.crear().catch(fallo); return; }
  const h = JSON.stringify(nuevo), igual = h === huella && listo;
  huella = h; T = nuevo; listo = true;
  if (!igual && !(escribiendo() && ['equipo', 'ajustes'].includes(Nav.actual().p))) repintar();
}
if (PRUEBAS) {
  usuario = { email: '' }; permiso = true;
  Nube.escuchar(recibir);
} else auth.onAuthStateChanged(async u => {
  parar?.(); parar = null; listo = false; permiso = false; huella = ''; aviso('');
  usuario = u || null;
  Splash.listo();
  if (u) {
    usuario = undefined; repintar();
    // Permiso: ficha en /arbitros con su correo (o con su código de usuario)
    const hay = id => Nube.db.collection('arbitros').doc(id).get().then(d => d.exists);
    try { permiso = await hay(u.uid).catch(() => false) || await hay(u.email.toLowerCase()); }
    catch (e) { toast('Sin conexión: no se puede comprobar el acceso'); }
    usuario = u;
    try { permiso ? localStorage.setItem('interaj_arbitro', '1') : localStorage.removeItem('interaj_arbitro'); } catch (e) {}
    if (permiso) parar = Nube.escuchar(recibir, () => aviso('No se han podido cargar los datos'));
  }
  repintar();
});
Nav.iniciar(pintar);

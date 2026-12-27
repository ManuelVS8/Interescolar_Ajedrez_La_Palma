/* Pantalla de inicio, instalación y diagnóstico. Creado por Manuel J. Ventura */
'use strict';
const ICONOS = {
  inicio: 'M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4zM7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3',
  rondas: 'M4 4h16v16H4zM4 12h16M12 4v16',
  equipos: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 6.5M18 14.5a6.5 6.5 0 0 1 3.5 5.5',
  programa: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3.5 2',
  bases: 'M6 3h9l4 4v14H6zM15 3v4h4M9 12h7M9 16h7',
  ajustes: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 9.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM9 19.500a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  visor: 'M2 12s3.500-7 10-7 10 7 10 7-3.500 7-10 7-10-7-10-7zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z'
};
const icono = n => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONOS[n]}"/></svg>`;

/* Instalar: diálogo nativo de Chrome o Edge; en iPhone, instrucciones */
const Instalar = (() => {
  const b = document.getElementById('instalar');
  const app = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const iphone = /iphone|ipad|ipod/i.test(navigator.userAgent);
  let promesa = null, aviso = null, cambia = () => {};
  const puede = () => !app && (!!promesa || iphone);
  const pintar = () => { b.hidden = !puede(); if (!puede()) { aviso?.remove(); aviso = null; } };
  async function pedir() {                       // se llama directamente desde un toque
    if (promesa) { const p = promesa; promesa = null; p.prompt(); await p.userChoice; pintar(); return; }
    if (iphone) Ventana.abrir('<h2>Instalar en el iPhone</h2><p>Abre esta página en Safari, toca <b>Compartir</b> y elige <b>Añadir a pantalla de inicio</b>.</p>', [{ txt: 'Vale' }]);
  }
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); promesa = e; pintar(); cambia(); });
  addEventListener('appinstalled', () => { promesa = null; b.hidden = true; aviso?.remove(); });
  b.addEventListener('click', pedir);
  pintar();
  return {
    puede, pedir, app, get disponible() { return !!promesa; },
    alPoder(fn) { cambia = fn; },
    /* Aviso abajo, para la primera visita: Chrome tarda unos 30 s en permitir instalar */
    ofrecer() {
      if (aviso || !puede()) return;
      aviso = document.createElement('div'); aviso.id = 'oferta';
      aviso.innerHTML = '<b>Instala la app del torneo</b><span><button class="btn claro">Ahora no</button><button class="btn">Instalar</button></span>';
      const [no, si] = aviso.querySelectorAll('button');
      no.onclick = () => { aviso.remove(); };
      si.onclick = () => { aviso.remove(); pedir(); };
      document.body.appendChild(aviso);
    }
  };
})();

/* Splash: al abrir la app (una vez por sesión). Si se puede instalar, pregunta; si no, pasa solo */
const Splash = (() => {
  const el = document.getElementById('splash'), ini = Date.now();
  let visto = false, fuera = false, pregunta = false, ofrecido = false;
  if (!PRUEBAS) try { visto = !!sessionStorage.getItem('interaj_splash'); sessionStorage.setItem('interaj_splash', '1'); } catch (e) {}
  const quitar = () => { fuera = true; el.classList.add('fuera'); };
  const preguntar = () => {
    if (fuera || pregunta || !Instalar.puede()) return false;
    pregunta = ofrecido = true;
    el.querySelector('.entrada').hidden = false;
    return true;
  };
  if (PRUEBAS || visto) { fuera = true; el?.remove(); }
  else {
    el.querySelector('[data-splash=seguir]').onclick = quitar;
    el.querySelector('[data-splash=instalar]').onclick = () => { quitar(); Instalar.pedir(); };
    el.addEventListener('click', () => { if (!pregunta) quitar(); });
    setTimeout(() => preguntar() || pregunta || quitar(), 3000);
  }
  // Si el navegador lo permite más tarde: en el splash si sigue ahí; si no, aviso (solo en el visor)
  Instalar.alPoder(() => {
    if (!fuera) return void preguntar();
    if (!PRUEBAS && !ofrecido && !document.getElementById('menu-arbitro')) { ofrecido = true; Instalar.ofrecer(); }
  });
  return { listo() { setTimeout(() => preguntar() || pregunta || quitar(), Math.max(0, 2200 - (Date.now() - ini))); } };
})();

if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));

/* Diagnóstico: añade ?diag al final de la dirección */
if (location.search.includes('diag')) addEventListener('load', () => setTimeout(async () => {
  const filas = [];
  for (const u of ['manifest.json', 'sw.js', 'iconos/icon-192.png', 'iconos/icon-512.png', 'iconos/portada.jpg']) {
    try { const r = await fetch(u, { cache: 'no-store' }); filas.push([u, r.ok ? 'Bien' : 'Error ' + r.status]); } catch (e) { filas.push([u, 'Sin conexión']); }
  }
  const sw = 'serviceWorker' in navigator && await navigator.serviceWorker.getRegistration();
  filas.push(['Service worker', sw ? 'Activo' : 'No registrado'], ['Abierta como app', Instalar.app ? 'Sí' : 'No'], ['Se puede instalar ahora', Instalar.disponible ? 'Sí' : 'No']);
  Ventana.abrir('<h2>Diagnóstico</h2><table>' + filas.map(f => `<tr><td>${f[0]}</td><td><b>${f[1]}</b></td></tr>`).join('') + '</table>', [{ txt: 'Cerrar' }]);
}, 2500));

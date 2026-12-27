/* Datos del torneo: Firebase, o copia local en la app de pruebas. Creado por Manuel J. Ventura */
'use strict';
const PRUEBAS = /ensayo\.html$/.test(location.pathname) || new URLSearchParams(location.search).has('pruebas');
if (PRUEBAS) document.documentElement.classList.add('pruebas');

const Nube = PRUEBAS ? (() => {
  /* Pruebas: todo se guarda solo en este dispositivo. No toca el torneo real */
  const CLAVE = 'interaj_pruebas';
  let memoria = null, oyente = null;
  const leer = () => { let d = memoria; try { d = JSON.parse(localStorage.getItem(CLAVE)) || d; } catch (e) {} return corregir(Object.assign(torneoNuevo(), d)); };
  const avisar = () => oyente?.(leer(), { existe: true, cache: false, pendiente: false });
  const poner = d => { memoria = d; try { localStorage.setItem(CLAVE, JSON.stringify(d)); } catch (e) {} avisar(); return Promise.resolve(); };
  addEventListener('storage', e => { if (e.key === CLAVE) { memoria = null; avisar(); } });
  return {
    escuchar(fn) { oyente = fn; setTimeout(avisar); return () => { oyente = null; }; },
    cambiar(c) { return poner(Object.assign(leer(), c)); },
    anotar(k, v) { const d = leer(); if (v) d.resultados[k] = v; else delete d.resultados[k]; d.desempate = null; return poner(d); },
    async sortear() { const d = leer(); if (d.sorteo) return false; await poner(Object.assign(d, { sorteo: { orden: azar(d.equipos.map(e => e.id)), ts: Date.now() }, resultados: {}, desempate: null })); return true; },
    reiniciar() { return poner(torneoNuevo()); }
  };
})() : (() => {
  firebase.initializeApp({
    apiKey: 'AIzaSyA_OMQX1L0PNeEbkqiJmZ124qeKl67_WSc',   // identificador público; protegen las reglas
    authDomain: 'interescolar-ajedrez-lapalma.firebaseapp.com',
    projectId: 'interescolar-ajedrez-lapalma',
    appId: '1:980205393527:web:ae3dff13071c3734c11872'
  });
  const db = firebase.firestore(), DOC = db.collection('torneo').doc('actual');
  // Copia en el dispositivo: lo anotado sin conexión se conserva aunque se cierre la app
  db.enablePersistence({ synchronizeTabs: true }).catch(() => {});
  return {
    db,
    /* fn(torneo, info): info.existe, info.cache (sin conexión), info.pendiente (sin enviar) */
    escuchar(fn, error) {
      let espera;
      const parar = DOC.onSnapshot({ includeMetadataChanges: true }, s => {
        clearTimeout(espera);
        const info = { existe: s.exists, cache: s.metadata.fromCache, pendiente: s.metadata.hasPendingWrites };
        if (!s.exists && info.cache) return;                          // aún no sabemos si hay datos
        const t = s.exists ? corregir(Object.assign(torneoNuevo(), s.data())) : torneoNuevo();
        // Al abrir llega antes la copia local: solo es «sin conexión» si el servidor no responde
        if (info.cache) espera = setTimeout(() => fn(t, info), 3000);
        fn(t, Object.assign({}, info, { cache: false }));
      }, error);
      return () => { clearTimeout(espera); parar(); };
    },
    crear() { return DOC.set(torneoNuevo()); },
    cambiar(c) { return DOC.update(c); },
    // Se escribe solo esa mesa: dos árbitros pueden anotar a la vez sin pisarse
    anotar(k, v) {
      return DOC.update(new firebase.firestore.FieldPath('resultados', k), v || firebase.firestore.FieldValue.delete(), 'desempate', null);
    },
    // Transacción: si dos árbitros pulsan a la vez, solo vale un sorteo. Necesita conexión
    sortear() {
      return db.runTransaction(async tx => {
        const d = (await tx.get(DOC)).data();
        if (d.sorteo) return false;
        tx.update(DOC, { sorteo: { orden: azar(d.equipos.map(e => e.id)), ts: Date.now() }, resultados: {}, desempate: null });
        return true;
      });
    }
  };
})();

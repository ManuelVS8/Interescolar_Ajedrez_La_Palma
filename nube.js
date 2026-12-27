/* Conexión con Firebase. Creado por Manuel J. Ventura */
'use strict';
firebase.initializeApp({
  apiKey: 'AIzaSyA_OMQX1L0PNeEbkqiJmZ124qeKl67_WSc',   // identificador público; protegen las reglas
  authDomain: 'interescolar-ajedrez-lapalma.firebaseapp.com',
  projectId: 'interescolar-ajedrez-lapalma',
  appId: '1:980205393527:web:ae3dff13071c3734c11872'
});
const db = firebase.firestore();
const DOC = db.collection('torneo').doc('actual');

const Nube = {
  /* fn(torneo, info): info.existe, info.cache (sin conexión), info.pendiente (sin enviar) */
  escuchar(fn, error) {
    return DOC.onSnapshot({ includeMetadataChanges: true }, s => {
      const info = { existe: s.exists, cache: s.metadata.fromCache, pendiente: s.metadata.hasPendingWrites };
      if (!s.exists && s.metadata.fromCache) return;              // aún no sabemos si hay datos
      fn(s.exists ? Object.assign(torneoNuevo(), s.data()) : torneoNuevo(), info);
    }, error);
  }
};

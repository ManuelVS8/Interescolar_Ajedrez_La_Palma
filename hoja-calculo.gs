/* Copia del torneo en Google Sheets. Creado por Manuel J. Ventura
   Uso: en una hoja nueva, Extensiones > Apps Script, pega todo esto, guarda,
   elige la función "instalar" y pulsa Ejecutar (autoriza una sola vez).
   A partir de ahí la hoja se actualiza sola cada minuto. No escribe en la app. */
const URL_DATOS = 'https://firestore.googleapis.com/v1/projects/interescolar-ajedrez-lapalma/databases/(default)/documents/torneo/actual';

function instalar() {
  ScriptApp.getProjectTriggers().forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('actualizar').timeBased().everyMinutes(1).create();
  PropertiesService.getDocumentProperties().deleteProperty('cambio');
  actualizar();
}

function valor(v) {                        // formato de Firestore -> valor normal
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return v.doubleValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(valor);
  if ('mapValue' in v) return campos(v.mapValue.fields || {});
  return null;
}
function campos(f) { const o = {}; Object.keys(f).forEach(k => o[k] = valor(f[k])); return o; }

function actualizar() {
  const r = UrlFetchApp.fetch(URL_DATOS, { muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) return;                 // sin datos todavía
  const doc = JSON.parse(r.getContentText()), props = PropertiesService.getDocumentProperties();
  if (doc.updateTime === props.getProperty('cambio')) return;
  const t = Object.assign(torneoNuevo(), campos(doc.fields || {}));
  const eq = id => t.equipos.find(e => e.id === id);
  const R = { '1-0':'1-0', '0-1':'0-1', '=':'½-½', '+-':'1-0 incomparecencia', '-+':'0-1 incomparecencia', '--':'0-0 incomparecencia' };

  const partidas = [['Ronda','Mesa','Equipo blancas','Blancas','Resultado','Negras','Equipo negras']];
  calendario(t).forEach((ronda, r) => ronda.forEach((enc, m) => {
    for (let i = 0; i < t.tableros; i++) {
      const [w, n] = colores(enc, i).map(eq);
      partidas.push([r + 1, i + 1, w.nombre, w.jugadores[i], R[t.resultados[r + '-' + m + '-' + i]] || '', n.jugadores[i], n.nombre]);
    }
  }));
  const tabla = [['Puesto','Equipo','J','G','E','P','Puntos de encuentro','Puntos de partida','Sonneborn-Berger','Desempate']];
  if (t.sorteo) clasificacion(t).forEach(c => tabla.push([c.pos, eq(c.id).nombre, c.pj, c.g, c.e, c.p, c.mp, c.gp, c.sb, c.empatado ? 'Empate' : c.criterio || '']));
  const jugadores = [['Equipo','Mesa','Jugador']];
  t.equipos.forEach(e => e.jugadores.forEach((j, i) => jugadores.push([e.nombre, i + 1, j])));

  escribir('Clasificación', tabla);
  escribir('Partidas', partidas);
  escribir('Jugadores', jugadores);
  props.setProperty('cambio', doc.updateTime);
}

function escribir(nombre, filas) {
  const libro = SpreadsheetApp.getActive();
  const h = libro.getSheetByName(nombre) || libro.insertSheet(nombre);
  h.clearContents();
  // el apóstrofo evita que un texto se ejecute como fórmula
  const limpio = filas.map(f => f.map(v => typeof v === 'string' && /^[=+\-@]/.test(v) ? "'" + v : v));
  h.getRange(1, 1, limpio.length, limpio[0].length).setValues(limpio);
  h.getRange(1, 1, 1, limpio[0].length).setFontWeight('bold');
  h.setFrozenRows(1);
}

/* ===== Motor del torneo (el mismo de la app) ===== */
/* ---------- Datos iniciales (nombres de prueba, ficticios) ---------- */
function torneoNuevo() {
  const eq = (id, nombre, corto, logo, color, j) => ({ id, nombre, corto, logo, color, jugadores: j });
  return {
    titulo: 'V Torneo Interescolar de Ajedrez La Palma',
    fecha: '2027-04-08',
    lugar: 'CEIP Manuel Siurot',
    tableros: 6,
    equipos: [
      eq('e1', 'CEIP Manuel Siurot', 'Siurot', 'logos/siurot.png', '#1f8a3b',
        ['Lucía Prado Vega', 'Hugo Marín Sol', 'Vera Campos Ríos', 'Bruno Lago Peña', 'Noa Serrano Gil', 'Izan Mora Luz']),
      eq('e2', 'Colegio Vedruna Ntra. Sra. del Carmen', 'Vedruna', 'logos/carmen.png', '#6f9a1c',
        ['Alma Rey Soto', 'Leo Navas Cruz', 'Sara Pino Valle', 'Enzo Duarte Mar', 'Julia Roca Díaz', 'Mario Luna Paz']),
      eq('e3', 'Colegio Salesianos Sto. Domingo Savio', 'Salesianos', 'logos/salesiano.png', '#d6001c',
        ['Pablo Arce Nieto', 'Carla Bosque León', 'Adrián Sierra Cano', 'Elsa Vidal Rubio', 'Marco Ferrer Ruiz', 'Inés Galán Mena']),
      eq('e4', 'CEIP Condado de Huelva', 'Condado', 'logos/condado.png', '#1d4ed8',
        ['Daniel Olmo Reina', 'Martina Cid Flores', 'Álex Puerto Lara', 'Claudia Mata Sanz', 'Gael Ortiz Vera', 'Lola Cuesta Mir'])
    ],
    horas: ['10:00', '10:25', '10:50', '11:15', '11:40', '12:35'],
    recreo: ['12:05', '12:35'],
    sorteo: null,        // { orden:[ids], ts }
    resultados: {},      // "ronda-encuentro-tablero" : '1-0' | '0-1' | '=' | '+-' | '-+' | '--'
    desempate: null,     // { orden:[ids] } solo si todo lo demás empata
    oficial: false       // false = pruebas; true = el sorteo ya no se puede repetir
  };
}

/* ---------- Calendario: tablas Berger (FIDE), ida y vuelta ---------- */
function berger(n) {                      // n equipos (números 1..n)
  const m = n % 2 ? n + 1 : n;
  const wrap = x => ((x - 1) % (m - 1) + (m - 1)) % (m - 1) + 1;
  const rondas = [];
  for (let r = 1; r < m; r++) {
    const a = ((r - 1) * (m / 2)) % (m - 1) + 1;
    const pares = [r % 2 ? [a, m] : [m, a]];
    for (let k = 1; k < m / 2; k++) pares.push([wrap(a + k), wrap(a - k)]);
    rondas.push(pares.filter(p => p[0] <= n && p[1] <= n));   // con nº impar, descansa uno
  }
  return rondas;
}
function calendario(t) {
  if (!t.sorteo) return [];
  const ida = berger(t.sorteo.orden.length).map(r => r.map(([a, b]) => [t.sorteo.orden[a - 1], t.sorteo.orden[b - 1]]));
  return ida.concat(ida.map(r => r.map(([a, b]) => [b, a])));
}
/* El primer equipo del encuentro lleva blancas en las mesas 1, 3, 5... */
function colores(enc, tablero) {          // tablero desde 0 -> [equipoBlancas, equipoNegras]
  return tablero % 2 === 0 ? [enc[0], enc[1]] : [enc[1], enc[0]];
}
function puntos(res) {                    // [puntos blancas, puntos negras]
  return { '1-0': [1, 0], '+-': [1, 0], '0-1': [0, 1], '-+': [0, 1], '=': [.5, .5], '--': [0, 0] }[res] || null;
}
function marcador(t, r, m, enc) {
  const s = { [enc[0]]: 0, [enc[1]]: 0 };
  let hechos = 0;
  for (let b = 0; b < t.tableros; b++) {
    const p = puntos(t.resultados[`${r}-${m}-${b}`]);
    if (!p) continue;
    const [w, n] = colores(enc, b);
    s[w] += p[0]; s[n] += p[1]; hechos++;
  }
  return { a: s[enc[0]], b: s[enc[1]], hechos, completo: hechos === t.tableros };
}

/* ---------- Clasificación y desempates ---------- */
function clasificacion(t) {
  const F = {};
  t.equipos.forEach(e => F[e.id] = { id: e.id, pj: 0, g: 0, e: 0, p: 0, mp: 0, gp: 0, ganadas: 0, sb: 0,
    tablero: Array(t.tableros).fill(0), duelos: [] });
  calendario(t).forEach((ronda, r) => ronda.forEach((enc, m) => {
    for (let b = 0; b < t.tableros; b++) {
      const p = puntos(t.resultados[`${r}-${m}-${b}`]);
      if (!p) continue;
      colores(enc, b).forEach((id, i) => {
        F[id].gp += p[i]; F[id].tablero[b] += p[i];
        if (p[i] === 1) F[id].ganadas++;
      });
    }
    const x = marcador(t, r, m, enc);
    if (!x.completo) return;               // los puntos de encuentro solo al terminar las mesas
    [[enc[0], enc[1], x.a, x.b], [enc[1], enc[0], x.b, x.a]].forEach(([yo, rival, mio, suyo]) => {
      const mp = mio > suyo ? 2 : mio === suyo ? 1 : 0;
      F[yo].pj++; F[yo].mp += mp;
      F[yo][mp === 2 ? 'g' : mp === 1 ? 'e' : 'p']++;
      F[yo].duelos.push({ rival, mp, gp: mio });
    });
  }));
  const filas = Object.values(F);
  // Sonneborn-Berger por equipos (EMGSB): puntos de encuentro del rival × puntos de partida logrados ante él
  filas.forEach(f => f.sb = f.duelos.reduce((s, d) => s + F[d.rival].mp * d.gp, 0));

  // Cada criterio separa a los empatados en grupos; se sigue con el siguiente solo dentro de cada grupo
  const agrupar = (grupo, valor, mayor = true) => {
    const mapa = new Map();
    grupo.forEach(f => { const v = valor(f); if (!mapa.has(v)) mapa.set(v, []); mapa.get(v).push(f); });
    return [...mapa.keys()].sort((a, b) => mayor ? b - a : a - b).map(k => mapa.get(k));
  };
  const directo = grupo => {               // FIDE art. 6 y 13.3: primero MP entre ellos, luego GP
    if (grupo.length < 2) return [grupo];
    const ids = grupo.map(f => f.id);
    const todos = grupo.every(f => ids.every(o => o === f.id || f.duelos.some(d => d.rival === o)));
    if (!todos) return [grupo];
    for (const campo of ['mp', 'gp']) {
      const sub = agrupar(grupo, f => f.duelos.filter(d => ids.includes(d.rival)).reduce((s, d) => s + d[campo], 0));
      if (sub.length > 1) return sub.flatMap(directo);
    }
    return [grupo];
  };
  const tabla = t.tableros;
  const criterios = [
    ['Puntos de encuentro', g => agrupar(g, f => f.mp)],
    ['Puntos de partida', g => agrupar(g, f => f.gp)],
    ['Resultado directo', directo],
    ['Sonneborn-Berger', g => agrupar(g, f => f.sb)],
    ['Cómputo por tableros', g => agrupar(g, f => f.tablero.reduce((s, v, i) => s + v * (i + 1), 0), false)]
  ];
  for (let i = 0; i < tabla; i++) criterios.push(['Mejor tablero ' + (i + 1), g => agrupar(g, f => f.tablero[i])]);
  if (t.desempate) criterios.push(['Sorteo', g => agrupar(g, f => t.desempate.orden.indexOf(f.id), false)]);

  let grupos = [filas];
  const jugado = filas.some(f => f.gp > 0 || f.pj > 0);
  criterios.forEach(([nombre, fn]) => {
    grupos = grupos.flatMap(g => {
      if (g.length < 2) return [g];
      const sub = fn(g);
      if (sub.length > 1 && nombre !== 'Puntos de encuentro')
        sub.forEach(s => s.forEach(f => f.criterio = nombre));
      return sub;
    });
  });
  let pos = 1;
  return grupos.flatMap(g => {
    g.forEach(f => { f.pos = pos; f.empatado = jugado && g.length > 1; });
    pos += g.length;
    return g;
  });
}
function progreso(t) {
  const total = calendario(t).reduce((s, r) => s + r.length * t.tableros, 0);
  const hechos = Object.values(t.resultados).filter(Boolean).length;
  return { total, hechos, fin: total > 0 && hechos === total };
}
function azar(lista) {                    // Fisher-Yates con azar criptográfico, sin sesgo
  const a = lista.slice();
  const entero = n => { const u = new Uint32Array(1), lim = 4294967296 - 4294967296 % n;
    do crypto.getRandomValues(u); while (u[0] >= lim); return u[0] % n; };
  for (let i = a.length - 1; i > 0; i--) { const j = entero(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}


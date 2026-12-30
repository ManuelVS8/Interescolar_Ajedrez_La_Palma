/* Motor del torneo + datos + utilidades comunes. Creado por Manuel J. Ventura */
'use strict';

/* ---------- Datos iniciales (nombres de prueba, ficticios) ---------- */
function torneoNuevo() {
  const eq = (id, nombre, corto, logo, color, j) => ({ id, nombre, corto, logo, color, jugadores: j });
  return {
    titulo: 'V Torneo Interescolar de Ajedrez La Palma',
    fecha: '2027-04-08',
    lugar: 'CEIP Manuel Siurot',
    tableros: 6,
    equipos: [
      eq('e1', 'CEIP Manuel Siurot', 'Siurot', 'logos/siurot.png', '#db7f1f',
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
    desempate: null  // { orden:[ids] } solo si todo lo demás empata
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
  // A igualdad, se listan en el orden del sorteo
  if (t.sorteo) filas.sort((a, b) => t.sorteo.orden.indexOf(a.id) - t.sorteo.orden.indexOf(b.id));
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
    ['Puntos por tableros', g => agrupar(g, f => f.gp)],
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
  if (!jugado) return filas.map((f, i) => Object.assign(f, { pos: i + 1, empatado: false }));   // antes de jugar: el sorteo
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

/* ---------- Utilidades de pantalla ---------- */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = v => { const e = Math.floor(v), m = v - e >= .5; return m ? (e ? e + '½' : '½') : String(e); };
const equipo = (t, id) => t.equipos.find(e => e.id === id) || { nombre: '?', corto: '?', logo: '', color: '#888', jugadores: [] };
const logo = (e, cls = '') => e.logo ? `<img class="logo ${cls}" src="${esc(e.logo)}" alt="">`
  : `<span class="logo sin ${cls}" style="background:${esc(e.color)}">${esc(e.corto.slice(0, 1))}</span>`;

/* Navegación: Atrás retrocede pantalla a pantalla; con una ventana abierta, solo la cierra */
function tablaClasificacion(T, enlaces) {
  const pr = progreso(T), maximo = T.tableros * calendario(T).length, tag = enlaces ? 'button' : 'div';
  return `<h2>${pr.fin ? 'Clasificación final' : 'Clasificación en directo'}</h2><div class="caja tabla">` + clasificacion(T).map(f => {
    const e = equipo(T, f.id);
    return `<${tag} class="clasif ${f.pos === 1 && pr.hechos ? 'p1' : ''}" ${enlaces ? `data-ir="equipo" data-x="${f.id}"` : ''}>
      <span class="pos">${f.pos}</span>${logo(e)}
      <span class="nom"><b>${esc(e.corto)}</b><span class="carrera"><i style="width:${100 * f.gp / maximo}%;background:${esc(e.color)}"></i></span>
      <small class="balance"><span>${f.g} G</span><span>${f.e} E</span><span>${f.p} P</span></small>
      ${f.empatado ? '<small>Empate</small>' : f.criterio ? `<small>Desempate: ${esc(f.criterio)}</small>` : ''}</span>
      <span class="cifra"><b>${f.mp}</b><span>Puntos</span></span><span class="cifra"><b>${num(f.gp)}</b><span>Puntos por<br>tableros</span></span></${tag}>`;
  }).join('') + '</div>';
}
/* Nombres corregidos: se aplican también a los datos ya guardados */
const CORREGIDOS = { 'Carmen': 'Vedruna', 'Salesiano': 'Salesianos',
  'Colegio Ntra. Sra. del Carmen': 'Colegio Vedruna Ntra. Sra. del Carmen', 'Colegio Salesiano Sto. Domingo Savio': 'Colegio Salesianos Sto. Domingo Savio' };
function corregir(t) {
  t.equipos.forEach(e => { e.corto = CORREGIDOS[e.corto] || e.corto; e.nombre = CORREGIDOS[e.nombre] || e.nombre;
    if (e.color === '#1f8a3b') e.color = '#db7f1f'; });   // Siurot pasa de verde a naranja
  return t;
}
const Nav = {
  pila: [{ p: 'inicio' }], pintar: null,
  iniciar(pintar) {
    this.pintar = pintar;
    history.replaceState({ n: 0 }, '');
    window.addEventListener('popstate', e => {
      if (Ventana.despues) { const f = Ventana.despues; Ventana.despues = null; return f(); }
      if (Ventana.abierta) return Ventana.quitar();
      this.pila.length = Math.min(this.pila.length, (e.state?.n ?? 0) + 1);
      this.pintar(this.actual()); scrollTo(0, 0);
    });
    pintar(this.actual());
  },
  actual() { return this.pila[this.pila.length - 1]; },
  cambiar(p, x) {                          // pasar página sin añadir un paso al botón Atrás
    this.pila[this.pila.length - 1] = { p, x };
    this.pintar(this.actual()); scrollTo(0, 0);
  },
  ir(p, x) {
    const i = this.pila.findIndex(q => q.p === p && q.x === x);
    if (i === this.pila.length - 1) return;
    if (i >= 0) { history.go(i - (this.pila.length - 1)); return; }
    this.pila.push({ p, x }); history.pushState({ n: this.pila.length - 1 }, '');
    this.pintar(this.actual()); scrollTo(0, 0);
  }
};
const Ventana = {
  abierta: null,
  despues: null,
  abrir(html, botones) {
    if (this.abierta) this.quitar(); else history.pushState({ n: Nav.pila.length - 1 }, '');
    const f = document.createElement('div'); f.className = 'fondo';
    f.innerHTML = `<div class="ventana" role="dialog" aria-modal="true">${html}<div class="fila"></div></div>`;
    botones.forEach(b => {
      const x = document.createElement('button'); x.className = 'btn ' + (b.cls || ''); x.textContent = b.txt;
      x.onclick = () => this.cerrar(b.fn);
      f.querySelector('.fila').appendChild(x);
    });
    document.body.appendChild(f); this.abierta = f;
    f.querySelector('button')?.focus();
  },
  quitar() { this.abierta?.remove(); this.abierta = null; },
  cerrar(fn) {                             // cierra, deshace su paso del historial y después actúa
    if (!this.abierta) return;
    this.quitar(); this.despues = fn || (() => {}); history.back();
  }
};
let tToast;
function toast(msg) {
  let el = $('#toast');
  if (!el) { el = document.createElement('div'); el.id = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
  el.textContent = msg; el.classList.add('ver');
  clearTimeout(tToast); tToast = setTimeout(() => el.classList.remove('ver'), 2500);
}
if (typeof module !== 'undefined') module.exports = { torneoNuevo, berger, calendario, colores, marcador, clasificacion, progreso, azar };

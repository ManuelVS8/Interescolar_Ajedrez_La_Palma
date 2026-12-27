/* Resultados en PDF, sin librerías. Creado por Manuel J. Ventura */
'use strict';
const ANCHOS = ('278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,' +
  '667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,' +
  '556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584').split(',').map(Number);

function pdfResultados(T) {
  const paginas = []; let c, y;
  // Texto en WinAnsi (Helvetica): tildes, ñ, ½ y guion largo
  const latin = s => [...String(s ?? '')].map(ch => {
    if (ch === '–') return '\x96';
    if (ch.charCodeAt(0) < 256) return ch;
    const b = ch.normalize('NFD')[0]; return b.charCodeAt(0) < 256 ? b : '?';
  }).join('');
  const ancho = (s, t, negrita) => [...latin(s)].reduce((a, ch) => a + (ANCHOS[ch.normalize('NFD').charCodeAt(0) - 32] || 556), 0) * t / 1000 * (negrita ? 1.06 : 1);
  const texto = (s, x, yy, { t = 10, n = false, al = 'izq', color = '0.09 0.11 0.25' } = {}) => {
    const w = ancho(s, t, n), px = al === 'der' ? x - w : al === 'centro' ? x - w / 2 : x;
    c.push(`BT /F${n ? 2 : 1} ${t} Tf ${color} rg ${px.toFixed(1)} ${yy} Td (${latin(s).replace(/[\\()]/g, '\\$&')}) Tj ET`);
  };
  const caja = (x, yy, w, h, color) => c.push(`${color} rg ${x} ${yy} ${w} ${h} re f`);
  const ficha = (x, yy, negra) => c.push(`0.09 0.11 0.25 RG 0.09 0.11 0.25 rg 0.8 w ${x} ${yy} 6.5 6.5 re ${negra ? 'B' : 'S'}`);
  const nueva = () => { c = []; paginas.push(c); y = 800; };
  const hueco = h => { if (y - h < 50) nueva(); };
  const azul = '0.11 0.13 0.41', gris = '0.38 0.41 0.56', claro = '0.945 0.953 0.984';

  nueva();
  caja(40, 762, 515, 52, azul);
  texto(T.titulo, 297.5, 792, { t: 15, n: true, al: 'centro', color: '1 1 1' });
  texto(new Date(T.fecha + 'T12:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' }) + ' · ' + T.lugar, 297.5, 773, { al: 'centro', color: '1 0.75 0.18' });
  y = 735;
  if (!T.sorteo) texto('El sorteo aún no se ha celebrado', 40, y, { t: 12 });
  else {
    const pr = progreso(T);
    texto(pr.fin ? 'Clasificación final' : `Clasificación provisional (${pr.hechos} de ${pr.total} partidas)`, 40, y, { t: 13, n: true }); y -= 22;
    caja(40, y - 5, 515, 18, claro);
    [['Puesto', 46], ['Equipo', 92], ['Puntos', 330, 'centro'], ['Puntos por tableros', 415, 'centro'], ['G-E-P', 510, 'centro']]
      .forEach(([s, x, al]) => texto(s, x, y, { t: 9, n: true, al }));
    y -= 20;
    clasificacion(T).forEach(f => {
      hueco(30);
      texto(f.pos + 'º', 60, y, { n: true, al: 'centro' }); texto(equipo(T, f.id).nombre, 92, y);
      texto(f.mp, 330, y, { n: true, al: 'centro' }); texto(num(f.gp), 415, y, { al: 'centro' }); texto(`${f.g}-${f.e}-${f.p}`, 510, y, { al: 'centro' });
      const nota = f.empatado ? 'Empate' : f.criterio ? 'Desempate: ' + f.criterio : '';
      if (nota) { y -= 11; texto(nota, 92, y, { t: 8, color: gris }); }
      y -= 17;
    });

    const inc = { '1-0': '1 – 0', '0-1': '0 – 1', '=': '½ – ½', '+-': '1 – 0 inc.', '-+': '0 – 1 inc.', '--': '0 – 0 inc.' };
    calendario(T).forEach((ronda, r) => {
      const alto = 20 + T.tableros * 14;
      hueco(alto + 30); y -= 10;
      texto(`Ronda ${r + 1}` + (T.horas[r] ? ' · ' + T.horas[r] : ''), 40, y, { t: 12, n: true }); y -= 20;
      ronda.forEach((enc, m) => {
        hueco(alto);
        const s = marcador(T, r, m, enc), a = equipo(T, enc[0]), b = equipo(T, enc[1]);
        caja(40, y - 5, 515, 18, claro);
        texto(a.corto, 68, y, { n: true }); texto(b.corto, 527, y, { n: true, al: 'der' });
        texto(s.hechos ? `${num(s.a)} – ${num(s.b)}` : '·', 297.5, y, { t: 11, n: true, al: 'centro' });
        y -= 18;
        for (let i = 0; i < T.tableros; i++) {
          // Cada equipo en su lado; el resultado se lee izquierda-derecha
          const ca = colores(enc, i)[0] === enc[0], res = T.resultados[`${r}-${m}-${i}`];
          const izq = ca ? res : { '1-0': '0-1', '0-1': '1-0', '+-': '-+', '-+': '+-' }[res] || res;
          texto(i + 1, 46, y, { t: 9, color: gris });
          ficha(68, y, !ca); texto(a.jugadores[i], 80, y);
          texto(inc[izq] || '·', 297.5, y, { n: true, al: 'centro' });
          texto(b.jugadores[i], 515, y, { al: 'der' }); ficha(520.5, y, ca);
          y -= 14;
        }
        y -= 6;
      });
    });
  }
  paginas.forEach((p, i) => { c = p; texto(`${i + 1} / ${paginas.length}`, 297.5, 28, { t: 8, al: 'centro', color: gris }); });

  // Montaje del archivo PDF
  const obj = ['<< /Type /Catalog /Pages 2 0 R >>',
    `<< /Type /Pages /Count ${paginas.length} /Kids [${paginas.map((_, i) => 5 + i * 2 + ' 0 R').join(' ')}] >>`,
    ...['Helvetica', 'Helvetica-Bold'].map(f => `<< /Type /Font /Subtype /Type1 /BaseFont /${f} /Encoding /WinAnsiEncoding >>`)];
  paginas.forEach((p, i) => {
    const s = p.join('\n');
    obj.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${6 + i * 2} 0 R >>`,
      `<< /Length ${s.length} >>\nstream\n${s}\nendstream`);
  });
  let out = '%PDF-1.4\n'; const pos = [];
  obj.forEach((o, i) => { pos.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const xref = out.length;
  out += `xref\n0 ${obj.length + 1}\n0000000000 65535 f \n` + pos.map(p => String(p).padStart(10, '0') + ' 00000 n \n').join('') +
    `trailer\n<< /Size ${obj.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return new Blob([Uint8Array.from(out, ch => ch.charCodeAt(0))], { type: 'application/pdf' });
}

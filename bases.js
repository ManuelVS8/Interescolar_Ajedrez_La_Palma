/* Bases del torneo. Cada año solo hay que cambiar este archivo. Creado por Manuel J. Ventura */
'use strict';
const AUTORIZACION = `AUTORIZACIÓN. V Torneo Interescolar de Ajedrez La Palma

Estimadas familias:
El jueves 8 de abril de 2027 se celebrará en el CEIP Manuel Siurot el V Torneo Interescolar de Ajedrez La Palma, en el que su hijo o hija puede participar representando a [NOMBRE DEL CENTRO].

La participación implica la autorización para captar y difundir fotografías y vídeos del torneo, con el fin de dar publicidad al evento, en las webs, redes sociales y medios informativos de las entidades organizadoras, colaboradoras y participantes.

El torneo se gestiona con una aplicación propia, en la que figurarán el nombre y primer apellido del alumnado participante. Los nombres se suprimirán de la aplicación tras la entrega de trofeos.

Para ejercer sus derechos sobre estos datos e imágenes pueden dirigirse a [NOMBRE DEL CENTRO] o a correodelcole@ceipmanuelsiurot.es.

Respondan antes del [FECHA]:
¿Autoriza la participación de su hijo o hija en las condiciones indicadas?   SÍ / NO

Nombre del alumno o alumna:
Nombre del padre, madre o tutor/a legal:`;

const BASES = [
  { id: 'organizacion', titulo: 'Organización', html: `
    <p>El V Torneo Interescolar de Ajedrez La Palma quiere acercar el ajedrez al alumnado y favorecer la convivencia entre los centros del municipio.</p>
    <ul><li><b>Organizan:</b> CEIP Manuel Siurot y Club Deportivo Ajedrez La Palma.</li>
    <li><b>Colaboran:</b> Concejalía de Deportes del Ayuntamiento de La Palma del Condado y AMPA Nueva Escuela.</li>
    <li><b>Fecha:</b> jueves 8 de abril de 2027.</li>
    <li><b>Lugar:</b> CEIP Manuel Siurot.</li>
    <li><b>Horario:</b> recepción a las 9:00 y entrega de trofeos a las 13:00. A las 13:30 el alumnado regresa a su centro.</li></ul>` },
  { id: 'inscripcion', titulo: 'Participantes', html: `
    <ul><li>Alumnado de Primaria de los centros de La Palma del Condado.</li>
    <li>Cada centro presenta un equipo de 6 jugadores, ordenados por fuerza de juego. El orden de las mesas no cambia durante el torneo.</li>
    <li><b>Inscripción:</b> hasta el viernes 2 de abril de 2027, con nombre y primer apellido de los jugadores, a <a href="mailto:correodelcole@ceipmanuelsiurot.es">correodelcole@ceipmanuelsiurot.es</a>.</li>
    <li>Con la inscripción, cada centro confirma que dispone de las autorizaciones familiares (apartado Autorización).</li></ul>` },
  { id: 'formato', titulo: 'Formato y ritmo', html: `
    <ul><li>Liga por equipos a doble vuelta: cada centro se enfrenta dos veces a todos los demás, cambiando los colores.</li>
    <li>En cada encuentro, los colores se alternan por mesas.</li>
    <li>El orden de los equipos se decide por sorteo público antes de la primera ronda.</li>
    <li><b>Ritmo de juego:</b> 7 minutos más 2 segundos por jugada. La organización podrá modificarlo para garantizar el cumplimiento de los horarios y el regreso del alumnado a sus centros con tiempo suficiente.</li>
    <li>El Club Deportivo Ajedrez La Palma cede los tableros y relojes.</li></ul>` },
  { id: 'puntos', titulo: 'Puntos y desempates', html: `
    <ul><li><b>Partida:</b> victoria 1, tablas ½, derrota 0.</li>
    <li><b>Encuentro:</b> victoria 2, empate 1, derrota 0.</li></ul>
    <p>La clasificación se ordena por puntos de encuentro. Los empates se resuelven, en este orden:</p>
    <ol><li>Puntos de partida.</li><li>Resultado directo.</li>
    <li>Sonneborn-Berger: puntos de encuentro de cada rival por los puntos de partida logrados contra él.</li>
    <li>Cómputo por tableros.</li><li>Mejor resultado en la mesa 1, después en la 2, etc.</li><li>Sorteo.</li></ol>` },
  { id: 'bajas', titulo: 'Ausencias y bajas', html: `
    <p><b>Incomparecencia no justificada.</b> Si un jugador no está en su mesa 3 minutos después de empezar la ronda, el punto es para su rival. Solo afecta a esa ronda.</p>
    <p><b>Baja justificada</b> (enfermedad u otra causa de fuerza mayor). La mesa sin jugador no puntúa para ningún equipo.</p>
    <ul><li>Si se conoce antes de empezar, los jugadores siguientes suben de mesa y queda libre la última.</li>
    <li>Si ocurre durante el torneo, nadie cambia de mesa y esa mesa no puntúa en las rondas que faltan.</li></ul>
    <p>Si un centro sabe con antelación que un jugador no podrá asistir, deberá sustituirlo antes del torneo.</p>` },
  { id: 'normas', titulo: 'Normas de juego', html: `
    <ul><li>Se aplica el Reglamento de Ajedrez de la FIDE, adaptado en los puntos de estas bases.</li>
    <li>Pieza tocada, pieza movida. Pieza soltada, jugada hecha.</li>
    <li>Se mueve y se pulsa el reloj con la misma mano.</li>
    <li>Se permiten dos jugadas ilegales por jugador. A la tercera se pierde la partida.</li>
    <li>La jugada ilegal la reclama el rival antes de tocar una pieza propia.</li>
    <li>Durante la partida se guarda silencio y no se puede recibir ayuda ni usar móviles o relojes inteligentes.</li></ul>` },
  { id: 'resultado', titulo: 'Fin de la partida', html: `
    <p><b>Se gana</b> por:</p>
    <ul><li>Jaque mate.</li><li>Abandono del rival.</li><li>Tiempo agotado del rival, si quedan piezas para dar mate.</li><li>Tercera jugada ilegal del rival.</li><li>Incomparecencia del rival.</li></ul>
    <p><b>Son tablas</b> por:</p>
    <ul><li>Acuerdo entre los jugadores.</li><li>Rey ahogado.</li><li>Material insuficiente para dar mate.</li><li>Triple repetición de la posición.</li><li>Regla de las 50 jugadas.</li><li>Tiempo agotado, si el rival no tiene piezas para dar mate.</li></ul>` },
  { id: 'arbitro', titulo: 'Llamar al árbitro', html: `
    <p><b>Cuándo:</b></p>
    <ul><li>Al terminar la partida, para anotar el resultado.</li><li>Jugada ilegal del rival.</li><li>Tiempo agotado.</li><li>Reclamar tablas por repetición o 50 jugadas.</li><li>Fallo del reloj o problema con el material.</li><li>Duda sobre una norma, molestias o necesidad de salir.</li></ul>
    <p><b>Cómo:</b></p>
    <ol><li>Para el reloj.</li><li>Levanta la mano.</li><li>No muevas las piezas.</li><li>Espera en silencio y explica lo ocurrido cuando llegue.</li></ol>` },
  { id: 'arbitraje', titulo: 'Arbitraje y conducta', html: `
    <ul><li>Arbitran miembros del Club Deportivo Ajedrez La Palma. Sus decisiones son inapelables.</li>
    <li>Los jugadores se saludan al empezar y al terminar.</li>
    <li>Acompañantes y profesorado no pueden intervenir ni hacer indicaciones durante las partidas.</li>
    <li>El mal uso o deterioro intencionado del material supone la expulsión del jugador.</li></ul>` },
  { id: 'datos', titulo: 'Datos e imagen', html: `
    <ul><li>El torneo se gestiona con una aplicación informática propia, en la que la organización registra el nombre y primer apellido del alumnado participante.</li>
    <li>El enlace de seguimiento se facilita a los responsables de cada centro.</li>
    <li>Tras la entrega de trofeos, los nombres se suprimen de la aplicación.</li>
    <li>La participación en el torneo implica la autorización para captar y difundir fotografías y vídeos con el fin de dar publicidad al evento, en los medios de las entidades organizadoras, colaboradoras y participantes.</li>
    <li>Cada centro recaba de las familias la autorización de participación y la custodia.</li></ul>` },
  { id: 'premios', titulo: 'Premios', html: `
    <ul><li>Todos los centros participantes reciben un trofeo, según su puesto en la clasificación final.</li>
    <li>La participación supone la aceptación de estas bases. La organización resolverá lo no previsto.</li></ul>` },
  { id: 'autorizacion', titulo: 'Autorización', html: `
    <p>Mensaje para que cada centro lo envíe a las familias. Completen lo que va entre corchetes.</p>
    <p><button class="btn" data-copiar>Copiar mensaje</button></p>
    <div class="mensaje">${AUTORIZACION}</div>` }
];

/**
 * Rey Stickman & Academia Interactiva para Ajedrez LeoLand
 * Stickman con corona que enseña todas las piezas y movimientos de forma visual e interactiva
 */

class KingStickman {
  constructor(containerId = 'stickman-container') {
    this.container = document.getElementById(containerId);
    this.currentLessonIdx = 0;
    this.activeSubstep = 0;
    this.miniEngine = null;
    this.selectedSq = null;
    this.lessons = this.getLessonsData();
    this.isMuted = false;
  }

  playAudio(effectName) {
    const s = window.sounds || (typeof sounds !== 'undefined' ? sounds : null);
    if (s && typeof s[effectName] === 'function') {
      try { s[effectName](); } catch (e) { console.warn(e); }
    }
  }

  // Genera el SVG del Rey Stickman con corona, capa y expresiones animadas
  static getStickmanSvg(mood = 'happy', size = 160) {
    let mouthSvg = '<path d="M 40 48 Q 50 56 60 48" stroke="#1A1A1A" stroke-width="3" fill="none" stroke-linecap="round"/>';
    let eyesSvg = `
      <circle cx="43" cy="38" r="3.5" fill="#1A1A1A" />
      <circle cx="57" cy="38" r="3.5" fill="#1A1A1A" />
      <circle cx="44" cy="37" r="1.2" fill="#FFFFFF" />
      <circle cx="58" cy="37" r="1.2" fill="#FFFFFF" />
    `;
    let armLeft = '<line x1="50" y1="65" x2="25" y2="78" stroke="#1A1A1A" stroke-width="4" stroke-linecap="round" />';
    let armRight = '<line x1="50" y1="65" x2="75" y2="78" stroke="#1A1A1A" stroke-width="4" stroke-linecap="round" />';
    let scepter = `
      <!-- Cetro Real -->
      <line x1="75" y1="78" x2="82" y2="40" stroke="#d4af37" stroke-width="3.5" stroke-linecap="round" />
      <circle cx="83" cy="37" r="6" fill="#ffd700" stroke="#b8860b" stroke-width="1.5" />
      <polygon points="83,32 85,36 89,37 86,40 87,44 83,41 79,44 80,40 77,37 81,36" fill="#ff4757" />
    `;

    if (mood === 'talking') {
      mouthSvg = '<ellipse cx="50" cy="49" rx="5" ry="4" fill="#ff4757" stroke="#1A1A1A" stroke-width="2"/>';
      armLeft = '<line x1="50" y1="65" x2="22" y2="52" stroke="#1A1A1A" stroke-width="4" stroke-linecap="round" />';
    } else if (mood === 'cheering') {
      mouthSvg = '<path d="M 38 46 Q 50 60 62 46 Z" fill="#ff4757" stroke="#1A1A1A" stroke-width="2"/>';
      eyesSvg = `
        <path d="M 39 39 Q 43 33 47 39" stroke="#1A1A1A" stroke-width="3" fill="none" stroke-linecap="round"/>
        <path d="M 53 39 Q 57 33 61 39" stroke="#1A1A1A" stroke-width="3" fill="none" stroke-linecap="round"/>
      `;
      armLeft = '<line x1="50" y1="65" x2="20" y2="35" stroke="#1A1A1A" stroke-width="4" stroke-linecap="round" />';
      armRight = '<line x1="50" y1="65" x2="80" y2="35" stroke="#1A1A1A" stroke-width="4" stroke-linecap="round" />';
      scepter = `
        <line x1="80" y1="35" x2="92" y2="15" stroke="#d4af37" stroke-width="3.5" stroke-linecap="round" />
        <circle cx="94" cy="12" r="7" fill="#ffd700" stroke="#b8860b" stroke-width="1.5" />
      `;
    } else if (mood === 'shocked') {
      mouthSvg = '<ellipse cx="50" cy="50" rx="4" ry="7" fill="#2f3542" stroke="#1A1A1A" stroke-width="2"/>';
      eyesSvg = `
        <circle cx="43" cy="38" r="5" fill="#ffffff" stroke="#1A1A1A" stroke-width="2" />
        <circle cx="43" cy="38" r="2" fill="#1A1A1A" />
        <circle cx="57" cy="38" r="5" fill="#ffffff" stroke="#1A1A1A" stroke-width="2" />
        <circle cx="57" cy="38" r="2" fill="#1A1A1A" />
      `;
      armLeft = '<line x1="50" y1="65" x2="30" y2="50" stroke="#1A1A1A" stroke-width="4" stroke-linecap="round" />';
      armRight = '<line x1="50" y1="65" x2="70" y2="50" stroke="#1A1A1A" stroke-width="4" stroke-linecap="round" />';
    } else if (mood === 'thinking') {
      mouthSvg = '<line x1="42" y1="49" x2="58" y2="47" stroke="#1A1A1A" stroke-width="3" stroke-linecap="round"/>';
      eyesSvg = `
        <circle cx="43" cy="35" r="3.5" fill="#1A1A1A" />
        <circle cx="57" cy="35" r="3.5" fill="#1A1A1A" />
      `;
      armRight = '<path d="M 50 65 L 70 68 L 58 52" stroke="#1A1A1A" stroke-width="4" fill="none" stroke-linecap="round"/>';
    }

    return `
      <svg class="stickman-svg mood-${mood}" viewBox="0 0 100 130" width="${size}" height="${size * 1.3}" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <filter id="royalGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>

        <!-- Capa Real Roja con borde de Armiño -->
        <path d="M 32 60 C 20 85, 15 110, 22 120 C 35 125, 65 125, 78 120 C 85 110, 80 85, 68 60 Z" 
              fill="#c0392b" stroke="#781e15" stroke-width="2" />
        <path d="M 22 116 Q 50 126 78 116 L 76 122 Q 50 130 24 122 Z" fill="#ffffff" />
        <!-- Puntos de armiño -->
        <circle cx="34" cy="119" r="1.5" fill="#1A1A1A" />
        <circle cx="50" cy="122" r="1.5" fill="#1A1A1A" />
        <circle cx="66" cy="119" r="1.5" fill="#1A1A1A" />

        <!-- Piernas -->
        <line x1="50" y1="95" x2="35" y2="128" stroke="#1A1A1A" stroke-width="4.5" stroke-linecap="round" />
        <line x1="50" y1="95" x2="65" y2="128" stroke="#1A1A1A" stroke-width="4.5" stroke-linecap="round" />
        <!-- Zapatitos dorados -->
        <ellipse cx="32" cy="128" rx="6" ry="3" fill="#d4af37" />
        <ellipse cx="68" cy="128" rx="6" ry="3" fill="#d4af37" />

        <!-- Tronco -->
        <line x1="50" y1="52" x2="50" y2="95" stroke="#1A1A1A" stroke-width="5" stroke-linecap="round" />

        <!-- Brazos -->
        ${armLeft}
        ${armRight}
        ${scepter}

        <!-- Cabeza del Stickman -->
        <circle cx="50" cy="42" r="16" fill="#FFFDF0" stroke="#1A1A1A" stroke-width="4" />
        ${eyesSvg}
        ${mouthSvg}
        <!-- Sonrojo en mejillas -->
        <ellipse cx="36" cy="43" rx="3" ry="2" fill="#ff7675" opacity="0.6" />
        <ellipse cx="64" cy="43" rx="3" ry="2" fill="#ff7675" opacity="0.6" />

        <!-- Corona de Oro con Joyas (o Gorro Navideño del Rey en Adviento) -->
        ${(window.LeoAdvent && window.LeoAdvent.hasReward('chess_winter_theme')) ? `
        <g class="king-crown">
          <path d="M 32 28 Q 50 4 72 22 L 66 29 Z" fill="#e62e4d" stroke="#991b30" stroke-width="2" />
          <rect x="31" y="26" width="38" height="6" rx="3" fill="#ffffff" stroke="#cbd5e1" stroke-width="1" />
          <circle cx="72" cy="22" r="4.5" fill="#ffffff" stroke="#cbd5e1" stroke-width="1" />
        </g>
        ` : `
        <g class="king-crown" transform="translate(0, 0)">
          <!-- Base de la corona -->
          <path d="M 33 28 L 33 22 L 40 26 L 50 18 L 60 26 L 67 22 L 67 28 Z" 
                fill="#FFD700" stroke="#B8860B" stroke-width="2" stroke-linejoin="round" />
          <rect x="33" y="27" width="34" height="4" rx="2" fill="#d4af37" stroke="#996515" stroke-width="1" />
          <!-- Joyas incrustadas -->
          <circle cx="35" cy="22" r="2.2" fill="#e74c3c" />
          <circle cx="50" cy="18" r="2.8" fill="#3498db" />
          <circle cx="65" cy="22" r="2.2" fill="#2ecc71" />
          <circle cx="42" cy="29" r="1.2" fill="#ffffff" />
          <circle cx="50" cy="29" r="1.4" fill="#e74c3c" />
          <circle cx="58" cy="29" r="1.2" fill="#ffffff" />
        </g>
        `}
      </svg>
    `;
  }

  // Datos interactivos de todas las lecciones
  getLessonsData() {
    return [
      {
        id: 'peon',
        title: 'El Peón Valiente ♟️',
        pieceName: 'Peón',
        steps: [
          {
            speech: '¡Oye, cadete! 👑 Soy el Rey Stickman. Haz no sé cuántos pasitos... ¡no, espera! ¡Haz exactamente esto: agarra este peón blanco en e2 y avanza DOS casillas hasta e4 para conquistar el centro!',
            boardSetup: {
              pieces: { e2: 'P', e7: 'p' },
              turn: 'w'
            },
            instruction: 'Haz esto: Mueve el peón de e2 a e4',
            expectedMove: { from: 'e2', to: 'e4' },
            successSpeech: '¡Brillante! 🌟 En su PRIMER turno, el peón puede avanzar 1 o 2 casillas. ¡Después solo avanzará de 1 en 1 pasito hacia adelante!'
          },
          {
            speech: 'Pero mucho ojo... ¡el peón avanza recto pero COME EN DIAGONAL! Haz esto: ¡toma el peón y cómete ese peón negro en diagonal!',
            boardSetup: {
              pieces: { e4: 'P', d5: 'p' },
              turn: 'w'
            },
            instruction: 'Haz esto: Captura el peón negro de d5 con tu peón en e4',
            expectedMove: { from: 'e4', to: 'd5' },
            successSpeech: '¡ÑAM! 💥 ¡Se lo ha merendado! Comer en diagonal es su superpoder secreto.'
          },
          {
            speech: 'Y si un peón humilde cruza todo el tablero y llega a la última fila... ¡CORONACIÓN! 👑 Haz esto: avanza a e8 y conviértelo en una flamante REINA.',
            boardSetup: {
              pieces: { e7: 'P', a8: 'k', e1: 'K' },
              turn: 'w'
            },
            instruction: 'Haz esto: Avanza el peón a e8 y corona',
            expectedMove: { from: 'e7', to: 'e8' },
            successSpeech: '¡¡TOMA YA!! ¡Un peoncito convertido en Dama todopoderosa! ¡Así se hace!'
          }
        ]
      },
      {
        id: 'torre',
        title: 'La Torre Cañón ♜',
        pieceName: 'Torre',
        steps: [
          {
            speech: '¡Mira este coloso! La Torre se mueve en línea recta: horizontal y vertical tantas casillas libres como le dé la gana. ¡Haz esto: vuela por la columna hasta a7 y destruye el muro enemigo!',
            boardSetup: {
              pieces: { a1: 'R', a7: 'p', h1: 'K', h8: 'k' },
              turn: 'w'
            },
            instruction: 'Haz esto: Desliza la Torre de a1 a a7 para capturar la pieza',
            expectedMove: { from: 'a1', to: 'a7' },
            successSpeech: '¡PUM! 🚀 ¡Como un cohete en línea recta! Las torres dominan filas y columnas abiertas.'
          }
        ]
      },
      {
        id: 'caballo',
        title: 'El Caballo Saltador ♞',
        pieceName: 'Caballo',
        steps: [
          {
            speech: '¡Mi pieza más divertida! 🐴 El Caballo es el ÚNICO que puede saltar por encima de otras piezas. Se mueve formando una "L": 2 casillas en una dirección y 1 al lado. Haz esto: ¡salta por encima de esos peones y aterriza en f3!',
            boardSetup: {
              pieces: { g1: 'N', e2: 'P', f2: 'P', g2: 'P', h2: 'P', e8: 'k', e1: 'K' },
              turn: 'w'
            },
            instruction: 'Haz esto: Salta con el caballo de g1 a f3',
            expectedMove: { from: 'g1', to: 'f3' },
            successSpeech: '¡Yiiiihaaa! 🐎 ¡Mira cómo ha saltado el muro como si nada! ¡Un auténtico acróbata!'
          },
          {
            speech: '¡Y ahora captura con la "L"! Haz esto: salta de f3 a e5 y captura al peón despistado.',
            boardSetup: {
              pieces: { f3: 'N', e5: 'p', e1: 'K', e8: 'k' },
              turn: 'w'
            },
            instruction: 'Haz esto: Mueve el caballo de f3 a e5 y come el peón',
            expectedMove: { from: 'f3', to: 'e5' },
            successSpeech: '¡Pezuñazo directo! 🎯 Siempre cambia de color de casilla en cada salto: de blanca a negra, y de negra a blanca.'
          }
        ]
      },
      {
        id: 'alfil',
        title: 'El Alfil Francotirador ♝',
        pieceName: 'Alfil',
        steps: [
          {
            speech: '¡El ninja de las diagonales! El Alfil se mueve como un rayo en diagonal tantas casillas como estén libres. ¡Si nace en casilla blanca, jamás pisará una negra! Haz esto: ¡cruza la gran diagonal y captura a esa torre enemiga en h8!',
            boardSetup: {
              pieces: { a1: 'B', h8: 'r', e1: 'K', d8: 'k' },
              turn: 'w'
            },
            instruction: 'Haz esto: Mueve el alfil de a1 a h8',
            expectedMove: { from: 'a1', to: 'h8' },
            successSpeech: '¡ZASCA diagonal! 🏹 ¡A toda velocidad! Si tienes tus dos alfiles vivos, controlas los dos colores del mundo.'
          }
        ]
      },
      {
        id: 'dama',
        title: 'La Dama / Reina Suprema ♛',
        pieceName: 'Dama',
        steps: [
          {
            speech: '¡Hagan reverencias! La Reina es la pieza más poderosa: ¡combina la Torre y el Alfil! Se mueve en horizontal, vertical y diagonal todo lo que quiera. Haz esto: ¡deslízate en diagonal hasta h5 para apuntar al rey!',
            boardSetup: {
              pieces: { d1: 'Q', e1: 'K', e8: 'k', h7: 'p' },
              turn: 'w'
            },
            instruction: 'Haz esto: Mueve la dama de d1 a h5',
            expectedMove: { from: 'd1', to: 'h5' },
            successSpeech: '¡ESPECTACULAR! ✨ Nadie escapa al alcance de la Dama. Pero cuídala bien, ¡vale 9 puntos enteros!'
          }
        ]
      },
      {
        id: 'rey',
        title: 'El Rey (¡Ese soy yo!) ♚',
        pieceName: 'Rey',
        steps: [
          {
            speech: '¡Ejem, ejem! Aquí estoy yo con mi corona dorada 👑. Me muevo a cualquier casilla adyacente (un pasito en cualquier dirección). Haz esto: ¡haz que dé un paso de valentía de e1 a e2!',
            boardSetup: {
              pieces: { e1: 'K', e8: 'k' },
              turn: 'w'
            },
            instruction: 'Haz esto: Mueve al Rey de e1 a e2',
            expectedMove: { from: 'e1', to: 'e2' },
            successSpeech: '¡Paso a paso con paso firme! Si me atrapan y no puedo escapar, se acabó el juego. ¡Así que protégeme como a tu propia vida!'
          }
        ]
      },
      {
        id: 'enroque',
        title: 'El Enroque Mágico 🏰',
        pieceName: 'Enroque',
        steps: [
          {
            speech: '¿Sabías que hay una jugada súper secreta donde mueves DOS piezas a la vez? ¡Se llama Enroque! El Rey da dos pasos hacia la Torre y la Torre salta por encima a su lado. ¡Haz esto: mueve el Rey de e1 a g1!',
            boardSetup: {
              pieces: { e1: 'K', h1: 'R', a1: 'R', e8: 'k' },
              turn: 'w',
              castling: { wK: true, wQ: true, bK: true, bQ: true }
            },
            instruction: 'Haz esto: Mueve el Rey de e1 a g1 para hacer Enroque Corto',
            expectedMove: { from: 'e1', to: 'g1' },
            successSpeech: '¡MAGIA PURA! 🏰 La Torre se colocó automáticamente en f1 para proteger al rey. ¡Ahora estamos a salvo dentro del castillo!'
          }
        ]
      },
      {
        id: 'alpaso',
        title: 'Comer al Paso ⚡',
        pieceName: 'Al Paso',
        steps: [
          {
            speech: '¡El truco ninja de los peones! Si un peón rival avanza 2 casillas y queda justo a tu lado, ¡puedes comértelo en diagonal en el siguiente turno como si hubiera movido solo 1! Haz esto: ¡avanza con tu peón de e5 a d6 y cómetelo al paso!',
            boardSetup: {
              pieces: { e5: 'P', d5: 'p', e1: 'K', e8: 'k' },
              turn: 'w',
              enPassant: 'd6'
            },
            instruction: 'Haz esto: Captura al paso moviendo tu peón de e5 a d6',
            expectedMove: { from: 'e5', to: 'd6' },
            successSpeech: '¡FLIPANTE! ⚡ ¡El peón negro desapareció del tablero como por arte de magia! Solo se puede hacer inmediatamente en ese turno.'
          }
        ]
      },
      {
        id: 'jaquemate',
        title: '¡Jaque y Jaque Mate! 🏆',
        pieceName: 'Jaque Mate',
        steps: [
          {
            speech: '¿Qué es el Jaque Mate? Es cuando amenazas al Rey enemigo (Jaque) y el rival no puede huir, no puede cubrirse ni puede comer a la pieza que ataca. ¡Haz esto: clava la Dama en f7 y declara JAQUE MATE!',
            boardSetup: {
              pieces: { c4: 'B', h5: 'Q', e1: 'K', e8: 'k', f7: 'p' },
              turn: 'w'
            },
            instruction: 'Haz esto: Mueve la dama de h5 a f7 y da Jaque Mate',
            expectedMove: { from: 'h5', to: 'f7' },
            successSpeech: '¡¡¡BOOOOOOM!!! 🎆 ¡¡¡JAQUE MATE Y FIN DE LA PARTIDA!!! El Rey negro no puede escapar porque el alfil en c4 defiende a la reina. ¡Eres un auténtico genio del ajedrez!'
          }
        ]
      },
      {
        id: 'tablas',
        title: '¿Qué son las Tablas? 🤝 (El Empate)',
        pieceName: 'Tablas',
        steps: [
          {
            speech: '¡Oye, aprendiz de campeón! 👑 En el ajedrez no siempre se gana o se pierde: a veces se empata. ¡A ese empate lo llamamos TABLAS! 🤝\n\n¿Cuándo se producen?\n1. Por acuerdo mutuo entre los dos jugadores.\n2. Por Material Insuficiente: si a ninguno le quedan piezas para dar mate (por ejemplo, ¡un rey y un caballo jamás pueden dar mate a otro rey solo!).\n3. Por repetir 3 veces la misma posición exacta.\n4. Por la regla de los 50 movimientos sin mover peones ni comer piezas.\n5. ¡O por Rey Ahogado!\n\nHaz esto: mueve el Rey blanco de e1 a e2 para sellar las tablas por material insuficiente.',
            boardSetup: {
              pieces: { e1: 'K', f3: 'N', e8: 'k' },
              turn: 'w'
            },
            instruction: 'Haz esto: Mueve el Rey de e1 a e2 para firmar Tablas',
            expectedMove: { from: 'e1', to: 'e2' },
            successSpeech: '¡Exacto! 🤝 Como ninguno de los dos puede dar jaque mate, se firman las Tablas. En los torneos, cada jugador se lleva medio punto (½ - ½). ¡Nadie pierde!'
          }
        ]
      },
      {
        id: 'ahogado',
        title: 'El Rey Ahogado 🧊 (El Gran Truco)',
        pieceName: 'Ahogado',
        steps: [
          {
            speech: '¡Cuidado con esta trampa mortal para el atacante! 🧊 ¿Qué es un Rey Ahogado?\n\nOcurre cuando al jugador que le toca mover NO le están dando jaque, pero su rey NO TIENE NINGUNA CASILLA SEGURA para mover y no tiene más piezas.\n\n¡Como el ajedrez prohíbe suicidar al rey y tampoco se puede pasar turno, se declara AHOGADO y la partida es TABLAS (empate)!\n\nHaz esto: mueve la Dama de d6 a b6 para ver cómo dejas al rey negro completamente ahogado.',
            boardSetup: {
              pieces: { c7: 'K', d6: 'Q', a8: 'k' },
              turn: 'w'
            },
            instruction: 'Haz esto: Mueve la Dama de d6 a b6 y ahoga al rey rival',
            expectedMove: { from: 'd6', to: 'b6' },
            successSpeech: '¡AHOGADO TOTAL! 🧊 Fíjate bien: el rey negro en a8 NO está amenazado por la dama (no hay jaque), pero no puede pisar b8 ni b7 porque el rey blanco vigila. ¡No tiene jugadas legales! Como NO es jaque, ¡la partida termina en TABLAS! ¡El defensor ha salvado el empate de milagro!'
          }
        ]
      },
      {
        id: 'diferencia',
        title: 'Jaque Mate vs Ahogado ⚔️ vs 🧊',
        pieceName: 'Mate vs Ahogado',
        steps: [
          {
            speech: '¡La regla de oro para no regalar victorias seguras! 👑 Grábate esto en la memoria:\n\n🏆 JAQUE MATE: El rey rival SÍ ESTÁ EN JAQUE (amenazado directamente) y no puede escapar. ¡¡¡GANAS LA PARTIDA!!!\n\n🧊 REY AHOGADO: El rey rival NO ESTÁ EN JAQUE (nadie lo ataca en ese instante), pero no puede mover. ¡¡¡SON TABLAS (EMPATE)!!!\n\nEn esta posición, si juegas descuidadamente la Dama a e8 o d6 sin amenazarlo, ¡lo ahogarías y empatarías! Pero si llevas la Dama a g7 apoyada por tu Rey en f6, ¡le das JAQUE directo sin escapatoria!\n\nHaz esto: ¡mueve la Dama de d7 a g7 y remata con JAQUE MATE!',
            boardSetup: {
              pieces: { f6: 'K', d7: 'Q', h8: 'k' },
              turn: 'w'
            },
            instruction: 'Haz esto: Mueve la Dama de d7 a g7 para dar JAQUE MATE (¡no lo ahogues!)',
            expectedMove: { from: 'd7', to: 'g7' },
            successSpeech: '¡¡¡VICTORIA ROTUNDA POR JAQUE MATE!!! 🎆🏆 ¡Enorme! En g7 la dama SÍ ataca al rey directamente (jaque) y el rey en f6 la protege. Por eso es JAQUE MATE y victoria tuya, no ahogado. ¡Ya dominas la diferencia más importante del ajedrez!'
          }
        ]
      }
    ];
  }

  // Renderiza la pantalla interactiva de la academia
  renderAcademyModal(onCloseCallback) {
    this.onClose = onCloseCallback;
    let modal = document.getElementById('stickman-academy-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'stickman-academy-modal';
      modal.className = 'academy-modal-overlay';
      document.body.appendChild(modal);
    }

    modal.innerHTML = `
      <div class="academy-card">
        <!-- Botón de X destacado desde el primer momento -->
        <button id="academy-btn-close-x" class="academy-close-x" title="Cerrar y jugar ya" aria-label="Cerrar">✕</button>

        <div class="academy-header">
          <div class="academy-badge">👑 ACADEMIA DEL REY STICKMAN</div>
          <h2 id="academy-title" class="academy-main-title">Aprende a mover con el Rey Stickman</h2>
          <div class="academy-progress-pills" id="academy-pills"></div>
        </div>

        <div class="academy-body">
          <!-- Columna Izquierda: Stickman y bocadillo -->
          <div class="academy-stickman-col">
            <div id="academy-stickman-avatar">
              ${KingStickman.getStickmanSvg('talking', 140)}
            </div>
            <div class="speech-bubble">
              <div class="speech-bubble-tail"></div>
              <div id="academy-speech-text" class="speech-text"></div>
            </div>
          </div>

          <!-- Columna Derecha: Tablero Interactivo de Práctica -->
          <div class="academy-board-col">
            <div class="academy-instruction-box">
              <span class="pulse-dot"></span>
              <strong id="academy-instruction-text">Haz esto: Mueve la pieza</strong>
            </div>

            <div id="academy-mini-board" class="mini-chessboard"></div>

            <div id="academy-feedback-alert" class="academy-feedback" style="display:none;"></div>
          </div>
        </div>

        <div class="academy-footer">
          <label class="academy-checkbox-label">
            <input type="checkbox" id="academy-dont-show-again" />
            <span>No volver a mostrar automáticamente al iniciar</span>
          </label>

          <div class="academy-nav-buttons">
            <button id="academy-btn-skip" class="btn btn-warning" type="button" title="Saltar lecciones e ir directo a jugar">✕ Ya sé jugar (Saltar)</button>
            <button id="academy-btn-prev" class="btn btn-secondary">← Anterior</button>
            <button id="academy-btn-repeat" class="btn btn-secondary">🔄 Repetir paso</button>
            <button id="academy-btn-next" class="btn btn-primary">Siguiente lección →</button>
            <button id="academy-btn-play" class="btn btn-success" style="display:none;">⚔️ ¡Ir a Jugar!</button>
          </div>
        </div>
      </div>
    `;

    modal.classList.add('active');

    // Eventos
    document.getElementById('academy-btn-close-x').onclick = () => this.closeAcademy();
    document.getElementById('academy-btn-skip').onclick = () => this.closeAcademy();
    document.getElementById('academy-btn-prev').onclick = () => this.prevLesson();
    document.getElementById('academy-btn-next').onclick = () => this.nextLesson();
    document.getElementById('academy-btn-repeat').onclick = () => this.loadCurrentStep();
    document.getElementById('academy-btn-play').onclick = () => this.closeAcademy();

    document.getElementById('academy-dont-show-again').onchange = (e) => {
      localStorage.setItem('leoland_chess_hide_tutorial', e.target.checked ? 'true' : 'false');
    };

    // Comprobar estado guardado del checkbox
    if (localStorage.getItem('leoland_chess_hide_tutorial') === 'true') {
      document.getElementById('academy-dont-show-again').checked = true;
    }

    this.renderPills();
    this.loadCurrentStep();
  }

  renderPills() {
    const pillsContainer = document.getElementById('academy-pills');
    if (!pillsContainer) return;
    pillsContainer.innerHTML = '';

    this.lessons.forEach((lesson, idx) => {
      const pill = document.createElement('button');
      pill.className = `academy-pill ${idx === this.currentLessonIdx ? 'active' : ''}`;
      pill.textContent = `${idx + 1}. ${lesson.pieceName}`;
      pill.onclick = () => {
        this.currentLessonIdx = idx;
        try {
          localStorage.setItem('leoland_chess_academy_lesson_idx', idx);
        } catch (e) {}
        this.activeSubstep = 0;
        this.renderPills();
        this.loadCurrentStep();
      };
      pillsContainer.appendChild(pill);
    });
  }

  loadCurrentStep() {
    const lesson = this.lessons[this.currentLessonIdx];
    const step = lesson.steps[this.activeSubstep] || lesson.steps[0];

    document.getElementById('academy-title').textContent = lesson.title;
    this.typeSpeech(step.speech);
    document.getElementById('academy-instruction-text').textContent = step.instruction;

    // Ocultar feedback previo
    const fb = document.getElementById('academy-feedback-alert');
    fb.style.display = 'none';

    // Stickman mood hablando
    document.getElementById('academy-stickman-avatar').innerHTML = KingStickman.getStickmanSvg('talking', 140);

    // Configurar mini-tablero
    this.setupLessonBoard(step);

    // Ajustar botones de nav
    document.getElementById('academy-btn-prev').disabled = (this.currentLessonIdx === 0 && this.activeSubstep === 0);

    const isLast = (this.currentLessonIdx === this.lessons.length - 1 && this.activeSubstep === lesson.steps.length - 1);
    document.getElementById('academy-btn-next').style.display = isLast ? 'none' : 'inline-block';
    document.getElementById('academy-btn-play').style.display = isLast ? 'inline-block' : 'none';
  }

  typeSpeech(text) {
    const el = document.getElementById('academy-speech-text');
    if (!el) return;
    el.textContent = '';
    let i = 0;
    if (this.speechInterval) clearInterval(this.speechInterval);

    this.speechInterval = setInterval(() => {
      if (i < text.length) {
        el.textContent += text.charAt(i);
        if (i % 3 === 0 && !this.isMuted) {
          this.playAudio('playStickmanBlip');
        }
        i++;
      } else {
        clearInterval(this.speechInterval);
      }
    }, 20);
  }

  setupLessonBoard(step) {
    const boardContainer = document.getElementById('academy-mini-board');
    if (!boardContainer) return;
    boardContainer.innerHTML = '';

    // Crear ChessEngine para la lección
    this.miniEngine = new ChessEngine('normal');
    this.miniEngine.clearBoard();

    // Colocar piezas
    const pieces = step.boardSetup.pieces;
    for (const sq in pieces) {
      const idx = ChessEngine.squareToIndex(sq);
      this.miniEngine.board[idx] = pieces[sq];
    }
    this.miniEngine.turn = step.boardSetup.turn || 'w';

    if (step.boardSetup.castling) {
      this.miniEngine.castling = { ...step.boardSetup.castling };
    }
    if (step.boardSetup.enPassant) {
      this.miniEngine.enPassant = ChessEngine.squareToIndex(step.boardSetup.enPassant);
    }

    this.selectedSq = null;
    this.renderMiniSquares(step);
  }

  renderMiniSquares(step) {
    const boardContainer = document.getElementById('academy-mini-board');
    boardContainer.innerHTML = '';

    const expFrom = ChessEngine.squareToIndex(step.expectedMove.from);
    const expTo = ChessEngine.squareToIndex(step.expectedMove.to);

    for (let r = 0; r < 8; r++) {
      for (let f = 0; f < 8; f++) {
        const idx = r * 8 + f;
        const sqName = ChessEngine.indexToSquare(idx);
        const isDark = (r + f) % 2 === 1;

        const sqDiv = document.createElement('div');
        sqDiv.className = `mini-sq ${isDark ? 'dark' : 'light'}`;
        sqDiv.dataset.idx = idx;

        // Marcador guía de origen y destino esperado
        if (idx === expFrom) {
          sqDiv.classList.add('highlight-from');
        }
        if (idx === expTo) {
          sqDiv.classList.add('highlight-target');
        }

        // Pieza
        const piece = this.miniEngine.board[idx];
        if (piece) {
          const pieceEl = document.createElement('span');
          pieceEl.className = `chess-piece ${piece === piece.toUpperCase() ? 'white-piece' : 'black-piece'}`;
          pieceEl.innerHTML = (typeof ChessPieces !== 'undefined' ? ChessPieces.getSvg(piece) : this.getPieceGlyph(piece));
          sqDiv.appendChild(pieceEl);
        }

        // Clic y Toque para mover en pantalla táctil
        sqDiv.onclick = () => this.handleMiniSquareClick(idx, step);
        sqDiv.addEventListener('touchstart', (e) => {
          e.preventDefault();
          this.handleMiniSquareClick(idx, step);
        }, { passive: false });

        boardContainer.appendChild(sqDiv);
      }
    }
  }

  getPieceGlyph(piece) {
    const glyphs = {
      P: '♙', R: '♖', N: '♘', B: '♗', Q: '♕', K: '♔',
      p: '♟', r: '♜', n: '♞', b: '♝', q: '♛', k: '♚'
    };
    return glyphs[piece] || '';
  }

  handleMiniSquareClick(idx, step) {
    const piece = this.miniEngine.board[idx];
    const isTurnColor = piece && ChessEngine.getPieceColor(piece) === this.miniEngine.turn;

    if (this.selectedSq === null) {
      if (isTurnColor) {
        this.selectedSq = idx;
        this.highlightSelectedInMini(idx, step);
      }
    } else {
      const fromSq = this.selectedSq;
      const toSq = idx;
      this.selectedSq = null;

      const fromName = ChessEngine.indexToSquare(fromSq);
      const toName = ChessEngine.indexToSquare(toSq);

      // Comprobar si coincide con la jugada esperada
      if (fromName === step.expectedMove.from && toName === step.expectedMove.to) {
        // Ejecutar movimiento
        const move = {
          from: fromSq,
          to: toSq,
          promotion: (toSq <= 7 || toSq >= 56) ? 'Q' : null,
          isCastling: (step.expectedMove.from === 'e1' && step.expectedMove.to === 'g1'),
          side: 'k',
          isEnPassant: (step.boardSetup.enPassant && toName === step.boardSetup.enPassant)
        };

        const captured = this.miniEngine.board[toSq] || move.isEnPassant;
        this.miniEngine.makeMoveInternal(move);

        if (captured) this.playAudio('playCapture');
        else this.playAudio('playMove');

        this.renderMiniSquares(step);
        this.onStepSuccess(step);
      } else {
        // Movimiento incorrecto
        this.playAudio('playClick');
        this.flashError();
        // Si clicó en otra de sus piezas, seleccionarla
        if (isTurnColor) {
          this.selectedSq = idx;
          this.highlightSelectedInMini(idx, step);
        } else {
          this.renderMiniSquares(step);
        }
      }
    }
  }

  highlightSelectedInMini(idx, step) {
    const boardContainer = document.getElementById('academy-mini-board');
    const squares = boardContainer.children;
    for (const sq of squares) {
      sq.classList.remove('selected');
    }
    if (squares[idx]) {
      squares[idx].classList.add('selected');
    }
  }

  flashError() {
    const fb = document.getElementById('academy-feedback-alert');
    fb.className = 'academy-feedback error';
    fb.textContent = '❌ ¡Ups! Haz la jugada que te pide el Rey Stickman 👑';
    fb.style.display = 'block';
    document.getElementById('academy-stickman-avatar').innerHTML = KingStickman.getStickmanSvg('thinking', 140);
  }

  onStepSuccess(step) {
    this.playAudio('playVictory');
    document.getElementById('academy-stickman-avatar').innerHTML = KingStickman.getStickmanSvg('cheering', 140);

    const fb = document.getElementById('academy-feedback-alert');
    fb.className = 'academy-feedback success';
    fb.textContent = '⭐ ' + step.successSpeech;
    fb.style.display = 'block';

    this.typeSpeech(step.successSpeech);

    const lesson = this.lessons[this.currentLessonIdx];
    // Si hay más subpasos en esta lección
    if (this.activeSubstep < lesson.steps.length - 1) {
      setTimeout(() => {
        this.activeSubstep++;
        this.loadCurrentStep();
      }, 1600);
    } else {
      // Lección completada, pasar a la siguiente o terminar
      if (this.currentLessonIdx < this.lessons.length - 1) {
        setTimeout(() => {
          this.currentLessonIdx++;
          this.activeSubstep = 0;
          this.renderPills();
          this.loadCurrentStep();
        }, 2200);
      }
    }
  }

  prevLesson() {
    if (this.activeSubstep > 0) {
      this.activeSubstep--;
    } else if (this.currentLessonIdx > 0) {
      this.currentLessonIdx--;
      this.activeSubstep = 0;
    }
    this.renderPills();
    this.loadCurrentStep();
  }

  nextLesson() {
    const lesson = this.lessons[this.currentLessonIdx];
    if (this.activeSubstep < lesson.steps.length - 1) {
      this.activeSubstep++;
    } else if (this.currentLessonIdx < this.lessons.length - 1) {
      this.currentLessonIdx++;
      this.activeSubstep = 0;
    }
    this.renderPills();
    this.loadCurrentStep();
  }

  closeAcademy() {
    const modal = document.getElementById('stickman-academy-modal');
    if (modal) {
      modal.classList.remove('active');
    }
    if (this.speechInterval) clearInterval(this.speechInterval);
    if (this.onClose) this.onClose();
  }

  // Método público para volver a repetir la academia tantas veces como quiera
  openAcademy(onCloseCallback) {
    try {
      const saved = localStorage.getItem('leoland_chess_academy_lesson_idx');
      this.currentLessonIdx = saved !== null ? (parseInt(saved, 10) || 0) : 0;
      if (this.currentLessonIdx >= this.lessons.length) this.currentLessonIdx = 0;
    } catch (e) {
      this.currentLessonIdx = 0;
    }
    this.activeSubstep = 0;
    this.renderAcademyModal(onCloseCallback);
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = KingStickman;
}

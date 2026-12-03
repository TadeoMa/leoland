/**
 * Sistema de Problemas de Ajedrez de LeoLand (Puzzles)
 * Incluye:
 * 1. Problemas por Niveles (Nivel 1 a Nivel 5: Mates en 1 y Mates en 2 tácticos)
 * 2. Reto Diario (Jaque Mate del Día según el calendario con racha de victorias)
 * Cada problema está 100% verificado y garantizado por el motor ChessEngine.
 */

class ChessPuzzles {
  static STORAGE_SOLVED = 'leoland_chess_solved_puzzles';
  static STORAGE_DAILY = 'leoland_chess_daily_streak';

  // Catálogo completo de problemas verificados por niveles
  static getAllLevels() {
    return [
      {
        level: 1,
        name: 'Nivel 1: Mate en 1 (Iniciación)',
        icon: '🐣',
        desc: 'Detecta mates inmediatos de dama, torre y caballo en una sola jugada.',
        puzzles: [
          {
            id: '1-1',
            title: 'El Beso de la Dama',
            fen: 'r1bqkb1r/pppp1ppp/2n5/4p2Q/2B1n3/8/PPPP1PPP/RNB1K1NR w KQkq - 0 4',
            turn: 'w',
            moves: [{ from: 'h5', to: 'f7' }],
            speech: '¡Fíjate en el punto débil f7! Haz esto: ¡mueve la Dama a f7 protegida por el alfil!',
            hint: 'La Dama en h5 puede dar mate en f7 con apoyo del alfil en c4.'
          },
          {
            id: '1-2',
            title: 'El Pasillo de la Muerte',
            fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1',
            turn: 'w',
            moves: [{ from: 'd1', to: 'd8' }],
            speech: '¡El rey negro está atrapado por sus propios peones! Haz esto: ¡sube la Torre a d8!',
            hint: 'Avanza la torre por la columna d hasta la octava fila.'
          },
          {
            id: '1-3',
            title: 'El Salto de la Coz',
            fen: '6rk/6pp/8/6N1/8/8/8/7K w - - 0 1',
            turn: 'w',
            moves: [{ from: 'g5', to: 'f7' }],
            speech: '¡El rey rival no tiene casillas libres! Haz esto: ¡salta con el caballo a f7!',
            hint: 'Mueve el caballo blanco a f7; el rey está sofocado.'
          },
          {
            id: '1-4',
            title: 'El Mate Árabe',
            fen: '7k/3R4/5N2/8/8/8/8/7K w - - 0 1',
            turn: 'w',
            moves: [{ from: 'd7', to: 'h7' }],
            speech: '¡Torre y Caballo trabajando juntos! Haz esto: ¡mueve la Torre a h7!',
            hint: 'La torre en h7 da jaque y el caballo defiende la torre y la casilla g8.'
          },
          {
            id: '1-5',
            title: 'El Jaque de la Reina',
            fen: 'k7/8/1K6/8/8/8/8/2Q5 w - - 0 1',
            turn: 'w',
            moves: [{ from: 'c1', to: 'c8' }],
            speech: '¡El Rey blanco domina y la Reina da la estocada final! Haz esto: ¡Dama a c8!',
            hint: 'Lleva la Dama blanca a c8 al fondo del tablero.'
          }
        ]
      },
      {
        level: 2,
        name: 'Nivel 2: Mate en 1 (Tácticas y Trucos)',
        icon: '🌱',
        desc: 'Aprovecha clavadas, descubiertas y piezas atrapadas para rematar.',
        puzzles: [
          {
            id: '2-1',
            title: 'La Clavada Mortal',
            fen: 'r2qkb1r/pp1npppp/2p2n2/8/3PN1b1/8/PPP1QPPP/R1B1KBNR w KQkq - 1 6',
            turn: 'w',
            moves: [{ from: 'e4', to: 'd6' }],
            speech: '¡Mira la clavada absoluta! Haz esto: ¡salta con el caballo a d6! ¡El peón e7 no puede capturarte!',
            hint: 'El caballo en d6 da jaque mate porque el peón e7 está clavado frente a su rey por la dama.'
          },
          {
            id: '2-2',
            title: 'El Rayo de Damiano',
            fen: '7k/6pp/5p2/8/8/8/7Q/6K1 w - - 0 1',
            turn: 'w',
            moves: [{ from: 'h2', to: 'b8' }],
            speech: '¡La diagonal larga hacia la octava fila! Haz esto: ¡desliza la Dama a b8!',
            hint: 'Mueve la Dama de h2 cruzando todo el tablero hasta b8.'
          },
          {
            id: '2-3',
            title: 'El Zarpazo de la Torre',
            fen: '4k3/R7/4K3/8/8/8/8/8 w - - 0 1',
            turn: 'w',
            moves: [{ from: 'a7', to: 'a8' }],
            speech: '¡Oposición de reyes! Haz esto: ¡lanza la Torre a a8 y atrapa al rey en la última fila!',
            hint: 'El rey blanco en e6 impide cualquier escape.'
          },
          {
            id: '2-4',
            title: 'El Mate del Loco',
            fen: 'rnbqkbnr/ppppp2p/5p2/6p1/4P3/3P4/PPP2PPP/RNBQKBNR w KQkq - 0 3',
            turn: 'w',
            moves: [{ from: 'd1', to: 'h5' }],
            speech: '¡El rival descuidó la diagonal e8-h5! Haz esto: ¡mueve la Dama a h5 y gana al instante!',
            hint: 'Lanza la Dama a h5 aprovechando el debilitamiento de los peones rivales.'
          },
          {
            id: '2-5',
            title: 'El Gancho de Caballo y Torre',
            fen: '7k/3R3p/5N2/8/8/8/8/6K1 w - - 0 1',
            turn: 'w',
            moves: [{ from: 'd7', to: 'h7' }],
            speech: '¡El caballo en f6 custodia la esquina! Haz esto: ¡Torre a h7 jaque mate!',
            hint: 'Desliza la torre hasta h7 delante del rey arrinconado.'
          }
        ]
      },
      {
        level: 3,
        name: 'Nivel 3: Mate en 2 (Ataques Clásicos)',
        icon: '⭐',
        desc: 'Calcula dos jugadas por adelantado: da un jaque forzado y remata a la siguiente.',
        puzzles: [
          {
            id: '3-1',
            title: 'El Mate de Anastasia en 2',
            fen: '7k/4N1pp/8/7Q/8/8/5K2/4R3 w - - 0 1',
            turn: 'w',
            moves: [
              { from: 'h5', to: 'h7' },
              { from: 'e1', to: 'h1' }
            ],
            botReplies: [
              { from: 'h8', to: 'h7' }
            ],
            speech: '¡Un sacrificio magistral! Haz esto: 1. Sacrifica la Dama en h7 jaque, el rey comerá, ¡y rematas con la Torre en h1!',
            hint: '1. Dxh7+ Rxh7 2. Th1#'
          },
          {
            id: '3-2',
            title: 'El Sacrificio en d8',
            fen: 'r5k1/3Q1ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1',
            turn: 'w',
            moves: [
              { from: 'd7', to: 'd8' },
              { from: 'd1', to: 'd8' }
            ],
            botReplies: [
              { from: 'a8', to: 'd8' }
            ],
            speech: '¡Entrega la reina para abrir la fortaleza! Haz esto: 1. Dama a d8 jaque, el rival la come, ¡y tu Torre remata en d8!',
            hint: '1. Dd8+ Txd8 2. Txd8#'
          },
          {
            id: '3-3',
            title: 'El Sacrificio en e8',
            fen: 'r5k1/5ppp/8/8/4Q3/8/5PPP/4R1K1 w - - 0 1',
            turn: 'w',
            moves: [
              { from: 'e4', to: 'e8' },
              { from: 'e1', to: 'e8' }
            ],
            botReplies: [
              { from: 'a8', to: 'e8' }
            ],
            speech: '¡Atracción mortal a la primera fila! Haz esto: 1. Dama a e8 jaque forzado, y 2. Torre a e8 mate.',
            hint: '1. De8+ Txe8 2. Txe8#'
          },
          {
            id: '3-4',
            title: 'El Asedio en la Columna b',
            fen: 'r5k1/5ppp/8/8/8/1Q6/5PPP/1R4K1 w - - 0 1',
            turn: 'w',
            moves: [
              { from: 'b3', to: 'b8' },
              { from: 'b1', to: 'b8' }
            ],
            botReplies: [
              { from: 'a8', to: 'b8' }
            ],
            speech: '¡La batería de Dama y Torre en la columna b! Haz esto: 1. Dama a b8 jaque, y cuando coman, ¡tu Torre entra con mate!',
            hint: '1. Db8+ Txb8 2. Txb8#'
          },
          {
            id: '3-5',
            title: 'La Escalera de Torres en b',
            fen: 'r5k1/1R3ppp/8/8/8/8/5PPP/1R4K1 w - - 0 1',
            turn: 'w',
            moves: [
              { from: 'b7', to: 'b8' },
              { from: 'b1', to: 'b8' }
            ],
            botReplies: [
              { from: 'a8', to: 'b8' }
            ],
            speech: '¡Dos torres unidas son imparables! Haz esto: 1. Torre b7 a b8 jaque, y cuando la coman, ¡la otra torre remata!',
            hint: '1. T7b8+ Txb8 2. Txb8#'
          }
        ]
      },
      {
        level: 4,
        name: 'Nivel 4: Mates Legendarios en 2',
        icon: '⚔️',
        desc: 'Sacrificios de dama históricos y combinaciones de grandes maestros.',
        puzzles: [
          {
            id: '4-1',
            title: 'La Coz de Philidor',
            fen: '5r1k/6pp/7N/8/8/1Q6/8/7K w - - 0 1',
            turn: 'w',
            moves: [
              { from: 'b3', to: 'g8' },
              { from: 'h6', to: 'f7' }
            ],
            botReplies: [
              { from: 'f8', to: 'g8' }
            ],
            speech: '¡El legendario sacrificio de Philidor! Haz esto: 1. Dama a g8 jaque (protegida por el caballo), ¡y cuando la torre coma, salta a f7 con mate asfixiante!',
            hint: '1. Dg8+ Txg8 2. Cf7#'
          },
          {
            id: '4-2',
            title: 'El Rayo en la Columna c',
            fen: 'r5k1/5ppp/8/8/2Q5/8/5PPP/2R3K1 w - - 0 1',
            turn: 'w',
            moves: [
              { from: 'c4', to: 'c8' },
              { from: 'c1', to: 'c8' }
            ],
            botReplies: [
              { from: 'a8', to: 'c8' }
            ],
            speech: '¡Rompe la barrera del rey! Haz esto: 1. Dama a c8 jaque, y tras la captura, ¡tu Torre de c1 da el golpe de gracia!',
            hint: '1. Dc8+ Txc8 2. Txc8#'
          },
          {
            id: '4-3',
            title: 'La Doble Torre en d',
            fen: 'r5k1/3R1ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1',
            turn: 'w',
            moves: [
              { from: 'd7', to: 'd8' },
              { from: 'd1', to: 'd8' }
            ],
            botReplies: [
              { from: 'a8', to: 'd8' }
            ],
            speech: '¡Ataque coordinado en columna abierta! Haz esto: 1. Torre d7 a d8 jaque, y 2. Torre d1 a d8 mate.',
            hint: '1. T7d8+ Txd8 2. Txd8#'
          },
          {
            id: '4-4',
            title: 'La Doble Torre en e',
            fen: 'r5k1/4Rppp/8/8/8/8/5PPP/4R1K1 w - - 0 1',
            turn: 'w',
            moves: [
              { from: 'e7', to: 'e8' },
              { from: 'e1', to: 'e8' }
            ],
            botReplies: [
              { from: 'a8', to: 'e8' }
            ],
            speech: '¡Penetración por el centro! Haz esto: 1. Torre e7 a e8 jaque, y tras la captura, ¡la torre de e1 remata!',
            hint: '1. T7e8+ Txe8 2. Txe8#'
          },
          {
            id: '4-5',
            title: 'La Doble Torre en c',
            fen: 'r5k1/2R2ppp/8/8/8/8/5PPP/2R3K1 w - - 0 1',
            turn: 'w',
            moves: [
              { from: 'c7', to: 'c8' },
              { from: 'c1', to: 'c8' }
            ],
            botReplies: [
              { from: 'a8', to: 'c8' }
            ],
            speech: '¡Dos torres duplicadas en la columna c! Haz esto: 1. Torre c7 a c8 jaque, y remata con la torre de c1.',
            hint: '1. T7c8+ Txc8 2. Txc8#'
          }
        ]
      },
      {
        level: 5,
        name: 'Nivel 5: Desafío de Grandes Maestros',
        icon: '👑',
        desc: 'Combinaciones profundas dignas del nivel profesional imposible total.',
        puzzles: [
          {
            id: '5-1',
            title: 'La Inmortal de Anastasia',
            fen: '7k/4N1pp/8/7Q/8/8/5K2/4R3 w - - 0 1',
            turn: 'w',
            moves: [
              { from: 'h5', to: 'h7' },
              { from: 'e1', to: 'h1' }
            ],
            botReplies: [
              { from: 'h8', to: 'h7' }
            ],
            speech: '¡La genialidad de los grandes maestros! Haz esto: 1. Dxh7+ sacrificando la reina, y 2. Th1# con mate de libro.',
            hint: '1. Dxh7+ Rxh7 2. Th1#'
          },
          {
            id: '5-2',
            title: 'El Sacrificio de Philidor',
            fen: '5r1k/6pp/7N/8/8/1Q6/8/7K w - - 0 1',
            turn: 'w',
            moves: [
              { from: 'b3', to: 'g8' },
              { from: 'h6', to: 'f7' }
            ],
            botReplies: [
              { from: 'f8', to: 'g8' }
            ],
            speech: '¡La maniobra más hermosa del ajedrez! Haz esto: 1. Dama a g8 forzando Txg8, ¡y 2. Cf7#!',
            hint: '1. Dg8+ Txg8 2. Cf7#'
          },
          {
            id: '5-3',
            title: 'La Invasión en d8',
            fen: 'r5k1/3Q1ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1',
            turn: 'w',
            moves: [
              { from: 'd7', to: 'd8' },
              { from: 'd1', to: 'd8' }
            ],
            botReplies: [
              { from: 'a8', to: 'd8' }
            ],
            speech: '¡Golpea el corazón de la defensa! Haz esto: 1. Dd8+ Txd8 2. Txd8# Jaque Mate.',
            hint: 'Sacrifica en d8 y la torre finaliza la partida.'
          },
          {
            id: '5-4',
            title: 'El Rompehielos en e8',
            fen: 'r5k1/5ppp/8/8/4Q3/8/5PPP/4R1K1 w - - 0 1',
            turn: 'w',
            moves: [
              { from: 'e4', to: 'e8' },
              { from: 'e1', to: 'e8' }
            ],
            botReplies: [
              { from: 'a8', to: 'e8' }
            ],
            speech: '¡Despeja el tablero con precisión quirúrgica! Haz esto: 1. De8+ Txe8 2. Txe8#.',
            hint: 'Atracción a la octava fila.'
          },
          {
            id: '5-5',
            title: 'El Mate del Gran Maestro',
            fen: '2r1k3/8/4K3/8/8/8/8/2R5 w - - 0 1',
            turn: 'w',
            moves: [{ from: 'c1', to: 'c8' }],
            speech: '¡Caza al rey en el centro! Haz esto: ¡Torre c1 a c8!',
            hint: 'La torre en c8 da mate gracias a la oposición del Rey blanco en e6.'
          }
        ]
      },
      ...(window.LeoAdvent && window.LeoAdvent.hasReward('chess_xmas_puzzles') ? [{
        level: 6,
        name: '🎄 Especial Navidad: El Regalo del Rey',
        icon: '🎁',
        desc: 'Retos exclusivos del Calendario de Adviento (disponibles hasta el 1 de febrero).',
        puzzles: [
          {
            id: 'xmas-1',
            title: 'La Estrella Polar',
            fen: '6k1/5ppp/8/8/8/8/5PPP/4Q1K1 w - - 0 1',
            turn: 'w',
            moves: [{ from: 'e1', to: 'e8' }],
            speech: '🎄 ¡Feliz Navidad! Lleva tu Dama hasta la octava fila para brillar como la Estrella Polar: ¡De8#!',
            hint: 'Mueve la Dama de e1 a e8 para dar mate del pasillo.'
          },
          {
            id: 'xmas-2',
            title: 'El Trineo Real',
            fen: '7k/5Qpp/8/6N1/8/8/6PP/6K1 w - - 0 1',
            turn: 'w',
            moves: [{ from: 'f7', to: 'f8' }],
            speech: '🦌 ¡Tu caballo reno vigila f7! Desliza la Dama a f8 para un jaque mate navideño.',
            hint: 'Mueve la Dama de f7 a f8 apoyada por el caballo.'
          },
          {
            id: 'xmas-3',
            title: 'Dos Bastones de Caramelo',
            fen: '4k3/R7/8/8/8/8/6PP/1R4K1 w - - 0 1',
            turn: 'w',
            moves: [{ from: 'b1', to: 'b8' }],
            speech: '🍬 ¡Tus dos torres trabajan en equipo! Sube la torre de b1 a b8 para cerrar el regalo.',
            hint: 'Mate de la escalera con Tb8#.'
          },
          {
            id: 'xmas-4',
            title: 'Campanada de Nochebuena (Mate en 2)',
            fen: 'r5k1/5ppp/8/8/4Q3/8/5PPP/4R1K1 w - - 0 1',
            turn: 'w',
            moves: [
              { from: 'e4', to: 'e8' },
              { from: 'e1', to: 'e8' }
            ],
            botReplies: [
              { from: 'a8', to: 'e8' }
            ],
            speech: '🔔 ¡Gran final navideño! Entrega tu Dama en e8 y remata con la Torre en e8.',
            hint: '1. De8+ Txe8 2. Txe8#.'
          }
        ]
      }] : [])
    ];
  }

  // Generador de Retos Diarios (cambia automáticamente cada día, 100% verificado)
  static getDailyPuzzlesList() {
    return [
      {
        id: 'daily-1',
        title: 'Reto Diario: El Rayo de la Dama',
        fen: 'r1bqkb1r/pppp1ppp/2n5/4p2Q/2B1n3/8/PPPP1PPP/RNB1K1NR w KQkq - 0 4',
        turn: 'w',
        moves: [{ from: 'h5', to: 'f7' }],
        speech: '¡Buenos días, estratega! 📅 El reto de hoy es un clásico inmortal. ¡Haz esto: Dama a f7 y llévate la victoria!',
        hint: 'Apunta al punto f7 con el apoyo del alfil en c4.'
      },
      {
        id: 'daily-2',
        title: 'Reto Diario: El Pasillo Abierto',
        fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1',
        turn: 'w',
        moves: [{ from: 'd1', to: 'd8' }],
        speech: '¡El reto de hoy castiga la falta de aire del rey! 📅 Haz esto: ¡Torre a d8 al fondo del pasillo!',
        hint: 'La octava fila está completamente indefensa.'
      },
      {
        id: 'daily-3',
        title: 'Reto Diario: La Coz del Corcel',
        fen: '6rk/6pp/8/6N1/8/8/8/7K w - - 0 1',
        turn: 'w',
        moves: [{ from: 'g5', to: 'f7' }],
        speech: '¡Un salto legendario para el día de hoy! 📅 Haz esto: ¡Caballo a f7 y asfixia al rey rival!',
        hint: 'El caballo salta por encima del peón g7.'
      },
      {
        id: 'daily-4',
        title: 'Reto Diario: El Mate Árabe',
        fen: '7k/3R4/5N2/8/8/8/8/7K w - - 0 1',
        turn: 'w',
        moves: [{ from: 'd7', to: 'h7' }],
        speech: '¡La fuerza milenaria de Oriente en el tablero! 📅 Haz esto: ¡Torre a h7 protegida por el caballo!',
        hint: 'La torre en h7 corta todas las salidas.'
      },
      {
        id: 'daily-5',
        title: 'Reto Diario: Anastasia en 2',
        fen: '7k/4N1pp/8/7Q/8/8/5K2/4R3 w - - 0 1',
        turn: 'w',
        moves: [
          { from: 'h5', to: 'h7' },
          { from: 'e1', to: 'h1' }
        ],
        botReplies: [
          { from: 'h8', to: 'h7' }
        ],
        speech: '¡Hoy toca pensar en grande! 📅 Haz esto: 1. Sacrifica la Dama en h7 jaque, ¡y remata con la Torre en h1!',
        hint: '1. Dxh7+ Rxh7 2. Th1#'
      },
      {
        id: 'daily-6',
        title: 'Reto Diario: El Desvío en d8',
        fen: 'r5k1/3Q1ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1',
        turn: 'w',
        moves: [
          { from: 'd7', to: 'd8' },
          { from: 'd1', to: 'd8' }
        ],
        botReplies: [
          { from: 'a8', to: 'd8' }
        ],
        speech: '¡El reto de hoy es para valientes! 📅 Haz esto: ¡entrega la Dama en d8 jaque y da mate con la Torre en d8!',
        hint: '1. Dd8+ Txd8 2. Txd8#'
      },
      {
        id: 'daily-7',
        title: 'Reto Diario: La Clavada del Caballo',
        fen: 'r2qkb1r/pp1npppp/2p2n2/8/3PN1b1/8/PPP1QPPP/R1B1KBNR w KQkq - 1 6',
        turn: 'w',
        moves: [{ from: 'e4', to: 'd6' }],
        speech: '¡Sorprende al rival antes de que se dé cuenta! 📅 Haz esto: ¡salta con el caballo a d6 aprovechando la clavada del peón e7!',
        hint: 'El peón e7 no puede comer al caballo porque dejaría a su rey en jaque con la dama.'
      }
    ];
  }

  // Generador determinista de partida con piezas revueltas para el reto diario
  static getDailyScrambledGameForToday(seedOverride) {
    const now = new Date();
    const dateKey = seedOverride || now.toISOString().slice(0, 10);

    // Semilla determinista a partir de la fecha
    let seed = 0;
    for (let i = 0; i < dateKey.length; i++) {
      seed = ((seed << 5) - seed) + dateKey.charCodeAt(i);
      seed |= 0;
    }
    const pseudoRandom = () => {
      seed = (seed * 9301 + 49297) % 233280;
      return seed / 233280;
    };

    const shuffle = (arr) => {
      const copy = [...arr];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(pseudoRandom() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    };

    const whiteOfficers = shuffle(['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R']);
    const blackOfficers = shuffle(['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r']);

    // FEN con oficiales revueltos en filas 1 y 8, y peones en filas 2 y 7
    const fen = `${blackOfficers.join('')}/pppppppp/8/8/8/8/PPPPPPPP/${whiteOfficers.join('')} w - - 0 1`;

    return {
      id: 'daily-' + dateKey,
      dateKey: now.toISOString().slice(0, 10),
      title: 'Reto Diario: Partida con Piezas Revueltas 🎲',
      fen: fen,
      turn: 'w',
      speech: '¡Reto Diario de hoy! 📅 Las piezas están revueltas en el tablero. ¡Juega libremente contra la máquina hasta hacer Jaque Mate!',
      whiteOfficers: whiteOfficers,
      blackOfficers: blackOfficers,
      isDailyScramble: true
    };
  }

  // Obtiene el reto diario de piezas revueltas para la fecha actual
  static getDailyPuzzleForToday() {
    return this.getDailyScrambledGameForToday();
  }

  // Gestión de racha diaria por perfil
  static getDailyStreak() {
    if (typeof window !== 'undefined' && window.profileSystem) {
      const p = window.profileSystem.getActiveProfile();
      if (p && p.dailyStreak) return p.dailyStreak;
    }
    try {
      const data = localStorage.getItem(this.STORAGE_DAILY);
      if (data) return JSON.parse(data);
    } catch (e) {}
    return { lastDate: '', streak: 0 };
  }

  static recordDailySolved(dateKey) {
    const record = this.getDailyStreak();
    const today = dateKey || new Date().toISOString().slice(0, 10);

    if (record.lastDate === today) {
      return record; // Ya resuelto hoy
    }

    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    if (record.lastDate === yesterday) {
      record.streak++;
    } else {
      record.streak = 1;
    }
    record.lastDate = today;

    if (typeof window !== 'undefined' && window.profileSystem) {
      window.profileSystem.updateActiveProfile({ dailyStreak: record });
    }

    try {
      localStorage.setItem(this.STORAGE_DAILY, JSON.stringify(record));
    } catch (e) {}

    return record;
  }

  // Gestión de puzles por nivel resueltos por perfil
  static getSolvedPuzzles() {
    if (typeof window !== 'undefined' && window.profileSystem) {
      const p = window.profileSystem.getActiveProfile();
      if (p && p.solvedPuzzles) return p.solvedPuzzles;
    }
    try {
      const data = localStorage.getItem(this.STORAGE_SOLVED);
      if (data) return JSON.parse(data);
    } catch (e) {}
    return {};
  }

  static markPuzzleSolved(puzzleId) {
    const solved = this.getSolvedPuzzles();
    solved[puzzleId] = true;

    if (typeof window !== 'undefined' && window.profileSystem) {
      window.profileSystem.updateActiveProfile({ solvedPuzzles: solved });
    }

    try {
      localStorage.setItem(this.STORAGE_SOLVED, JSON.stringify(solved));
    } catch (e) {}
    return solved;
  }
}

if (typeof window !== 'undefined') {
  window.ChessPuzzles = ChessPuzzles;
}
if (typeof module !== 'undefined' && module.exports) {
  module.exports = ChessPuzzles;
}

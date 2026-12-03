// ============================================================================
// DEFINICIÓN DE NIVELES POR ZONAS CON PUERTAS DE TRANSICIÓN Y VALLAS FÍSICAS
// ============================================================================
// Regla obligatoria del motor:
// - Nunca pegar dos escenarios distintos lado a lado ni usar líneas divisorias.
// - Cada sub-pantalla es una entrada dentro de `zones[]` con su propio `bgKey` y `length`.
// - El paso entre pantallas se realiza SIEMPRE cruzando `exitPortal` (puerta, portón, arco, etc.)
//   flanqueado por objetos colisionables `barriers` (vallas, muros) que impiden rodear el paso.

const LEVELS = [
  // ==========================================================================
  // NIVEL 1: BARRIO NOCTURNO CARMESÍ (Solo Puños y Patadas -> Jefe Kiba-Oni)
  // ==========================================================================
  {
    id: 1,
    code: '1-1',
    name: 'Barrio Nocturno Carmesí',
    shortDesc: 'Domina los Puños y Patadas y derrota al General Kiba-Oni.',
    badge: '👊 PUÑOS Y PATADAS',
    zones: [
      {
        id: 'street',
        title: 'NIVEL 1-1 · BARRIO NOCTURNO CARMESÍ',
        bgKey: 'bgStreet',
        length: 2560,
        spawnX: 96,
        spawnY: 276,
        props: [
          { x: 340,  y: 238, type: 'crate',   drop: 'ramen' },
          { x: 650,  y: 318, type: 'chest',   opened: false, drop: 'potion' },
          { x: 980,  y: 232, type: 'crate',   drop: 'coins' },
          { x: 1250, y: 306, type: 'barrel',  drop: null },
          { x: 1580, y: 244, type: 'chest',   opened: false, drop: 'ramen' },
          { x: 1920, y: 316, type: 'hydrant', drop: null },
          { x: 2160, y: 242, type: 'barrel',  drop: null },
          { x: 2290, y: 312, type: 'chest',   opened: false, drop: 'potion' }
        ],
        barriers: [
          { x: 2404, y: 230, halfW: 34, halfY: 26, type: 'fence' },
          { x: 2498, y: 338, halfW: 36, halfY: 24, type: 'fence' },
          { x: 2524, y: 280, halfW: 18, halfY: 85, type: 'fence', invisible: true }
        ],
        exitPortal: {
          x: 2452,
          y: 290,
          halfW: 34,
          halfY: 32,
          passMinY: 252,
          passMaxY: 316,
          type: 'gate',
          targetZoneIdx: 1,
          labelClosed: '🔒 DERROTA A LA GUARDIA',
          labelOpen: '⛩️ ENTRA A LA PUERTA ➔'
        },
        initialEnemies: [
          { type: 'foot',    x: 420, y: 274, smoke: false },
          { type: 'footRed', x: 495, y: 310, smoke: false }
        ],
        waves: [
          {
            triggerX: 380,
            lockX: 320,
            rewardChest: true,
            title: 'OLEADA 1 · CENTINELAS DEL CLAN NOCTURNO',
            spawns: [
              { type: 'foot',     x: 780, y: 254, smoke: false },
              { type: 'foot',     x: 480, y: 298, smoke: true },
              { type: 'footRed',  x: 830, y: 316, smoke: false },
              { type: 'kunoichi', x: 290, y: 278, smoke: false }
            ]
          },
          {
            triggerX: 1100,
            lockX: 1000,
            rewardChest: true,
            title: 'OLEADA 2 · ASESINOS CARMESÍ',
            spawns: [
              { type: 'kunoichi', x: 1500, y: 248, smoke: false },
              { type: 'footRed',  x: 1560, y: 308, smoke: false },
              { type: 'foot',     x: 1160, y: 296, smoke: true },
              { type: 'brute',    x: 1590, y: 282, smoke: false }
            ]
          },
          {
            triggerX: 1860,
            lockX: 1780,
            rewardChest: true,
            title: 'OLEADA 3 · GUARDIANES DEL PORTÓN',
            spawns: [
              { type: 'brute',    x: 2310, y: 264, smoke: false },
              { type: 'kunoichi', x: 2340, y: 316, smoke: false },
              { type: 'footRed',  x: 1820, y: 286, smoke: false },
              { type: 'foot',     x: 2100, y: 298, smoke: true },
              { type: 'kunoichi', x: 1810, y: 244, smoke: false }
            ]
          }
        ]
      },
      {
        id: 'boss',
        title: '👹 SANTUARIO SUPERIOR · GENERAL KIBA-ONI',
        bgKey: 'bgBoss',
        length: 1280,
        spawnX: 128,
        spawnY: 280,
        props: [
          { x: 280,  y: 238, type: 'crate', drop: 'ramen' },
          { x: 1060, y: 242, type: 'chest', opened: false, drop: 'potion' }
        ],
        barriers: [
          { x: 38,   y: 234, halfW: 28, halfY: 26, type: 'fence' },
          { x: 54,   y: 332, halfW: 28, halfY: 26, type: 'fence' },
          { x: 1226, y: 234, halfW: 28, halfY: 26, type: 'fence' },
          { x: 1242, y: 332, halfW: 28, halfY: 26, type: 'fence' }
        ],
        exitPortal: null,
        initialEnemies: [],
        waves: [
          {
            triggerX: 110,
            lockX: 260,
            isBoss: true,
            rewardChest: false,
            title: '👹 JEFE NIVEL 1 · GENERAL KIBA-ONI',
            spawns: [
              { type: 'boss',     x: 760, y: 282, smoke: false },
              { type: 'kunoichi', x: 820, y: 242, smoke: false },
              { type: 'footRed',  x: 820, y: 322, smoke: false }
            ]
          }
        ]
      }
    ]
  },

  // ==========================================================================
  // NIVEL 2: SENDA DEL MONTE SAGRADO (¡Aquí consigues las Katanas!)
  // ==========================================================================
  {
    id: 2,
    code: '2-1',
    name: 'Senda de las Katanas Sagradas',
    shortDesc: 'Reclama las Katanas en el Altar del Bosque y reta al Maestro Raiden-Kuro.',
    badge: '🗡️ CONSIGUE LAS KATANAS',
    zones: [
      {
        id: 'bamboo_trail',
        title: 'NIVEL 2-1 · SENDA DEL BOSQUE SAGRADO',
        bgKey: 'bgBamboo',
        length: 2560,
        spawnX: 96,
        spawnY: 280,
        props: [
          { x: 320,  y: 238, type: 'crate',        drop: 'ramen' },
          // ALTAR SAGRADO DONDE SE CONSIGUEN LAS KATANAS EN EL NIVEL 2!
          { x: 880,  y: 266, type: 'katana_altar', claimed: false },
          { x: 1180, y: 316, type: 'chest',        opened: false, drop: 'potion' },
          { x: 1520, y: 236, type: 'barrel',       drop: null },
          { x: 1840, y: 312, type: 'chest',        opened: false, drop: 'ramen' },
          { x: 2140, y: 240, type: 'crate',        drop: 'coins' },
          { x: 2290, y: 308, type: 'chest',        opened: false, drop: 'potion' }
        ],
        // Vallas de piedra y madera cerrando el paso alrededor del portón final
        barriers: [
          { x: 2404, y: 230, halfW: 34, halfY: 26, type: 'fence' },
          { x: 2498, y: 338, halfW: 36, halfY: 24, type: 'fence' },
          { x: 2524, y: 280, halfW: 18, halfY: 85, type: 'fence', invisible: true }
        ],
        exitPortal: {
          x: 2452,
          y: 290,
          halfW: 34,
          halfY: 32,
          passMinY: 252,
          passMaxY: 316,
          type: 'gate',
          targetZoneIdx: 1,
          labelClosed: '🔒 LIMPIA EL SENDERO',
          labelOpen: '⛩️ ENTRA AL PABELLÓN ➔'
        },
        initialEnemies: [
          { type: 'footRed',  x: 410, y: 268, smoke: false },
          { type: 'kunoichi', x: 490, y: 312, smoke: false }
        ],
        waves: [
          {
            triggerX: 360,
            lockX: 290,
            rewardChest: true,
            title: 'OLEADA 1 · CUSTODIOS DEL ALTAR DE ACERO',
            spawns: [
              { type: 'footRed',  x: 740, y: 252, smoke: false },
              { type: 'kunoichi', x: 790, y: 312, smoke: false },
              { type: 'foot',     x: 460, y: 296, smoke: true },
              { type: 'brute',    x: 820, y: 280, smoke: false }
            ]
          },
          {
            triggerX: 1120,
            lockX: 1020,
            rewardChest: true,
            title: 'OLEADA 2 · PRUEBA DEL FILO RECIÉN FORJADO',
            spawns: [
              { type: 'kunoichi', x: 1520, y: 246, smoke: false },
              { type: 'kunoichi', x: 1560, y: 316, smoke: false },
              { type: 'footRed',  x: 1160, y: 284, smoke: true },
              { type: 'brute',    x: 1600, y: 280, smoke: false },
              { type: 'footRed',  x: 1040, y: 258, smoke: false }
            ]
          },
          {
            triggerX: 1860,
            lockX: 1780,
            rewardChest: true,
            title: 'OLEADA 3 · ÉLITE DEL PABELLÓN DE JADE',
            spawns: [
              { type: 'brute',    x: 2300, y: 258, smoke: false },
              { type: 'brute',    x: 2340, y: 318, smoke: false },
              { type: 'kunoichi', x: 1820, y: 286, smoke: true },
              { type: 'footRed',  x: 2120, y: 296, smoke: true },
              { type: 'kunoichi', x: 1800, y: 244, smoke: false }
            ]
          }
        ]
      },
      {
        id: 'jade_pavilion_boss',
        title: '⚔️ GRAN SALÓN DEL SHOGUN · SHOGUN RAIDEN-KURO',
        bgKey: 'bgForge',
        length: 1280,
        spawnX: 128,
        spawnY: 280,
        props: [
          { x: 270,  y: 238, type: 'chest', opened: false, drop: 'ramen' },
          { x: 1060, y: 242, type: 'chest', opened: false, drop: 'potion' }
        ],
        barriers: [
          { x: 38,   y: 234, halfW: 28, halfY: 26, type: 'fence' },
          { x: 54,   y: 332, halfW: 28, halfY: 26, type: 'fence' },
          { x: 1226, y: 234, halfW: 28, halfY: 26, type: 'fence' },
          { x: 1242, y: 332, halfW: 28, halfY: 26, type: 'fence' }
        ],
        exitPortal: null,
        initialEnemies: [],
        waves: [
          {
            triggerX: 110,
            lockX: 260,
            isBoss: true,
            rewardChest: false,
            title: '⚔️ JEFE NIVEL 2 · SHOGUN RAIDEN-KURO',
            spawns: [
              { type: 'kensei',   x: 780, y: 282, smoke: false },
              { type: 'kunoichi', x: 840, y: 240, smoke: false },
              { type: 'brute',    x: 850, y: 324, smoke: false }
            ]
          }
        ]
      }
    ]
  },
  ...(window.LeoAdvent && window.LeoAdvent.hasReward('ninja_xmas_dojo') ? [{
    id: 3,
    code: 'N-1',
    name: 'Dojo Nevado de Medianoche',
    shortDesc: '🎄 Especial Navidad: combate bajo la tormenta de nieve y gana cofres festivos.',
    badge: '🎄 ESPECIAL NAVIDAD',
    zones: [
      {
        id: 'xmas_snow_street',
        title: '🎄 NAVIDAD · DOJO NEVADO DE MEDIANOCHE',
        bgKey: 'bgStreet',
        xmasSnow: true,
        length: 1920,
        spawnX: 120,
        spawnY: 282,
        props: [
          { x: 340,  y: 244, type: 'chest', opened: false, drop: 'ramen' },
          { x: 960,  y: 320, type: 'chest', opened: false, drop: 'potion' },
          { x: 1580, y: 246, type: 'chest', opened: false, drop: 'ramen' }
        ],
        barriers: [
          { x: 38,   y: 234, halfW: 28, halfY: 26, type: 'fence' },
          { x: 54,   y: 332, halfW: 28, halfY: 26, type: 'fence' },
          { x: 1870, y: 234, halfW: 28, halfY: 26, type: 'fence' },
          { x: 1886, y: 332, halfW: 28, halfY: 26, type: 'fence' }
        ],
        exitPortal: null,
        initialEnemies: [
          { type: 'footRed',  x: 420, y: 268, smoke: false },
          { type: 'kunoichi', x: 500, y: 308, smoke: false }
        ],
        waves: [
          {
            triggerX: 340,
            lockX: 280,
            rewardChest: true,
            title: '❄️ OLEADA 1 · GUARDIA DE ESCARCHA',
            spawns: [
              { type: 'footRed',  x: 700, y: 256, smoke: false },
              { type: 'kunoichi', x: 760, y: 312, smoke: false },
              { type: 'brute',    x: 810, y: 284, smoke: true }
            ]
          },
          {
            triggerX: 1080,
            lockX: 980,
            isBoss: true,
            rewardChest: true,
            title: '🎄 JEFE INVERNAL · SEÑOR DE LA VENTISCA',
            spawns: [
              { type: 'kensei',   x: 1500, y: 282, smoke: false },
              { type: 'footRed',  x: 1560, y: 244, smoke: true },
              { type: 'kunoichi', x: 1560, y: 320, smoke: true }
            ]
          }
        ]
      }
    ]
  }] : [])
];

// ==========================================
// CONFIGURACIÓN GLOBAL - NINJA ENEMY (2.5D beat 'em up)
// ==========================================

const DEBUG = false;

// Canvas y contexto
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const TILE = 32;
const ROWS = 15; // filas de la rejilla vertical (referencia visual, 15*32 = 480 = alto del canvas)

// Banda transitable (perspectiva "calle" al estilo tortugas ninja): el jugador y los
// enemigos se mueven libremente en X (scroll) pero quedan acotados en Y a esta franja.
// Franja estrecha a propósito: como en el arcade de las tortugas ninja, mantiene a jugador
// y enemigos cerca unos de otros para que el combate cuerpo a cuerpo conecte con facilidad.
const BAND_TOP = 6.5 * TILE;
const BAND_BOTTOM = 11.5 * TILE;

const SPEED = 2.8;
const MAX_LIVES = 3;
const HIT_INVINCIBILITY = 90;

const KATANA_COOLDOWN = 22;
const KATANA_ACTIVE = 10;
const KATANA_REACH = TILE * 1.2;
const KATANA_THICKNESS = TILE * 1.1;

// Cuchillas ninja (T): como la katana pero más cortas y más dañinas, cuerpo a cuerpo puro.
const BLADE_COOLDOWN = 26;
const BLADE_ACTIVE = 7;
const BLADE_REACH = TILE * 0.8;
const BLADE_THICKNESS = TILE * 1.05;

// Puños cargados (W): se cargan manteniendo pulsado y golpean al soltar, lanzando al
// enemigo por los aires (efecto muy tortugas ninja). Cuanta más carga, más lejos vuela.
const MAX_CHARGE_FRAMES = 40;
const MIN_CHARGE_POWER = 0.5;
const PUNCH_COOLDOWN = 18;
const PUNCH_ACTIVE = 8;
const PUNCH_REACH = TILE * 1.0;
const PUNCH_THICKNESS = TILE * 1.1;
const LAUNCH_VZ = 7.5;    // velocidad vertical inicial al salir despedido (a máxima carga)
const GRAVITY_Z = 0.35;   // gravedad que lo devuelve al suelo
const LAUNCH_KNOCKBACK = 2.4;

const SHURIKEN_COOLDOWN = 30;
const SHURIKEN_SPEED = 6.5;
const SHURIKEN_LIFE = 90;

// Tiles del suelo (dentro de la banda transitable): 0=suelo 1=obstáculo(sólido) 2=caja(rompible) 3=moneda
const TOTAL_LEVELS = 10;

// Estado del juego
let gameState = 'menu'; // menu | game | pause | levelcomplete | gameover | victory | settings | instructions
let currentLevel = 0;
let score = 0;
let lives = MAX_LIVES;
let animFrame = 0;
let frameCount = 0;
let levelStartTime = 0;

// Nivel activo: corredor con scroll horizontal
let levelWidth = 0;   // en tiles
let levelMap = [];    // levelMap[y][x], solo relevante dentro de la banda transitable
let zones = [];        // tramos con oleadas de enemigos (no bloquean el paso: libertad total de movimiento)
let levelEndX = 0;     // px: final del nivel (torii de meta)
let camera = { x: 0 };

// Entidades
let player, enemies, shurikens, particles, boss, bossHazards;

// Ajustes persistentes
const settings = {
  sound: true,
  vibration: true,
  volume: 60,
  ninjaColor: 'blue', // gray | blue | pink | purple
};

// Paletas del ninja jugable, seleccionables desde el menú
const NINJA_COLOR_PRESETS = {
  gray:   { body: '#54545c', dark: '#303038', band: '#E8B23D' },
  blue:   { body: '#243447', dark: '#141E29', band: '#4FA8E8' },
  pink:   { body: '#8a3d63', dark: '#54223e', band: '#FF6FA5' },
  purple: { body: '#3d2c63', dark: '#241a3d', band: '#B266FF' },
};

// Paleta
const COLORS = {
  skyTop: '#0d0710',
  skyBottom: '#2c1a30',
  buildingFar: '#241826',
  buildingNear: '#150e18',
  floor: '#241826',
  floorAlt: '#2C1E30',
  floorEdgeTop: 'rgba(0,0,0,0.35)',
  floorEdgeBottom: 'rgba(0,0,0,0.5)',
  wall: '#3a2440',
  wallEdge: '#5c3a66',
  crate: '#8A5A34',
  crateDark: '#5C3A1E',
  crateLine: '#402713',
  coin: '#FFD65A',
  coinDark: '#C9971E',
  lockWall: 'rgba(226,58,58,0.5)',
  lockWallEdge: '#E23A3A',
  torii: '#E23A3A',
  toriiDark: '#8C1C2B',

  ninjaBody: '#243447',
  ninjaBodyDark: '#141E29',
  ninjaBand: '#E23A3A',
  ninjaSash: '#E8B23D',
  katanaBlade: '#DCE8F0',
  katanaHilt: '#3A2A1A',

  gruntBody: '#8C2A2A',
  gruntDark: '#5A1919',
  chaserBody: '#5C2A8C',
  chaserDark: '#3A1A5C',
  throwerBody: '#8C7A2A',
  throwerDark: '#5C4F19',
  bossBody: '#181018',
  bossDark: '#000000',
  bossAccent: '#C0263E',

  eyeGlow: '#FF4D4D',
  shuriken: '#C9D2DA',
  shurikenDark: '#7A828A',
  sparkle: '#FFE9A8',
};

// ==========================================
// CONFIGURACIÓN GLOBAL - NINJA PARTY: RABBIT NINJA
// ==========================================

const DEBUG = false;

// Canvas y contexto
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Constantes de física (probadas: arcos de salto y huecos calculados para estos valores)
const TILE = 32;
const GRAVITY = 0.6;
const FRICTION = 0.8;
const LEVEL_HEIGHT = 15;
const SPEED = 3;
const JUMP_FORCE = -11;
const MAX_JUMPS = 2; // doble salto ninja
const MAX_LIVES = 5;
const ROOM_WIDTH = 25; // sala cerrada: sin scroll, ancho fijo = canvas (25 * TILE = 800px)
const HIT_INVINCIBILITY = 100;

// Tiles: 0=aire 1=suelo 2=caja de madera(rompible) 3=farolillo(item) 6=torii(meta) 7=muro lateral

// Estado del juego
let gameState = 'menu'; // menu | game | pause | levelcomplete | gameover | victory | settings | instructions
let currentLevel = 0;
let unlockedLevels = 1;
let score = 0;
let lives = MAX_LIVES;
let camera = { x: 0 };
let animFrame = 0;
let frameCount = 0;
let levelStartTime = 0;

// Estado de la sala: oleadas -> jefe -> puerta abierta
let roomPhase = 'wave'; // wave | transition | boss | cleared
let waveIndex = 0;
let waveCounts = [];
let gateOpen = false;
let transitionTimer = 0;

// Mapa del nivel activo
let LEVEL_WIDTH = ROOM_WIDTH;
let levelMap = [];

// Entidades
let player, enemies, carrots, shurikens, particles, carrotBlocks, boss, bossHazards;

// Ajustes persistentes
const settings = {
  sound: true,
  vibration: true,
  volume: 60,
};

// Paleta
const COLORS = {
  rabbitFur: '#F5F0E6',
  rabbitFurShade: '#DCD3BE',
  rabbitEarInner: '#F7B5C4',
  rabbitEye: '#1A1A1A',
  gi: '#3B4CCB',
  giDark: '#2B39A0',
  sash: '#E8433A',
  katanaBlade: '#FFA23C',
  katanaHilt: '#5C3A21',
  brick: '#8A5A34',
  brickLine: '#5C3A1E',
  lantern: '#FF7A3D',
  lanternDark: '#B34E1E',
  lanternMark: '#FFF3D6',
  bamboo: '#5FAE4C',
  bambooDark: '#3C7A31',
  bambooRing: '#2E5E26',
  toriiWood: '#C0392B',
  toriiDark: '#7A2318',
  sombraBody: '#3A3A46',
  sombraDark: '#1E1E26',
  tanukiBody: '#8D6E4E',
  tanukiDark: '#5C4630',
  tanukiShell: '#C0392B',
  cuervoBody: '#2C2C34',
  cuervoBeak: '#F5A623',
  cloud: '#fff',
  hill: '#4FA84A',
  hillDark: '#357033',
  lanternPost: '#3A2A1A',
  wall: '#2A2018',
  wallLine: '#140F0A',
  gateLocked: '#5A4A46',
  gateChain: '#8A8A8A',
  hazard: '#FF4D4D',
  warn: '#FFE24D',
  oniBody: '#7A9E5A',
  oniDark: '#4E6B37',
  oniHorn: '#F5F0E6',
  kitsuneBody: '#3D2E5C',
  kitsuneAccent: '#B266FF',
  golemBody: '#5FA893',
  golemDark: '#357063',
  dragonBody: '#EAF4FB',
  dragonAccent: '#7FC8E8',
  shogunBody: '#8C1C2B',
  shogunDark: '#5A0F1A',
  shogunGold: '#FFC24D',
};

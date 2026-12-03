// ==========================================
// NIVELES: SALAS CERRADAS, OLEADAS Y JEFES
// ==========================================

const LEVEL_META = [
  { name: 'Senda de Bambú',        world: '1-1', theme: 'bamboo',  skyTop: '#6EC6E8', skyBottom: '#D9F5E3', groundColor: '#6B4226', groundTop: '#4FA84A' },
  { name: 'Claro del Estanque',    world: '1-2', theme: 'bamboo',  skyTop: '#63BEE3', skyBottom: '#CDEFE0', groundColor: '#6B4226', groundTop: '#4FA84A' },
  { name: 'Puente Colgante',       world: '1-3', theme: 'bamboo',  skyTop: '#5AB6E0', skyBottom: '#C2ECDD', groundColor: '#63401F', groundTop: '#469B44' },
  { name: 'Templo del Amanecer',   world: '1-4', theme: 'bamboo',  skyTop: '#F2A65A', skyBottom: '#FCE2B8', groundColor: '#5C3A1C', groundTop: '#3F8A3E' },

  { name: 'Callejón de Faroles',   world: '2-1', theme: 'village', skyTop: '#140A28', skyBottom: '#3B2560', groundColor: '#4A3320', groundTop: '#8A5A34' },
  { name: 'Tejados de la Aldea',   world: '2-2', theme: 'village', skyTop: '#120924', skyBottom: '#382258', groundColor: '#45301E', groundTop: '#85572F' },
  { name: 'Mercado Nocturno',      world: '2-3', theme: 'village', skyTop: '#100820', skyBottom: '#332052', groundColor: '#402C1C', groundTop: '#7F542D' },
  { name: 'Torre del Vigía',       world: '2-4', theme: 'village', skyTop: '#0D0619', skyBottom: '#2E1C4A', groundColor: '#3A281A', groundTop: '#79502B' },

  { name: 'Gruta de Jade',         world: '3-1', theme: 'cave',    skyTop: '#141420', skyBottom: '#26263A', groundColor: '#4A4A52', groundTop: '#6E6E7A' },
  { name: 'Minas Selladas',        world: '3-2', theme: 'cave',    skyTop: '#121220', skyBottom: '#222236', groundColor: '#444450', groundTop: '#686876' },
  { name: 'Río Subterráneo',       world: '3-3', theme: 'cave',    skyTop: '#0F1422', skyBottom: '#1E2A3C', groundColor: '#3E4652', groundTop: '#5E7A88' },
  { name: 'Santuario Oculto',      world: '3-4', theme: 'cave',    skyTop: '#0E0E1C', skyBottom: '#201F38', groundColor: '#42404E', groundTop: '#64607A' },

  { name: 'Ladera Nevada',         world: '4-1', theme: 'snow',    skyTop: '#8FC7E8', skyBottom: '#E8F6FF', groundColor: '#B9C9D6', groundTop: '#FFFFFF' },
  { name: 'Paso del Dragón Blanco',world: '4-2', theme: 'snow',    skyTop: '#82BEE4', skyBottom: '#E0F2FF', groundColor: '#AFC2D0', groundTop: '#F5FBFF' },
  { name: 'Glaciar Susurrante',    world: '4-3', theme: 'snow',    skyTop: '#75B6E0', skyBottom: '#D6EEFF', groundColor: '#A6BBCB', groundTop: '#EFF9FF' },
  { name: 'Pico del Cielo',        world: '4-4', theme: 'snow',    skyTop: '#5FA8DA', skyBottom: '#CDE9FF', groundColor: '#9AB2C4', groundTop: '#E8F6FF' },

  { name: 'Muralla Exterior',      world: '5-1', theme: 'castle',  skyTop: '#241826', skyBottom: '#4A2E3A', groundColor: '#4A4046', groundTop: '#6E5D66' },
  { name: 'Patio de Armas',        world: '5-2', theme: 'castle',  skyTop: '#20141F', skyBottom: '#432A38', groundColor: '#463C42', groundTop: '#685762' },
  { name: 'Cámara de Lava',        world: '5-3', theme: 'lava',    skyTop: '#3A0E0E', skyBottom: '#8A2A12', groundColor: '#3A2018', groundTop: '#8A3A1E' },
  { name: 'Trono del Shogún',      world: '5-4', theme: 'lava',    skyTop: '#2E0A0A', skyBottom: '#7A2410', groundColor: '#341C15', groundTop: '#7A331C' },
];

const TOTAL_LEVELS = LEVEL_META.length; // 20

if (window.LeoAdvent && window.LeoAdvent.hasReward('ninjaparty_xmas_boss')) {
  LEVEL_META.push({
    name: 'Fortaleza del Shogún de Hielo',
    world: '🎄 N-1',
    theme: 'snow',
    skyTop: '#0E2448',
    skyBottom: '#4A89C2',
    groundColor: '#9AB2C4',
    groundTop: '#FFFFFF',
    isXmasSpecial: true
  });
}

LEVEL_META.forEach((m, idx) => {
  m.seed = m.isXmasSpecial ? 20261225 : (2000 + idx * 37);
  m.zone = m.isXmasSpecial ? 3 : Math.floor(idx / 4);       // 0..4, una por jefe
  m.levelInZone = m.isXmasSpecial ? 3 : (idx % 4);          // 0..3, dificultad dentro de la zona
});

// ---- PRNG determinista (mulberry32) ----
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---- Jefes: un arquetipo por zona, escalado dentro de la zona ----
const BOSS_TYPES = [
  {
    id: 'oni_bambu', name: 'Oni de Bambú', flying: false,
    baseHp: 125, speed: 1.6, w: 86, h: 94,
    attacks: ['lunge', 'slam'],
  },
  {
    id: 'kitsune_sombra', name: 'Kitsune Sombra', flying: false,
    baseHp: 170, speed: 2.1, w: 78, h: 96,
    attacks: ['teleport', 'spread'],
  },
  {
    id: 'golem_jade', name: 'Gólem de Jade', flying: false,
    baseHp: 225, speed: 1.0, w: 92, h: 98,
    attacks: ['slam', 'spikes'],
  },
  {
    id: 'dragon_blanco', name: 'Dragón Blanco', flying: true,
    baseHp: 290, speed: 2.4, w: 120, h: 80,
    attacks: ['spread', 'dive'],
  },
  {
    id: 'shogun_carmesi', name: 'El Shogún Carmesí', flying: false,
    baseHp: 365, speed: 2.0, w: 88, h: 100,
    attacks: ['lunge', 'spread', 'slam'],
    phase2Attacks: ['summon'],
  },
];

function getBossConfig(idx) {
  const meta = LEVEL_META[idx];
  const type = BOSS_TYPES[meta.zone];
  const hp = Math.round(type.baseHp * (1 + meta.levelInZone * 0.28));
  return { ...type, hp, maxHp: hp };
}

// ---- Oleadas de esbirros antes del jefe ----
function getWaveConfig(idx) {
  const n = idx; // 0..19
  const wave1 = 2 + Math.floor(n / 6);
  const wave2 = 3 + Math.floor(n / 6);
  const wave3 = 3 + Math.floor(n / 5);
  const wave4 = 4 + Math.floor(n / 4);
  return [wave1, wave2, wave3, wave4];
}

// ---- Sala cerrada (sin scroll) ----
function clearArena() {
  LEVEL_WIDTH = ROOM_WIDTH;
  levelMap = [];
  for (let y = 0; y < LEVEL_HEIGHT; y++) {
    levelMap[y] = [];
    for (let x = 0; x < ROOM_WIDTH; x++) {
      let t = (y >= 13) ? 1 : 0;
      if ((x === 0 || x === ROOM_WIDTH - 1) && y < 13) t = 7;
      levelMap[y][x] = t;
    }
  }
}

function addArenaProps(idx) {
  const meta = LEVEL_META[idx];
  const rng = mulberry32(meta.seed);
  // una plataforma flotante central para maniobrar
  if (rng() < 0.7) {
    const py = 9;
    const px = Math.floor(ROOM_WIDTH / 2) - 2;
    for (let i = 0; i < 4; i++) levelMap[py][px + i] = 2;
  }
  // farolillos de bonificación
  levelMap[8][6] = 3;
  levelMap[8][ROOM_WIDTH - 8] = 3;
}

function addGate() {
  const x = ROOM_WIDTH - 4;
  levelMap[5][x] = 6;
  for (let y = 6; y < 13; y++) levelMap[y][x] = 6;
}

function buildLevel(idx) {
  clearArena();
  addArenaProps(idx);
  addGate();
}

// ---- Generación de enemigos regulares (oleadas) ----
function spawnWave(idx, count) {
  const meta = LEVEL_META[idx];
  const result = [];
  let leftN = 0, rightN = 0;
  for (let i = 0; i < count; i++) {
    const roll = (i * 41 + idx * 17) % 100;
    let type = 'sombra';
    if (roll < 30 + idx * 2) type = 'tanuki';
    if (idx >= 6 && roll >= 75) type = 'cuervo';

    // los enemigos aparecen lejos del punto de entrada del jugador (columna 3),
    // nunca encima de él, y separados entre sí para no amontonarse
    const fromLeft = i % 2 === 0;
    const slot = fromLeft ? leftN++ : rightN++;
    const x = fromLeft ? (7 + slot * 2) * TILE : (ROOM_WIDTH - 4 - slot * 2) * TILE;
    const y = type === 'tanuki' ? 11 * TILE : type === 'cuervo' ? 7 * TILE : 12 * TILE;
    result.push({
      type,
      x, y, baseY: y,
      vx: 0, vy: 0,
      dir: fromLeft ? 1 : -1,
      speed: 0.9 + idx * 0.035,
      phase: i * 0.9,
      hp: type === 'tanuki' ? 2 : 1,
      hitFlash: 0,
      alive: true,
    });
  }
  return result;
}

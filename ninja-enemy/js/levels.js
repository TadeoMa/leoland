// ==========================================
// NIVELES: CORREDORES 2.5D CON OLEADAS Y JEFE FINAL
// ==========================================

// Los niveles 3, 6 y 9 terminan con un jefe de "capítulo"; el 10 es el enfrentamiento final.
const BOSS_LEVELS = { 2: 0, 5: 1, 8: 2, 9: 3 }; // idx de nivel -> índice en BOSS_ROSTER

const LEVEL_META = [
  { name: 'Callejón del Amanecer' },
  { name: 'Patio de Entrenamiento' },
  { name: 'Bosque de Sombras' },
  { name: 'Tejados de la Ciudad Vieja' },
  { name: 'Mercado Abandonado' },
  { name: 'Cripta de Piedra' },
  { name: 'Puente de Niebla' },
  { name: 'Jardín de los Espejos' },
  { name: 'Muralla del Clan Rival' },
  { name: 'Guarida del Maestro Sombra' },
];

LEVEL_META.forEach((m, idx) => {
  m.seed = 4000 + idx * 53;
  m.isBoss = BOSS_LEVELS[idx] !== undefined;
  m.bossId = m.isBoss ? BOSS_LEVELS[idx] : null;
  m.isFinalBoss = idx === TOTAL_LEVELS - 1;
  m.lengthTiles = 46 + idx * 9;
});

// Cuatro jefes distintos, cada uno con su propio color, ataques y ritmo.
const BOSS_ROSTER = [
  {
    name: 'Ronin de Acero',
    accent: '#C0263E',
    hp: 45,
    speed: 2.0,
    attacks: ['lunge', 'slam'],
    phase2Attacks: [],
  },
  {
    name: 'Kunoichi Veneno',
    accent: '#3DDC7A',
    hp: 60,
    speed: 2.6,
    attacks: ['spread', 'teleport'],
    phase2Attacks: ['lunge'],
  },
  {
    name: 'Titán Blindado',
    accent: '#4FA8E8',
    hp: 80,
    speed: 1.7,
    attacks: ['slam', 'spread'],
    phase2Attacks: ['lunge'],
  },
  {
    name: 'Maestro Sombra',
    accent: '#C0263E',
    hp: 100,
    speed: 2.3,
    attacks: ['lunge', 'spread'],
    phase2Attacks: ['slam', 'teleport'],
  },
];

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

const BAND_TOP_ROW = Math.floor(BAND_TOP / TILE);
const BAND_BOTTOM_ROW = Math.floor(BAND_BOTTOM / TILE);

// ---- Construcción del corredor ----
function buildLevel(idx) {
  const meta = LEVEL_META[idx];
  const rng = mulberry32(meta.seed);

  levelWidth = meta.lengthTiles;
  levelMap = [];
  for (let y = 0; y < ROWS; y++) {
    levelMap[y] = new Array(levelWidth).fill(0);
  }

  // Obstáculos: cajas rompibles y algún pilar sólido, nunca en la zona de salida inicial
  const obstacleCount = Math.floor(levelWidth / 9);
  for (let i = 0; i < obstacleCount; i++) {
    const ox = 9 + Math.floor(rng() * (levelWidth - 16));
    const oy = BAND_TOP_ROW + 1 + Math.floor(rng() * (BAND_BOTTOM_ROW - BAND_TOP_ROW - 1));
    if (levelMap[oy][ox] === 0) levelMap[oy][ox] = rng() < 0.75 ? 2 : 1;
  }

  // Monedas
  const coinCount = Math.floor(levelWidth / 6);
  let placed = 0, attempts = 0;
  while (placed < coinCount && attempts < 500) {
    attempts++;
    const cx = 6 + Math.floor(rng() * (levelWidth - 10));
    const cy = BAND_TOP_ROW + Math.floor(rng() * (BAND_BOTTOM_ROW - BAND_TOP_ROW + 1));
    if (levelMap[cy][cx] === 0) { levelMap[cy][cx] = 3; placed++; }
  }

  // Zonas de oleadas: al cruzarlas aparecen rivales, pero nunca bloquean el paso.
  // Tramos cortos y seguidos: poco paseo vacío entre peleas.
  const startBuffer = 6;
  const endBuffer = meta.isBoss ? 16 : 8;
  const usable = Math.max(14, levelWidth - startBuffer - endBuffer);
  const zoneCount = Math.max(2, Math.round(usable / 14));
  const spacing = usable / zoneCount;

  zones = [];
  for (let i = 0; i < zoneCount; i++) {
    const triggerX = Math.round(startBuffer + spacing * i + spacing * 0.25);
    zones.push({
      id: i,
      triggerX,
      triggered: false,
      cleared: false,
      boss: false,
    });
  }

  if (meta.isBoss) {
    zones.push({
      id: zones.length,
      triggerX: levelWidth - endBuffer + 3,
      triggered: false,
      cleared: false,
      boss: true,
    });
  }

  levelEndX = (levelWidth - 3) * TILE;
}

// ---- Selección de tipos de enemigo para una oleada regular ----
function getZoneEnemyTypes(idx, zoneIdx) {
  const meta = LEVEL_META[idx];
  const rng = mulberry32(meta.seed + zoneIdx * 131 + 7);
  const count = Math.min(2 + Math.floor(idx / 2) + Math.floor(zoneIdx / 3), 4);
  const list = [];
  for (let i = 0; i < count; i++) {
    let type = 'grunt';
    const roll = rng();
    if (idx >= 2 && roll < 0.35) type = 'chaser';
    if (idx >= 4 && roll >= 0.72) type = 'thrower';
    list.push(type);
  }
  return list;
}

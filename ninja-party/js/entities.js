// ==========================================
// ENTIDADES: JUGADOR, ENEMIGOS, JEFES, ZANAHORIAS, SHURIKENS, PARTÍCULAS
// ==========================================

function rectsOverlap(ax, ay, aw, ah, bx, by, bw, bh) {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(v, hi));
}

function initEntities(idx) {
  player = {
    x: 3 * TILE, y: 11 * TILE,
    w: TILE, h: TILE,
    vx: 0, vy: 0,
    dir: 1,
    onGround: false,
    jumpCount: 0,
    walkFrame: 0,
    walkTimer: 0,
    katana: false,
    katanaTimer: 0,
    katanaHasHit: false,
    shurikenCooldown: 0,
    invincible: 45, // respiro inicial al entrar a la sala
  };

  waveCounts = getWaveConfig(idx);
  waveIndex = 0;
  roomPhase = 'wave';
  gateOpen = false;
  boss = null;
  bossHazards = [];
  enemies = spawnWave(idx, waveCounts[0]);
  shurikens = [];
  particles = [];
  carrots = [];
  carrotBlocks = new Set();

  for (let y = 0; y < LEVEL_HEIGHT; y++) {
    for (let x = 0; x < LEVEL_WIDTH; x++) {
      if (levelMap[y][x] === 3) carrotBlocks.add(`${y},${x}`);
    }
  }

  showToast(`⚔️ Oleada 1/${waveCounts.length}`);
}

// ---- Shurikens del jugador ----
function throwShuriken() {
  player.shurikenCooldown = 24;
  shurikens.push({
    x: player.dir === 1 ? player.x + player.w : player.x - 8,
    y: player.y + player.h / 2 - 8,
    vx: player.dir * 9,
    life: 120,
  });
  audio.play('shuriken');
}

function updateShurikens() {
  shurikens.forEach(s => {
    s.x += s.vx;
    s.life--;
    if (isSolid(getTile(s.x + 8, s.y + 8))) s.life = 0;

    enemies.forEach(e => {
      if (!e.alive || s.life <= 0) return;
      if (rectsOverlap(s.x, s.y, 16, 16, e.x, e.y, TILE, TILE)) { hitEnemy(e, 1); s.life = 0; }
    });

    if (boss && boss.state !== 'dead' && s.life > 0) {
      if (rectsOverlap(s.x, s.y, 16, 16, boss.x, boss.y, boss.w, boss.h)) { damageBoss(5); s.life = 0; }
    }
  });
  shurikens = shurikens.filter(s => s.life > 0);
}

// ---- Enemigos regulares (persiguen al jugador) ----
function updateEnemies() {
  enemies.forEach(e => {
    if (!e.alive) return;
    if (e.hitFlash > 0) e.hitFlash--;

    const targetDir = (player.x + player.w / 2) > (e.x + TILE / 2) ? 1 : -1;
    e.dir = targetDir;

    if (e.type === 'cuervo') {
      e.x += targetDir * e.speed;
      e.y = e.baseY + Math.sin((frameCount + e.phase * 60) * 0.05) * 24;
    } else if (e.type === 'tanuki') {
      e.x += targetDir * e.speed * 0.75;
      e.y = e.baseY + Math.sin((frameCount + e.phase * 40) * 0.06) * 10;
    } else {
      e.x += targetDir * e.speed;
      e.y = e.baseY;
    }
    e.x = clamp(e.x, TILE, (ROOM_WIDTH - 1) * TILE - TILE);

    if (player.invincible <= 0 && rectsOverlap(player.x, player.y, player.w, player.h, e.x, e.y, TILE, TILE)) {
      loseLife(`Golpe de ${e.type}`);
    }

    if (player.katana && player.katanaTimer > 0) {
      const katanaX = player.dir === 1 ? player.x + TILE : player.x - 48;
      if (katanaX < e.x + TILE && katanaX + 64 > e.x && player.y - 8 < e.y + TILE && player.y + 16 > e.y) {
        hitEnemy(e, 1);
      }
    }
  });

  if (roomPhase === 'wave' && enemies.length > 0 && enemies.every(e => !e.alive)) {
    startTransition();
  }
}

function hitEnemy(e, dmg) {
  if (!e.alive) return;
  e.hp -= dmg;
  e.hitFlash = 8;
  if (e.hp <= 0) killEnemy(e);
  else audio.play('slash');
}

function killEnemy(e) {
  e.alive = false;
  score += 30;
  audio.play('kill');
  particles.push({ x: e.x, y: e.y, life: 15, type: 'poof' });
  if (Math.random() < 0.35) dropCarrot(e.x + 8, e.y + 8);
  updateHUD();
}

function dropCarrot(x, y) {
  carrots.push({ x, y, w: 16, h: 16, collected: false });
}

// ---- Transición entre oleadas y jefe ----
function startTransition() {
  roomPhase = 'transition';
  transitionTimer = 80;
}

function updateTransition() {
  transitionTimer--;
  if (transitionTimer > 0) return;
  waveIndex++;
  if (waveIndex < waveCounts.length) {
    enemies = spawnWave(currentLevel, waveCounts[waveIndex]);
    roomPhase = 'wave';
    player.invincible = Math.max(player.invincible, 45);
    showToast(`⚔️ Oleada ${waveIndex + 1}/${waveCounts.length}`);
  } else {
    spawnBoss(currentLevel);
  }
}

// ---- Jefe ----
function spawnBoss(idx) {
  const cfg = getBossConfig(idx);
  const w = cfg.w || 80, h = cfg.h || 88;
  const groundY = 13 * TILE - h;
  boss = {
    id: cfg.id, name: cfg.name, flying: cfg.flying, speed: cfg.speed,
    hp: cfg.hp, maxHp: cfg.maxHp,
    x: (Math.floor(ROOM_WIDTH / 2) - 1) * TILE - Math.round(w / 2) + TILE,
    y: cfg.flying ? 6 * TILE : groundY,
    w, h, dir: -1,
    vx: 0, vy: 0,
    state: 'enter', timer: 50, attackType: null, phase: 1, hitFlash: 0,
    attacks: cfg.attacks.slice(),
    phase2Attacks: cfg.phase2Attacks ? cfg.phase2Attacks.slice() : [],
    cooldownMin: 45, cooldownMax: 80,
  };
  roomPhase = 'boss';
  showToast(`💀 ¡${cfg.name} APARECE!`);
  audio.play('gameover');
}

function bossTelegraphDuration(type) {
  switch (type) {
    case 'lunge': return 26;
    case 'slam': return 34;
    case 'spread': return 22;
    case 'spikes': return 26;
    case 'teleport': return 18;
    case 'dive': return 30;
    case 'summon': return 20;
    default: return 24;
  }
}

function bossAttackDuration(type) {
  switch (type) {
    case 'lunge': return 26;
    case 'slam': return 10;
    case 'spread': return 8;
    case 'spikes': return 6;
    case 'teleport': return 22;
    case 'dive': return 34;
    case 'summon': return 10;
    default: return 14;
  }
}

function bossPickAttack(b) {
  return b.attacks[Math.floor(Math.random() * b.attacks.length)];
}

function executeBossAttack(b) {
  switch (b.attackType) {
    case 'lunge': {
      b.dir = player.x > b.x ? 1 : -1;
      b.vx = b.dir * b.speed * 3.2;
      break;
    }
    case 'dive': {
      b.dir = player.x > b.x ? 1 : -1;
      b.vx = b.dir * b.speed * 2.4;
      b.vy = 3.4;
      break;
    }
    case 'teleport': {
      particles.push({ x: b.x + b.w / 2 - 16, y: b.y + b.h / 2 - 16, life: 14, type: 'poof' });
      const towardsPlayer = player.dir === 1 ? -1 : 1;
      b.x = clamp(player.x + towardsPlayer * TILE * 1.6, TILE * 2, (ROOM_WIDTH - 3) * TILE);
      particles.push({ x: b.x + b.w / 2 - 16, y: b.y + b.h / 2 - 16, life: 14, type: 'poof' });
      b.dir = player.x > b.x ? 1 : -1;
      b.vx = b.dir * b.speed * 3;
      break;
    }
    case 'slam': {
      const gy = 13 * TILE - 20;
      bossHazards.push({ kind: 'shockwave', x: b.x + b.w / 2 - 13, y: gy, w: 26, h: 20, vx: -5, vy: 0, life: 70 });
      bossHazards.push({ kind: 'shockwave', x: b.x + b.w / 2 - 13, y: gy, w: 26, h: 20, vx: 5, vy: 0, life: 70 });
      audio.play('block');
      audio.vibrate(80);
      break;
    }
    case 'spread': {
      const count = b.phase >= 2 ? 5 : 3;
      const baseAngle = Math.atan2(
        (player.y + player.h / 2) - (b.y + b.h / 2),
        (player.x + player.w / 2) - (b.x + b.w / 2)
      );
      for (let i = 0; i < count; i++) {
        const ang = baseAngle + (i - (count - 1) / 2) * 0.26;
        bossHazards.push({
          kind: 'projectile',
          x: b.x + b.w / 2 - 7, y: b.y + b.h / 2 - 7, w: 14, h: 14,
          vx: Math.cos(ang) * 5.5, vy: Math.sin(ang) * 5.5, life: 90,
        });
      }
      audio.play('shuriken');
      break;
    }
    case 'spikes': {
      for (let i = 0; i < 2; i++) {
        const sx = clamp(Math.floor(player.x / TILE) + (i === 0 ? -2 : 2), 2, ROOM_WIDTH - 3);
        bossHazards.push({ kind: 'spike', x: sx * TILE, y: 13 * TILE - 28, w: 26, h: 28, vx: 0, vy: 0, life: 46, phase: 'warn', warnTime: 26 });
      }
      break;
    }
    case 'summon': {
      enemies.push(...spawnWave(currentLevel, 1));
      showToast('¡Refuerzos!');
      break;
    }
  }
}

function damageBoss(dmg) {
  if (!boss || boss.state === 'dead') return;
  boss.hp = Math.max(0, boss.hp - dmg);
  boss.hitFlash = 6;
  audio.play('slash');
  updateHUD();
}

function updateBoss() {
  if (!boss) return;
  if (boss.hitFlash > 0) boss.hitFlash--;
  if (boss.state === 'dead') return;

  if (boss.state === 'enter') {
    boss.timer--;
    if (boss.timer <= 0) { boss.state = 'approach'; boss.timer = 40 + Math.floor(Math.random() * 40); }
    return;
  }

  if (boss.state === 'approach' || boss.state === 'cooldown') {
    const targetDir = (player.x + player.w / 2) > (boss.x + boss.w / 2) ? 1 : -1;
    boss.dir = targetDir;
    boss.vx = targetDir * boss.speed * (boss.state === 'cooldown' ? 0.35 : 0.85);
  }

  if (boss.state === 'approach') {
    boss.timer--;
    const dist = Math.abs((player.x + player.w / 2) - (boss.x + boss.w / 2));
    if (boss.timer <= 0 || dist < TILE * 2.5) {
      boss.attackType = bossPickAttack(boss);
      boss.state = 'telegraph';
      boss.timer = bossTelegraphDuration(boss.attackType);
      boss.vx = 0;
    }
  } else if (boss.state === 'telegraph') {
    boss.vx *= 0.8;
    boss.timer--;
    if (boss.timer <= 0) {
      executeBossAttack(boss);
      boss.state = 'attack';
      boss.timer = bossAttackDuration(boss.attackType);
    }
  } else if (boss.state === 'attack') {
    boss.timer--;
    if (boss.attackType === 'dive') boss.vy += 0.12;
    if (!['lunge', 'dive', 'teleport'].includes(boss.attackType)) boss.vx = 0;
    if (boss.timer <= 0) {
      boss.state = 'cooldown';
      const mul = boss.phase >= 2 ? 0.7 : 1;
      boss.timer = Math.round((boss.cooldownMin + Math.random() * (boss.cooldownMax - boss.cooldownMin)) * mul);
      boss.vx = 0;
    }
  } else if (boss.state === 'cooldown') {
    boss.timer--;
    if (boss.timer <= 0) { boss.state = 'approach'; boss.timer = 40 + Math.floor(Math.random() * 40); }
  }

  boss.x += boss.vx;
  boss.x = clamp(boss.x, TILE, (ROOM_WIDTH - 1) * TILE - boss.w);
  if (boss.flying) {
    const hoverY = 5.5 * TILE + Math.sin(frameCount * 0.03) * 20;
    boss.vy += (boss.state === 'attack' && boss.attackType === 'dive') ? 0 : (hoverY - boss.y) * 0.04;
    boss.y += boss.vy;
    boss.y = clamp(boss.y, 2 * TILE, 10 * TILE);
  } else {
    boss.y = 13 * TILE - boss.h;
  }

  if (boss.state === 'attack' && ['lunge', 'dive', 'teleport'].includes(boss.attackType) && player.invincible <= 0) {
    if (rectsOverlap(player.x, player.y, player.w, player.h, boss.x, boss.y, boss.w, boss.h)) {
      loseLife(`Carga de ${boss.name}`);
    }
  }

  if (player.katana && player.katanaTimer > 0 && !player.katanaHasHit) {
    const katanaX = player.dir === 1 ? player.x + TILE : player.x - 48;
    if (katanaX < boss.x + boss.w && katanaX + 64 > boss.x && player.y - 8 < boss.y + boss.h && player.y + 16 > boss.y) {
      damageBoss(8);
      player.katanaHasHit = true;
    }
  }

  if (boss.phase === 1 && boss.hp <= boss.maxHp * 0.5 && boss.phase2Attacks.length) {
    boss.phase = 2;
    boss.attacks = boss.attacks.concat(boss.phase2Attacks);
    boss.speed *= 1.15;
    showToast(`${boss.name} — ¡FURIA!`);
    audio.vibrate([50, 40, 50]);
  }

  if (boss.hp <= 0 && boss.state !== 'dead') {
    boss.state = 'dead';
    roomPhase = 'cleared';
    gateOpen = true;
    score += 200;
    showToast('🏯 ¡Jefe derrotado! La puerta se abre');
    audio.play('victory');
    audio.vibrate([60, 40, 60, 40, 120]);
    for (let i = 0; i < 12; i++) {
      particles.push({ x: boss.x + Math.random() * boss.w, y: boss.y + Math.random() * boss.h, life: 25 + Math.random() * 20, type: 'poof' });
    }
    updateHUD();
  }
}

// ---- Peligros del jefe (ondas, proyectiles, pinchos) ----
function updateBossHazards() {
  bossHazards.forEach(hz => {
    if (hz.kind === 'spike') {
      if (hz.phase === 'warn') {
        hz.warnTime--;
        if (hz.warnTime <= 0) hz.phase = 'active';
      }
    } else {
      hz.x += hz.vx;
      hz.y += hz.vy;
    }
    hz.life--;
    if (hz.kind === 'shockwave' && (hz.x < 0 || hz.x > ROOM_WIDTH * TILE)) hz.life = 0;
    if (hz.kind === 'projectile' && (hz.x < -20 || hz.x > ROOM_WIDTH * TILE + 20 || hz.y < -20 || hz.y > LEVEL_HEIGHT * TILE + 20)) hz.life = 0;

    const dangerous = hz.kind !== 'spike' || hz.phase === 'active';
    if (dangerous && player.invincible <= 0 && rectsOverlap(player.x, player.y, player.w, player.h, hz.x, hz.y, hz.w, hz.h)) {
      loseLife(`Ataque de ${boss ? boss.name : 'jefe'}`);
    }
  });
  bossHazards = bossHazards.filter(hz => hz.life > 0);
}

// ---- Zanahorias (coleccionables) ----
function updateCarrots() {
  carrots.forEach(c => {
    if (c.collected) return;
    if (Math.abs(player.x - c.x) < 24 && Math.abs(player.y - c.y) < 24) {
      c.collected = true;
      score += 10;
      audio.play('carrot');
      updateHUD();
    }
  });
}

// ---- Partículas ----
function updateParticles() {
  particles.forEach(p => {
    p.life--;
    if (p.type === 'carrot') {
      p.y += p.vy;
      p.vy += 0.3;
    } else if (p.type === 'splinter') {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.4;
    }
  });
  particles = particles.filter(p => p.life > 0);
}

// ---- Cámara: sala fija, sin scroll ----
function updateCamera() {
  camera.x = 0;
}

// ---- Meta (torii, solo cuenta si el jefe está derrotado) ----
function checkWin() {
  if (!gateOpen) return;
  const tx = Math.floor((player.x + player.w / 2) / TILE);
  for (let y = 5; y <= 12; y++) {
    if (tx >= 0 && tx < LEVEL_WIDTH && levelMap[y][tx] === 6) {
      completeLevel();
      return;
    }
  }
}

// ==========================================
// ENTIDADES: JUGADOR, ENEMIGOS, JEFE FINAL, SHURIKENS, PARTÍCULAS
// ==========================================

function initEntities(idx) {
  player = {
    x: 2 * TILE, y: (BAND_TOP + BAND_BOTTOM) / 2 - 13,
    w: TILE - 6, h: TILE - 6,
    vx: 0, vy: 0,
    facing: 'right',
    moving: false,
    walkFrame: 0, walkTimer: 0,
    katanaCooldown: 0, katanaActive: 0,
    bladeCooldown: 0, bladeActive: 0,
    punchCooldown: 0, punchActive: 0, charging: false, chargeTimer: 0,
    shurikenCooldown: 0,
    invincible: 0,
  };

  enemies = [];
  shurikens = [];
  particles = [];
  boss = null;
  bossHazards = [];
  camera.x = 0;
}

function makeEnemy(c) {
  const e = {
    type: c.type,
    x: c.x, y: c.y,
    w: TILE - 6, h: TILE - 6,
    vx: 0, vy: 0,
    facing: 'left',
    hp: c.hp, maxHp: c.hp,
    alive: true,
    hitFlash: 0,
    stateTimer: 0,
    throwCooldown: 40 + Math.floor(Math.random() * 40),
    zoneId: c.zoneId,
    // vuelo tras un puñetazo: z = altura sobre el suelo, no afecta a x/y (que son la banda de profundidad)
    launched: false, z: 0, vz: 0, launchTimer: 0, pendingDeath: false,
    stunTimer: 0,
  };
  if (e.type === 'grunt') {
    e.speed = 1.2;
  } else if (e.type === 'chaser') {
    e.speed = 1.6;
  } else if (e.type === 'thrower') {
    e.speed = 1.4;
    e.strafeDir = Math.random() < 0.5 ? 1 : -1;
  }
  return e;
}

// ---- Oleadas por tramo (bloquean el avance como en un beat 'em up clásico) ----
function spawnZoneWave(zone) {
  const types = getZoneEnemyTypes(currentLevel, zone.id);
  zone.spawnedCount = types.length;
  types.forEach((type, i) => {
    const ex = (zone.triggerX + 4 + i * 2.2) * TILE;
    const ey = BAND_TOP + Math.random() * (BAND_BOTTOM - BAND_TOP - TILE);
    const e = makeEnemy({ type, x: ex, y: ey, hp: type === 'chaser' ? 2 : 1, zoneId: zone.id });
    enemies.push(e);
  });
  showToast('⚔️ ¡Enemigos!');
  audio.vibrate(40);
}

function updateZones() {
  zones.forEach(zone => {
    if (!zone.triggered && player.x >= zone.triggerX * TILE) {
      zone.triggered = true;
      if (zone.boss) spawnBoss();
      else spawnZoneWave(zone);
    }
    if (zone.triggered && !zone.cleared) {
      const done = zone.boss
        ? (boss && boss.state === 'dead')
        : (zone.spawnedCount > 0 && enemies.filter(e => e.zoneId === zone.id && e.alive).length === 0);
      if (done) {
        zone.cleared = true;
        if (zone.boss) completeLevel();
        else { showToast('🚪 ¡Zona despejada!'); audio.play('gateopen'); }
      }
    }
  });
}

// ---- Katana: golpe cuerpo a cuerpo + rompe cajas ----
function doKatanaHit() {
  const hb = getFacingRect(player.x, player.y, player.w, player.h, player.facing, KATANA_REACH, KATANA_THICKNESS);

  enemies.forEach(en => {
    if (!en.alive || en.launched) return;
    if (rectsOverlap(hb, en)) damageEnemy(en, 1);
  });

  if (boss && boss.state !== 'dead' && boss.state !== 'enter' && rectsOverlap(hb, boss)) {
    damageBoss(8);
  }

  breakCratesInRect(hb);
  spawnSlash(hb, player.facing);
}

// ---- Cuchillas ninja (T): como la katana pero más cortas y más dañinas ----
function doBladeHit() {
  const hb = getFacingRect(player.x, player.y, player.w, player.h, player.facing, BLADE_REACH, BLADE_THICKNESS);

  enemies.forEach(en => {
    if (!en.alive || en.launched) return;
    if (rectsOverlap(hb, en)) damageEnemy(en, 2);
  });

  if (boss && boss.state !== 'dead' && boss.state !== 'enter' && rectsOverlap(hb, boss)) {
    damageBoss(12);
  }

  breakCratesInRect(hb);
  spawnSlash(hb, player.facing);
}

// ---- Puños cargados (W): se cargan manteniendo pulsado y golpean al soltar, lanzando
// al enemigo por los aires. La carga acumulada (0..1) determina la fuerza del lanzamiento ----
function doPunchHit(chargeFrames) {
  const power = clamp((chargeFrames || 0) / MAX_CHARGE_FRAMES, MIN_CHARGE_POWER, 1);
  const hb = getFacingRect(player.x, player.y, player.w, player.h, player.facing, PUNCH_REACH, PUNCH_THICKNESS);

  enemies.forEach(en => {
    if (!en.alive || en.launched) return;
    if (rectsOverlap(hb, en)) punchEnemy(en, power);
  });

  if (boss && boss.state !== 'dead' && boss.state !== 'enter' && rectsOverlap(hb, boss)) {
    damageBoss(3);
  }

  breakCratesInRect(hb);
  spawnPunch(hb, player.facing);
}

function punchEnemy(en, power) {
  en.hp -= 1;
  en.hitFlash = 8;
  audio.play('punchhit');
  audio.vibrate(Math.round(20 * power));
  const v = facingVector(player.facing);
  en.launched = true;
  en.z = 0;
  en.vz = LAUNCH_VZ * power;
  en.vx = v.x * LAUNCH_KNOCKBACK * power;
  en.vy = v.y * LAUNCH_KNOCKBACK * power;
  en.launchTimer = 60;
  en.pendingDeath = en.hp <= 0;
  updateHUD();
}

function breakCratesInRect(rect) {
  const x0 = Math.max(0, Math.floor(rect.x / TILE));
  const x1 = Math.min(levelWidth - 1, Math.floor((rect.x + rect.w) / TILE));
  const y0 = Math.max(0, Math.floor(rect.y / TILE));
  const y1 = Math.min(ROWS - 1, Math.floor((rect.y + rect.h) / TILE));
  for (let ty = y0; ty <= y1; ty++) {
    for (let tx = x0; tx <= x1; tx++) {
      if (levelMap[ty][tx] === 2) {
        levelMap[ty][tx] = 0;
        score += 5;
        audio.play('crate');
        spawnSplinters(tx * TILE + TILE / 2, ty * TILE + TILE / 2);
        updateHUD();
      }
    }
  }
}

function damageEnemy(en, dmg) {
  en.hp -= dmg;
  en.hitFlash = 8;
  if (en.hp <= 0) killEnemy(en);
}

function killEnemy(en) {
  en.alive = false;
  score += 30;
  audio.play('kill');
  audio.vibrate(30);
  spawnPoof(en.x + en.w / 2, en.y + en.h / 2);
  updateHUD();
}

// ---- Shurikens ----
function throwPlayerShuriken() {
  const v = facingVector(player.facing);
  shurikens.push({
    x: player.x + player.w / 2 - 6 + v.x * (player.w / 2 + 6),
    y: player.y + player.h / 2 - 6 + v.y * (player.h / 2 + 6),
    w: 12, h: 12,
    vx: v.x * SHURIKEN_SPEED, vy: v.y * SHURIKEN_SPEED,
    owner: 'player',
    life: SHURIKEN_LIFE,
  });
  audio.play('shuriken');
}

function throwEnemyShuriken(en, speed) {
  const dx = (player.x + player.w / 2) - (en.x + en.w / 2);
  const dy = (player.y + player.h / 2) - (en.y + en.h / 2);
  const len = Math.hypot(dx, dy) || 1;
  shurikens.push({
    x: en.x + en.w / 2 - 6, y: en.y + en.h / 2 - 6,
    w: 12, h: 12,
    vx: (dx / len) * speed, vy: (dy / len) * speed,
    owner: 'enemy',
    life: SHURIKEN_LIFE,
  });
  audio.play('shuriken');
}

function updateShurikens() {
  shurikens.forEach(s => {
    s.x += s.vx;
    s.y += s.vy;
    s.life--;

    const tile = getTile(s.x + s.w / 2, s.y + s.h / 2);
    if (isSolid(tile)) {
      if (tile === 2) {
        const tx = Math.floor((s.x + s.w / 2) / TILE), ty = Math.floor((s.y + s.h / 2) / TILE);
        levelMap[ty][tx] = 0;
        score += 5;
        audio.play('crate');
        spawnSplinters(tx * TILE + TILE / 2, ty * TILE + TILE / 2);
        updateHUD();
      }
      s.life = 0;
    }

    if (s.life <= 0) return;

    if (s.owner === 'player') {
      enemies.forEach(en => {
        if (!en.alive || en.launched) return;
        if (rectsOverlap(s, en)) { damageEnemy(en, 1); audio.play('shurikenhit'); s.life = 0; }
      });
      if (boss && boss.state !== 'dead' && boss.state !== 'enter' && rectsOverlap(s, boss)) {
        damageBoss(4);
        audio.play('shurikenhit');
        s.life = 0;
      }
    } else if (s.owner === 'enemy') {
      if (player.invincible <= 0 && rectsOverlap(s, player)) {
        s.life = 0;
        hurtPlayer();
      }
    }
  });
  shurikens = shurikens.filter(s => s.life > 0);
}

// ---- IA de enemigos regulares ----
function updateEnemies() {
  enemies.forEach(en => {
    if (!en.alive) return;
    if (en.hitFlash > 0) en.hitFlash--;

    if (en.launched) { updateLaunchedEnemy(en); return; }
    if (en.stunTimer > 0) { en.stunTimer--; en.vx = 0; en.vy = 0; return; }

    const dx = (player.x + player.w / 2) - (en.x + en.w / 2);
    const dy = (player.y + player.h / 2) - (en.y + en.h / 2);
    const dist = Math.hypot(dx, dy) || 1;

    if (dx !== 0 || dy !== 0) {
      en.facing = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
    }

    if (en.type === 'grunt') updateGrunt(en, dx, dy, dist);
    else if (en.type === 'chaser') updateChaser(en, dx, dy, dist);
    else if (en.type === 'thrower') updateThrower(en, dx, dy, dist);

    en.x += en.vx;
    resolveCollisionAxis(en, 'x');
    en.y += en.vy;
    resolveCollisionAxis(en, 'y');
    clampToBand(en);

    if (player.invincible <= 0 && rectsOverlap(player, en)) hurtPlayer();
  });
}

// ---- Vuelo tras un puñetazo: z es la altura sobre el suelo (no la profundidad x/y) ----
function updateLaunchedEnemy(en) {
  en.vz -= GRAVITY_Z;
  en.z += en.vz;
  en.x += en.vx;
  en.vx *= 0.92;
  en.y += en.vy;
  en.vy *= 0.92;
  clampToBand(en);
  en.launchTimer--;

  if ((en.z <= 0 && en.vz < 0) || en.launchTimer <= 0) {
    en.z = 0;
    en.vz = 0;
    en.launched = false;
    audio.play('land');
    if (en.pendingDeath) killEnemy(en);
    else en.stunTimer = 24;
  }
}

function updateGrunt(en, dx, dy, dist) {
  const ALERT = 260;
  if (dist < ALERT) {
    en.vx = (dx / dist) * en.speed;
    en.vy = (dy / dist) * en.speed;
  } else {
    en.vx = 0; en.vy = 0;
  }
}

function updateChaser(en, dx, dy, dist) {
  en.vx = (dx / dist) * en.speed;
  en.vy = (dy / dist) * en.speed;
}

function updateThrower(en, dx, dy, dist) {
  const NEAR = 150, FAR = 260;
  if (dist < NEAR) {
    en.vx = -(dx / dist) * en.speed;
    en.vy = -(dy / dist) * en.speed;
  } else if (dist > FAR) {
    en.vx = (dx / dist) * en.speed;
    en.vy = (dy / dist) * en.speed;
  } else {
    en.vx = 0;
    en.vy = Math.sin(frameCount * 0.05 + en.stateTimer) * en.speed * en.strafeDir;
  }
  if (en.throwCooldown > 0) en.throwCooldown--;
  else if (dist < 340) {
    en.throwCooldown = 100;
    throwEnemyShuriken(en, 4.5);
  }
}

function hurtPlayer() {
  if (player.invincible > 0) return;
  lives--;
  player.invincible = HIT_INVINCIBILITY;
  audio.play('hit');
  audio.vibrate(120);
  flashDamage();
  updateHUD();
  if (lives <= 0) {
    triggerGameOver();
  }
}

// ==========================================
// JEFES: cada nivel de jefe tiene su propio rival (ver BOSS_ROSTER en levels.js)
// ==========================================
function spawnBoss() {
  const cfg = BOSS_ROSTER[LEVEL_META[currentLevel].bossId];
  boss = {
    name: cfg.name,
    accent: cfg.accent,
    x: levelEndX - TILE * 3,
    y: (BAND_TOP + BAND_BOTTOM) / 2 - TILE * 0.65,
    w: TILE * 1.3, h: TILE * 1.3,
    hp: cfg.hp, maxHp: cfg.hp,
    speed: cfg.speed,
    dir: -1, facing: 'left',
    vx: 0, vy: 0,
    state: 'enter', timer: 60, attackType: null, phase: 1, hitFlash: 0,
    attacks: cfg.attacks.slice(),
    phase2Attacks: cfg.phase2Attacks.slice(),
    cooldownMin: 45, cooldownMax: 85,
  };
  showToast('💀 ¡' + cfg.name + ' APARECE!');
  audio.play('bossroar');
}

function bossTelegraphDuration(type) {
  switch (type) {
    case 'lunge': return 26;
    case 'slam': return 32;
    case 'spread': return 20;
    case 'teleport': return 18;
    default: return 24;
  }
}
function bossAttackDuration(type) {
  switch (type) {
    case 'lunge': return 24;
    case 'slam': return 12;
    case 'spread': return 8;
    case 'teleport': return 20;
    default: return 14;
  }
}
function bossPickAttack(b) { return b.attacks[Math.floor(Math.random() * b.attacks.length)]; }

function executeBossAttack(b) {
  audio.play('bossattack');
  switch (b.attackType) {
    case 'lunge': {
      const dx = (player.x + player.w / 2) - (b.x + b.w / 2);
      const dy = (player.y + player.h / 2) - (b.y + b.h / 2);
      const len = Math.hypot(dx, dy) || 1;
      b.vx = (dx / len) * b.speed * 3.2;
      b.vy = (dy / len) * b.speed * 3.2;
      break;
    }
    case 'teleport': {
      particles.push({ type: 'poof', x: b.x + b.w / 2, y: b.y + b.h / 2, life: 14, maxLife: 14 });
      const towards = player.facing === 'right' ? -1 : 1;
      b.x = clamp(player.x + towards * TILE * 1.6, (levelWidth - 22) * TILE, (levelWidth - 2) * TILE - b.w);
      b.y = clamp(player.y, BAND_TOP, BAND_BOTTOM - b.h);
      particles.push({ type: 'poof', x: b.x + b.w / 2, y: b.y + b.h / 2, life: 14, maxLife: 14 });
      const dx = (player.x + player.w / 2) - (b.x + b.w / 2);
      const dy = (player.y + player.h / 2) - (b.y + b.h / 2);
      const len = Math.hypot(dx, dy) || 1;
      b.vx = (dx / len) * b.speed * 3;
      b.vy = (dy / len) * b.speed * 3;
      break;
    }
    case 'slam': {
      const gy = b.y + b.h / 2 - 10;
      bossHazards.push({ kind: 'shockwave', x: b.x + b.w / 2 - 13, y: gy, w: 26, h: 20, vx: -6, vy: 0, life: 70 });
      bossHazards.push({ kind: 'shockwave', x: b.x + b.w / 2 - 13, y: gy, w: 26, h: 20, vx: 6, vy: 0, life: 70 });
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
        const ang = baseAngle + (i - (count - 1) / 2) * 0.28;
        bossHazards.push({
          kind: 'projectile',
          x: b.x + b.w / 2 - 7, y: b.y + b.h / 2 - 7, w: 14, h: 14,
          vx: Math.cos(ang) * 5.5, vy: Math.sin(ang) * 5.5, life: 90,
        });
      }
      break;
    }
  }
}

function damageBoss(dmg) {
  if (!boss || boss.state === 'dead' || boss.state === 'enter') return;
  boss.hp = Math.max(0, boss.hp - dmg);
  boss.hitFlash = 6;
  updateHUD();

  if (boss.phase === 1 && boss.hp <= boss.maxHp * 0.5 && boss.phase2Attacks.length) {
    boss.phase = 2;
    boss.attacks = boss.attacks.concat(boss.phase2Attacks);
    boss.speed *= 1.15;
    showToast(boss.name + ' — ¡FURIA!');
    audio.play('bossphase');
    audio.vibrate([50, 40, 50]);
  }

  if (boss.hp <= 0) {
    boss.state = 'dead';
    score += 300;
    showToast('🏆 ¡' + boss.name + ' derrotado!');
    audio.play('victory');
    audio.vibrate([60, 40, 60, 40, 120]);
    for (let i = 0; i < 14; i++) {
      particles.push({ type: 'poof', x: boss.x + Math.random() * boss.w, y: boss.y + Math.random() * boss.h, life: 25 + Math.random() * 20, maxLife: 45 });
    }
    updateHUD();
  }
}

function updateBoss() {
  updateBossHazards();
  if (!boss || boss.state === 'dead') return;
  if (boss.hitFlash > 0) boss.hitFlash--;

  if (boss.state === 'enter') {
    boss.timer--;
    if (boss.timer <= 0) { boss.state = 'approach'; boss.timer = 40 + Math.floor(Math.random() * 40); }
    return;
  }

  if (boss.state === 'approach' || boss.state === 'cooldown') {
    const dx = (player.x + player.w / 2) - (boss.x + boss.w / 2);
    const dy = (player.y + player.h / 2) - (boss.y + boss.h / 2);
    const len = Math.hypot(dx, dy) || 1;
    const mul = boss.state === 'cooldown' ? 0.35 : 0.85;
    boss.vx = (dx / len) * boss.speed * mul;
    boss.vy = (dy / len) * boss.speed * mul;
    boss.facing = dx > 0 ? 'right' : 'left';
  }

  if (boss.state === 'approach') {
    boss.timer--;
    const dist = Math.hypot((player.x + player.w / 2) - (boss.x + boss.w / 2), (player.y + player.h / 2) - (boss.y + boss.h / 2));
    if (boss.timer <= 0 || dist < TILE * 2.2) {
      boss.attackType = bossPickAttack(boss);
      boss.state = 'telegraph';
      boss.timer = bossTelegraphDuration(boss.attackType);
      boss.vx = 0; boss.vy = 0;
    }
  } else if (boss.state === 'telegraph') {
    boss.vx *= 0.8; boss.vy *= 0.8;
    boss.timer--;
    if (boss.timer <= 0) {
      executeBossAttack(boss);
      boss.state = 'attack';
      boss.timer = bossAttackDuration(boss.attackType);
    }
  } else if (boss.state === 'attack') {
    boss.timer--;
    if (!['lunge', 'teleport'].includes(boss.attackType)) { boss.vx = 0; boss.vy = 0; }
    if (boss.timer <= 0) {
      boss.state = 'cooldown';
      const mul = boss.phase >= 2 ? 0.7 : 1;
      boss.timer = Math.round((boss.cooldownMin + Math.random() * (boss.cooldownMax - boss.cooldownMin)) * mul);
      boss.vx = 0; boss.vy = 0;
    }
  } else if (boss.state === 'cooldown') {
    boss.timer--;
    if (boss.timer <= 0) { boss.state = 'approach'; boss.timer = 40 + Math.floor(Math.random() * 40); }
  }

  boss.x += boss.vx;
  boss.x = clamp(boss.x, (levelWidth - 22) * TILE, (levelWidth - 2) * TILE - boss.w);
  boss.y += boss.vy;
  clampToBand(boss);

  if (boss.state === 'attack' && ['lunge', 'teleport'].includes(boss.attackType) && player.invincible <= 0) {
    if (rectsOverlap(player, boss)) hurtPlayer();
  } else if (player.invincible <= 0 && rectsOverlap(player, boss)) {
    hurtPlayer();
  }
}

function updateBossHazards() {
  bossHazards.forEach(hz => {
    hz.x += hz.vx;
    hz.y += hz.vy;
    hz.life--;
    if (hz.kind === 'shockwave' && (hz.x < 0 || hz.x > levelWidth * TILE)) hz.life = 0;
    if (hz.kind === 'projectile' && (hz.x < -20 || hz.x > levelWidth * TILE + 20)) hz.life = 0;

    if (player.invincible <= 0 && rectsOverlap(player, hz)) {
      hurtPlayer();
    }
  });
  bossHazards = bossHazards.filter(hz => hz.life > 0);
}

// ---- Partículas ----
function spawnSlash(rect, facing) {
  particles.push({ type: 'slash', x: rect.x + rect.w / 2, y: rect.y + rect.h / 2, facing, life: 8, maxLife: 8 });
}
function spawnPunch(rect, facing) {
  particles.push({ type: 'punch', x: rect.x + rect.w / 2, y: rect.y + rect.h / 2, facing, life: 7, maxLife: 7 });
}
function spawnPoof(x, y) {
  for (let i = 0; i < 8; i++) {
    const a = (Math.PI * 2 * i) / 8;
    particles.push({ type: 'poof', x, y, vx: Math.cos(a) * 2.4, vy: Math.sin(a) * 2.4, life: 20, maxLife: 20 });
  }
}
function spawnSplinters(x, y) {
  for (let i = 0; i < 6; i++) {
    particles.push({
      type: 'splinter', x, y,
      vx: (Math.random() - 0.5) * 5, vy: (Math.random() - 0.5) * 5,
      life: 24, maxLife: 24,
    });
  }
}
function spawnSparkle(x, y) {
  for (let i = 0; i < 5; i++) {
    const a = (Math.PI * 2 * i) / 5;
    particles.push({ type: 'sparkle', x, y, vx: Math.cos(a) * 1.6, vy: Math.sin(a) * 1.6, life: 16, maxLife: 16 });
  }
}

function updateParticles() {
  particles.forEach(p => {
    p.life--;
    if (p.vx !== undefined) { p.x += p.vx; p.y += p.vy; }
  });
  particles = particles.filter(p => p.life > 0);
}

// ---- Meta ----
function checkWin() {
  if (LEVEL_META[currentLevel].isBoss) return; // este nivel se completa al derrotar al jefe
  if (player.x + player.w / 2 >= levelEndX && zones.every(z => z.cleared)) {
    completeLevel();
  }
}

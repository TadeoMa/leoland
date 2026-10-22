// ==========================================
// FÍSICA Y COLISIONES (corredor 2.5D con scroll y banda de profundidad)
// ==========================================

function getTile(px, py) {
  const tx = Math.floor(px / TILE);
  const ty = Math.floor(py / TILE);
  if (tx < 0 || tx >= levelWidth || ty < 0 || ty >= ROWS) return 0;
  return levelMap[ty][tx];
}

function isSolid(tile) {
  return tile === 1 || tile === 2;
}

function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }

// Resuelve colisión eje por eje contra la rejilla de tiles, para cualquier entidad con x,y,w,h,vx,vy
function resolveCollisionAxis(e, axis) {
  const margin = 4;
  if (axis === 'x') {
    const top = e.y + margin;
    const bottom = e.y + e.h - margin;
    if (e.vx > 0) {
      const right = e.x + e.w;
      if (isSolid(getTile(right, top)) || isSolid(getTile(right, bottom))) {
        e.x = Math.floor(right / TILE) * TILE - e.w;
      }
    } else if (e.vx < 0) {
      const left = e.x;
      if (isSolid(getTile(left, top)) || isSolid(getTile(left, bottom))) {
        e.x = Math.floor(left / TILE) * TILE + TILE;
      }
    }
  } else {
    const left = e.x + margin;
    const right = e.x + e.w - margin;
    if (e.vy > 0) {
      const bottom = e.y + e.h;
      if (isSolid(getTile(left, bottom)) || isSolid(getTile(right, bottom))) {
        e.y = Math.floor(bottom / TILE) * TILE - e.h;
      }
    } else if (e.vy < 0) {
      const top = e.y;
      if (isSolid(getTile(left, top)) || isSolid(getTile(right, top))) {
        e.y = Math.floor(top / TILE) * TILE + TILE;
      }
    }
  }
}

function moveWithCollision(e) {
  e.x += e.vx;
  resolveCollisionAxis(e, 'x');
  e.y += e.vy;
  resolveCollisionAxis(e, 'y');
}

function clampToBand(e) {
  e.y = clamp(e.y, BAND_TOP, BAND_BOTTOM - e.h);
}

function getFacingRect(x, y, w, h, facing, reach, thickness) {
  switch (facing) {
    case 'right': return { x: x + w, y: y + h / 2 - thickness / 2, w: reach, h: thickness };
    case 'left': return { x: x - reach, y: y + h / 2 - thickness / 2, w: reach, h: thickness };
    case 'down': return { x: x + w / 2 - thickness / 2, y: y + h, w: thickness, h: reach };
    default: return { x: x + w / 2 - thickness / 2, y: y - reach, w: thickness, h: reach };
  }
}

function facingVector(facing) {
  switch (facing) {
    case 'right': return { x: 1, y: 0 };
    case 'left': return { x: -1, y: 0 };
    case 'down': return { x: 0, y: 1 };
    default: return { x: 0, y: -1 };
  }
}

// ---- Movimiento y acciones del jugador ----
function updatePlayer() {
  let mx = 0, my = 0;
  if (actions.Up) my -= 1;
  if (actions.Down) my += 1;
  if (actions.Left) mx -= 1;
  if (actions.Right) mx += 1;

  if (mx !== 0 || my !== 0) {
    const len = Math.hypot(mx, my);
    player.vx = (mx / len) * SPEED;
    player.vy = (my / len) * SPEED;
    if (mx !== 0) player.facing = mx > 0 ? 'right' : 'left';
    if (my !== 0 && mx === 0) player.facing = my > 0 ? 'down' : 'up';
    player.moving = true;
  } else {
    player.vx = 0;
    player.vy = 0;
    player.moving = false;
  }

  // Katana (Espacio): golpe cuerpo a cuerpo instantáneo de alcance medio.
  if (actions.Katana && !player._katanaHeld) {
    player._katanaHeld = true;
    if (player.katanaCooldown <= 0) {
      player.katanaCooldown = KATANA_COOLDOWN;
      player.katanaActive = KATANA_ACTIVE;
      audio.play('slash');
      doKatanaHit();
    }
  }
  if (!actions.Katana) player._katanaHeld = false;
  if (player.katanaCooldown > 0) player.katanaCooldown--;
  if (player.katanaActive > 0) player.katanaActive--;

  // Estrellas ninja (E): proyectil a distancia con recarga.
  if (actions.Shuriken && !player._shurikenHeld) {
    player._shurikenHeld = true;
    if (player.shurikenCooldown <= 0) {
      player.shurikenCooldown = SHURIKEN_COOLDOWN;
      throwPlayerShuriken();
    }
  }
  if (!actions.Shuriken) player._shurikenHeld = false;
  if (player.shurikenCooldown > 0) player.shurikenCooldown--;

  // Cuchillas ninja (T): como la katana pero más cortas y más dañinas, puro cuerpo a cuerpo.
  if (actions.Blade && !player._bladeHeld) {
    player._bladeHeld = true;
    if (player.bladeCooldown <= 0) {
      player.bladeCooldown = BLADE_COOLDOWN;
      player.bladeActive = BLADE_ACTIVE;
      audio.play('blade');
      doBladeHit();
    }
  }
  if (!actions.Blade) player._bladeHeld = false;
  if (player.bladeCooldown > 0) player.bladeCooldown--;
  if (player.bladeActive > 0) player.bladeActive--;

  // Puños cargados (W): mantener pulsado para cargar, soltar para golpear y lanzar por
  // los aires al enemigo. Cuanta más carga acumulada, más fuerte sale despedido.
  if (actions.Punch) {
    player.charging = true;
    player.chargeTimer = Math.min(player.chargeTimer + 1, MAX_CHARGE_FRAMES);
  } else {
    if (player.charging && player.punchCooldown <= 0) {
      player.punchCooldown = PUNCH_COOLDOWN;
      player.punchActive = PUNCH_ACTIVE;
      audio.play('punch');
      doPunchHit(player.chargeTimer);
    }
    player.charging = false;
    player.chargeTimer = 0;
  }
  if (player.punchCooldown > 0) player.punchCooldown--;
  if (player.punchActive > 0) player.punchActive--;

  if (player.invincible > 0) player.invincible--;

  if (player.moving) {
    player.walkTimer++;
    if (player.walkTimer > 7) { player.walkTimer = 0; player.walkFrame = (player.walkFrame + 1) % 4; }
  } else {
    player.walkFrame = 0;
  }

  moveWithCollision(player);
  clampToBand(player);

  // Sin barreras: te puedes mover libremente en cualquier dirección, adelante o atrás.
  // Las oleadas siguen apareciendo al cruzar cada tramo, pero nunca bloquean el paso.
  player.x = clamp(player.x, TILE * 0.5, levelEndX + TILE * 2);

  // Recoger monedas al pisarlas
  const tx = Math.floor((player.x + player.w / 2) / TILE);
  const ty = Math.floor((player.y + player.h / 2) / TILE);
  if (levelMap[ty] && levelMap[ty][tx] === 3) {
    levelMap[ty][tx] = 0;
    score += 10;
    audio.play('coin');
    spawnSparkle(tx * TILE + TILE / 2, ty * TILE + TILE / 2);
    updateHUD();
  }

  updateCamera();
}

function updateCamera() {
  const target = player.x - canvas.width / 3;
  const maxCam = Math.max(0, levelWidth * TILE - canvas.width);
  camera.x = clamp(target, 0, maxCam);
}

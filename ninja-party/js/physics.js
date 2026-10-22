// ==========================================
// FÍSICA Y COLISIONES
// ==========================================

function getTile(px, py) {
  const tx = Math.floor(px / TILE);
  const ty = Math.floor(py / TILE);
  if (tx < 0 || tx >= LEVEL_WIDTH || ty < 0 || ty >= LEVEL_HEIGHT) return 0;
  return levelMap[ty][tx];
}

function isSolid(tile) {
  return tile === 1 || tile === 2 || tile === 3 || tile === 4 || tile === 5 || tile === 7;
}

// ---- Movimiento del jugador ----
function updatePlayer() {
  if (actions.Left) {
    player.vx = -SPEED;
    player.dir = -1;
  } else if (actions.Right) {
    player.vx = SPEED;
    player.dir = 1;
  } else {
    player.vx *= FRICTION;
  }

  if (actions.Jump && !player._jumpHeld) {
    player._jumpHeld = true;
    if (player.jumpCount < MAX_JUMPS) {
      player.vy = JUMP_FORCE;
      player.onGround = false;
      player.jumpCount++;
      audio.play(player.jumpCount > 1 ? 'doublejump' : 'jump');
    }
  }
  if (!actions.Jump) player._jumpHeld = false;

  if (actions.Katana && !player._katanaHeld) {
    player._katanaHeld = true;
    if (player.katanaTimer <= 0) {
      player.katana = true;
      player.katanaTimer = 16;
      player.katanaHasHit = false;
      audio.play('slash');
    }
  }
  if (!actions.Katana) player._katanaHeld = false;
  if (player.katanaTimer > 0) {
    player.katanaTimer--;
    if (player.katanaTimer <= 0) player.katana = false;
  }

  if (actions.Shuriken && !player._shurikenHeld) {
    player._shurikenHeld = true;
    if (player.shurikenCooldown <= 0) throwShuriken();
  }
  if (!actions.Shuriken) player._shurikenHeld = false;
  if (player.shurikenCooldown > 0) player.shurikenCooldown--;

  player.vy += GRAVITY;
  if (player.vy > 12) player.vy = 12;

  if (player.invincible > 0) player.invincible--;

  if (Math.abs(player.vx) > 0.5) {
    player.walkTimer++;
    if (player.walkTimer > 6) {
      player.walkTimer = 0;
      player.walkFrame = (player.walkFrame + 1) % 4;
    }
  } else {
    player.walkFrame = 0;
  }

  player.x += player.vx;
  resolveCollisionX();

  player.y += player.vy;
  resolveCollisionY();

  if (player.y > LEVEL_HEIGHT * TILE + 64) {
    loseLife('Caída al vacío');
  }
}

function resolveCollisionX() {
  const margin = 4;
  const left = player.x + margin;
  const right = player.x + player.w - margin;
  const top = player.y + 2;
  const bottom = player.y + player.h - 2;

  if (isSolid(getTile(right, top)) || isSolid(getTile(right, bottom))) {
    player.x = Math.floor(right / TILE) * TILE - player.w + margin;
    player.vx = 0;
  }
  if (isSolid(getTile(left, top)) || isSolid(getTile(left, bottom))) {
    player.x = Math.floor(left / TILE) * TILE + TILE - margin;
    player.vx = 0;
  }
}

function resolveCollisionY() {
  const margin = 4;
  const left = player.x + margin;
  const center = player.x + player.w / 2;
  const right = player.x + player.w - margin;
  const top = player.y;
  const bottom = player.y + player.h;

  player.onGround = false;

  const hitBottomLeft = isSolid(getTile(left, bottom));
  const hitBottomCenter = isSolid(getTile(center, bottom));
  const hitBottomRight = isSolid(getTile(right, bottom));
  if (player.vy >= 0 && (hitBottomCenter || (hitBottomLeft && hitBottomRight))) {
    player.y = Math.floor(bottom / TILE) * TILE - player.h;
    player.vy = 0;
    player.onGround = true;
    player.jumpCount = 0;
  }

  const hitTopLeft = isSolid(getTile(left, top));
  const hitTopCenter = isSolid(getTile(center, top));
  const hitTopRight = isSolid(getTile(right, top));
  if (player.vy < 0 && (hitTopCenter || (hitTopLeft && hitTopRight))) {
    const tileY = Math.floor(top / TILE);
    const tileXL = Math.floor(left / TILE);
    const tileXR = Math.floor(right / TILE);

    player.y = tileY * TILE + TILE;
    player.vy = 0;

    [tileXL, tileXR].forEach(tx => {
      const key = `${tileY},${tx}`;
      if (levelMap[tileY][tx] === 3 && carrotBlocks.has(key)) {
        carrotBlocks.delete(key);
        score += 10;
        audio.play('lantern');
        particles.push({ x: tx * TILE + 8, y: tileY * TILE - 16, vy: -5, life: 30, type: 'carrot' });
        updateHUD();
      }
      if (levelMap[tileY][tx] === 2) {
        levelMap[tileY][tx] = 0;
        audio.play('block');
        for (let i = 0; i < 4; i++) {
          particles.push({
            x: tx * TILE + 8 + (i % 2) * 16,
            y: tileY * TILE + Math.floor(i / 2) * 16,
            vx: (Math.random() - 0.5) * 6,
            vy: -Math.random() * 6 - 2,
            life: 40, type: 'splinter',
          });
        }
      }
    });
  }
}

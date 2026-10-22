// ==========================================
// RENDERIZADO 2.5D (scroll horizontal + perspectiva de banda)
// ==========================================

function perspectiveScale(y, h) {
  const t = clamp((y + h - BAND_TOP) / (BAND_BOTTOM - BAND_TOP), 0, 1);
  return 0.82 + t * 0.36;
}

function render() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawBackground();

  ctx.save();
  ctx.translate(-camera.x, 0);
  drawFloor();
  drawLevelEnd();
  drawBossHazards();
  drawShurikens();
  drawWorldActors();
  drawParticles();
  ctx.restore();

  if (boss) drawBossHpBar();
}

// ---- Fondo con parallax ----
function drawBackground() {
  const g = ctx.createLinearGradient(0, 0, 0, BAND_TOP);
  g.addColorStop(0, COLORS.skyTop);
  g.addColorStop(1, COLORS.skyBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, canvas.width, BAND_TOP);

  const farOffset = -(camera.x * 0.25) % 160;
  ctx.fillStyle = COLORS.buildingFar;
  for (let x = farOffset - 160; x < canvas.width + 160; x += 80) {
    const h = 60 + ((Math.floor((x + camera.x * 0.25) / 80) * 37) % 50);
    ctx.fillRect(x, BAND_TOP - h, 56, h);
  }

  const nearOffset = -(camera.x * 0.5) % 200;
  ctx.fillStyle = COLORS.buildingNear;
  for (let x = nearOffset - 200; x < canvas.width + 200; x += 100) {
    const h = 40 + ((Math.floor((x + camera.x * 0.5) / 100) * 53) % 70);
    ctx.fillRect(x, BAND_TOP - h, 70, h);
  }
}

// ---- Suelo de la calle (dentro de la banda transitable) ----
function drawFloor() {
  const x0 = Math.max(0, Math.floor(camera.x / TILE) - 1);
  const x1 = Math.min(levelWidth - 1, Math.floor((camera.x + canvas.width) / TILE) + 1);
  const y0 = Math.floor(BAND_TOP / TILE);
  const y1 = Math.floor(BAND_BOTTOM / TILE);

  for (let ty = y0; ty <= y1; ty++) {
    for (let tx = x0; tx <= x1; tx++) {
      const t = levelMap[ty][tx];
      const x = tx * TILE, y = ty * TILE;
      ctx.fillStyle = (tx + ty) % 2 === 0 ? COLORS.floor : COLORS.floorAlt;
      ctx.fillRect(x, y, TILE, TILE);
      if (t === 1) drawPillar(x, y);
      else if (t === 2) drawCrate(x, y);
      else if (t === 3) drawCoin(x, y);
    }
  }

  ctx.fillStyle = COLORS.floorEdgeTop;
  ctx.fillRect(camera.x - 10, BAND_TOP - 6, canvas.width + 20, 6);
  ctx.fillStyle = COLORS.floorEdgeBottom;
  ctx.fillRect(camera.x - 10, BAND_BOTTOM, canvas.width + 20, 6);
}

function drawPillar(x, y) {
  ctx.fillStyle = COLORS.wall;
  ctx.fillRect(x + 2, y + 2, TILE - 4, TILE - 4);
  ctx.strokeStyle = COLORS.wallEdge;
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 2, y + 2, TILE - 4, TILE - 4);
  ctx.lineWidth = 1;
}

function drawCrate(x, y) {
  ctx.fillStyle = COLORS.crate;
  ctx.fillRect(x + 3, y + 3, TILE - 6, TILE - 6);
  ctx.strokeStyle = COLORS.crateLine;
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 3, y + 3, TILE - 6, TILE - 6);
  ctx.beginPath();
  ctx.moveTo(x + 3, y + 3); ctx.lineTo(x + TILE - 3, y + TILE - 3);
  ctx.moveTo(x + TILE - 3, y + 3); ctx.lineTo(x + 3, y + TILE - 3);
  ctx.stroke();
  ctx.lineWidth = 1;
}

function drawCoin(x, y) {
  const t = frameCount * 0.15;
  const squish = Math.abs(Math.cos(t));
  ctx.save();
  ctx.translate(x + TILE / 2, y + TILE / 2);
  ctx.scale(Math.max(0.2, squish), 1);
  ctx.fillStyle = COLORS.coin;
  ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = COLORS.coinDark;
  ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawLevelEnd() {
  const x = levelEndX;
  ctx.fillStyle = COLORS.toriiDark;
  ctx.fillRect(x - 6, BAND_TOP - 10, 10, BAND_BOTTOM - BAND_TOP + 10);
  ctx.fillRect(x + 12, BAND_TOP - 10, 10, BAND_BOTTOM - BAND_TOP + 10);
  ctx.fillStyle = COLORS.torii;
  ctx.fillRect(x - 12, BAND_TOP - 18, 40, 10);
}

// ---- Actores del mundo, ordenados por profundidad (pintor) con escala de perspectiva ----
function drawWorldActors() {
  const actors = [];
  actors.push({ y: player.y + player.h, draw: () => drawPlayer() });
  enemies.forEach(en => { if (en.alive) actors.push({ y: en.y + en.h, draw: () => drawEnemy(en) }); });
  if (boss && boss.state !== 'dead') actors.push({ y: boss.y + boss.h, draw: () => drawBoss(boss) });

  actors.sort((a, b) => a.y - b.y);
  actors.forEach(a => a.draw());
}

function drawShadow(cx, bottomY, w, scale) {
  const s = scale !== undefined ? scale : 1;
  ctx.fillStyle = `rgba(0,0,0,${0.35 * s})`;
  ctx.beginPath();
  ctx.ellipse(cx, bottomY - 2, w * s, 5 * s, 0, 0, Math.PI * 2);
  ctx.fill();
}

// ---- Jugador (ninja) ----
function drawPlayer() {
  const p = player;
  const preset = NINJA_COLOR_PRESETS[settings.ninjaColor] || NINJA_COLOR_PRESETS.blue;
  const scale = perspectiveScale(p.y, p.h);
  drawShadow(p.x + p.w / 2, p.y + p.h, p.w / 2.4);

  ctx.save();
  ctx.translate(p.x + p.w / 2, p.y + p.h / 2);
  ctx.scale(scale, scale);

  if (p.charging) {
    const t = p.chargeTimer / MAX_CHARGE_FRAMES;
    ctx.fillStyle = `rgba(255,255,255,${0.15 + t * 0.35})`;
    ctx.beginPath();
    ctx.arc(0, 0, p.w / 1.6 + t * 10, 0, Math.PI * 2);
    ctx.fill();
  }

  if (p.invincible > 0 && Math.floor(p.invincible / 4) % 2 === 0) ctx.globalAlpha = 0.4;

  const bob = p.moving ? Math.sin(p.walkFrame * 1.6) * 2 : 0;

  ctx.fillStyle = preset.body;
  ctx.beginPath();
  ctx.ellipse(0, 2 + bob, p.w / 2.3, p.h / 2.3, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = COLORS.ninjaSash;
  ctx.fillRect(-p.w / 2.6, 3 + bob, p.w / 1.3, 4);

  ctx.fillStyle = preset.dark;
  ctx.beginPath();
  ctx.arc(0, -p.h / 4 + bob, p.w / 2.6, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = preset.band;
  ctx.fillRect(-p.w / 2.6, -p.h / 4 - 2 + bob, p.w / 1.3, 4);

  ctx.fillStyle = '#fff';
  const eo = 4;
  let ex1 = -eo, ey1 = -p.h / 4 + bob, ex2 = eo, ey2 = -p.h / 4 + bob;
  if (p.facing === 'up') { ey1 -= 2; ey2 -= 2; }
  if (p.facing === 'down') { ey1 += 3; ey2 += 3; }
  if (p.facing === 'left') { ex1 -= 3; ex2 -= 5; }
  if (p.facing === 'right') { ex1 += 5; ex2 += 3; }
  ctx.beginPath(); ctx.arc(ex1, ey1, 1.6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(ex2, ey2, 1.6, 0, Math.PI * 2); ctx.fill();

  if (p.katanaActive > 0) {
    const v = facingVector(p.facing);
    const ang = Math.atan2(v.y, v.x);
    ctx.save();
    ctx.rotate(ang);
    ctx.strokeStyle = COLORS.katanaBlade;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(p.w / 2, 0, KATANA_REACH * 0.75, -0.8, 0.8);
    ctx.stroke();
    ctx.lineWidth = 1;
    ctx.restore();
  }

  if (p.punchActive > 0) {
    const v = facingVector(p.facing);
    ctx.fillStyle = COLORS.ninjaSash;
    ctx.beginPath();
    ctx.arc(v.x * PUNCH_REACH * 0.6, v.y * PUNCH_REACH * 0.6, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.lineWidth = 1;
  }

  ctx.restore();
}

// ---- Enemigos ----
function drawEnemy(en) {
  const scale = perspectiveScale(en.y, en.h);
  const lift = en.z || 0;
  const shadowScale = en.launched ? Math.max(0.3, 1 - lift / 70) : 1;
  drawShadow(en.x + en.w / 2, en.y + en.h, en.w / 2.3, shadowScale);

  ctx.save();
  ctx.translate(en.x + en.w / 2, en.y + en.h / 2 - lift);
  ctx.scale(scale, scale);
  if (en.launched) ctx.rotate(frameCount * 0.35);
  if (en.hitFlash > 0) ctx.filter = 'brightness(2)';
  if (en.stunTimer > 0) ctx.globalAlpha = 0.7;

  if (en.type === 'grunt') drawGrunt(en);
  else if (en.type === 'chaser') drawChaser(en);
  else if (en.type === 'thrower') drawThrower(en);

  ctx.restore();
}

function drawEyes(w, h, facing, color) {
  ctx.fillStyle = color;
  const eo = w * 0.16;
  let ex1 = -eo, ey1 = -h / 4, ex2 = eo, ey2 = -h / 4;
  if (facing === 'up') { ey1 -= 2; ey2 -= 2; }
  if (facing === 'down') { ey1 += 3; ey2 += 3; }
  if (facing === 'left') { ex1 -= 3; ex2 -= 5; }
  if (facing === 'right') { ex1 += 5; ex2 += 3; }
  ctx.beginPath(); ctx.ellipse(ex1, ey1, 2, 1.4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(ex2, ey2, 2, 1.4, 0, 0, Math.PI * 2); ctx.fill();
}

function drawGrunt(en) {
  ctx.fillStyle = COLORS.gruntBody;
  ctx.beginPath(); ctx.ellipse(0, 2, en.w / 2.3, en.h / 2.3, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = COLORS.gruntDark;
  ctx.beginPath(); ctx.arc(0, -en.h / 4, en.w / 2.6, 0, Math.PI * 2); ctx.fill();
  drawEyes(en.w, en.h, en.facing, COLORS.eyeGlow);
}

function drawChaser(en) {
  const pulse = 1 + Math.sin(frameCount * 0.3) * 0.05;
  ctx.save();
  ctx.scale(pulse, pulse);
  ctx.fillStyle = COLORS.chaserBody;
  ctx.beginPath(); ctx.ellipse(0, 2, en.w / 2.3, en.h / 2.3, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = COLORS.chaserDark;
  ctx.beginPath(); ctx.arc(0, -en.h / 4, en.w / 2.6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  drawEyes(en.w, en.h, en.facing, COLORS.eyeGlow);
}

function drawThrower(en) {
  ctx.fillStyle = COLORS.throwerBody;
  ctx.beginPath(); ctx.ellipse(0, 2, en.w / 2.3, en.h / 2.3, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = COLORS.throwerDark;
  ctx.beginPath(); ctx.arc(0, -en.h / 4, en.w / 2.6, 0, Math.PI * 2); ctx.fill();
  drawEyes(en.w, en.h, en.facing, COLORS.eyeGlow);
  drawShurikenShape(en.w / 2 - 2, en.h / 2 - 2, frameCount * 0.3, 6);
}

// ---- Jefe final ----
function drawBoss(b) {
  const scale = perspectiveScale(b.y, b.h);
  drawShadow(b.x + b.w / 2, b.y + b.h, b.w / 2.1);

  ctx.save();
  ctx.translate(b.x + b.w / 2, b.y + b.h / 2);
  ctx.scale(scale, scale);
  if (b.hitFlash > 0) ctx.filter = 'brightness(2)';
  if (b.state === 'telegraph') ctx.globalAlpha = 0.6 + Math.sin(frameCount * 0.6) * 0.4;

  const accent = b.accent || COLORS.bossAccent;
  ctx.fillStyle = COLORS.bossBody;
  ctx.beginPath(); ctx.ellipse(0, 4, b.w / 2.1, b.h / 2.1, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = COLORS.bossDark;
  ctx.beginPath(); ctx.arc(0, -b.h / 3.4, b.w / 2.4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, -b.h / 3.4, b.w / 2.2, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 1;
  drawEyes(b.w * 1.3, b.h * 1.3, b.facing, accent);

  ctx.restore();
}

function drawBossHazard(hz) {
  if (hz.kind === 'shockwave') {
    ctx.fillStyle = 'rgba(192,38,62,0.55)';
    ctx.beginPath(); ctx.ellipse(hz.x + hz.w / 2, hz.y + hz.h / 2, hz.w / 2, hz.h / 2, 0, 0, Math.PI * 2); ctx.fill();
  } else if (hz.kind === 'projectile') {
    drawShurikenShape(hz.x + hz.w / 2, hz.y + hz.h / 2, frameCount * 0.6, 8);
  }
}

function drawBossHazards() {
  bossHazards.forEach(drawBossHazard);
}

function drawBossHpBar() {
  const w = 260, h = 12;
  const x = canvas.width / 2 - w / 2, y = 14;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x - 3, y - 3, w + 6, h + 22);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px Segoe UI, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(boss.name, canvas.width / 2, y + 10);
  ctx.fillStyle = COLORS.bossDark;
  ctx.fillRect(x, y + 14, w, h);
  ctx.fillStyle = boss.accent || COLORS.bossAccent;
  ctx.fillRect(x, y + 14, w * Math.max(0, boss.hp / boss.maxHp), h);
  ctx.textAlign = 'left';
}

function drawShurikenShape(x, y, rot, r) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = COLORS.shuriken;
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const a = (Math.PI / 2) * i;
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    ctx.lineTo(Math.cos(a + 0.35) * r * 0.35, Math.sin(a + 0.35) * r * 0.35);
  }
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = COLORS.shurikenDark;
  ctx.beginPath(); ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawShurikens() {
  shurikens.forEach(s => {
    const rot = frameCount * 0.5;
    drawShurikenShape(s.x + s.w / 2, s.y + s.h / 2, rot, s.owner === 'player' ? 8 : 7);
  });
}

// ---- Partículas ----
function drawParticles() {
  particles.forEach(p => {
    const t = p.life / p.maxLife;
    if (p.type === 'slash') {
      ctx.save();
      ctx.globalAlpha = t;
      ctx.strokeStyle = COLORS.katanaBlade;
      ctx.lineWidth = 3;
      const v = facingVector(p.facing);
      const ang = Math.atan2(v.y, v.x);
      ctx.translate(p.x, p.y);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.arc(0, 0, KATANA_REACH * 0.7, -0.9, 0.9);
      ctx.stroke();
      ctx.restore();
    } else if (p.type === 'punch') {
      ctx.save();
      ctx.globalAlpha = t;
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 3;
      const v = facingVector(p.facing);
      ctx.translate(p.x + v.x * 10, p.y + v.y * 10);
      ctx.rotate(frameCount * 0.4);
      for (let i = 0; i < 4; i++) {
        const a = (Math.PI / 2) * i;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 3, Math.sin(a) * 3);
        ctx.lineTo(Math.cos(a) * 10, Math.sin(a) * 10);
        ctx.stroke();
      }
      ctx.restore();
    } else if (p.type === 'poof') {
      ctx.fillStyle = `rgba(200,60,60,${t})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, 4 * t + 1, 0, Math.PI * 2); ctx.fill();
    } else if (p.type === 'splinter') {
      ctx.fillStyle = `rgba(138,90,52,${t})`;
      ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
    } else if (p.type === 'sparkle') {
      ctx.fillStyle = `rgba(255,233,168,${t})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, 2.5 * t + 1, 0, Math.PI * 2); ctx.fill();
    }
  });
}

// ==========================================
// RENDERIZADO
// ==========================================

function drawHitFlash(x, y, w, h, active) {
  if (!active) return;
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.fillRect(x, y, w, h);
}

// ---- Jugador: coneja ninja ----
function drawPlayer(x, y, dir, frame, katanaOut) {
  const s = TILE;
  const flip = dir === -1;
  const bob = Math.sin(frameCount * 0.25) * (Math.abs(frame) > 0 ? 1 : 0);
  ctx.save();
  if (flip) { ctx.translate(x + s, y); ctx.scale(-1, 1); } else { ctx.translate(x, y); }
  ctx.translate(0, bob);

  const cx = s / 2 + 4; // centro del cuerpo, un poco a la derecha para dejar sitio a la vaina

  // sombra de contacto
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath(); ctx.ellipse(cx, s - 1, 12, 3, 0, 0, Math.PI * 2); ctx.fill();

  // cola
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(cx - 12, s / 2 + 10, 4, 0, Math.PI * 2); ctx.fill();

  // katana envainada a la espalda (solo si no está atacando)
  if (!katanaOut) {
    ctx.save();
    ctx.translate(cx - 6, s / 2 + 2);
    ctx.rotate(-0.9);
    ctx.fillStyle = COLORS.katanaHilt;
    ctx.fillRect(-3, -22, 6, 26);
    ctx.fillStyle = COLORS.katanaBlade;
    ctx.fillRect(-2, -6, 4, 6);
    ctx.restore();
  }

  // piernas
  ctx.fillStyle = COLORS.giDark;
  if (frame % 2 === 0) { ctx.fillRect(cx - 9, s - 9, 6, 9); ctx.fillRect(cx + 3, s - 9, 6, 9); }
  else { ctx.fillRect(cx - 11, s - 9, 6, 9); ctx.fillRect(cx + 5, s - 9, 6, 9); }
  ctx.fillStyle = COLORS.rabbitFurShade;
  if (frame % 2 === 0) { ctx.fillRect(cx - 10, s - 4, 8, 4); ctx.fillRect(cx + 2, s - 4, 8, 4); }
  else { ctx.fillRect(cx - 12, s - 4, 8, 4); ctx.fillRect(cx + 4, s - 4, 8, 4); }

  // gi (cuerpo): túnica que se ensancha hacia abajo
  const xmasRabbit = Boolean(window.LeoAdvent && window.LeoAdvent.hasReward('ninjaparty_santa_rabbit'));
  ctx.fillStyle = xmasRabbit ? '#D92648' : COLORS.gi;
  ctx.beginPath();
  ctx.moveTo(cx - 6, s / 2 - 6);
  ctx.quadraticCurveTo(cx - 13, s / 2 + 6, cx - 11, s - 8);
  ctx.lineTo(cx + 11, s - 8);
  ctx.quadraticCurveTo(cx + 13, s / 2 + 6, cx + 6, s / 2 - 6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = xmasRabbit ? '#FFFFFF' : COLORS.giDark;
  ctx.beginPath();
  ctx.moveTo(cx - 2, s / 2 - 4); ctx.lineTo(cx - 4, s - 8); ctx.lineTo(cx, s - 8); ctx.lineTo(cx + 1, s / 2 - 4);
  ctx.fill();

  // mangas / brazos
  ctx.fillStyle = xmasRabbit ? '#D92648' : COLORS.gi;
  ctx.beginPath(); ctx.ellipse(cx - 11, s / 2 + 3, 4, 7, 0.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = COLORS.rabbitFurShade;
  ctx.beginPath(); ctx.arc(cx - 13, s / 2 + 9, 3, 0, Math.PI * 2); ctx.fill();

  // faja
  ctx.fillStyle = xmasRabbit ? '#FFD65A' : COLORS.sash;
  ctx.fillRect(cx - 10, s / 2 - 1, 20, 4);
  ctx.fillStyle = COLORS.katanaHilt;
  ctx.fillRect(cx - 2, s / 2 - 2, 4, 6);

  // cabeza
  ctx.fillStyle = COLORS.rabbitFur;
  ctx.beginPath(); ctx.ellipse(cx + 3, s / 2 - 10, 9, 8.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = COLORS.rabbitFurShade;
  ctx.beginPath(); ctx.ellipse(cx + 3, s / 2 - 6, 5, 4, 0, 0, Math.PI); ctx.fill();

  // orejas con lazo
  ctx.fillStyle = COLORS.rabbitFur;
  ctx.beginPath(); ctx.ellipse(cx - 3, s / 2 - 23, 3.6, 11, -0.12, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(cx + 6, s / 2 - 25, 3.6, 12, 0.12, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = COLORS.rabbitEarInner;
  ctx.beginPath(); ctx.ellipse(cx - 3, s / 2 - 22, 1.8, 8, -0.12, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(cx + 6, s / 2 - 24, 1.8, 8, 0.12, 0, Math.PI * 2); ctx.fill();

  // vincha ninja con cintas al viento
  ctx.fillStyle = COLORS.sash;
  ctx.fillRect(cx - 4, s / 2 - 14, 15, 3);
  ctx.beginPath();
  ctx.moveTo(cx + 10, s / 2 - 13);
  const ribbon = flip ? -1 : 1;
  ctx.quadraticCurveTo(cx + 18 + ribbon * 3, s / 2 - 16 + Math.sin(frameCount * 0.2) * 2, cx + 22, s / 2 - 10);
  ctx.lineTo(cx + 16, s / 2 - 9);
  ctx.fill();

  // máscara ninja (cubre nariz/boca, ojos visibles)
  ctx.fillStyle = COLORS.giDark;
  ctx.beginPath(); ctx.ellipse(cx + 4, s / 2 - 5, 6, 4, 0, 0, Math.PI * 2); ctx.fill();

  // ojos
  ctx.fillStyle = COLORS.rabbitEye;
  ctx.beginPath(); ctx.ellipse(cx + 2, s / 2 - 10, 1.6, 2, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(cx + 8, s / 2 - 10, 1.6, 2, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(cx + 2.4, s / 2 - 10.5, 0.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + 8.4, s / 2 - 10.5, 0.5, 0, Math.PI * 2); ctx.fill();

  // Gorrito de Coneja Noel entre las orejas
  if (xmasRabbit) {
    ctx.fillStyle = '#E62E4D';
    ctx.beginPath();
    ctx.moveTo(cx - 4, s / 2 - 16);
    ctx.lineTo(cx + 2, s / 2 - 27);
    ctx.lineTo(cx + 9, s / 2 - 16);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(cx - 5, s / 2 - 17, 15, 3);
    ctx.beginPath(); ctx.arc(cx + 2, s / 2 - 28, 2.5, 0, Math.PI * 2); ctx.fill();
  }

  if (katanaOut) {
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = COLORS.katanaBlade;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx + 8, s / 2 - 2, 22, -0.9, 0.4); ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.restore();
    ctx.strokeStyle = COLORS.katanaBlade;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(cx + 8, s / 2 - 2, 26, -0.5, 0.9); ctx.stroke();
    ctx.fillStyle = COLORS.katanaHilt;
    ctx.fillRect(cx + 24, s / 2 + 4, 10, 4);
    ctx.lineWidth = 1;
  }
  ctx.restore();
}

function drawSombra(x, y, hitFlash) {
  ctx.fillStyle = COLORS.sombraDark;
  ctx.beginPath();
  ctx.ellipse(x + TILE / 2, y + 10, 14, 10, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.sombraBody;
  ctx.fillRect(x + 4, y + 10, 24, 16);
  ctx.fillStyle = '#000';
  ctx.fillRect(x + 3, y + 24, 10, 6);
  ctx.fillRect(x + 19, y + 24, 10, 6);
  ctx.fillStyle = '#E74C3C';
  ctx.beginPath(); ctx.ellipse(x + 11, y + 9, 4, 2, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(x + 21, y + 9, 4, 2, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#111'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x + 5, y + 8); ctx.lineTo(x + 27, y + 8); ctx.stroke();
  ctx.lineWidth = 1;
  drawHitFlash(x + 4, y, 24, 30, hitFlash);
}

function drawTanuki(x, y, frame, hitFlash) {
  ctx.fillStyle = COLORS.tanukiBody;
  ctx.beginPath();
  ctx.ellipse(x + TILE / 2, y + 8, 12, 10, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.tanukiDark;
  ctx.beginPath();
  ctx.ellipse(x + TILE / 2, y + 10, 10, 8, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLORS.tanukiShell;
  ctx.fillRect(x + 8, y + 10, 16, 14);
  ctx.strokeStyle = '#7A2318';
  ctx.beginPath(); ctx.moveTo(x + 16, y + 10); ctx.lineTo(x + 16, y + 24); ctx.stroke();
  ctx.fillStyle = COLORS.tanukiBody;
  ctx.beginPath();
  ctx.arc(x + TILE / 2, y + 4, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#000';
  ctx.beginPath(); ctx.ellipse(x + 13, y + 3, 3, 2, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(x + 20, y + 3, 3, 2, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = COLORS.tanukiDark;
  if (frame % 2 === 0) { ctx.fillRect(x + 6, y + 24, 8, 6); ctx.fillRect(x + 18, y + 24, 8, 6); }
  else { ctx.fillRect(x + 4, y + 24, 8, 6); ctx.fillRect(x + 20, y + 24, 8, 6); }
  drawHitFlash(x + 4, y, 24, 30, hitFlash);
}

function drawCuervo(x, y, frame, hitFlash) {
  const flap = frame % 2 === 0 ? 6 : -4;
  ctx.fillStyle = COLORS.cuervoBody;
  ctx.beginPath();
  ctx.ellipse(x + TILE / 2, y + 14, 12, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + 8, y + 14);
  ctx.lineTo(x - 6, y + 14 + flap);
  ctx.lineTo(x + 10, y + 20);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + 24, y + 14);
  ctx.lineTo(x + 38, y + 14 + flap);
  ctx.lineTo(x + 22, y + 20);
  ctx.fill();
  ctx.fillStyle = COLORS.cuervoBeak;
  ctx.beginPath();
  ctx.moveTo(x + TILE / 2 + 8, y + 10);
  ctx.lineTo(x + TILE / 2 + 16, y + 12);
  ctx.lineTo(x + TILE / 2 + 8, y + 14);
  ctx.fill();
  ctx.fillStyle = '#E74C3C';
  ctx.fillRect(x + 8, y + 6, 14, 3);
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(x + TILE / 2 + 4, y + 10, 2, 0, Math.PI * 2); ctx.fill();
  drawHitFlash(x - 4, y + 4, 46, 20, hitFlash);
}

// ==========================================
// JEFES — cada uno con torso, brazos, piernas y arma propios
// ==========================================
function bossTelegraphAlpha(b) {
  if (b.state !== 'telegraph') return 0;
  return 0.35 + Math.abs(Math.sin(frameCount * 0.6)) * 0.45;
}

function bossBob(b) {
  return b.flying ? 0 : Math.abs(Math.sin(frameCount * 0.08 + b.hp * 0.1)) * 2;
}

// contorno pulsante de aviso: no tapa el dibujo del jefe como un relleno lo haría
function drawTelegraphOutline(x, y, w, h, flash, color) {
  if (flash <= 0) return;
  ctx.save();
  ctx.strokeStyle = `rgba(${color},${flash})`;
  ctx.lineWidth = 4;
  ctx.strokeRect(x - 5, y - 5, w + 10, h + 10);
  ctx.restore();
}

// ---- 1. Oni de Bambú: ogro musculoso con maza de bambú ----
function drawOniBambu(b) {
  const { x, y, w, h } = b;
  const bob = bossBob(b);
  const legSwing = Math.sin(frameCount * 0.12) * 3;

  // piernas
  ctx.fillStyle = COLORS.oniDark;
  ctx.fillRect(x + w * 0.28, y + h * 0.72 + bob, w * 0.16, h * 0.26 - legSwing);
  ctx.fillRect(x + w * 0.56, y + h * 0.72 + bob, w * 0.16, h * 0.26 + legSwing);
  ctx.fillStyle = '#2E3B1E';
  ctx.fillRect(x + w * 0.26, y + h * 0.94 + bob, w * 0.2, h * 0.07);
  ctx.fillRect(x + w * 0.54, y + h * 0.94 + bob, w * 0.2, h * 0.07);

  // brazo trasero + maza (detrás del torso)
  ctx.save();
  ctx.translate(x + w * 0.78, y + h * 0.42 + bob);
  ctx.rotate(-0.6 + Math.sin(frameCount * 0.1) * 0.15);
  ctx.fillStyle = COLORS.oniDark;
  ctx.fillRect(-5, 0, 10, w * 0.4);
  ctx.fillStyle = '#8A6A3A';
  ctx.fillRect(-4, w * 0.36, 8, w * 0.32);
  ctx.fillStyle = '#5FAE4C';
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.arc(Math.cos(i * 1.3) * 9, w * 0.62 + Math.sin(i * 1.3) * 9, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // torso
  ctx.fillStyle = COLORS.oniDark;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.22, y + h * 0.78 + bob);
  ctx.quadraticCurveTo(x + w * 0.12, y + h * 0.4 + bob, x + w * 0.3, y + h * 0.22 + bob);
  ctx.quadraticCurveTo(x + w * 0.5, y + h * 0.12 + bob, x + w * 0.7, y + h * 0.22 + bob);
  ctx.quadraticCurveTo(x + w * 0.88, y + h * 0.4 + bob, x + w * 0.78, y + h * 0.78 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = COLORS.oniBody;
  ctx.beginPath();
  ctx.ellipse(x + w * 0.5, y + h * 0.5 + bob, w * 0.28, h * 0.28, 0, 0, Math.PI * 2);
  ctx.fill();
  // línea de músculo
  ctx.strokeStyle = COLORS.oniDark; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x + w * 0.5, y + h * 0.3 + bob); ctx.lineTo(x + w * 0.5, y + h * 0.68 + bob); ctx.stroke();
  ctx.lineWidth = 1;

  // faja
  ctx.fillStyle = COLORS.sash;
  ctx.fillRect(x + w * 0.22, y + h * 0.66 + bob, w * 0.56, h * 0.08);

  // brazo delantero
  ctx.fillStyle = COLORS.oniBody;
  ctx.beginPath(); ctx.ellipse(x + w * 0.16, y + h * 0.5 + bob, w * 0.09, h * 0.16, -0.3, 0, Math.PI * 2); ctx.fill();

  // cabeza
  ctx.fillStyle = COLORS.oniBody;
  ctx.beginPath(); ctx.ellipse(x + w * 0.5, y + h * 0.14 + bob, w * 0.22, h * 0.14, 0, 0, Math.PI * 2); ctx.fill();

  // cuernos
  ctx.fillStyle = COLORS.oniHorn;
  ctx.beginPath(); ctx.moveTo(x + w * 0.36, y + h * 0.06 + bob); ctx.lineTo(x + w * 0.3, y - h * 0.08 + bob); ctx.lineTo(x + w * 0.44, y + h * 0.08 + bob); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x + w * 0.64, y + h * 0.06 + bob); ctx.lineTo(x + w * 0.7, y - h * 0.08 + bob); ctx.lineTo(x + w * 0.56, y + h * 0.08 + bob); ctx.fill();

  // cejas y ojos
  ctx.strokeStyle = '#2E3B1E'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(x + w * 0.36, y + h * 0.1 + bob); ctx.lineTo(x + w * 0.44, y + h * 0.13 + bob); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + w * 0.64, y + h * 0.1 + bob); ctx.lineTo(x + w * 0.56, y + h * 0.13 + bob); ctx.stroke();
  ctx.lineWidth = 1;
  ctx.fillStyle = '#B71C1C';
  ctx.beginPath(); ctx.ellipse(x + w * 0.4, y + h * 0.15 + bob, 4, 3, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(x + w * 0.6, y + h * 0.15 + bob, 4, 3, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(x + w * 0.4, y + h * 0.14 + bob, 1.2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + w * 0.6, y + h * 0.14 + bob, 1.2, 0, Math.PI * 2); ctx.fill();

  // boca con colmillos
  ctx.fillStyle = '#2E1A12';
  ctx.beginPath(); ctx.ellipse(x + w * 0.5, y + h * 0.21 + bob, w * 0.13, h * 0.035, 0, 0, Math.PI); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.moveTo(x + w * 0.42, y + h * 0.21 + bob); ctx.lineTo(x + w * 0.4, y + h * 0.26 + bob); ctx.lineTo(x + w * 0.45, y + h * 0.22 + bob); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x + w * 0.58, y + h * 0.21 + bob); ctx.lineTo(x + w * 0.6, y + h * 0.26 + bob); ctx.lineTo(x + w * 0.55, y + h * 0.22 + bob); ctx.fill();

  drawTelegraphOutline(x, y, w, h, bossTelegraphAlpha(b), '255,80,80');
  drawHitFlash(x, y, w, h, b.hitFlash > 0);
}

// ---- 2. Kitsune Sombra: espíritu zorro envuelto en un manto ----
function drawKitsuneSombra(b) {
  const { x, y, w, h } = b;
  const bob = bossBob(b);
  const sway = Math.sin(frameCount * 0.06) * 4;

  // colas
  for (let i = -1; i <= 1; i++) {
    ctx.strokeStyle = COLORS.kitsuneAccent;
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + w * 0.5, y + h * 0.62 + bob);
    ctx.quadraticCurveTo(x + w * 0.5 + i * 28 + sway, y + h * 0.85 + bob, x + w * 0.5 + i * 24, y + h * 1.05 + bob);
    ctx.stroke();
    ctx.lineCap = 'butt';
  }
  ctx.lineWidth = 1;

  // manto (cuerpo triangular, más ancho abajo)
  ctx.fillStyle = COLORS.kitsuneBody;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.5, y + h * 0.2 + bob);
  ctx.quadraticCurveTo(x + w * 0.14 + sway * 0.3, y + h * 0.5 + bob, x + w * 0.1, y + h * 0.92 + bob);
  ctx.lineTo(x + w * 0.9, y + h * 0.92 + bob);
  ctx.quadraticCurveTo(x + w * 0.86 - sway * 0.3, y + h * 0.5 + bob, x + w * 0.5, y + h * 0.2 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = COLORS.kitsuneAccent; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(x + w * 0.5, y + h * 0.28 + bob); ctx.lineTo(x + w * 0.5, y + h * 0.86 + bob); ctx.stroke();
  ctx.lineWidth = 1;

  // brazos/mangas con orbe morado
  ctx.fillStyle = COLORS.kitsuneBody;
  ctx.beginPath(); ctx.ellipse(x + w * 0.22, y + h * 0.68 + bob, 7, 12, 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(x + w * 0.78, y + h * 0.68 + bob, 7, 12, -0.3, 0, Math.PI * 2); ctx.fill();
  const glow = 0.5 + Math.abs(Math.sin(frameCount * 0.1)) * 0.4;
  ctx.fillStyle = `rgba(178,102,255,${glow})`;
  ctx.beginPath(); ctx.arc(x + w * 0.78, y + h * 0.8 + bob, 6, 0, Math.PI * 2); ctx.fill();

  // cabeza de zorro (hocico puntiagudo)
  ctx.fillStyle = COLORS.kitsuneBody;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.5, y + h * 0.03 + bob);
  ctx.quadraticCurveTo(x + w * 0.3, y + h * 0.05 + bob, x + w * 0.28, y + h * 0.2 + bob);
  ctx.quadraticCurveTo(x + w * 0.34, y + h * 0.34 + bob, x + w * 0.5, y + h * 0.36 + bob);
  ctx.quadraticCurveTo(x + w * 0.66, y + h * 0.34 + bob, x + w * 0.72, y + h * 0.2 + bob);
  ctx.quadraticCurveTo(x + w * 0.7, y + h * 0.05 + bob, x + w * 0.5, y + h * 0.03 + bob);
  ctx.fill();
  // hocico
  ctx.beginPath();
  ctx.moveTo(x + w * 0.5, y + h * 0.22 + bob);
  ctx.lineTo(x + w * 0.42, y + h * 0.32 + bob);
  ctx.lineTo(x + w * 0.58, y + h * 0.32 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#1A1220';
  ctx.beginPath(); ctx.arc(x + w * 0.5, y + h * 0.3 + bob, 1.6, 0, Math.PI * 2); ctx.fill();

  // orejas puntiagudas
  ctx.fillStyle = COLORS.kitsuneBody;
  ctx.beginPath(); ctx.moveTo(x + w * 0.3, y + h * 0.08 + bob); ctx.lineTo(x + w * 0.22, y - h * 0.1 + bob); ctx.lineTo(x + w * 0.42, y + h * 0.1 + bob); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x + w * 0.7, y + h * 0.08 + bob); ctx.lineTo(x + w * 0.78, y - h * 0.1 + bob); ctx.lineTo(x + w * 0.58, y + h * 0.1 + bob); ctx.fill();
  ctx.fillStyle = COLORS.kitsuneAccent;
  ctx.beginPath(); ctx.moveTo(x + w * 0.29, y + h * 0.06 + bob); ctx.lineTo(x + w * 0.25, y - h * 0.04 + bob); ctx.lineTo(x + w * 0.37, y + h * 0.08 + bob); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x + w * 0.71, y + h * 0.06 + bob); ctx.lineTo(x + w * 0.75, y - h * 0.04 + bob); ctx.lineTo(x + w * 0.63, y + h * 0.08 + bob); ctx.fill();

  // ojos rasgados brillantes
  ctx.fillStyle = '#FFE24D';
  ctx.beginPath(); ctx.ellipse(x + w * 0.38, y + h * 0.18 + bob, 4, 2.2, -0.2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(x + w * 0.62, y + h * 0.18 + bob, 4, 2.2, 0.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1A1220';
  ctx.beginPath(); ctx.ellipse(x + w * 0.38, y + h * 0.18 + bob, 1.4, 2, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(x + w * 0.62, y + h * 0.18 + bob, 1.4, 2, 0, 0, Math.PI * 2); ctx.fill();

  drawTelegraphOutline(x, y, w, h, bossTelegraphAlpha(b), '178,102,255');
  drawHitFlash(x, y, w, h, b.hitFlash > 0);
}

// ---- 3. Gólem de Jade: coloso de piedra tallada ----
function drawGolemJade(b) {
  const { x, y, w, h } = b;
  const bob = bossBob(b) * 0.6;

  // piernas de bloque
  ctx.fillStyle = COLORS.golemDark;
  ctx.fillRect(x + w * 0.22, y + h * 0.74 + bob, w * 0.2, h * 0.24);
  ctx.fillRect(x + w * 0.58, y + h * 0.74 + bob, w * 0.2, h * 0.24);
  ctx.fillStyle = '#243F37';
  ctx.fillRect(x + w * 0.2, y + h * 0.94 + bob, w * 0.24, h * 0.06);
  ctx.fillRect(x + w * 0.56, y + h * 0.94 + bob, w * 0.24, h * 0.06);

  // brazo "martillo" (más grande, un lado)
  ctx.fillStyle = COLORS.golemDark;
  ctx.fillRect(x + w * 0.02, y + h * 0.3 + bob, w * 0.18, h * 0.42);
  ctx.fillStyle = COLORS.golemBody;
  ctx.fillRect(x - w * 0.06, y + h * 0.24 + bob, w * 0.3, h * 0.2);
  ctx.strokeStyle = COLORS.golemDark; ctx.lineWidth = 2;
  ctx.strokeRect(x - w * 0.06, y + h * 0.24 + bob, w * 0.3, h * 0.2);
  ctx.lineWidth = 1;

  // brazo normal
  ctx.fillStyle = COLORS.golemDark;
  ctx.fillRect(x + w * 0.8, y + h * 0.32 + bob, w * 0.16, h * 0.36);

  // torso en bloques apilados
  ctx.fillStyle = COLORS.golemDark;
  ctx.fillRect(x + w * 0.15, y + h * 0.22 + bob, w * 0.7, h * 0.56);
  ctx.fillStyle = COLORS.golemBody;
  ctx.fillRect(x + w * 0.19, y + h * 0.26 + bob, w * 0.62, h * 0.48);
  ctx.strokeStyle = COLORS.golemDark; ctx.lineWidth = 2.5;
  ctx.strokeRect(x + w * 0.19, y + h * 0.26 + bob, w * 0.62, h * 0.48);
  ctx.beginPath(); ctx.moveTo(x + w * 0.19, y + h * 0.5 + bob); ctx.lineTo(x + w * 0.81, y + h * 0.5 + bob); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + w * 0.5, y + h * 0.26 + bob); ctx.lineTo(x + w * 0.5, y + h * 0.74 + bob); ctx.stroke();
  ctx.lineWidth = 1;
  // musgo
  ctx.fillStyle = 'rgba(95,168,147,0.55)';
  ctx.beginPath(); ctx.arc(x + w * 0.28, y + h * 0.34 + bob, 6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + w * 0.7, y + h * 0.62 + bob, 5, 0, Math.PI * 2); ctx.fill();

  // núcleo de jade brillante en el pecho
  const glow = 0.6 + Math.abs(Math.sin(frameCount * 0.08)) * 0.4;
  ctx.fillStyle = `rgba(223,247,238,${glow})`;
  ctx.beginPath(); ctx.arc(x + w * 0.5, y + h * 0.44 + bob, 7, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = COLORS.golemDark; ctx.lineWidth = 2; ctx.stroke(); ctx.lineWidth = 1;

  // cabeza pequeña entre los hombros
  ctx.fillStyle = COLORS.golemBody;
  ctx.fillRect(x + w * 0.36, y + h * 0.06 + bob, w * 0.28, h * 0.18);
  ctx.strokeStyle = COLORS.golemDark; ctx.lineWidth = 2;
  ctx.strokeRect(x + w * 0.36, y + h * 0.06 + bob, w * 0.28, h * 0.18);
  ctx.lineWidth = 1;
  ctx.fillStyle = `rgba(223,247,238,${glow})`;
  ctx.fillRect(x + w * 0.4, y + h * 0.11 + bob, w * 0.08, h * 0.04);
  ctx.fillRect(x + w * 0.52, y + h * 0.11 + bob, w * 0.08, h * 0.04);

  drawTelegraphOutline(x, y, w, h, bossTelegraphAlpha(b), '120,255,220');
  drawHitFlash(x, y, w, h, b.hitFlash > 0);
}

// ---- 4. Dragón Blanco: sierpe alada ----
function drawDragonBlanco(b) {
  const { x, y, w, h } = b;
  const wingFlap = Math.sin(frameCount * 0.2) * 12;
  const tailWag = Math.sin(frameCount * 0.1) * 8;

  // cola serpenteante
  ctx.strokeStyle = COLORS.dragonBody; ctx.lineWidth = 10; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + w * 0.25, y + h * 0.6);
  ctx.quadraticCurveTo(x - w * 0.05, y + h * 0.55 + tailWag, x - w * 0.16, y + h * 0.3 + tailWag);
  ctx.stroke();
  ctx.lineCap = 'butt'; ctx.lineWidth = 1;

  // alas
  ctx.fillStyle = COLORS.dragonAccent;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.55, y + h * 0.35);
  ctx.lineTo(x + w * 0.4, y - h * 0.25 - wingFlap);
  ctx.lineTo(x + w * 0.72, y - h * 0.05 - wingFlap);
  ctx.lineTo(x + w * 0.68, y + h * 0.3);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(x + w * 0.55, y + h * 0.35); ctx.lineTo(x + w * 0.5, y - h * 0.1 - wingFlap); ctx.stroke();

  ctx.fillStyle = COLORS.dragonAccent;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.55, y + h * 0.35);
  ctx.lineTo(x + w * 0.7, y - h * 0.3 - wingFlap);
  ctx.lineTo(x + w * 1.02, y - h * 0.02 - wingFlap);
  ctx.lineTo(x + w * 0.85, y + h * 0.32);
  ctx.closePath();
  ctx.fill();

  // patas con garras
  ctx.fillStyle = COLORS.dragonAccent;
  [0.42, 0.58].forEach(px => {
    ctx.fillRect(x + w * px, y + h * 0.72, w * 0.06, h * 0.22);
    ctx.beginPath(); ctx.moveTo(x + w * px - 2, y + h * 0.94); ctx.lineTo(x + w * px - 5, y + h); ctx.lineTo(x + w * px + 2, y + h * 0.95); ctx.fill();
  });

  // cuerpo
  ctx.fillStyle = COLORS.dragonBody;
  ctx.beginPath(); ctx.ellipse(x + w * 0.5, y + h * 0.58, w * 0.24, h * 0.3, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = COLORS.dragonAccent; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(x + w * 0.5, y + h * 0.32); ctx.lineTo(x + w * 0.5, y + h * 0.84); ctx.stroke();
  ctx.lineWidth = 1;

  // cuello + cabeza
  ctx.fillStyle = COLORS.dragonBody;
  ctx.beginPath(); ctx.ellipse(x + w * 0.42, y + h * 0.26, w * 0.13, h * 0.16, -0.3, 0, Math.PI * 2); ctx.fill();
  // hocico
  ctx.beginPath();
  ctx.moveTo(x + w * 0.3, y + h * 0.2);
  ctx.lineTo(x + w * 0.14, y + h * 0.24);
  ctx.lineTo(x + w * 0.3, y + h * 0.3);
  ctx.fill();
  // cuernos
  ctx.strokeStyle = COLORS.dragonAccent; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x + w * 0.4, y + h * 0.14); ctx.lineTo(x + w * 0.32, y - h * 0.02); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + w * 0.46, y + h * 0.12); ctx.lineTo(x + w * 0.4, y - h * 0.04); ctx.stroke();
  ctx.lineWidth = 1;
  // ojo
  ctx.fillStyle = '#1A5A7A';
  ctx.beginPath(); ctx.arc(x + w * 0.34, y + h * 0.2, 2.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(x + w * 0.335, y + h * 0.195, 0.9, 0, Math.PI * 2); ctx.fill();

  drawTelegraphOutline(x, y, w, h, bossTelegraphAlpha(b), '150,220,255');
  drawHitFlash(x, y, w, h, b.hitFlash > 0);
}

// ---- 5. El Shogún Carmesí: samurái con armadura completa ----
function drawShogunCarmesi(b) {
  const { x, y, w, h } = b;
  const bob = bossBob(b);
  const cape = Math.sin(frameCount * 0.1) * 5;

  // capa
  ctx.fillStyle = COLORS.shogunDark;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.28, y + h * 0.3 + bob);
  ctx.quadraticCurveTo(x + w * 0.1 + cape, y + h * 0.65 + bob, x + w * 0.18 + cape, y + h * 0.98 + bob);
  ctx.lineTo(x + w * 0.4, y + h * 0.98 + bob);
  ctx.lineTo(x + w * 0.34, y + h * 0.32 + bob);
  ctx.closePath();
  ctx.fill();

  // piernas / hakama
  ctx.fillStyle = COLORS.shogunDark;
  ctx.fillRect(x + w * 0.3, y + h * 0.72 + bob, w * 0.16, h * 0.26);
  ctx.fillRect(x + w * 0.56, y + h * 0.72 + bob, w * 0.16, h * 0.26);
  ctx.fillStyle = '#1A1414';
  ctx.fillRect(x + w * 0.28, y + h * 0.94 + bob, w * 0.2, h * 0.06);
  ctx.fillRect(x + w * 0.54, y + h * 0.94 + bob, w * 0.2, h * 0.06);

  // brazo con katana en alto
  ctx.save();
  ctx.translate(x + w * 0.82, y + h * 0.42 + bob);
  ctx.rotate(-1.1);
  ctx.fillStyle = COLORS.shogunBody;
  ctx.fillRect(-5, -4, 10, w * 0.3);
  ctx.strokeStyle = COLORS.katanaBlade; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(0, w * 0.24); ctx.lineTo(0, w * 0.24 + 30); ctx.stroke();
  ctx.fillStyle = COLORS.katanaHilt;
  ctx.fillRect(-3, w * 0.24 - 6, 6, 8);
  ctx.lineWidth = 1;
  ctx.restore();

  // brazo trasero (escudo/mano libre)
  ctx.fillStyle = COLORS.shogunBody;
  ctx.beginPath(); ctx.ellipse(x + w * 0.2, y + h * 0.48 + bob, 6, 11, 0.2, 0, Math.PI * 2); ctx.fill();

  // torso / armadura (do)
  ctx.fillStyle = COLORS.shogunBody;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.3, y + h * 0.28 + bob);
  ctx.lineTo(x + w * 0.7, y + h * 0.28 + bob);
  ctx.lineTo(x + w * 0.76, y + h * 0.74 + bob);
  ctx.lineTo(x + w * 0.24, y + h * 0.74 + bob);
  ctx.closePath();
  ctx.fill();
  // placas doradas del peto
  ctx.fillStyle = COLORS.shogunGold;
  for (let i = 0; i < 3; i++) ctx.fillRect(x + w * 0.28, y + h * (0.36 + i * 0.11) + bob, w * 0.44, 4);
  // hombreras
  ctx.fillStyle = COLORS.shogunDark;
  ctx.beginPath(); ctx.ellipse(x + w * 0.26, y + h * 0.32 + bob, 9, 6, 0.2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(x + w * 0.74, y + h * 0.32 + bob, 9, 6, -0.2, 0, Math.PI * 2); ctx.fill();

  // casco kabuto con cuernos
  ctx.fillStyle = COLORS.shogunDark;
  ctx.beginPath(); ctx.moveTo(x + w * 0.5, y - h * 0.02 + bob); ctx.lineTo(x + w * 0.14, y + h * 0.24 + bob); ctx.lineTo(x + w * 0.86, y + h * 0.24 + bob); ctx.fill();
  ctx.fillStyle = COLORS.shogunGold;
  ctx.beginPath(); ctx.moveTo(x + w * 0.5, y - h * 0.16 + bob); ctx.lineTo(x + w * 0.38, y + h * 0.02 + bob); ctx.lineTo(x + w * 0.5, y - h * 0.02 + bob); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x + w * 0.5, y - h * 0.16 + bob); ctx.lineTo(x + w * 0.62, y + h * 0.02 + bob); ctx.lineTo(x + w * 0.5, y - h * 0.02 + bob); ctx.fill();
  ctx.beginPath(); ctx.arc(x + w * 0.5, y + h * 0.12 + bob, 3.5, Math.PI, 0); ctx.fill();

  // máscara facial (menpo) con expresión feroz
  ctx.fillStyle = '#E8B8A8';
  ctx.beginPath(); ctx.ellipse(x + w * 0.5, y + h * 0.2 + bob, w * 0.14, h * 0.1, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = COLORS.shogunDark; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x + w * 0.4, y + h * 0.17 + bob); ctx.lineTo(x + w * 0.46, y + h * 0.19 + bob); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + w * 0.6, y + h * 0.17 + bob); ctx.lineTo(x + w * 0.54, y + h * 0.19 + bob); ctx.stroke();
  ctx.lineWidth = 1;
  ctx.fillStyle = '#8C1C2B';
  ctx.beginPath(); ctx.ellipse(x + w * 0.44, y + h * 0.2 + bob, 2.6, 3, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(x + w * 0.56, y + h * 0.2 + bob, 2.6, 3, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = COLORS.shogunDark; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x + w * 0.44, y + h * 0.26 + bob); ctx.lineTo(x + w * 0.56, y + h * 0.26 + bob); ctx.stroke();
  ctx.lineWidth = 1;

  drawTelegraphOutline(x, y, w, h, bossTelegraphAlpha(b), '255,60,60');
  if (b.phase >= 2) {
    ctx.strokeStyle = 'rgba(255,194,77,0.85)'; ctx.lineWidth = 3;
    ctx.strokeRect(x - 4, y - 4, w + 8, h + 8);
    ctx.lineWidth = 1;
  }
  drawHitFlash(x, y, w, h, b.hitFlash > 0);
}

const BOSS_DRAW = {
  oni_bambu: drawOniBambu,
  kitsune_sombra: drawKitsuneSombra,
  golem_jade: drawGolemJade,
  dragon_blanco: drawDragonBlanco,
  shogun_carmesi: drawShogunCarmesi,
};

function drawBoss(b) {
  if (b.state === 'dead') return;
  const fn = BOSS_DRAW[b.id];
  if (!fn) return;
  ctx.save();
  if (b.dir === -1) {
    ctx.translate(b.x + b.w, b.y);
    ctx.scale(-1, 1);
    ctx.translate(-b.x, -b.y);
  }
  fn(b);
  ctx.restore();
}

// ---- Peligros del jefe ----
function drawBossHazard(hz) {
  if (hz.kind === 'shockwave') {
    ctx.fillStyle = COLORS.hazard;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.ellipse(hz.x + hz.w / 2, hz.y + hz.h / 2, hz.w / 2, hz.h / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  } else if (hz.kind === 'projectile') {
    ctx.save();
    ctx.translate(hz.x + hz.w / 2, hz.y + hz.h / 2);
    ctx.rotate(frameCount * 0.3);
    ctx.fillStyle = COLORS.hazard;
    ctx.beginPath();
    ctx.moveTo(0, -7); ctx.lineTo(7, 0); ctx.lineTo(0, 7); ctx.lineTo(-7, 0);
    ctx.fill();
    ctx.restore();
  } else if (hz.kind === 'spike') {
    if (hz.phase === 'warn') {
      ctx.fillStyle = `rgba(255,226,77,${0.35 + Math.abs(Math.sin(frameCount * 0.5)) * 0.4})`;
      ctx.fillRect(hz.x, 13 * TILE - 4, hz.w, 4);
    } else {
      ctx.fillStyle = COLORS.hazard;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(hz.x + i * (hz.w / 3), hz.y + hz.h);
        ctx.lineTo(hz.x + i * (hz.w / 3) + hz.w / 6, hz.y);
        ctx.lineTo(hz.x + (i + 1) * (hz.w / 3), hz.y + hz.h);
        ctx.fill();
      }
    }
  }
}

// ==========================================
// TILES — sala de dojo, no plataformas de fontanero
// ==========================================
function drawGroundTile(x, y) {
  const lvl = LEVEL_META[currentLevel];
  ctx.fillStyle = lvl.groundColor;
  ctx.fillRect(x, y, TILE, TILE);
  // vetas de madera del suelo (tablones verticales)
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(x + TILE * 0.33, y); ctx.lineTo(x + TILE * 0.33, y + TILE); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + TILE * 0.66, y); ctx.lineTo(x + TILE * 0.66, y + TILE); ctx.stroke();
  if (y === 13 * TILE || !isSolid(getTile(x, y - TILE))) {
    ctx.fillStyle = lvl.groundTop;
    ctx.fillRect(x, y, TILE, 3);
  }
  ctx.strokeStyle = 'rgba(0,0,0,0.28)';
  ctx.strokeRect(x + 0.5, y + 0.5, TILE - 1, TILE - 1);
}

function drawWallTile(x, y) {
  const lvl = LEVEL_META[currentLevel];
  ctx.fillStyle = COLORS.wall;
  ctx.fillRect(x, y, TILE, TILE);
  ctx.strokeStyle = COLORS.wallLine;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, TILE - 1, TILE - 1);
  // panel de madera con marco
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.strokeRect(x + 6, y + 6, TILE - 12, TILE - 12);
  ctx.fillStyle = lvl.groundTop;
  ctx.globalAlpha = 0.12;
  ctx.fillRect(x + 6, y + 6, TILE - 12, TILE - 12);
  ctx.globalAlpha = 1;
}

function drawCrateTile(x, y) {
  ctx.fillStyle = COLORS.brick;
  ctx.fillRect(x, y, TILE, TILE);
  // vetas de madera
  ctx.strokeStyle = COLORS.brickLine;
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(x + 6, y + 4); ctx.lineTo(x + 6, y + TILE - 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + TILE - 6, y + 4); ctx.lineTo(x + TILE - 6, y + TILE - 4); ctx.stroke();
  // cinchas / refuerzos de esquina
  ctx.strokeStyle = '#3A2410';
  ctx.lineWidth = 3;
  ctx.strokeRect(x + 3, y + 3, TILE - 6, TILE - 6);
  ctx.lineWidth = 1;
  ctx.fillStyle = '#3A2410';
  [[2, 2], [TILE - 6, 2], [2, TILE - 6], [TILE - 6, TILE - 6]].forEach(([cx, cy]) => ctx.fillRect(x + cx, y + cy, 4, 4));
}

function drawLanternTile(x, y, key) {
  const active = carrotBlocks.has(key);
  // cordón
  ctx.strokeStyle = active ? '#8A5A34' : '#444';
  ctx.beginPath(); ctx.moveTo(x + TILE / 2, y); ctx.lineTo(x + TILE / 2, y + 4); ctx.stroke();
  ctx.fillStyle = active ? COLORS.lantern : '#5a5a5a';
  ctx.beginPath();
  ctx.moveTo(x + 4, y + 5);
  ctx.lineTo(x + TILE - 4, y + 5);
  ctx.quadraticCurveTo(x + TILE, y + TILE / 2, x + TILE - 4, y + TILE - 5);
  ctx.lineTo(x + 4, y + TILE - 5);
  ctx.quadraticCurveTo(x, y + TILE / 2, x + 4, y + 5);
  ctx.fill();
  ctx.strokeStyle = active ? COLORS.lanternDark : '#333';
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 2, y + 2, TILE - 4, 2);
  ctx.strokeRect(x + 2, y + TILE - 4, TILE - 4, 2);
  ctx.lineWidth = 1;
  // borla
  ctx.fillStyle = active ? COLORS.lanternDark : '#333';
  ctx.beginPath(); ctx.arc(x + TILE / 2, y + TILE - 2, 2, 0, Math.PI * 2); ctx.fill();
  if (active) {
    ctx.fillStyle = COLORS.lanternMark;
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🥕', x + TILE / 2, y + TILE / 2 + 1);
  }
}

function drawToriiTile(x, y) {
  const color = gateOpen ? COLORS.toriiWood : COLORS.gateLocked;
  const darkColor = gateOpen ? COLORS.toriiDark : '#33292A';
  ctx.fillStyle = color;
  ctx.fillRect(x + 13, y, 6, TILE);
  if (y === 5 * TILE) {
    ctx.fillStyle = color;
    ctx.fillRect(x - 16, y - 6, 48, 8);
    ctx.fillRect(x - 12, y + 4, 40, 6);
    ctx.fillStyle = darkColor;
    ctx.fillRect(x - 4, y - 6, 8, 18);
    if (!gateOpen) {
      ctx.strokeStyle = COLORS.gateChain;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x - 10, y + 20); ctx.lineTo(x + 18, y + 60); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + 18, y + 20); ctx.lineTo(x - 10, y + 60); ctx.stroke();
      ctx.lineWidth = 1;
    } else {
      const glow = 0.4 + Math.abs(Math.sin(frameCount * 0.05)) * 0.4;
      ctx.fillStyle = `rgba(255,194,77,${glow})`;
      ctx.beginPath(); ctx.arc(x + 16, y + 40, 26, 0, Math.PI * 2); ctx.fill();
    }
  }
}

// ---- Coleccionables y proyectiles ----
function drawCarrot(x, y) {
  const stretch = Math.abs(Math.sin(frameCount * 0.1));
  ctx.save();
  ctx.translate(x + 8, y + 8);
  ctx.scale(stretch * 0.7 + 0.4, 1);
  ctx.fillStyle = '#FF8F3D';
  ctx.beginPath();
  ctx.moveTo(0, -8);
  ctx.lineTo(5, 8);
  ctx.lineTo(-5, 8);
  ctx.fill();
  ctx.fillStyle = '#4FA84A';
  ctx.fillRect(-3, -10, 6, 5);
  ctx.restore();
}

function drawShuriken(x, y) {
  const rot = frameCount * 0.5;
  const xmasSnowflake = Boolean(window.LeoAdvent && window.LeoAdvent.hasReward('ninjaparty_santa_rabbit'));
  ctx.save();
  ctx.translate(x + 8, y + 8);
  ctx.rotate(rot);
  ctx.fillStyle = xmasSnowflake ? '#7EEEFF' : '#FF8F3D';
  const blades = xmasSnowflake ? 6 : 4;
  for (let i = 0; i < blades; i++) {
    ctx.save();
    ctx.rotate(((Math.PI * 2) / blades) * i);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(9, 2);
    ctx.lineTo(0, 9);
    ctx.lineTo(-2, 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = xmasSnowflake ? '#FFFFFF' : '#4FA84A';
  ctx.beginPath(); ctx.arc(0, 0, 2.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// ==========================================
// FONDOS POR TEMA (sala cerrada, sin colinas de fontanero)
// ==========================================
function drawCloud(x, y, scale, color) {
  ctx.fillStyle = color || COLORS.cloud;
  ctx.globalAlpha = 0.9;
  ctx.beginPath();
  ctx.arc(x, y, 20 * scale, 0, Math.PI * 2);
  ctx.arc(x + 25 * scale, y - 5 * scale, 25 * scale, 0, Math.PI * 2);
  ctx.arc(x + 50 * scale, y, 20 * scale, 0, Math.PI * 2);
  ctx.arc(x + 25 * scale, y + 5 * scale, 18 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function drawBambooCluster(x, y) {
  for (let i = 0; i < 3; i++) {
    const bx = x + i * 14;
    const bh = 60 - i * 10;
    ctx.fillStyle = COLORS.bamboo;
    ctx.fillRect(bx, y - bh, 6, bh);
    ctx.fillStyle = COLORS.bambooRing;
    for (let ry = y - bh + 10; ry < y; ry += 16) ctx.fillRect(bx, ry, 6, 2);
  }
}

function drawMountains(baseY, roomW, color1, color2) {
  ctx.fillStyle = color1;
  ctx.beginPath();
  ctx.moveTo(0, baseY);
  ctx.lineTo(roomW * 0.12, baseY - 70);
  ctx.lineTo(roomW * 0.24, baseY - 20);
  ctx.lineTo(roomW * 0.4, baseY - 95);
  ctx.lineTo(roomW * 0.55, baseY - 30);
  ctx.lineTo(roomW * 0.7, baseY - 80);
  ctx.lineTo(roomW * 0.86, baseY - 15);
  ctx.lineTo(roomW, baseY - 60);
  ctx.lineTo(roomW, baseY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = color2;
  ctx.beginPath();
  ctx.moveTo(0, baseY);
  ctx.lineTo(roomW * 0.18, baseY - 40);
  ctx.lineTo(roomW * 0.34, baseY - 8);
  ctx.lineTo(roomW * 0.5, baseY - 55);
  ctx.lineTo(roomW * 0.66, baseY - 12);
  ctx.lineTo(roomW * 0.82, baseY - 45);
  ctx.lineTo(roomW, baseY - 10);
  ctx.lineTo(roomW, baseY);
  ctx.closePath();
  ctx.fill();
}

function drawBackground() {
  const lvl = LEVEL_META[currentLevel];
  const theme = lvl.theme;
  const groundY = 13 * TILE;
  const roomW = ROOM_WIDTH * TILE;

  if (theme === 'bamboo') {
    drawCloud(120, 50, 1.0); drawCloud(560, 38, 0.8);
    drawMountains(groundY, roomW, '#2E5E45', '#3F7A56');
    drawBambooCluster(50, groundY);
    drawBambooCluster(roomW - 66, groundY);
  } else if (theme === 'village') {
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 40; i++) {
      const sx = (i * 137 + 20) % roomW;
      const sy = (i * 71 + 10) % (groundY - 20);
      ctx.globalAlpha = 0.3 + (i % 5) * 0.12;
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#1A1226';
    ctx.beginPath(); ctx.moveTo(0, 60); ctx.lineTo(70, 10); ctx.lineTo(140, 60); ctx.fill();
    ctx.beginPath(); ctx.moveTo(roomW - 140, 60); ctx.lineTo(roomW - 70, 10); ctx.lineTo(roomW, 60); ctx.fill();
    const glow = 0.5 + Math.sin(frameCount * 0.05) * 0.3;
    ctx.fillStyle = `rgba(255,140,60,${glow})`;
    ctx.beginPath(); ctx.arc(70, 70, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(roomW - 70, 70, 5, 0, Math.PI * 2); ctx.fill();
  } else if (theme === 'cave') {
    ctx.fillStyle = '#5FE0C0';
    for (let i = 0; i < 40; i++) {
      const sx = (i * 151 + 30) % roomW;
      const sy = (i * 83 + 20) % groundY;
      ctx.globalAlpha = 0.15 + (i % 4) * 0.15 + Math.sin(frameCount * 0.05 + i) * 0.08;
      ctx.fillRect(sx, sy, 3, 3);
    }
    ctx.globalAlpha = 1;
  } else if (theme === 'snow') {
    drawCloud(140, 50, 1.0, '#fff'); drawCloud(560, 42, 0.85, '#fff');
    drawMountains(groundY, roomW, '#D8E8F4', '#EFF7FF');
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 50; i++) {
      const sx = (i * 97 + frameCount * (1 + (i % 3))) % roomW;
      const sy = (i * 113 + frameCount * (1.5 + i % 2)) % groundY;
      ctx.fillRect(sx, sy, 2, 2);
    }
  } else if (theme === 'castle') {
    [70, roomW - 70].forEach(bx => {
      ctx.fillStyle = '#3A2A38';
      ctx.fillRect(bx, groundY - 90, 6, 90);
      const glow = 0.4 + Math.sin(frameCount * 0.1 + bx) * 0.3;
      ctx.fillStyle = `rgba(255,140,60,${glow})`;
      ctx.beginPath(); ctx.arc(bx + 3, groundY - 90, 6, 0, Math.PI * 2); ctx.fill();
    });
  } else if (theme === 'lava') {
    for (let x = 0; x < roomW; x += 64) {
      ctx.fillStyle = `rgba(255,${60 + Math.sin(frameCount * 0.05 + x * 0.01) * 40},0,0.3)`;
      ctx.fillRect(x, groundY + 22, 64, 42);
    }
  }
}

// ---- Render principal ----
function render() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const lvl = LEVEL_META[currentLevel];
  const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
  gradient.addColorStop(0, lvl.skyTop);
  gradient.addColorStop(1, lvl.skyBottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  drawBackground();

  for (let y = 0; y < LEVEL_HEIGHT; y++) {
    for (let x = 0; x < LEVEL_WIDTH; x++) {
      const tile = levelMap[y][x];
      if (!tile) continue;
      const px = x * TILE, py = y * TILE;
      switch (tile) {
        case 1: drawGroundTile(px, py); break;
        case 2: drawCrateTile(px, py); break;
        case 3: drawLanternTile(px, py, `${y},${x}`); break;
        case 6: drawToriiTile(px, py); break;
        case 7: drawWallTile(px, py); break;
      }
    }
  }

  carrots.forEach(c => { if (!c.collected) drawCarrot(c.x, c.y); });
  shurikens.forEach(s => drawShuriken(s.x, s.y));
  bossHazards.forEach(hz => drawBossHazard(hz));

  enemies.forEach(e => {
    if (!e.alive) return;
    if (e.type === 'sombra') drawSombra(e.x, e.y, e.hitFlash > 0);
    else if (e.type === 'tanuki') drawTanuki(e.x, e.y, animFrame, e.hitFlash > 0);
    else drawCuervo(e.x, e.y, animFrame, e.hitFlash > 0);
  });

  if (boss) drawBoss(boss);

  particles.forEach(p => {
    if (p.type === 'carrot') drawCarrot(p.x, p.y);
    else if (p.type === 'splinter') { ctx.fillStyle = COLORS.brick; ctx.fillRect(p.x, p.y, 8, 8); }
    else if (p.type === 'poof') {
      ctx.fillStyle = `rgba(255,255,255,${p.life / 30})`;
      const s = Math.max(0, 30 - p.life) * 1.4;
      ctx.beginPath(); ctx.arc(p.x + 16, p.y + 16, s, 0, Math.PI * 2); ctx.fill();
    }
  });

  if (player.invincible <= 0 || Math.floor(player.invincible / 4) % 2 === 0) {
    drawPlayer(player.x, player.y, player.dir, player.walkFrame, player.katana);
  }
}

// ==========================================
// ENTRADA: TECLADO Y TÁCTIL/RATÓN
// ==========================================

const actions = { Left: false, Right: false, Jump: false, Katana: false, Shuriken: false };

const KEY_MAP = {
  ArrowLeft: 'Left',
  ArrowRight: 'Right',
  ArrowUp: 'Jump',
  Space: 'Katana',
  KeyD: 'Shuriken',
};

window.addEventListener('keydown', e => {
  const action = KEY_MAP[e.code];
  if (action) {
    actions[action] = true;
    if (gameState === 'game') e.preventDefault();
  }
  if (e.code === 'Escape' && gameState === 'game') togglePause();
});

window.addEventListener('keyup', e => {
  const action = KEY_MAP[e.code];
  if (action) actions[action] = false;
});

function markTouch() {
  document.body.classList.add('touch');
  window.removeEventListener('touchstart', markTouch);
}
window.addEventListener('touchstart', markTouch, { once: true, passive: true });

function bindHoldButton(el, action) {
  if (!el) return;
  const press = e => { e.preventDefault(); actions[action] = true; };
  const release = e => { e.preventDefault(); actions[action] = false; };
  el.addEventListener('pointerdown', press);
  el.addEventListener('pointerup', release);
  el.addEventListener('pointercancel', release);
  el.addEventListener('pointerleave', release);
}

function setupTouchControls() {
  bindHoldButton(document.getElementById('btnTouchLeft'), 'Left');
  bindHoldButton(document.getElementById('btnTouchRight'), 'Right');
  bindHoldButton(document.getElementById('btnTouchJump'), 'Jump');
  bindHoldButton(document.getElementById('btnTouchKatana'), 'Katana');
  bindHoldButton(document.getElementById('btnTouchShuriken'), 'Shuriken');
}

// ==========================================
// ENTRADA: TECLADO Y TÁCTIL/RATÓN
// ==========================================

const actions = { Up: false, Down: false, Left: false, Right: false, Katana: false, Shuriken: false, Punch: false, Blade: false };

const KEY_MAP = {
  ArrowUp: 'Up',
  ArrowDown: 'Down', KeyS: 'Down',
  ArrowLeft: 'Left', KeyA: 'Left',
  ArrowRight: 'Right',
  Space: 'Katana',
  KeyE: 'Shuriken',
  KeyW: 'Punch',
  KeyT: 'Blade',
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
  bindHoldButton(document.getElementById('btnTouchUp'), 'Up');
  bindHoldButton(document.getElementById('btnTouchDown'), 'Down');
  bindHoldButton(document.getElementById('btnTouchLeft'), 'Left');
  bindHoldButton(document.getElementById('btnTouchRight'), 'Right');
  bindHoldButton(document.getElementById('btnTouchKatana'), 'Katana');
  bindHoldButton(document.getElementById('btnTouchShuriken'), 'Shuriken');
  bindHoldButton(document.getElementById('btnTouchPunch'), 'Punch');
  bindHoldButton(document.getElementById('btnTouchBlade'), 'Blade');
}

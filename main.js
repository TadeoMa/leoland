/* =============================================
   RENDER PROJECTS FROM projects.js (+ JUEGO NAVIDEÑO SI DESBLOQUEADO)
============================================= */
function renderProjectsGrid() {
  const grid = document.getElementById('projects-grid');
  if (!grid || typeof projects === 'undefined') return;
  grid.innerHTML = '';

  const list = projects.filter(function (p) { return p.enable !== false; }).slice();

  // Si está activa la temporada (< 1 de febrero) y se abrió el Día 1, mostrar el nuevo juego temporal
  if (window.LeoAdvent && LeoAdvent.hasReward('xmas_game')) {
    list.unshift({
      nombre: 'Operación Polo Norte',
      imagen: 'img/projects/navidad.svg',
      enlace: 'navidad/index.html',
      seasonal: true,
      enable: true
    });
  }

  list.forEach(function (p) {
    const card = document.createElement('a');
    card.className = 'project-card' + (p.seasonal ? ' project-card--seasonal' : '');
    card.href = p.enlace;
    if (p.enlace && p.enlace !== '#') {
      card.target = '_blank';
      card.rel = 'noopener';
    }

    if (p.seasonal) {
      const badge = document.createElement('span');
      badge.className = 'seasonal-ribbon';
      badge.textContent = '🎄 HASTA 31 ENE';
      card.appendChild(badge);
    }

    const img = document.createElement('img');
    img.src = p.imagen || 'img/projects/placeholder.svg';
    img.alt = p.nombre;

    const label = document.createElement('p');
    label.className = 'card-label';
    label.textContent = p.nombre;

    card.appendChild(img);
    card.appendChild(label);
    grid.appendChild(card);
  });
}

renderProjectsGrid();

/* =============================================
   CALENDARIO DE ADVIENTO LEOLAND
============================================= */
(function () {
  const section = document.getElementById('adviento');
  if (!section || !window.LeoAdvent) return;

  // El 1 de febrero (o fuera de temporada), el calendario desaparece por completo
  if (!LeoAdvent.isSeasonActive()) {
    section.hidden = true;
    section.remove();
    return;
  }

  section.hidden = false;
  const grid = document.getElementById('advent-grid');
  const progressEl = document.getElementById('advent-progress');
  const toastEl = document.getElementById('advent-toast');
  const lightsEl = document.getElementById('advent-lights');
  const modal = document.getElementById('advent-modal');
  const modalDay = document.getElementById('advent-modal-day');
  const modalIcon = document.getElementById('advent-modal-icon');
  const modalGame = document.getElementById('advent-modal-game');
  const modalTitle = document.getElementById('advent-modal-title');
  const modalDesc = document.getElementById('advent-modal-desc');
  const modalPlay = document.getElementById('advent-modal-play');
  const modalOk = document.getElementById('advent-modal-ok');
  const modalClose = document.getElementById('advent-modal-close');

  // Crear bombillas navideñas
  if (lightsEl) {
    for (let i = 0; i < 16; i++) {
      const b = document.createElement('span');
      b.className = 'advent-bulb';
      lightsEl.appendChild(b);
    }
  }

  let audioCtx = null;
  function playChiptune(type) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      const now = audioCtx.currentTime;
      if (type === 'unlock') {
        const notes = [523.25, 659.25, 783.99, 1046.5];
        notes.forEach(function (freq, idx) {
          const osc = audioCtx.createOscillator();
          const gain = audioCtx.createGain();
          osc.type = 'square';
          osc.frequency.setValueAtTime(freq, now + idx * 0.08);
          gain.gain.setValueAtTime(0.08, now + idx * 0.08);
          gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.18);
          osc.connect(gain);
          gain.connect(audioCtx.destination);
          osc.start(now + idx * 0.08);
          osc.stop(now + idx * 0.08 + 0.19);
        });
      } else if (type === 'locked') {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(170, now);
        osc.frequency.linearRampToValueAtTime(120, now + 0.14);
        gain.gain.setValueAtTime(0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now);
        osc.stop(now + 0.16);
      }
    } catch (_) {}
  }

  let toastTimer = null;
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.hidden = true;
    }, 3600);
  }

  function applyGalacticXmasDecor() {
    const avatarBox = document.getElementById('leo-avatar-box');
    if (!avatarBox) return;
    const existing = avatarBox.querySelector('.leo-santa-hat');
    if (LeoAdvent.hasReward('leoland_galactic_xmas')) {
      if (!existing) {
        const hat = document.createElement('span');
        hat.className = 'leo-santa-hat';
        hat.textContent = '🎅';
        hat.setAttribute('aria-hidden', 'true');
        avatarBox.appendChild(hat);
      }
    } else if (existing) {
      existing.remove();
    }
  }

  function openRewardModal(info, newlyOpened) {
    if (!modal || !info) return;
    modalDay.textContent = (newlyOpened ? '🎉 ¡DÍA ' : '🎄 DÍA ') + info.day + (newlyOpened ? ' DESBLOQUEADO!' : '');
    modalIcon.textContent = info.icon;
    modalGame.textContent = info.game;
    modalTitle.textContent = info.title;
    modalDesc.textContent = info.desc;
    if (info.gameLink) {
      modalPlay.href = info.gameLink;
      modalPlay.hidden = false;
    } else {
      modalPlay.hidden = true;
    }
    modal.hidden = false;
  }

  function closeRewardModal() {
    if (modal) modal.hidden = true;
  }

  if (modalOk) modalOk.addEventListener('click', closeRewardModal);
  if (modalClose) modalClose.addEventListener('click', closeRewardModal);
  if (modal) {
    modal.addEventListener('click', function (e) {
      if (e.target === modal) closeRewardModal();
    });
  }

  function renderAdventDoors() {
    grid.innerHTML = '';
    const openedCount = LeoAdvent.getOpenedCount();
    if (progressEl) {
      progressEl.textContent = '🎁 ' + openedCount + ' / 24';
    }

    LeoAdvent.DAYS.forEach(function (item) {
      const opened = LeoAdvent.isDayOpened(item.day);
      const canOpen = LeoAdvent.canOpenDay(item.day);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'advent-door' +
        (item.day === 24 ? ' advent-door--day24' : '') +
        (opened ? ' advent-door--opened' : (canOpen ? ' advent-door--ready' : ' advent-door--locked'));

      const num = document.createElement('span');
      num.className = 'advent-door__num';
      num.textContent = 'Día ' + item.day;

      const icon = document.createElement('span');
      icon.className = 'advent-door__icon';
      icon.textContent = opened ? item.icon : (canOpen ? '🎁' : '🔒');

      const tag = document.createElement('span');
      tag.className = 'advent-door__tag';
      tag.textContent = opened ? item.game : (canOpen ? '¡ABRIR!' : item.day + ' DIC');

      btn.appendChild(num);
      btn.appendChild(icon);
      btn.appendChild(tag);

      btn.addEventListener('click', function () {
        if (!LeoAdvent.canOpenDay(item.day)) {
          playChiptune('locked');
          btn.classList.remove('advent-door--shake');
          void btn.offsetWidth;
          btn.classList.add('advent-door--shake');
          showToast('🔒 ¡Todavía no! La puerta del Día ' + item.day + ' se abre el ' + item.day + ' de diciembre.');
          return;
        }
        const res = LeoAdvent.openDay(item.day);
        if (res.ok) {
          playChiptune('unlock');
          renderAdventDoors();
          renderProjectsGrid();
          applyGalacticXmasDecor();
          openRewardModal(res.dayInfo, res.newlyOpened);
        }
      });

      grid.appendChild(btn);
    });
  }

  renderAdventDoors();
  applyGalacticXmasDecor();
})();

/* =============================================
   STARS (+ SNOWFLAKES IN XMAS SEASON) BACKGROUND
============================================= */
(function () {
  const canvas = document.getElementById('stars-canvas');
  const ctx = canvas.getContext('2d');
  let stars = [];
  let snowflakes = [];
  const seasonActive = Boolean(window.LeoAdvent && LeoAdvent.isSeasonActive());

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = document.documentElement.scrollHeight;
    initStars();
  }

  function initStars() {
    stars = [];
    const count = Math.floor((canvas.width * canvas.height) / 3000);
    for (let i = 0; i < count; i++) {
      stars.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        r: Math.random() * 1.5 + 0.5,
        alpha: Math.random() * 0.7 + 0.3,
        speed: Math.random() * 0.005 + 0.002,
        phase: Math.random() * Math.PI * 2
      });
    }
    snowflakes = [];
    if (seasonActive) {
      const snowCount = Math.min(90, Math.floor(canvas.width / 16));
      for (let j = 0; j < snowCount; j++) {
        snowflakes.push({
          x: Math.random() * canvas.width,
          y: Math.random() * canvas.height,
          size: Math.random() > 0.6 ? 3 : 2,
          vy: Math.random() * 0.55 + 0.25,
          vx: (Math.random() - 0.5) * 0.35
        });
      }
    }
  }

  function draw(time) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const s of stars) {
      const a = s.alpha * (0.6 + 0.4 * Math.sin(time * s.speed + s.phase));
      ctx.fillStyle = `rgba(255,255,255,${a})`;
      ctx.fillRect(Math.floor(s.x), Math.floor(s.y), Math.ceil(s.r), Math.ceil(s.r));
    }
    if (seasonActive) {
      const extraFestive = window.LeoAdvent && LeoAdvent.hasReward('leoland_galactic_xmas');
      for (let i = 0; i < snowflakes.length; i++) {
        const f = snowflakes[i];
        f.y += f.vy;
        f.x += f.vx + Math.sin(time * 0.001 + i) * 0.15;
        if (f.y > canvas.height) { f.y = -4; f.x = Math.random() * canvas.width; }
        if (f.x < 0) f.x = canvas.width;
        if (f.x > canvas.width) f.x = 0;
        ctx.fillStyle = extraFestive && i % 5 === 0 ? 'rgba(255,214,90,0.8)' : 'rgba(205,238,255,0.75)';
        ctx.fillRect(Math.floor(f.x), Math.floor(f.y), f.size, f.size);
      }
    }
    requestAnimationFrame(draw);
  }

  window.addEventListener('resize', resize);
  resize();
  requestAnimationFrame(draw);
})();

/* =============================================
   SMOOTH SCROLL NAV
============================================= */
document.querySelectorAll('.nav a').forEach(link => {
  link.addEventListener('click', function (e) {
    e.preventDefault();
    const target = document.querySelector(this.getAttribute('href'));
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    document.querySelectorAll('.nav a').forEach(l => l.classList.remove('active'));
    this.classList.add('active');
  });
});

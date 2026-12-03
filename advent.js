/* =========================================================================
   LEOLAND - CALENDARIO DE ADVIENTO Y TEMPORADA DE NAVIDAD (advent.js)
   Activo desde el 1 de diciembre hasta el 31 de enero.
   El 1 de febrero a las 00:00 se desactiva y limpia automáticamente todo
   el contenido navideño (calendario, juego nuevo, niveles y recompensas).
========================================================================= */
(function (global) {
  'use strict';

  var STORAGE_KEY = 'leoland_advent_2026';
  var PURGED_KEY = 'leoland_advent_purged_2027';

  // Ventana oficial de la temporada navideña: 1 dic 2026 -> 1 feb 2027 (exclusivo)
  var SEASON_START = new Date(2026, 11, 1, 0, 0, 0, 0); // 1 de diciembre de 2026
  var SEASON_END = new Date(2027, 1, 1, 0, 0, 0, 0);    // 1 de febrero de 2027 (00:00)

  var DAYS = [
    {
      day: 1,
      rewardId: 'xmas_game',
      game: 'Nuevo Juego',
      gameLink: 'navidad/index.html',
      icon: '🛷',
      title: '¡Nuevo Juego: Operación Polo Norte!',
      desc: 'Estrena el juego exclusivo de Navidad de LeoLand: pilota el Trineo-Cohete, reparte regalos en bases lunares y esquiva meteoritos helados. (Disponible hasta el 1 de febrero).'
    },
    {
      day: 2,
      rewardId: 'sushi_xmas_salmon',
      game: 'Sushi Family',
      gameLink: 'sushi/index.html',
      icon: '🍣',
      title: 'Nigiri de Salmón Navideño',
      desc: '¡Desbloquea en Sushi Family el clásico Nigiri de Salmón con gorrito de Navidad! Es mucho más poderoso: tiene doble salto, +1 vida extra, más velocidad y Torbellino Invernal.'
    },
    {
      day: 3,
      rewardId: 'ninja_elfo',
      game: 'Ninja Enemy',
      gameLink: 'ninja-enemy/index.html',
      icon: '🧝',
      title: 'Nuevo Héroe: ¡Ninja Elfo!',
      desc: '¡Desbloquea al Ninja Elfo en el Dojo de Ninja Enemy! Traje esmeralda, gorrito de Navidad, gran salto y ataque mágico de Ráfaga Élfica.'
    },
    {
      day: 4,
      rewardId: 'ninja_coins_1000',
      game: 'Ninja Enemy',
      gameLink: 'ninja-enemy/index.html',
      icon: '🪙',
      title: '¡Cofre de 1.000 Monedas Ninja!',
      desc: '¡Recibes 1.000 monedas de oro al instante en Ninja Enemy para gastar en la tienda del Dojo!'
    },
    {
      day: 5,
      rewardId: 'snake_candy_skin',
      game: 'Snake Neón',
      gameLink: 'snake/index.html',
      icon: '🍬',
      title: 'Skin Bastón de Caramelo',
      desc: 'Tu serpiente en Snake Neón viste rayas rojas y blancas luminosas con gorrito de Papá Noel.'
    },
    {
      day: 6,
      rewardId: 'dino_reindeer_skin',
      game: 'Dino Aventura',
      gameLink: 'dinoaventura/index.html',
      icon: '🦌',
      title: 'Dino Reno + Bloques Regalo',
      desc: 'Dino luce cuernos de reno, nariz roja brillante y gorrito navideño, ¡y los bloques "?" son cajas de regalo con doble puntuación!'
    },
    {
      day: 7,
      rewardId: 'piano_carols_pack',
      game: 'Tu Piano',
      gameLink: 'tu-piano/index.html',
      icon: '🎹',
      title: 'Pack de Villancicos de Navidad',
      desc: 'Desbloquea "Noche de Paz", "Campana sobre Campana" y "Feliz Navidad" para aprender y tocar en Tu Piano.'
    },
    {
      day: 8,
      rewardId: 'starcat_santa_ship',
      game: 'Star Cat',
      gameLink: 'starcat/space-war/space-war.html',
      icon: '🐱',
      title: 'Nave Santa-Cat + Doble Láser',
      desc: 'En Star Cat (Space War), tu nave gatuna lleva gorro navideño, nieva en la galaxia y disparas doble láser rojo y verde.'
    },
    {
      day: 9,
      rewardId: 'minimine_gift_pack',
      game: 'Minimine',
      gameLink: 'minimine/index.html',
      icon: '🎁',
      title: 'Cofre Riqueza + Bosque Nevado',
      desc: 'Recibe +500 monedas, +15 diamantes y +8 esmeraldas en Minimine, gorro navideño para tu personaje y nieve cayendo en el mundo.'
    },
    {
      day: 10,
      rewardId: 'fireland_polar_cannon',
      game: 'Fire Land',
      gameLink: 'fire-land/index.html',
      icon: '❄️',
      title: 'Nueva Arma: Cañón Polar',
      desc: 'Desbloquea desde el nivel 1 el Cañón Polar (tecla 8) en Fire Land: dispara ráfagas heladas triples con estrellas doradas.'
    },
    {
      day: 11,
      rewardId: 'ninjaparty_santa_rabbit',
      game: 'Ninja Party',
      gameLink: 'ninja-party/index.html',
      icon: '🐰',
      title: 'Coneja Noel + Shuriken Helado',
      desc: 'Traje navideño para Rabbit Ninja, shurikens de copo de nieve y +1 corazón dorado extra en cada partida.'
    },
    {
      day: 12,
      rewardId: 'chess_winter_theme',
      game: 'Ajedrez LeoLand',
      gameLink: 'ajedrez/index.html',
      icon: '♟️',
      title: 'Tablero Helado y Rey Noel',
      desc: 'Desbloquea el tema visual invernal para el tablero, avatares navideños de perfil y el Rey Stickman vestido de Papá Noel.'
    },
    {
      day: 13,
      rewardId: 'sushi_xmas_level',
      game: 'Sushi Family',
      gameLink: 'sushi/index.html',
      icon: '🏔️',
      title: 'Nivel Navidad: Expreso Polar',
      desc: 'Nuevo nivel especial en la sección Eventos de Sushi Family a toda velocidad bajo la nieve nocturna.'
    },
    {
      day: 14,
      rewardId: 'dino_xmas_level',
      game: 'Dino Aventura',
      gameLink: 'dinoaventura/index.html',
      icon: '⛄',
      title: 'Nivel Navidad: Mundo Polo Norte',
      desc: 'Un nuevo nivel helado exclusivo lleno de plataformas nevadas, saltos acrobáticos y bandera navideña en Dino Aventura.'
    },
    {
      day: 15,
      rewardId: 'snake_blizzard_level',
      game: 'Snake Neón',
      gameLink: 'snake/index.html',
      icon: '🌨️',
      title: 'Modo Ventisca + Regalos Dorados',
      desc: 'Activa la arena helada nevada en Snake Neón donde aparecen Regalos Dorados que valen +30 puntos y calman la velocidad.'
    },
    {
      day: 16,
      rewardId: 'piano_sleigh_bells',
      game: 'Tu Piano',
      gameLink: 'tu-piano/index.html',
      icon: '🔔',
      title: 'Instrumento Cascabeles + Luces',
      desc: 'Nuevo sonido mágico de Celesta y Cascabeles de Trineo y guirnalda de luces navideñas sobre el piano.'
    },
    {
      day: 17,
      rewardId: 'starcat_yeti_mode',
      game: 'Star Cat',
      gameLink: 'starcat/escape-monster/escape-monster.html',
      icon: '👾',
      title: 'Escape del Yeti + Dulces Mágicos',
      desc: 'En Escape Monster, el monstruo se vuelve un Yeti de Hielo y los dulces navideños lo congelan unos instantes.'
    },
    {
      day: 18,
      rewardId: 'chess_xmas_puzzles',
      game: 'Ajedrez LeoLand',
      gameLink: 'ajedrez/index.html',
      icon: '👑',
      title: 'Retos: Jaque Mate de Navidad',
      desc: 'Nuevo capítulo especial de puzzles navideños "El Regalo del Rey" en Ajedrez LeoLand.'
    },
    {
      day: 19,
      rewardId: 'fireland_xmas_level',
      game: 'Fire Land',
      gameLink: 'fire-land/index.html',
      icon: '🤖',
      title: 'Misión Taller Polar + Reno Dron',
      desc: 'Juega la misión especial nevada contra robots navideños y recibe un Reno Dron aliado y +1 escudo de hielo.'
    },
    {
      day: 20,
      rewardId: 'ninjaparty_xmas_boss',
      game: 'Ninja Party',
      gameLink: 'ninja-party/index.html',
      icon: '🐉',
      title: 'Nivel Especial: Shogún de Hielo',
      desc: 'Nueva batalla especial de Navidad en la fortaleza nevada de Ninja Party contra el gran jefe invernal.'
    },
    {
      day: 21,
      rewardId: 'minimine_cane_wings',
      game: 'Minimine',
      gameLink: 'minimine/index.html',
      icon: '⚔️',
      title: 'Espada Caramelo + Alas de Reno',
      desc: 'Obtén la Espada Bastón de Caramelo (¡no se pierde al morir!) y Alas Mágicas de Reno para volar en Minimine.'
    },
    {
      day: 22,
      rewardId: 'ninja_xmas_dojo',
      game: 'Ninja Enemy',
      gameLink: 'ninja-enemy/index.html',
      icon: '🏯',
      title: 'Nivel Navidad: Dojo de Medianoche',
      desc: 'Nuevo escenario especial nevado de Navidad en Ninja Enemy con oleadas festivas y lluvia de monedas.'
    },
    {
      day: 23,
      rewardId: 'leoland_galactic_xmas',
      game: 'LeoLand + Ninja Enemy',
      gameLink: 'ninja-enemy/index.html',
      icon: '🚀',
      title: 'Navidad Galáctica + 500 Monedas',
      desc: 'Decora toda la portada de LeoLand con luces navideñas y copos estelares, ¡más 500 monedas extra para Ninja Enemy!'
    },
    {
      day: 24,
      rewardId: 'xmas_game_finale',
      game: 'Operación Polo Norte',
      gameLink: 'navidad/index.html',
      icon: '🌟',
      title: '¡Gran Final: Trineo Dorado y Rey Escarcha!',
      desc: '¡Feliz Nochebuena! Desbloquea el Trineo Hiper-Dorado con triple disparo estelar y la batalla final contra el Rey Escarcha en Operación Polo Norte.'
    }
  ];

  function getNow() {
    try {
      var sim = sessionStorage.getItem('leoland_advent_sim_date');
      if (sim) {
        var parsed = new Date(sim);
        if (!isNaN(parsed.getTime())) return parsed;
      }
    } catch (_) {}
    return new Date();
  }

  function isExpired(now) {
    var d = now || getNow();
    return d.getTime() >= SEASON_END.getTime();
  }

  function isSeasonActive(now) {
    var d = now || getNow();
    return d.getTime() >= SEASON_START.getTime() && d.getTime() < SEASON_END.getTime();
  }

  // Cuántos días del calendario (0..24) están ya disponibles por fecha
  function getMaxAvailableDay(now) {
    var d = now || getNow();
    if (!isSeasonActive(d)) return 0;
    var year = d.getFullYear();
    var month = d.getMonth(); // 11 = diciembre, 0 = enero
    if (year === 2026 && month === 11) {
      return Math.min(24, Math.max(1, d.getDate()));
    }
    if (year === 2027 && month === 0) {
      return 24; // Durante todo enero los 24 días se pueden abrir y disfrutar
    }
    return 0;
  }

  function loadRawState() {
    var fallback = { openedDays: [], appliedGrants: {} };
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return fallback;
      var parsed = JSON.parse(raw);
      return {
        openedDays: Array.isArray(parsed.openedDays) ? parsed.openedDays : [],
        appliedGrants: (parsed.appliedGrants && typeof parsed.appliedGrants === 'object') ? parsed.appliedGrants : {}
      };
    } catch (_) {
      return fallback;
    }
  }

  function saveRawState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
  }

  // Limpieza total automática a partir del 1 de febrero
  function cleanupIfExpired() {
    var now = getNow();
    if (!isExpired(now)) return false;

    try {
      var hasAdvent = localStorage.getItem(STORAGE_KEY) !== null;
      var alreadyPurged = localStorage.getItem(PURGED_KEY) === '1';
      if (!hasAdvent && alreadyPurged) return true;

      // 1. Borrar estado del calendario y del juego navideño
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem('leoland_xmas_game_save');

      // 2. Sushi Family: quitar Nigiri Navideño y evento polar
      try {
        var sushiUnlocked = JSON.parse(localStorage.getItem('sushi_unlocked_foods') || 'null');
        if (Array.isArray(sushiUnlocked)) {
          sushiUnlocked = sushiUnlocked.filter(function (id) { return id !== 'xmasSalmon'; });
          if (sushiUnlocked.length === 0) sushiUnlocked = ['nigiri'];
          localStorage.setItem('sushi_unlocked_foods', JSON.stringify(sushiUnlocked));
        }
        if (localStorage.getItem('sushi_selected_food') === 'xmasSalmon') {
          localStorage.setItem('sushi_selected_food', 'nigiri');
        }
        var sushiEvents = JSON.parse(localStorage.getItem('sushi_completed_events') || 'null');
        if (Array.isArray(sushiEvents)) {
          sushiEvents = sushiEvents.filter(function (id) { return id !== 'xmas_polar_express'; });
          localStorage.setItem('sushi_completed_events', JSON.stringify(sushiEvents));
        }
        localStorage.removeItem('sushi_best_time_xmas_polar_express');
        localStorage.removeItem('sushi_best_attempts_xmas_polar_express');
      } catch (_) {}

      // 3. Ninja Enemy: quitar selección de Ninja Elfo y monedas temporales sobrantes
      try {
        var ninjaRaw = localStorage.getItem('leoland_ninja_enemy_v1');
        if (ninjaRaw) {
          var ninjaData = JSON.parse(ninjaRaw);
          if (ninjaData && typeof ninjaData === 'object') {
            if (ninjaData.selectedHero === 'elfo') ninjaData.selectedHero = 'azul';
            if (ninjaData.selectedLevelIdx && ninjaData.selectedLevelIdx >= 2) ninjaData.selectedLevelIdx = 0;
            if (typeof ninjaData.xmasBonusGold === 'number' && ninjaData.xmasBonusGold > 0) {
              ninjaData.gold = Math.max(0, (ninjaData.gold || 0) - ninjaData.xmasBonusGold);
            }
            delete ninjaData.xmasBonusGold;
            if ( ninjaData.bestScores ) delete ninjaData.bestScores.xmas_dojo;
            localStorage.setItem('leoland_ninja_enemy_v1', JSON.stringify(ninjaData));
          }
        }
      } catch (_) {}

      // 4. Minimine: limpiar espada navideña y bonus temporal
      try {
        var miniRaw = localStorage.getItem('minimine_save');
        if (miniRaw) {
          var miniData = JSON.parse(miniRaw);
          if (miniData && typeof miniData === 'object') {
            if (miniData.inventory) {
              if (Array.isArray(miniData.inventory.slots)) {
                miniData.inventory.slots = miniData.inventory.slots.map(function (s) {
                  return (s && s.id === 'xmas_cane_sword') ? null : s;
                });
              }
              if (Array.isArray(miniData.inventory.houseStorage)) {
                miniData.inventory.houseStorage = miniData.inventory.houseStorage.map(function (s) {
                  return (s && s.id === 'xmas_cane_sword') ? null : s;
                });
              }
            }
            if (miniData.player && miniData.player.xmasPackClaimed) {
              miniData.player.money = Math.max(0, (miniData.player.money || 0) - 500);
              miniData.player.diamonds = Math.max(0, (miniData.player.diamonds || 0) - 15);
              miniData.player.emeralds = Math.max(0, (miniData.player.emeralds || 0) - 8);
              delete miniData.player.xmasPackClaimed;
            }
            localStorage.setItem('minimine_save', JSON.stringify(miniData));
          }
        }
      } catch (_) {}

      // 5. Fire Land: limpiar arma preferida si era navideña
      try {
        if (localStorage.getItem('fireland_preferred_gun') === 'xmas') {
          localStorage.setItem('fireland_preferred_gun', 'single');
        }
      } catch (_) {}

      // 6. Ajedrez: restaurar avatares navideños y limpiar puzzles temporales
      try {
        var chessProfRaw = localStorage.getItem('leoland_chess_profiles_data');
        if (chessProfRaw) {
          var profs = JSON.parse(chessProfRaw);
          var xmasAvatars = ['🎅', '🦌', '⛄', '🎄'];
          Object.keys(profs || {}).forEach(function (k) {
            var p = profs[k];
            if (p && xmasAvatars.indexOf(p.avatar) !== -1) p.avatar = '♟️';
            if (p && p.solvedPuzzles) {
              ['xmas-1', 'xmas-2', 'xmas-3', 'xmas-4'].forEach(function (pid) {
                delete p.solvedPuzzles[pid];
              });
            }
          });
          localStorage.setItem('leoland_chess_profiles_data', JSON.stringify(profs));
        }
        var chessSolvedRaw = localStorage.getItem('leoland_chess_solved_puzzles');
        if (chessSolvedRaw) {
          var solved = JSON.parse(chessSolvedRaw);
          ['xmas-1', 'xmas-2', 'xmas-3', 'xmas-4'].forEach(function (pid) {
            if (solved) delete solved[pid];
          });
          localStorage.setItem('leoland_chess_solved_puzzles', JSON.stringify(solved));
        }
      } catch (_) {}

      localStorage.setItem(PURGED_KEY, '1');
    } catch (_) {}
    return true;
  }

  function grantNinjaGold(amount, grantKey) {
    var state = loadRawState();
    if (state.appliedGrants[grantKey]) return false;
    try {
      var raw = localStorage.getItem('leoland_ninja_enemy_v1');
      var data = raw ? JSON.parse(raw) : {};
      if (!data || typeof data !== 'object') data = {};
      data.gold = (typeof data.gold === 'number' ? data.gold : 0) + amount;
      data.xmasBonusGold = (typeof data.xmasBonusGold === 'number' ? data.xmasBonusGold : 0) + amount;
      localStorage.setItem('leoland_ninja_enemy_v1', JSON.stringify(data));
      state.appliedGrants[grantKey] = true;
      saveRawState(state);
      return true;
    } catch (_) {
      return false;
    }
  }

  function applyInstantGrants() {
    if (!isSeasonActive()) return;
    var state = loadRawState();
    if (state.openedDays.indexOf(4) !== -1 && !state.appliedGrants.ninja_coins_1000) {
      grantNinjaGold(1000, 'ninja_coins_1000');
    }
    if (state.openedDays.indexOf(23) !== -1 && !state.appliedGrants.ninja_coins_500_day23) {
      grantNinjaGold(500, 'ninja_coins_500_day23');
    }
    // Si ya existe partida de Minimine, aplicar el cofre directamente al abrir la puerta 9
    if (state.openedDays.indexOf(9) !== -1 && !state.appliedGrants.minimine_gift_pack) {
      try {
        var miniRaw = localStorage.getItem('minimine_save');
        if (miniRaw) {
          var miniData = JSON.parse(miniRaw);
          if (miniData && miniData.player) {
            miniData.player.money = (miniData.player.money || 0) + 500;
            miniData.player.diamonds = (miniData.player.diamonds || 0) + 15;
            miniData.player.emeralds = (miniData.player.emeralds || 0) + 8;
            miniData.player.xmasPackClaimed = true;
            localStorage.setItem('minimine_save', JSON.stringify(miniData));
            var latestState = loadRawState();
            latestState.appliedGrants.minimine_gift_pack = true;
            saveRawState(latestState);
          }
        }
      } catch (_) {}
    }
  }

  function isDayOpened(dayNum) {
    if (!isSeasonActive()) return false;
    var maxDay = getMaxAvailableDay();
    if (dayNum < 1 || dayNum > maxDay) return false;
    var state = loadRawState();
    return state.openedDays.indexOf(dayNum) !== -1;
  }

  function canOpenDay(dayNum) {
    if (!isSeasonActive()) return false;
    var maxDay = getMaxAvailableDay();
    return dayNum >= 1 && dayNum <= maxDay;
  }

  function openDay(dayNum) {
    if (!canOpenDay(dayNum)) return { ok: false, reason: 'locked' };
    var state = loadRawState();
    var newlyOpened = false;
    if (state.openedDays.indexOf(dayNum) === -1) {
      state.openedDays.push(dayNum);
      state.openedDays.sort(function (a, b) { return a - b; });
      saveRawState(state);
      try { localStorage.removeItem(PURGED_KEY); } catch (_) {}
      newlyOpened = true;
    }
    applyInstantGrants();
    var info = getDayInfo(dayNum);
    return { ok: true, newlyOpened: newlyOpened, dayInfo: info };
  }

  function getDayInfo(dayNum) {
    for (var i = 0; i < DAYS.length; i++) {
      if (DAYS[i].day === dayNum) return DAYS[i];
    }
    return null;
  }

  function hasReward(rewardId) {
    if (!isSeasonActive()) return false;
    for (var i = 0; i < DAYS.length; i++) {
      if (DAYS[i].rewardId === rewardId) {
        return isDayOpened(DAYS[i].day);
      }
    }
    return false;
  }

  function isGrantApplied(grantKey) {
    if (!isSeasonActive()) return true;
    var state = loadRawState();
    return !!state.appliedGrants[grantKey];
  }

  function markGrantApplied(grantKey) {
    if (!isSeasonActive()) return;
    var state = loadRawState();
    state.appliedGrants[grantKey] = true;
    saveRawState(state);
  }

  function getOpenedCount() {
    if (!isSeasonActive()) return 0;
    var maxDay = getMaxAvailableDay();
    var state = loadRawState();
    return state.openedDays.filter(function (d) { return d >= 1 && d <= maxDay; }).length;
  }

  function getDaysUntilExpiration() {
    var now = getNow();
    var diff = SEASON_END.getTime() - now.getTime();
    if (diff <= 0) return 0;
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  }

  // Ejecutar comprobación de caducidad nada más cargar el script
  cleanupIfExpired();
  if (isSeasonActive()) {
    applyInstantGrants();
  }

  global.LeoAdvent = {
    DAYS: DAYS,
    SEASON_START: SEASON_START,
    SEASON_END: SEASON_END,
    getNow: getNow,
    isSeasonActive: isSeasonActive,
    isExpired: isExpired,
    cleanupIfExpired: cleanupIfExpired,
    getMaxAvailableDay: getMaxAvailableDay,
    canOpenDay: canOpenDay,
    isDayOpened: isDayOpened,
    openDay: openDay,
    getDayInfo: getDayInfo,
    hasReward: hasReward,
    isGrantApplied: isGrantApplied,
    markGrantApplied: markGrantApplied,
    getOpenedCount: getOpenedCount,
    getDaysUntilExpiration: getDaysUntilExpiration
  };
})(window);

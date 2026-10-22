/**
 * Gestor de Modos de Juego y Ajustes Predeterminados para Ajedrez LeoLand
 * Permite guardar la configuración preferida (Modo de reglas, Oponente, Edad, Color, Dificultad)
 * mediante el botón "Guardar Modos de Juego", asegurando que al reabrir el navegador
 * o reiniciar el ordenador se inicie siempre con esa configuración seleccionada.
 * Los cambios temporales en los selectores durante una partida no sobrescriben los ajustes
 * guardados a menos que el usuario pulse explícitamente el botón de guardar.
 */

class GameModesManager {
  static STORAGE_KEY = 'leoland_chess_saved_game_modes';

  static DEFAULT_MODES = {
    rulesMode: 'normal',
    opponentMode: 'ai_fixed',
    color: 'w',
    difficulty: 3,
    age: 8,
    autoFlip: false
  };

  /**
   * Obtiene los modos por defecto iniciales de fábrica
   */
  static getDefaultModes() {
    return { ...this.DEFAULT_MODES };
  }

  /**
   * Recupera los modos guardados del perfil activo o del almacenamiento local
   * @param {Object|null} profile - Perfil activo de ProfileSystem si está disponible
   * @returns {Object} Modos guardados
   */
  static getSavedModes(profile = null) {
    // 1. Prioridad: Modos guardados explícitamente en el perfil activo
    if (profile && profile.savedGameModes && typeof profile.savedGameModes === 'object') {
      return { ...this.DEFAULT_MODES, ...profile.savedGameModes };
    }

    // 2. Comprobar si existe el objeto estructurado en localStorage
    try {
      const raw = localStorage.getItem(this.STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          return { ...this.DEFAULT_MODES, ...parsed };
        }
      }
    } catch (e) {
      console.warn('Error al leer modos de juego guardados en GameModesManager:', e);
    }

    // 3. Fallback a claves históricas individuales
    const legacy = {
      rulesMode: (profile && profile.rulesMode) || localStorage.getItem('leoland_chess_rules_mode') || 'normal',
      opponentMode: (profile && profile.opponentMode) || localStorage.getItem('leoland_chess_opponent_mode') || 'ai_fixed',
      color: (profile && profile.preferredColor) || localStorage.getItem('leoland_chess_selected_color') || 'w',
      difficulty: (profile && profile.difficulty) || parseInt(localStorage.getItem('leoland_chess_difficulty'), 10) || 3,
      age: (profile && profile.age) || 8,
      autoFlip: (profile && profile.autoFlip !== undefined) ? profile.autoFlip : (localStorage.getItem('leoland_chess_autoflip') === 'true')
    };

    return legacy;
  }

  /**
   * Guarda los modos de juego actuales como predeterminados permanentes
   * @param {Object} modes - Objeto con rulesMode, opponentMode, color, difficulty, age, autoFlip
   * @param {Object|null} profile - Perfil activo
   * @param {Object|null} profileSystem - Instancia de ProfileSystem
   * @returns {Object} Objeto guardado
   */
  static saveModes(modes, profile = null, profileSystem = null) {
    const clean = {
      rulesMode: modes.rulesMode || 'normal',
      opponentMode: modes.opponentMode || 'ai_fixed',
      color: modes.color || 'w',
      difficulty: parseInt(modes.difficulty, 10) || 3,
      age: parseInt(modes.age, 10) || 8,
      autoFlip: Boolean(modes.autoFlip),
      savedAt: new Date().toISOString()
    };

    // 1. Guardar en localStorage
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(clean));
      // Actualizar también claves individuales para mantener compatibilidad
      localStorage.setItem('leoland_chess_rules_mode', clean.rulesMode);
      localStorage.setItem('leoland_chess_opponent_mode', clean.opponentMode);
      localStorage.setItem('leoland_chess_selected_color', clean.color);
      localStorage.setItem('leoland_chess_difficulty', String(clean.difficulty));
      localStorage.setItem('leoland_chess_autoflip', String(clean.autoFlip));
    } catch (e) {
      console.warn('Error al guardar modos en localStorage:', e);
    }

    // 2. Guardar en el perfil activo si existe
    if (profileSystem && profile) {
      profileSystem.updateActiveProfile({
        savedGameModes: clean,
        rulesMode: clean.rulesMode,
        opponentMode: clean.opponentMode,
        preferredColor: clean.color,
        difficulty: clean.difficulty,
        age: clean.age,
        autoFlip: clean.autoFlip
      });
    } else if (profile) {
      profile.savedGameModes = clean;
    }

    return clean;
  }

  /**
   * Comprueba si la configuración actual en pantalla coincide con la guardada
   */
  static isCurrentMatchingSaved(current, profile = null) {
    const saved = this.getSavedModes(profile);
    return (
      current.rulesMode === saved.rulesMode &&
      current.opponentMode === saved.opponentMode &&
      current.color === saved.color &&
      parseInt(current.difficulty, 10) === parseInt(saved.difficulty, 10) &&
      parseInt(current.age, 10) === parseInt(saved.age, 10) &&
      Boolean(current.autoFlip) === Boolean(saved.autoFlip)
    );
  }

  /**
   * Genera una descripción amigable en español de los modos guardados
   */
  static getReadableDescription(modes) {
    const modeNames = {
      normal: '⚔️ Combate Total (Sin Tablas)',
      draws_allowed: '⚖️ Normal Clásico (Con Tablas)',
      custom_placement: '🧩 Colocación Libre (Pones las piezas donde quieras)'
    };
    const oppNames = {
      ai_fixed: 'Máquina (Nivel Fijo)',
      ai_adaptive: 'Máquina (Adaptativo)',
      two_players: '2 Jugadores',
      age_mode: `Modo para ${modes.age} años`
    };
    const colorNames = {
      w: 'Blancas ⚪',
      b: 'Negras ⚫',
      random: 'Al Azar 🎲'
    };

    const mName = modeNames[modes.rulesMode] || modes.rulesMode;
    const oName = oppNames[modes.opponentMode] || modes.opponentMode;
    const cName = colorNames[modes.color] || modes.color;

    return `Reglas: ${mName} • Rival: ${oName} • Piezas: ${cName} • Edad: ${modes.age} años`;
  }
}

if (typeof window !== 'undefined') {
  window.GameModesManager = GameModesManager;
}
if (typeof module !== 'undefined' && module.exports) {
  module.exports = GameModesManager;
}


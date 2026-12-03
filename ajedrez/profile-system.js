/**
 * Sistema de Perfiles y Repaso de Partidas para Ajedrez LeoLand
 * Permite múltiples perfiles sin contraseña (para que no se mezclen datos entre jugadores)
 * y almacena el historial completo de partidas con visor interactivo paso a paso.
 */

class ProfileSystem {
  static STORAGE_KEY = 'leoland_chess_profiles_data';
  static ACTIVE_KEY = 'leoland_chess_active_profile_id';

  static AVATARS = [
    '👑', '🦁', '⚡', '⭐', '🚀', '🦄', '🤖', '🧙‍♂️', '🔥', '🐯', '🦅', '🎯', '🐱', '🐼', '🦊',
    ...(window.LeoAdvent && window.LeoAdvent.hasReward('chess_winter_theme') ? ['🎅', '🦌', '⛄', '🎄'] : [])
  ];

  constructor() {
    this.profiles = this.loadAllProfiles();
    this.activeId = this.loadActiveId();

    // Asegurar que exista al menos un perfil
    if (!this.profiles[this.activeId]) {
      const firstId = Object.keys(this.profiles)[0] || this.createDefaultProfile().id;
      this.activeId = firstId;
      this.saveActiveId(firstId);
    }
  }

  loadAllProfiles() {
    try {
      const data = localStorage.getItem(ProfileSystem.STORAGE_KEY);
      if (data) {
        const parsed = JSON.parse(data);
        if (parsed && typeof parsed === 'object' && Object.keys(parsed).length > 0) {
          return parsed;
        }
      }
    } catch (e) {
      console.warn('Error al cargar perfiles:', e);
    }

    const def = this.createDefaultProfile();
    return { [def.id]: def };
  }

  createDefaultProfile() {
    const id = 'prof_default';
    return {
      id,
      name: 'Leo',
      avatar: '👑',
      age: 8,
      birthMonth: 10,
      birthDay: 1,
      createdAt: new Date().toISOString(),
      adaptiveLevel: 3,
      preferredColor: 'w',
      opponentMode: 'ai_fixed',
      rulesMode: 'normal',
      difficulty: 3,
      autoFlip: false,
      boardFlipped: false,
      history: []
    };
  }

  loadActiveId() {
    try {
      const id = localStorage.getItem(ProfileSystem.ACTIVE_KEY);
      if (id) return id;
    } catch (e) {}
    return 'prof_default';
  }

  saveAll() {
    try {
      localStorage.setItem(ProfileSystem.STORAGE_KEY, JSON.stringify(this.profiles));
      localStorage.setItem(ProfileSystem.ACTIVE_KEY, this.activeId);
    } catch (e) {
      console.warn('Error al guardar perfiles:', e);
    }
  }

  saveActiveId(id) {
    this.activeId = id;
    try {
      localStorage.setItem(ProfileSystem.ACTIVE_KEY, id);
    } catch (e) {}
  }

  getActiveProfile() {
    if (!this.profiles[this.activeId]) {
      const keys = Object.keys(this.profiles);
      if (keys.length > 0) {
        this.activeId = keys[0];
      } else {
        const def = this.createDefaultProfile();
        this.profiles[def.id] = def;
        this.activeId = def.id;
      }
      this.saveAll();
    }
    return this.profiles[this.activeId];
  }

  getAllProfiles() {
    return Object.values(this.profiles);
  }

  createProfile(name, avatar = '👑', age = 8, birthMonth = 1, birthDay = 1) {
    const cleanName = (name || '').trim() || 'Jugador';
    const id = 'prof_' + Date.now() + '_' + Math.floor(Math.random() * 1000);
    const newProfile = {
      id,
      name: cleanName,
      avatar: avatar || '👑',
      age: Math.max(3, Math.min(99, parseInt(age, 10) || 8)),
      birthMonth: Math.max(1, Math.min(12, parseInt(birthMonth, 10) || 1)),
      birthDay: Math.max(1, Math.min(31, parseInt(birthDay, 10) || 1)),
      createdAt: new Date().toISOString(),
      adaptiveLevel: 3,
      preferredColor: 'w',
      opponentMode: 'ai_fixed',
      rulesMode: 'normal',
      difficulty: 3,
      autoFlip: false,
      boardFlipped: false,
      history: []
    };

    this.profiles[id] = newProfile;
    this.activeId = id;
    this.saveAll();
    return newProfile;
  }

  switchProfile(id) {
    if (this.profiles[id]) {
      this.activeId = id;
      this.saveActiveId(id);
      return this.profiles[id];
    }
    return null;
  }

  setActiveProfile(id) {
    return this.switchProfile(id);
  }

  updateActiveProfile(updates) {
    const prof = this.getActiveProfile();
    if (!prof) return null;

    Object.assign(prof, updates);
    this.profiles[prof.id] = prof;
    this.saveAll();
    return prof;
  }

  deleteProfile(id) {
    const keys = Object.keys(this.profiles);
    if (keys.length <= 1) {
      return { success: false, message: 'Debe haber al menos un perfil creado.' };
    }

    if (this.profiles[id]) {
      delete this.profiles[id];
      if (this.activeId === id) {
        this.activeId = Object.keys(this.profiles)[0];
        this.saveActiveId(this.activeId);
      }
      this.saveAll();
      return { success: true };
    }
    return { success: false, message: 'Perfil no encontrado.' };
  }

  // ===== GESTIÓN DE HISTORIAL DE PARTIDAS =====
  saveGame(gameRecord) {
    const prof = this.getActiveProfile();
    if (!prof) return;

    if (!Array.isArray(prof.history)) {
      prof.history = [];
    }

    // Insertar partida al principio
    prof.history.unshift(gameRecord);

    // Limitar a las últimas 40 partidas para no saturar localStorage
    if (prof.history.length > 40) {
      prof.history = prof.history.slice(0, 40);
    }

    this.saveAll();
  }

  getGameHistory(profileId = null) {
    const prof = profileId ? this.profiles[profileId] : this.getActiveProfile();
    return (prof && Array.isArray(prof.history)) ? prof.history : [];
  }

  getStats(profileId = null) {
    const history = this.getGameHistory(profileId);
    let wins = 0;
    let losses = 0;
    let draws = 0;

    history.forEach(g => {
      if (g.result === 'win') wins++;
      else if (g.result === 'loss') losses++;
      else if (g.result === 'draw') draws++;
    });

    const total = history.length;
    const winRate = total > 0 ? Math.round((wins / total) * 100) : 0;

    return { total, wins, losses, draws, winRate };
  }
}

if (typeof window !== 'undefined') {
  window.ProfileSystem = ProfileSystem;
}
if (typeof module !== 'undefined' && module.exports) {
  module.exports = ProfileSystem;
}

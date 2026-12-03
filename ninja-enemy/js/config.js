// ============================================================================
// CONFIGURACIÓN GLOBAL, SHINOBIS, ARMAS, HABILIDADES, TIENDA Y GUARDADO
// ============================================================================

const CONFIG = {
  CANVAS_W: 640,
  CANVAS_H: 360,
  WALK_TOP: 210,
  WALK_BOTTOM: 344,
  GRAVITY: 0.48,
  STORAGE_KEY: 'leoland_ninja_enemy_v1',

  // Los 4 Shinobis elegibles
  HEROES: {
    azul: {
      id: 'azul',
      name: 'NINJA KENJI',
      shortName: 'KENJI',
      subtitle: 'Fuerza marcial · Relámpago Azul',
      elementTag: '⚡ ¡IMPACTO RELÁMPAGO!',
      fxColor: '#4df0ff',
      color: '#2b95ff',
      colorLight: '#7cc4ff',
      colorDark: '#124e96',
      speed: 3.15,
      power: 1.22, // Un pelín más fuerte que los demás
      jumpForce: 8.4,
      hasSpecialAbility: false,
      abilityBadge: '💪 MÁS FUERTE · SIN HABILIDAD ESPECIAL',
      abilityDesc: 'Es un pelín más fuerte que los demás en sus golpes. No tiene habilidad especial.',
      spritePrefix: 'azul',
      spritesReady: true
    },
    negro: {
      id: 'negro',
      name: 'NINJA KAITEN',
      shortName: 'KAITEN',
      subtitle: 'Ágil · Cinta Roja · Llama Carmesí',
      elementTag: '🔥 ¡PUÑO ÍGNEO!',
      fxColor: '#ff473d',
      color: '#e62e45',
      colorLight: '#ff7585',
      colorDark: '#262936',
      speed: 3.9, // Más ágil y rápido que los demás
      power: 1.0,
      jumpForce: 8.5,
      hasSpecialAbility: false,
      abilityBadge: '💨 MÁS ÁGIL · SIN HABILIDAD ESPECIAL',
      abilityDesc: 'Es más ágil y veloz que los demás al moverse y correr. No tiene habilidad especial.',
      spritePrefix: 'negro',
      spritesReady: true
    },
    rosa: {
      id: 'rosa',
      name: 'NINJA SAKURA',
      shortName: 'SAKURA',
      subtitle: 'Gran salto · Coleta rubia · Vendaval Sakura',
      elementTag: '🌸 ¡VENDAVAL SAKURA!',
      fxColor: '#ff75c3',
      color: '#f03e8a',
      colorLight: '#ff8cc0',
      colorDark: '#8f174d',
      speed: 3.15,
      power: 1.0,
      jumpForce: 10.8, // La que más alto salta de todos
      hasSpecialAbility: false,
      abilityBadge: '🦘 MAYOR SALTO · SIN HABILIDAD ESPECIAL',
      abilityDesc: 'Es la que más alto salta de todos los personajes. No tiene habilidad especial.',
      spritePrefix: 'rosa',
      spritesReady: true
    },
    morado: {
      id: 'morado',
      name: 'NINJA MORADA',
      shortName: 'MORADA',
      subtitle: 'Ataque aéreo · Pelo negro · Cristal Sombra',
      elementTag: '🔮 ¡CRISTAL SOMBRA!',
      fxColor: '#b866ff',
      color: '#9b4dff',
      colorLight: '#cca1ff',
      colorDark: '#521b99',
      speed: 3.15,
      power: 1.0,
      jumpForce: 8.6,
      hasSpecialAbility: true,
      abilityBadge: '✨ CON HABILIDAD ESPECIAL AUTOMÁTICA',
      abilityDesc: 'Habilidad especial: cuando salta y se pone encima de un villano, lanza un ataque automático que le quita casi toda la vida.',
      spritePrefix: 'morado',
      spritesReady: true
    },
    kata: {
      id: 'kata',
      name: 'NINJA GATO',
      shortName: 'GATO',
      subtitle: 'Gato Blanco · Garras Ninja Letales',
      elementTag: '🐾 ¡GARRAS LETALES!',
      fxColor: '#f1f5f9',
      color: '#cbd5e1',
      colorLight: '#ffffff',
      colorDark: '#334155',
      speed: 3.35,
      power: 1.0,
      jumpForce: 8.8,
      shopItemId: 'hero_kata',
      unlockPrice: 20000,
      hasSpecialAbility: true,
      abilityBadge: '🐾 GARRAS LETALES · PATADA FLOJA',
      abilityDesc: 'Gato blanco con traje ninja negro: sus patadas hacen poco daño, pero sus garras ninja hacen muchísimo daño. Cuesta 20.000 monedas.',
      spritePrefix: 'kata',
      spritesReady: true
    },
    dino: {
      id: 'dino',
      name: 'NINJA DINO',
      shortName: 'DINO',
      subtitle: 'Patada hacia delante · Coletazo · Máscara Negra',
      elementTag: '🦎 ¡COLETAZO JURÁSICO!',
      fxColor: '#84f542',
      color: '#2fb344',
      colorLight: '#7bf179',
      colorDark: '#1b5e28',
      speed: 3.15,
      power: 1.05,
      jumpForce: 8.6,
      shopItemId: 'hero_dino',
      unlockPrice: 30000,
      hasSpecialAbility: true,
      abilityBadge: '🦖 PATADA FRONTAL + COLETAZO CON RECARGA',
      abilityDesc: 'Dinosaurio ninja con máscara negra: da patadas hacia delante y tiene un coletazo que quita muchísima vida (necesita tiempo para recargarse). Cuesta 30.000 monedas.',
      spritePrefix: 'dino',
      spritesReady: true
    },
    elfo: {
      id: 'elfo',
      name: 'NINJA ELFO',
      shortName: 'ELFO',
      subtitle: 'Guardián del Polo Norte · Traje Esmeralda · Gorro Navideño',
      elementTag: '🎄 ¡MAGIA ÉLFICA!',
      fxColor: '#ff3b5c',
      color: '#1fb854',
      colorLight: '#6aff9c',
      colorDark: '#0f6b2e',
      speed: 3.75,
      power: 1.18,
      jumpForce: 10.2,
      adventOnly: true,
      hasSpecialAbility: true,
      abilityBadge: '🎄 BASTÓN POLAR · GOLPE MÁGICO',
      abilityDesc: 'Héroe exclusivo del Calendario de Adviento: rapidísimo, con gran salto y ráfagas mágicas rojas y esmeralda al golpear (disponible hasta el 1 de febrero).',
      spritePrefix: 'elfo',
      spritesReady: true
    }
  },

  // Progresión real de armas hechas hasta ahora:
  // Nivel 1: Puños y Patadas · Nivel 2 (Altar Sagrado): Katanas Gemelas.
  // Los huecos futuros se muestran únicamente con candado (🔒) sin nombre hasta que se creen.
  LOCKED_WEAPON_SLOTS: 4,
  LOCKED_SKILL_SLOTS: 4,

  WEAPONS: [
    {
      id: 'fists',
      name: 'Puños y Patadas',
      icon: '👊',
      unlockLevel: 1,
      dmgMult: 1.0,
      reach: 54,
      energyCost: 0,
      desc: 'Artes marciales desarmadas: jabs rápidos, directo y patada demoledora.'
    },
    {
      id: 'katana',
      name: 'Katanas Gemelas',
      icon: '🗡️',
      unlockLevel: 2,
      requiresAltar: true, // Se consiguen en el Altar Sagrado dentro del Nivel 2!
      dmgMult: 1.38,
      reach: 76,
      energyCost: 0,
      desc: 'Se consiguen en el Altar del Nivel 2 · Cortes veloces y gran alcance.'
    }
  ],

  // Aún no hay habilidades creadas (todos los huecos permanecen bloqueados con 🔒 sin nombre).
  SPECIAL_SKILLS: [],

  // Catálogo de la Tienda del Mercader: solo artículos realmente creados y jugables (las 5 Mascotas Oficiales)
  SHOP_ITEMS: [
    // --- LAS 5 MASCOTAS OFICIALES (1.º Perro y Gato · Después Sushi, Koala y Maki) ---
    {
      id: 'pet_dog',
      category: 'pet',
      categoryLabel: '🐾 1.ª Mascota',
      name: 'Perro Shinobi',
      icon: '🐶',
      spriteKey: 'petDog',
      price: 340,
      petColor: '#fb923c',
      desc: 'Fiel perrito Shiba con cinta azul que corretea contigo y muerde empujando a los enemigos cercanos.'
    },
    {
      id: 'pet_cat',
      category: 'pet',
      categoryLabel: '🐾 2.ª Mascota',
      name: 'Gato Shinobi',
      icon: '🐱',
      spriteKey: 'petCat',
      price: 380,
      petColor: '#fde047',
      desc: 'Gatito ninja con cascabel de la suerte que atrae monedas hacia ti y descubre oro extra en cofres.'
    },
    {
      id: 'pet_sushi',
      category: 'pet',
      categoryLabel: '🐾 3.ª Mascota',
      name: 'Sushi Saltarín',
      icon: '🍣',
      spriteKey: 'petSushi',
      price: 430,
      petColor: '#ff785a',
      desc: 'Nigiri de salmón viviente con cinta ninja que da saltitos detrás de ti y regenera poco a poco tu vida.'
    },
    {
      id: 'pet_koala',
      category: 'pet',
      categoryLabel: '🐾 4.ª Mascota',
      name: 'Koala Maestro',
      icon: '🐨',
      spriteKey: 'petKoala',
      price: 490,
      petColor: '#c084fc',
      desc: 'Koala shinobi que lanza hojas cortantes de eucalipto contra los rivales cercanos cada pocos segundos.'
    },
    {
      id: 'pet_maki',
      category: 'pet',
      categoryLabel: '🐾 5.ª Mascota',
      name: 'Maki Rodante',
      icon: '🍙',
      spriteKey: 'petMaki',
      price: 550,
      petColor: '#4ade80',
      desc: 'Rollito maki con cinta roja que se lanza rodando como un mini-bolo para derribar enemigos cercanos.'
    },
    {
      id: 'hero_kata',
      category: 'hero',
      categoryLabel: '🐾 Personaje Jugable',
      name: 'Ninja Gato',
      icon: '🐱',
      heroPreviewId: 'kata',
      price: 20000,
      desc: 'Gato blanco con traje ninja negro: patadas de poco daño, pero sus garras ninja hacen muchísimo daño.'
    },
    {
      id: 'hero_dino',
      category: 'hero',
      categoryLabel: '🦖 Personaje Jugable',
      name: 'Ninja Dino',
      icon: '🦖',
      heroPreviewId: 'dino',
      price: 30000,
      desc: 'Dinosaurio ninja con máscara negra: da patadas hacia delante y un coletazo devastador que se recarga con el tiempo.'
    }
  ]
};

const SaveManager = (() => {
  const defaultData = {
    selectedHero: 'azul',
    selectedLevelIdx: 0,
    unlockedLevel: 1,
    level1Beaten: false,
    katanaObtained: false,
    equippedWeaponId: 'fists',
    equippedSkillId: null,
    equippedPetId: null,
    ownedItems: [],
    gold: 0,
    bestScores: {},
    crtEnabled: false,
    crtUserSet: false,
    volume: 70,
    muted: false
  };

  function load() {
    try {
      const raw = localStorage.getItem(CONFIG.STORAGE_KEY);
      if (!raw) return { ...defaultData, ownedItems: [], bestScores: {} };
      const parsed = JSON.parse(raw);
      const merged = {
        ...defaultData,
        ...parsed,
        equippedSkillId: null,
        ownedItems: Array.isArray(parsed.ownedItems) ? parsed.ownedItems : [],
        bestScores: (parsed.bestScores && typeof parsed.bestScores === 'object') ? parsed.bestScores : {}
      };
      if (!['fists', 'katana'].includes(merged.equippedWeaponId)) {
        merged.equippedWeaponId = 'fists';
      }
      if (!CONFIG.HEROES[merged.selectedHero]) {
        merged.selectedHero = 'azul';
      }
      merged.gold = Number.isFinite(Number(merged.gold)) ? Math.max(0, Math.floor(Number(merged.gold))) : 0;
      merged.unlockedLevel = Number.isFinite(Number(merged.unlockedLevel)) ? Math.max(1, Math.floor(Number(merged.unlockedLevel))) : 1;
      merged.selectedLevelIdx = Number.isFinite(Number(merged.selectedLevelIdx)) ? Math.max(0, Math.floor(Number(merged.selectedLevelIdx))) : 0;
      if (!parsed.crtUserSet) {
        merged.crtEnabled = false;
      }
      return merged;
    } catch (_) {
      return { ...defaultData, ownedItems: [], bestScores: {} };
    }
  }

  function save(data) {
    try {
      localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(data));
    } catch (_) {}
  }

  return { load, save };
})();

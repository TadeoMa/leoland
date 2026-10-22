/**
 * Sistema de Modo por Edad y Cumpleaños para Ajedrez LeoLand
 * 
 * "tú pones tu edad, empiezas con una partida digna de tu edad y después vas pasando un poquito más difícil.
 * También te va a pedir la fecha del mes de tu cumpleaños para que, cuando sea ese mes, automáticamente ponga una edad más."
 */

class AgeSystem {
  static STORAGE_KEY = 'leoland_chess_age_profile';

  static MONTH_NAMES = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
  ];

  constructor() {
    this.profile = this.loadProfile();
  }

  loadProfile() {
    try {
      const data = localStorage.getItem(AgeSystem.STORAGE_KEY);
      if (data) {
        return JSON.parse(data);
      }
    } catch (e) {
      console.warn('Error loading age profile:', e);
    }

    return {
      enabled: false,
      age: 8,
      birthMonth: 1, // 1 a 12
      birthDay: 1,
      lastBirthdayYearChecked: new Date().getFullYear(),
      tierOffset: 0, // Aumenta con las victorias
      winsAtCurrentTier: 0
    };
  }

  setProfile(prof) {
    if (prof) {
      this.profile.age = prof.age || 8;
      this.profile.birthMonth = prof.birthMonth || 1;
      this.profile.birthDay = prof.birthDay || 1;
      this.profile.lastBirthdayYearChecked = prof.lastBirthdayYearChecked || new Date().getFullYear();
      this.profile.enabled = true;
    }
  }

  saveProfile() {
    try {
      localStorage.setItem(AgeSystem.STORAGE_KEY, JSON.stringify(this.profile));
      if (typeof window !== 'undefined' && window.profileSystem) {
        window.profileSystem.updateActiveProfile({
          age: this.profile.age,
          birthMonth: this.profile.birthMonth,
          birthDay: this.profile.birthDay,
          lastBirthdayYearChecked: this.profile.lastBirthdayYearChecked
        });
      }
    } catch (e) {
      console.warn('Error saving age profile:', e);
    }
  }

  configureProfile(age, birthMonth, birthDay = 1, enable = true) {
    const now = new Date();
    const curYear = now.getFullYear();
    const curMonth = now.getMonth() + 1;
    const curDay = now.getDate();

    // Comprobar si en el año actual ya pasó su cumpleaños
    const birthdayPassedThisYear = (curMonth > birthMonth) || (curMonth === birthMonth && curDay >= birthDay);

    this.profile.age = Math.max(3, Math.min(99, parseInt(age, 10) || 8));
    this.profile.birthMonth = Math.max(1, Math.min(12, parseInt(birthMonth, 10) || 1));
    this.profile.birthDay = Math.max(1, Math.min(31, parseInt(birthDay, 10) || 1));
    this.profile.enabled = !!enable;
    // Si ya pasó el cumpleaños este año, marcamos este año como revisado
    this.profile.lastBirthdayYearChecked = birthdayPassedThisYear ? curYear : (curYear - 1);
    this.profile.tierOffset = 0;
    this.profile.winsAtCurrentTier = 0;

    this.saveProfile();
    return this.profile;
  }

  // Comprueba si ha llegado o pasado el mes/día del cumpleaños para auto-sumar +1 edad
  checkBirthdayCelebration() {
    if (!this.profile.enabled || !this.profile.birthMonth) {
      return { isBirthday: false };
    }

    const now = new Date();
    const curYear = now.getFullYear();
    const curMonth = now.getMonth() + 1;
    const curDay = now.getDate();

    // ¿Ya pasó el mes de cumpleaños en el año actual?
    const hasReachedBirthdayThisYear = (curMonth > this.profile.birthMonth) ||
      (curMonth === this.profile.birthMonth && curDay >= this.profile.birthDay);

    if (hasReachedBirthdayThisYear && curYear > this.profile.lastBirthdayYearChecked) {
      const yearsElapsed = curYear - this.profile.lastBirthdayYearChecked;
      this.profile.age += yearsElapsed;
      this.profile.lastBirthdayYearChecked = curYear;
      this.saveProfile();

      return {
        isBirthday: true,
        newAge: this.profile.age,
        isCurrentMonth: curMonth === this.profile.birthMonth,
        monthName: AgeSystem.MONTH_NAMES[this.profile.birthMonth - 1]
      };
    }

    return { isBirthday: false };
  }

  // Calcula el nivel de IA apropiado según edad + progresión por victorias
  getEffectiveLevel() {
    if (!this.profile.enabled) return 1;

    let baseLevel = 1;
    const age = this.profile.age;

    if (age <= 5) baseLevel = 1;
    else if (age <= 7) baseLevel = 2;
    else if (age <= 9) baseLevel = 3;
    else if (age <= 11) baseLevel = 4;
    else if (age <= 13) baseLevel = 5;
    else if (age <= 15) baseLevel = 6;
    else if (age <= 17) baseLevel = 7;
    else if (age <= 20) baseLevel = 8;
    else baseLevel = 9;

    const totalLevel = Math.max(1, Math.min(9, baseLevel + (this.profile.tierOffset || 0)));
    return totalLevel;
  }

  // Se llama cuando el jugador gana una partida en Modo Edad
  recordGameResult(won) {
    if (!this.profile.enabled) return null;

    if (won) {
      this.profile.winsAtCurrentTier++;
      // Cada 2 victorias consecutivas, sube un escalón de dificultad
      if (this.profile.winsAtCurrentTier >= 2) {
        const currentLvl = this.getEffectiveLevel();
        if (currentLvl < 9) {
          this.profile.tierOffset++;
          this.profile.winsAtCurrentTier = 0;
          this.saveProfile();
          return {
            leveledUp: true,
            newLevel: this.getEffectiveLevel(),
            message: `¡Gran racha de victorias! El Rey Stickman ha aumentado el desafío para tus ${this.profile.age} años.`
          };
        }
      }
      this.saveProfile();
      return {
        leveledUp: false,
        wins: this.profile.winsAtCurrentTier,
        needed: 2
      };
    } else {
      // Si pierde, no le bajamos de golpe para no desanimar, pero reseteamos racha
      this.profile.winsAtCurrentTier = 0;
      this.saveProfile();
      return { leveledUp: false };
    }
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = AgeSystem;
}

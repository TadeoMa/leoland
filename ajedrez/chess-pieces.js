/**
 * Gráficos Vectoriales SVG de Piezas de Ajedrez de LeoLand
 * Garantiza que las piezas se vean 100% nítidas y visibles en cualquier pantalla
 * sin depender de fuentes del sistema ni emojis.
 */

class ChessPieces {
  static getSvg(piece) {
    if (!piece) return '';

    const isWhite = (piece === piece.toUpperCase());
    const type = piece.toUpperCase();

    const fill = isWhite ? '#FFFFFF' : '#2D3436';
    const stroke = isWhite ? '#2C3E50' : '#ECEFF1';
    const accent = isWhite ? '#F1C40F' : '#E74C3C';

    const svgs = {
      // PEÓN
      P: `
        <svg viewBox="0 0 45 45" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
          <!-- Cabeza -->
          <circle cx="22.5" cy="12" r="6" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>
          <!-- Cuello -->
          <path d="M 17 18 Q 22.5 19 28 18 L 27 23 L 18 23 Z" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/>
          <!-- Cuerpo -->
          <path d="M 18 23 Q 15 32 13 36 L 32 36 Q 30 32 27 23 Z" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>
          <!-- Base -->
          <rect x="10" y="36" width="25" height="4" rx="2" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>
          ${isWhite ? '<circle cx="22.5" cy="12" r="2" fill="#FFF9C4"/>' : ''}
        </svg>
      `,

      // CABALLO
      N: `
        <svg viewBox="0 0 45 45" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
          <!-- Cabeza de caballo -->
          <path d="M 12 38 L 33 38 L 33 35 C 33 30 31 24 33 18 C 34 14 31 10 27 8 C 24 6 22 7 20 9 C 18 8 15 9 14 11 C 12 14 14 17 13 20 C 11 21 8 23 8 26 C 8 28 10 29 13 29 C 14 32 13 35 12 38 Z" 
                fill="${fill}" stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round"/>
          <!-- Crin -->
          <path d="M 27 9 C 29 13 28 18 31 22" stroke="${stroke}" stroke-width="1.5" fill="none"/>
          <path d="M 29 14 C 31 17 30 21 32 25" stroke="${stroke}" stroke-width="1.5" fill="none"/>
          <!-- Ojo -->
          <circle cx="17" cy="15" r="1.8" fill="${stroke}"/>
          <!-- Hocico -->
          <circle cx="10" cy="26" r="1" fill="${stroke}"/>
          <!-- Base -->
          <rect x="10" y="38" width="25" height="3.5" rx="1.5" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>
        </svg>
      `,

      // ALFIL
      B: `
        <svg viewBox="0 0 45 45" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
          <!-- Bolita superior -->
          <circle cx="22.5" cy="8" r="2.5" fill="${accent}" stroke="${stroke}" stroke-width="1.2"/>
          <!-- Mitra -->
          <path d="M 16 20 C 14 14 17 10 22.5 10 C 28 10 31 14 29 20 C 27 25 29 30 30 36 L 15 36 C 16 30 18 25 16 20 Z" 
                fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>
          <!-- Corte de mitra -->
          <line x1="20" y1="13" x2="26" y2="20" stroke="${stroke}" stroke-width="1.6"/>
          <!-- Anillo cuello -->
          <rect x="18" y="24" width="9" height="2.5" rx="1" fill="${fill}" stroke="${stroke}" stroke-width="1.2"/>
          <!-- Base -->
          <rect x="11" y="36" width="23" height="4" rx="2" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>
        </svg>
      `,

      // TORRE
      R: `
        <svg viewBox="0 0 45 45" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
          <!-- Almenas del castillo -->
          <path d="M 12 12 L 12 18 L 15 18 L 15 15 L 20 15 L 20 18 L 25 18 L 25 15 L 30 15 L 30 18 L 33 18 L 33 12 Z" 
                fill="${fill}" stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round"/>
          <!-- Cuello -->
          <rect x="14" y="18" width="17" height="4" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/>
          <!-- Cuerpo torre -->
          <path d="M 15 22 L 14 35 L 31 35 L 30 22 Z" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>
          <!-- Ventanita -->
          <rect x="20.5" y="26" width="4" height="5" rx="1" fill="${stroke}"/>
          <!-- Base -->
          <rect x="10" y="35" width="25" height="4.5" rx="2" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>
        </svg>
      `,

      // DAMA / REINA
      Q: `
        <svg viewBox="0 0 45 45" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
          <!-- Picos de la corona con perlas -->
          <circle cx="10" cy="14" r="2" fill="${accent}" stroke="${stroke}" stroke-width="1"/>
          <circle cx="16" cy="11" r="2" fill="${accent}" stroke="${stroke}" stroke-width="1"/>
          <circle cx="22.5" cy="9.5" r="2.2" fill="${accent}" stroke="${stroke}" stroke-width="1"/>
          <circle cx="29" cy="11" r="2" fill="${accent}" stroke="${stroke}" stroke-width="1"/>
          <circle cx="35" cy="14" r="2" fill="${accent}" stroke="${stroke}" stroke-width="1"/>
          <!-- Corona de la reina -->
          <path d="M 10 16 L 14 26 L 31 26 L 35 16 L 29 22 L 22.5 12 L 16 22 Z" 
                fill="${fill}" stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round"/>
          <!-- Cuerpo -->
          <path d="M 14 26 Q 12 32 12 36 L 33 36 Q 33 32 31 26 Z" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>
          <!-- Cinturón de perlas -->
          <line x1="13.5" y1="26" x2="31.5" y2="26" stroke="${stroke}" stroke-width="1.8"/>
          <!-- Base -->
          <rect x="9" y="36" width="27" height="4.5" rx="2" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>
        </svg>
      `,

      // REY
      K: `
        <svg viewBox="0 0 45 45" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
          <!-- Cruz Real -->
          <rect x="21" y="6" width="3" height="8" fill="${accent}" stroke="${stroke}" stroke-width="0.8"/>
          <rect x="18.5" y="8.5" width="8" height="3" fill="${accent}" stroke="${stroke}" stroke-width="0.8"/>
          <!-- Corona arqueada del Rey -->
          <path d="M 14 22 C 12 16 17 14 22.5 14 C 28 14 33 16 31 22 Z" 
                fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>
          <circle cx="22.5" cy="18" r="2" fill="${accent}"/>
          <!-- Cuello -->
          <rect x="14" y="22" width="17" height="3" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/>
          <!-- Cuerpo real -->
          <path d="M 14 25 Q 12 31 12 36 L 33 36 Q 33 31 31 25 Z" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>
          <!-- Base -->
          <rect x="9" y="36" width="27" height="4.5" rx="2" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>
        </svg>
      `
    };

    return svgs[type] || '';
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = ChessPieces;
}

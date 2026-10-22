/**
 * Motor de Ajedrez de LeoLand
 * Soporta reglas completas:
 * - Movimientos legales de todas las piezas
 * - Jaque, Jaque Mate
 * - Enroque corto y largo
 * - Captura al paso (En passant)
 * - Coronación de peón
 * - Modo 1: Normal (Victoria por ahogado / sin empates)
 * - Modo 2: Normal con Tablas y Ahogado FIDE
 * - Modo 3: Colocación Libre (Custom placement)
 */

class ChessEngine {
  constructor(mode = 'normal') {
    this.mode = mode; // 'normal' | 'draws_allowed' | 'custom_placement'
    this.board = new Array(64).fill(null);
    this.turn = 'w'; // 'w' | 'b'
    this.castling = { wK: true, wQ: true, bK: true, bQ: true };
    this.enPassant = null; // square index (0-63) or null
    this.halfMoves = 0;
    this.fullMoves = 1;
    this.history = [];
    this.positionCounts = {};
    this.gameOver = false;
    this.gameResult = null; // 'w', 'b', 'draw'
    this.gameResultReason = '';

    if (this.mode !== 'custom_placement') {
      this.resetToStandard();
    }
  }

  // Coordenadas: 0 = a8, 7 = h8, 56 = a1, 63 = h1
  static indexToSquare(idx) {
    const file = String.fromCharCode('a'.charCodeAt(0) + (idx % 8));
    const rank = 8 - Math.floor(idx / 8);
    return file + rank;
  }

  static squareToIndex(sq) {
    const file = sq.charCodeAt(0) - 'a'.charCodeAt(0);
    const rank = parseInt(sq[1], 10);
    return (8 - rank) * 8 + file;
  }

  static isWhite(piece) {
    return piece && piece === piece.toUpperCase();
  }

  static isBlack(piece) {
    return piece && piece === piece.toLowerCase();
  }

  static getPieceColor(piece) {
    if (!piece) return null;
    return piece === piece.toUpperCase() ? 'w' : 'b';
  }

  resetToStandard() {
    this.board = [
      'r', 'n', 'b', 'q', 'k', 'b', 'n', 'r',
      'p', 'p', 'p', 'p', 'p', 'p', 'p', 'p',
      null, null, null, null, null, null, null, null,
      null, null, null, null, null, null, null, null,
      null, null, null, null, null, null, null, null,
      null, null, null, null, null, null, null, null,
      'P', 'P', 'P', 'P', 'P', 'P', 'P', 'P',
      'R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R'
    ];
    this.turn = 'w';
    this.castling = { wK: true, wQ: true, bK: true, bQ: true };
    this.enPassant = null;
    this.halfMoves = 0;
    this.fullMoves = 1;
    this.history = [];
    this.positionCounts = {};
    this.gameOver = false;
    this.gameResult = null;
    this.gameResultReason = '';
    this.recordPosition();
  }

  clearBoard() {
    this.board = new Array(64).fill(null);
    this.turn = 'w';
    this.castling = { wK: false, wQ: false, bK: false, bQ: false };
    this.enPassant = null;
    this.halfMoves = 0;
    this.fullMoves = 1;
    this.history = [];
    this.positionCounts = {};
    this.gameOver = false;
    this.gameResult = null;
    this.gameResultReason = '';
  }

  clone() {
    const copy = new ChessEngine(this.mode);
    copy.board = [...this.board];
    copy.turn = this.turn;
    copy.castling = { ...this.castling };
    copy.enPassant = this.enPassant;
    copy.halfMoves = this.halfMoves;
    copy.fullMoves = this.fullMoves;
    copy.gameOver = this.gameOver;
    copy.gameResult = this.gameResult;
    copy.gameResultReason = this.gameResultReason;
    return copy;
  }

  getFen() {
    let fen = '';
    for (let rank = 0; rank < 8; rank++) {
      let empty = 0;
      for (let file = 0; file < 8; file++) {
        const piece = this.board[rank * 8 + file];
        if (!piece) {
          empty++;
        } else {
          if (empty > 0) {
            fen += empty;
            empty = 0;
          }
          fen += piece;
        }
      }
      if (empty > 0) fen += empty;
      if (rank < 7) fen += '/';
    }

    fen += ` ${this.turn} `;

    let castlingStr = '';
    if (this.castling.wK) castlingStr += 'K';
    if (this.castling.wQ) castlingStr += 'Q';
    if (this.castling.bK) castlingStr += 'k';
    if (this.castling.bQ) castlingStr += 'q';
    fen += castlingStr || '-';

    fen += ` ${this.enPassant !== null ? ChessEngine.indexToSquare(this.enPassant) : '-'} `;
    fen += `${this.halfMoves} ${this.fullMoves}`;
    return fen;
  }

  toFen() {
    return this.getFen();
  }

  loadFen(fen) {
    this.clearBoard();
    const parts = fen.trim().split(/\s+/);
    const placement = parts[0];
    const turn = parts[1] || 'w';
    const castling = parts[2] || '-';
    const ep = parts[3] || '-';
    const half = parts[4] || '0';
    const full = parts[5] || '1';

    let rank = 0;
    let file = 0;

    for (const char of placement) {
      if (char === '/') {
        rank++;
        file = 0;
      } else if (char >= '1' && char <= '8') {
        file += parseInt(char, 10);
      } else {
        const idx = rank * 8 + file;
        if (idx >= 0 && idx < 64) {
          this.board[idx] = char;
        }
        file++;
      }
    }

    this.turn = turn;
    this.castling = {
      wK: castling.includes('K'),
      wQ: castling.includes('Q'),
      bK: castling.includes('k'),
      bQ: castling.includes('q')
    };
    this.enPassant = ep !== '-' ? ChessEngine.squareToIndex(ep) : null;
    this.halfMoves = parseInt(half, 10) || 0;
    this.fullMoves = parseInt(full, 10) || 1;
    this.history = [];
    this.positionCounts = {};
    this.gameOver = false;
    this.gameResult = null;
    this.gameResultReason = '';
    this.recordPosition();
    this.checkGameEndStatus();
    return true;
  }

  recordPosition() {
    const key = this.getFen().split(' ').slice(0, 4).join(' ');
    this.positionCounts[key] = (this.positionCounts[key] || 0) + 1;
  }

  findKing(color) {
    const target = color === 'w' ? 'K' : 'k';
    return this.board.indexOf(target);
  }

  isSquareAttacked(square, byColor) {
    const isByWhite = byColor === 'w';

    // 1. Peones atacantes
    const pawnChar = isByWhite ? 'P' : 'p';
    const pawnRankDelta = isByWhite ? 1 : -1; // Los peones blancos atacan hacia arriba (rank menor)
    const targetRank = Math.floor(square / 8);
    const targetFile = square % 8;

    const attackerRank = targetRank + pawnRankDelta;
    if (attackerRank >= 0 && attackerRank <= 7) {
      if (targetFile - 1 >= 0 && this.board[attackerRank * 8 + (targetFile - 1)] === pawnChar) return true;
      if (targetFile + 1 <= 7 && this.board[attackerRank * 8 + (targetFile + 1)] === pawnChar) return true;
    }

    // 2. Caballos atacantes
    const knightChar = isByWhite ? 'N' : 'n';
    const knightOffsets = [-17, -15, -10, -6, 6, 10, 15, 17];
    for (const offset of knightOffsets) {
      const sq = square + offset;
      if (sq >= 0 && sq < 64) {
        const fileDiff = Math.abs((sq % 8) - targetFile);
        const rankDiff = Math.abs(Math.floor(sq / 8) - targetRank);
        if ((fileDiff === 1 && rankDiff === 2) || (fileDiff === 2 && rankDiff === 1)) {
          if (this.board[sq] === knightChar) return true;
        }
      }
    }

    // 3. Rey atacante
    const kingChar = isByWhite ? 'K' : 'k';
    for (let dr = -1; dr <= 1; dr++) {
      for (let df = -1; df <= 1; df++) {
        if (dr === 0 && df === 0) continue;
        const r = targetRank + dr;
        const f = targetFile + df;
        if (r >= 0 && r < 8 && f >= 0 && f < 8) {
          if (this.board[r * 8 + f] === kingChar) return true;
        }
      }
    }

    // 4. Rayos: Torres y Damas (ortogonales)
    const rookChar = isByWhite ? 'R' : 'r';
    const queenChar = isByWhite ? 'Q' : 'q';
    const orthogonalDirs = [
      { dr: -1, df: 0 }, { dr: 1, df: 0 },
      { dr: 0, df: -1 }, { dr: 0, df: 1 }
    ];
    for (const dir of orthogonalDirs) {
      let r = targetRank + dir.dr;
      let f = targetFile + dir.df;
      while (r >= 0 && r < 8 && f >= 0 && f < 8) {
        const piece = this.board[r * 8 + f];
        if (piece) {
          if (piece === rookChar || piece === queenChar) return true;
          break;
        }
        r += dir.dr;
        f += dir.df;
      }
    }

    // 5. Rayos: Alfiles y Damas (diagonales)
    const bishopChar = isByWhite ? 'B' : 'b';
    const diagonalDirs = [
      { dr: -1, df: -1 }, { dr: -1, df: 1 },
      { dr: 1, df: -1 }, { dr: 1, df: 1 }
    ];
    for (const dir of diagonalDirs) {
      let r = targetRank + dir.dr;
      let f = targetFile + dir.df;
      while (r >= 0 && r < 8 && f >= 0 && f < 8) {
        const piece = this.board[r * 8 + f];
        if (piece) {
          if (piece === bishopChar || piece === queenChar) return true;
          break;
        }
        r += dir.dr;
        f += dir.df;
      }
    }

    return false;
  }

  isCheck(color = this.turn) {
    const kingIdx = this.findKing(color);
    if (kingIdx === -1) return false;
    const opponentColor = color === 'w' ? 'b' : 'w';
    return this.isSquareAttacked(kingIdx, opponentColor);
  }

  generatePseudoLegalMoves(color = this.turn) {
    const moves = [];
    const isWhite = color === 'w';

    for (let from = 0; from < 64; from++) {
      const piece = this.board[from];
      if (!piece || ChessEngine.getPieceColor(piece) !== color) continue;

      const type = piece.toUpperCase();
      const rank = Math.floor(from / 8);
      const file = from % 8;

      if (type === 'P') {
        const dir = isWhite ? -1 : 1;
        const startRank = isWhite ? 6 : 1;
        const promoRank = isWhite ? 0 : 7;

        // 1 paso adelante
        const nextRank = rank + dir;
        const nextSq = nextRank * 8 + file;
        if (nextRank >= 0 && nextRank <= 7 && !this.board[nextSq]) {
          if (nextRank === promoRank) {
            ['Q', 'R', 'B', 'N'].forEach(promo => {
              moves.push({ from, to: nextSq, promotion: promo });
            });
          } else {
            moves.push({ from, to: nextSq });
            // 2 pasos desde posición inicial
            if (rank === startRank) {
              const doubleSq = (rank + 2 * dir) * 8 + file;
              if (!this.board[doubleSq]) {
                moves.push({ from, to: doubleSq, isDoublePawn: true });
              }
            }
          }
        }

        // Capturas diagonales
        for (const df of [-1, 1]) {
          const capFile = file + df;
          if (capFile >= 0 && capFile <= 7 && nextRank >= 0 && nextRank <= 7) {
            const capSq = nextRank * 8 + capFile;
            const targetPiece = this.board[capSq];
            if (targetPiece && ChessEngine.getPieceColor(targetPiece) !== color) {
              if (nextRank === promoRank) {
                ['Q', 'R', 'B', 'N'].forEach(promo => {
                  moves.push({ from, to: capSq, captured: targetPiece, promotion: promo });
                });
              } else {
                moves.push({ from, to: capSq, captured: targetPiece });
              }
            } else if (capSq === this.enPassant) {
              // En passant capture
              const capturedPawn = isWhite ? 'p' : 'P';
              moves.push({ from, to: capSq, captured: capturedPawn, isEnPassant: true });
            }
          }
        }
      } else if (type === 'N') {
        const offsets = [-17, -15, -10, -6, 6, 10, 15, 17];
        for (const off of offsets) {
          const to = from + off;
          if (to >= 0 && to < 64) {
            const toFile = to % 8;
            const toRank = Math.floor(to / 8);
            if ((Math.abs(toFile - file) === 1 && Math.abs(toRank - rank) === 2) ||
                (Math.abs(toFile - file) === 2 && Math.abs(toRank - rank) === 1)) {
              const target = this.board[to];
              if (!target || ChessEngine.getPieceColor(target) !== color) {
                moves.push({ from, to, captured: target });
              }
            }
          }
        }
      } else if (type === 'B' || type === 'R' || type === 'Q') {
        const directions = [];
        if (type === 'B' || type === 'Q') {
          directions.push({ dr: -1, df: -1 }, { dr: -1, df: 1 }, { dr: 1, df: -1 }, { dr: 1, df: 1 });
        }
        if (type === 'R' || type === 'Q') {
          directions.push({ dr: -1, df: 0 }, { dr: 1, df: 0 }, { dr: 0, df: -1 }, { dr: 0, df: 1 });
        }

        for (const dir of directions) {
          let r = rank + dir.dr;
          let f = file + dir.df;
          while (r >= 0 && r < 8 && f >= 0 && f < 8) {
            const to = r * 8 + f;
            const target = this.board[to];
            if (!target) {
              moves.push({ from, to });
            } else {
              if (ChessEngine.getPieceColor(target) !== color) {
                moves.push({ from, to, captured: target });
              }
              break;
            }
            r += dir.dr;
            f += dir.df;
          }
        }
      } else if (type === 'K') {
        // Movimientos estándar de 1 paso
        for (let dr = -1; dr <= 1; dr++) {
          for (let df = -1; df <= 1; df++) {
            if (dr === 0 && df === 0) continue;
            const r = rank + dr;
            const f = file + df;
            if (r >= 0 && r < 8 && f >= 0 && f < 8) {
              const to = r * 8 + f;
              const target = this.board[to];
              if (!target || ChessEngine.getPieceColor(target) !== color) {
                moves.push({ from, to, captured: target });
              }
            }
          }
        }

        // Enroque (solo en modos con enroque válido y rey en posición estándar)
        if (this.mode !== 'custom_placement' || (isWhite ? from === 60 : from === 4)) {
          const oppColor = isWhite ? 'b' : 'w';
          if (!this.isCheck(color)) {
            // Enroque corto (Kingside)
            const canShort = isWhite ? this.castling.wK : this.castling.bK;
            const f1 = from + 1;
            const f2 = from + 2;
            const rookSqK = isWhite ? 63 : 7;
            const rookChar = isWhite ? 'R' : 'r';

            if (canShort &&
                this.board[rookSqK] === rookChar &&
                !this.board[f1] && !this.board[f2] &&
                !this.isSquareAttacked(f1, oppColor) &&
                !this.isSquareAttacked(f2, oppColor)) {
              moves.push({ from, to: f2, isCastling: true, side: 'k' });
            }

            // Enroque largo (Queenside)
            const canLong = isWhite ? this.castling.wQ : this.castling.bQ;
            const q1 = from - 1;
            const q2 = from - 2;
            const q3 = from - 3;
            const rookSqQ = isWhite ? 56 : 0;

            if (canLong &&
                this.board[rookSqQ] === rookChar &&
                !this.board[q1] && !this.board[q2] && !this.board[q3] &&
                !this.isSquareAttacked(q1, oppColor) &&
                !this.isSquareAttacked(q2, oppColor)) {
              moves.push({ from, to: q2, isCastling: true, side: 'q' });
            }
          }
        }
      }
    }

    return moves;
  }

  getLegalMoves(color = this.turn) {
    const pseudo = this.generatePseudoLegalMoves(color);
    const legal = [];

    for (const move of pseudo) {
      // Simular jugada
      const undoInfo = this.makeMoveInternal(move);
      // Comprobar si el rey propio queda en jaque
      const inCheck = this.isCheck(color);
      this.undoMoveInternal(undoInfo);

      if (!inCheck) {
        legal.push(move);
      }
    }

    return legal;
  }

  makeMoveInternal(move) {
    const { from, to, promotion, isCastling, side, isEnPassant } = move;
    const movingPiece = this.board[from];
    const targetPiece = this.board[to];

    const undoInfo = {
      move,
      movingPiece,
      targetPiece,
      castling: { ...this.castling },
      enPassant: this.enPassant,
      halfMoves: this.halfMoves,
      fullMoves: this.fullMoves,
      turn: this.turn
    };

    // Actualizar tablero
    this.board[from] = null;

    if (isCastling) {
      this.board[to] = movingPiece;
      if (side === 'k') {
        const rookFrom = to + 1;
        const rookTo = to - 1;
        this.board[rookTo] = this.board[rookFrom];
        this.board[rookFrom] = null;
      } else {
        const rookFrom = to - 2;
        const rookTo = to + 1;
        this.board[rookTo] = this.board[rookFrom];
        this.board[rookFrom] = null;
      }
    } else if (isEnPassant) {
      this.board[to] = movingPiece;
      const isWhite = movingPiece === movingPiece.toUpperCase();
      const capturedPawnSq = to + (isWhite ? 8 : -8);
      undoInfo.enPassantCapturedSq = capturedPawnSq;
      undoInfo.enPassantCapturedPiece = this.board[capturedPawnSq];
      this.board[capturedPawnSq] = null;
    } else if (promotion) {
      const isWhite = movingPiece === movingPiece.toUpperCase();
      this.board[to] = isWhite ? promotion.toUpperCase() : promotion.toLowerCase();
    } else {
      this.board[to] = movingPiece;
    }

    return undoInfo;
  }

  undoMoveInternal(undoInfo) {
    const { move, movingPiece, targetPiece, castling, enPassant, halfMoves, fullMoves, turn, enPassantCapturedSq, enPassantCapturedPiece } = undoInfo;
    const { from, to, isCastling, side, isEnPassant } = move;

    this.board[from] = movingPiece;
    this.board[to] = targetPiece;

    if (isCastling) {
      if (side === 'k') {
        const rookFrom = to + 1;
        const rookTo = to - 1;
        this.board[rookFrom] = this.board[rookTo];
        this.board[rookTo] = null;
      } else {
        const rookFrom = to - 2;
        const rookTo = to + 1;
        this.board[rookFrom] = this.board[rookTo];
        this.board[rookTo] = null;
      }
    } else if (isEnPassant) {
      this.board[enPassantCapturedSq] = enPassantCapturedPiece;
    }

    this.castling = castling;
    this.enPassant = enPassant;
    this.halfMoves = halfMoves;
    if (fullMoves !== undefined) {
      this.fullMoves = fullMoves;
    }
    this.turn = turn;
  }

  static moveToSan(boardBefore, turnBefore, move, engineAfter = null) {
    if (!move) return '';
    const { from, to, isCastling, side, promotion } = move;

    if (isCastling) {
      return side === 'k' ? 'O-O' : 'O-O-O';
    }

    const movingPiece = boardBefore ? boardBefore[from] : null;
    if (!movingPiece) return `${ChessEngine.indexToSquare(from)}→${ChessEngine.indexToSquare(to)}`;

    const pieceType = movingPiece.toUpperCase();
    const isPawn = pieceType === 'P';
    const isCapture = (boardBefore[to] !== null) || move.isEnPassant;
    const toSq = ChessEngine.indexToSquare(to);
    const fromSq = ChessEngine.indexToSquare(from);

    let san = '';

    if (isPawn) {
      if (isCapture) {
        san = `${fromSq[0]}x${toSq}`;
      } else {
        san = toSq;
      }
      if (promotion) {
        const promoMap = { Q: 'D', R: 'T', B: 'A', N: 'C' };
        san += `=${promoMap[promotion.toUpperCase()] || promotion.toUpperCase()}`;
      }
    } else {
      const pieceLetters = { K: 'R', Q: 'D', R: 'T', B: 'A', N: 'C' };
      const pieceLetter = pieceLetters[pieceType] || pieceType;

      let disambiguation = '';
      if (boardBefore) {
        const sameTypeFroms = [];
        for (let i = 0; i < 64; i++) {
          if (i !== from && boardBefore[i] === movingPiece) {
            sameTypeFroms.push(i);
          }
        }
        if (sameTypeFroms.length > 0) {
          const sameFile = sameTypeFroms.some(sq => (sq % 8) === (from % 8));
          const sameRank = sameTypeFroms.some(sq => Math.floor(sq / 8) === Math.floor(from / 8));
          if (!sameFile) {
            disambiguation = fromSq[0];
          } else if (!sameRank) {
            disambiguation = fromSq[1];
          } else {
            disambiguation = fromSq;
          }
        }
      }

      san = `${pieceLetter}${disambiguation}${isCapture ? 'x' : ''}${toSq}`;
    }

    if (engineAfter) {
      if (engineAfter.gameOver && engineAfter.gameResultReason && engineAfter.gameResultReason.includes('Mate')) {
        san += '#';
      } else if (engineAfter.isCheck && engineAfter.isCheck(engineAfter.turn)) {
        san += '+';
      }
    }

    return san;
  }

  playMove(move) {
    if (this.gameOver) return false;

    // Verificar si es legal
    const legalMoves = this.getLegalMoves(this.turn);
    const matched = legalMoves.find(m =>
      m.from === move.from &&
      m.to === move.to &&
      (!m.promotion || m.promotion === (move.promotion || 'Q').toUpperCase())
    );

    if (!matched) return false;

    const actualMove = { ...matched, promotion: move.promotion || matched.promotion };
    const boardBefore = [...this.board];
    const turnBefore = this.turn;

    // Guardar para historial
    const undoInfo = this.makeMoveInternal(actualMove);

    // Actualizar derechos de enroque si se movió Rey o Torre
    const pieceMoved = undoInfo.movingPiece;
    if (pieceMoved === 'K') {
      this.castling.wK = false;
      this.castling.wQ = false;
    } else if (pieceMoved === 'k') {
      this.castling.bK = false;
      this.castling.bQ = false;
    } else if (pieceMoved === 'R') {
      if (actualMove.from === 63) this.castling.wK = false;
      if (actualMove.from === 56) this.castling.wQ = false;
    } else if (pieceMoved === 'r') {
      if (actualMove.from === 7) this.castling.bK = false;
      if (actualMove.from === 0) this.castling.bQ = false;
    }

    // Actualizar si una torre fue capturada
    if (actualMove.to === 63) this.castling.wK = false;
    if (actualMove.to === 56) this.castling.wQ = false;
    if (actualMove.to === 7) this.castling.bK = false;
    if (actualMove.to === 0) this.castling.bQ = false;

    // Actualizar enPassant
    if (actualMove.isDoublePawn) {
      this.enPassant = actualMove.from + (this.turn === 'w' ? -8 : 8);
    } else {
      this.enPassant = null;
    }

    // Reloj de 50 jugadas
    if (pieceMoved.toUpperCase() === 'P' || undoInfo.targetPiece || actualMove.isEnPassant) {
      this.halfMoves = 0;
    } else {
      this.halfMoves++;
    }

    // Número de jugada completa
    if (this.turn === 'b') {
      this.fullMoves++;
    }

    // Cambiar de turno
    this.turn = this.turn === 'w' ? 'b' : 'w';

    this.recordPosition();
    this.checkGameEndStatus();

    const san = ChessEngine.moveToSan(boardBefore, turnBefore, actualMove, this);
    actualMove.san = san;

    // Guardar historial
    this.history.push({
      undoInfo,
      move: actualMove,
      san,
      fenAfter: this.getFen()
    });

    return true;
  }

  undoMove() {
    if (this.history.length === 0) return false;
    const last = this.history.pop();
    this.undoMoveInternal(last.undoInfo);
    this.gameOver = false;
    this.gameResult = null;
    this.gameResultReason = '';

    // Decrementar repetición
    const key = last.fenAfter.split(' ').slice(0, 4).join(' ');
    if (this.positionCounts[key]) {
      this.positionCounts[key]--;
    }

    return true;
  }

  checkGameEndStatus() {
    const legalMoves = this.getLegalMoves(this.turn);
    const inCheck = this.isCheck(this.turn);

    if (legalMoves.length === 0) {
      this.gameOver = true;
      if (inCheck) {
        // Jaque Mate
        this.gameResult = this.turn === 'w' ? 'b' : 'w';
        this.gameResultReason = `¡Jaque Mate! Ganan las ${this.gameResult === 'w' ? 'Blancas' : 'Negras'}.`;
      } else {
        // Ahogado (Stalemate)
        if (this.mode === 'draws_allowed') {
          this.gameResult = 'draw';
          this.gameResultReason = '¡Tablas por Ahogado! El rey no está en jaque pero no tiene movimientos legales.';
        } else {
          // En modo normal (sin tablas por ahogado): El jugador sin jugadas pierde ante el que lo arrinconó
          const winner = this.turn === 'w' ? 'b' : 'w';
          this.gameResult = winner;
          this.gameResultReason = `¡Rey Ahogado! En este modo no hay tablas: gana quien dejó al rival sin escapatoria (${winner === 'w' ? 'Blancas' : 'Negras'}).`;
        }
      }
      return;
    }

    // Comprobación de material insuficiente para TODOS los modos (evita partidas infinitas K vs K)
    if (this.isInsufficientMaterial()) {
      this.gameOver = true;
      this.gameResult = 'draw';
      this.gameResultReason = '¡Fin de partida por material insuficiente! No quedan piezas para dar mate.';
      return;
    }

    // Límite de seguridad de 75 jugadas completas sin capturas ni peones para evitar bucles infinitos en cualquier modo
    if (this.halfMoves >= 150) {
      this.gameOver = true;
      this.gameResult = 'draw';
      this.gameResultReason = '¡Fin de partida! Se han superado 75 movimientos sin capturas ni avance de peones.';
      return;
    }

    // Reglas de Tablas solo en modo 'draws_allowed'
    if (this.mode === 'draws_allowed') {
      // 1. Regla de los 50 movimientos
      if (this.halfMoves >= 100) {
        this.gameOver = true;
        this.gameResult = 'draw';
        this.gameResultReason = '¡Tablas por la regla de los 50 movimientos!';
        return;
      }

      // 2. Triple repetición
      const key = this.getFen().split(' ').slice(0, 4).join(' ');
      if (this.positionCounts[key] >= 3) {
        this.gameOver = true;
        this.gameResult = 'draw';
        this.gameResultReason = '¡Tablas por triple repetición de posición!';
        return;
      }
    }
  }

  isInsufficientMaterial() {
    const piecesWithIndex = [];
    for (let i = 0; i < 64; i++) {
      if (this.board[i]) piecesWithIndex.push({ piece: this.board[i], index: i });
    }
    const pieces = piecesWithIndex.map(p => p.piece);
    if (pieces.length === 2) return true; // Solo K vs k
    if (pieces.length === 3) {
      // K + B vs k o K + N vs k
      const nonKings = pieces.filter(p => p.toUpperCase() !== 'K');
      if (nonKings.length === 1 && (nonKings[0].toUpperCase() === 'B' || nonKings[0].toUpperCase() === 'N')) {
        return true;
      }
    }
    if (pieces.length === 4) {
      // K + B vs k + b (alfiles de casillas del mismo color)
      const nonKings = piecesWithIndex.filter(p => p.piece.toUpperCase() !== 'K');
      if (nonKings.length === 2 && nonKings[0].piece.toUpperCase() === 'B' && nonKings[1].piece.toUpperCase() === 'B') {
        const sqColor1 = (Math.floor(nonKings[0].index / 8) + (nonKings[0].index % 8)) % 2;
        const sqColor2 = (Math.floor(nonKings[1].index / 8) + (nonKings[1].index % 8)) % 2;
        if (sqColor1 === sqColor2) return true;
      }
    }
    return false;
  }

  // Métodos para Modo 3: Colocación Libre
  setupCustomPiece(sqIndex, piece) {
    if (sqIndex >= 0 && sqIndex < 64) {
      this.board[sqIndex] = piece;
    }
  }

  validateCustomSetup() {
    const whiteKings = this.board.filter(p => p === 'K').length;
    const blackKings = this.board.filter(p => p === 'k').length;

    if (whiteKings !== 1 || blackKings !== 1) {
      return { valid: false, message: 'Cada bando debe tener exactamente un Rey ♚/♔.' };
    }

    // Peones no pueden estar en la fila 1 ni en la fila 8
    for (let f = 0; f < 8; f++) {
      if (this.board[f] === 'P' || this.board[f] === 'p') {
        return { valid: false, message: 'Los peones no pueden colocarse en la primera o última fila.' };
      }
      if (this.board[56 + f] === 'P' || this.board[56 + f] === 'p') {
        return { valid: false, message: 'Los peones no pueden colocarse en la primera o última fila.' };
      }
    }

    // El rey rival no puede estar ya en jaque al comenzar
    if (this.isSquareAttacked(this.findKing('b'), 'w')) {
      return { valid: false, message: 'El Rey negro no puede comenzar la partida estando en jaque.' };
    }

    return { valid: true };
  }

  startCustomGame() {
    const val = this.validateCustomSetup();
    if (!val.valid) return val;

    this.turn = 'w';
    this.castling = { wK: false, wQ: false, bK: false, bQ: false };
    this.enPassant = null;
    this.halfMoves = 0;
    this.fullMoves = 1;
    this.history = [];
    this.positionCounts = {};
    this.gameOver = false;
    this.gameResult = null;
    this.gameResultReason = '';
    this.recordPosition();
    this.checkGameEndStatus();

    return { valid: true };
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = ChessEngine;
}

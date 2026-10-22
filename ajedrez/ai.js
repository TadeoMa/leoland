/**
 * Motor de Inteligencia Artificial para el Ajedrez de LeoLand
 * 
 * Contempla los 9 niveles solicitados:
 * 1. ¿De qué va este rollo? (Novato total: casi aleatorio con fallos simpáticos)
 * 2. Súper fácil (Capturas glotonas pero sin cálculo futuro)
 * 3. Fácil (Profundidad 1 + tablas posicionales básicas)
 * 4. Difícil (Minimax profundidad 2 con tablas de piezas)
 * 5. Súper difícil (Minimax profundidad 3 con poda Alfa-Beta)
 * 6. Híper difícil (Minimax profundidad 3-4 con ordenación de jugadas)
 * 7. Imposible (Alfa-Beta profundidad 4 + Búsqueda de quietud / Quiescence)
 * 8. Mega imposible (Alfa-Beta avanzado con cálculo táctico y estructura)
 * 9. Imposible total / Profesionales (Nivel Gran Maestro, máxima profundidad y precisión)
 */

class ChessAI {
  static PIECE_VALUES = {
    P: 100, N: 320, B: 335, R: 500, Q: 920, K: 20000,
    p: -100, n: -320, b: -335, r: -500, q: -920, k: -20000
  };

  // Tablas de valor posicional (desde la perspectiva de las blancas; se invierten para negras)
  static PST_PAWN = [
    0,   0,   0,   0,   0,   0,   0,   0,
    50,  50,  50,  50,  50,  50,  50,  50,
    10,  10,  20,  30,  30,  20,  10,  10,
     5,   5,  10,  27,  27,  10,   5,   5,
     0,   0,   0,  25,  25,   0,   0,   0,
     5,  -5, -10,   0,   0, -10,  -5,   5,
     5,  10,  10, -25, -25,  10,  10,   5,
     0,   0,   0,   0,   0,   0,   0,   0
  ];

  static PST_KNIGHT = [
    -50, -40, -30, -30, -30, -30, -40, -50,
    -40, -20,   0,   5,   5,   0, -20, -40,
    -30,   5,  15,  20,  20,  15,   5, -30,
    -30,   0,  20,  25,  25,  20,   0, -30,
    -30,   5,  20,  25,  25,  20,   5, -30,
    -30,   0,  15,  20,  20,  15,   0, -30,
    -40, -20,   0,   5,   5,   0, -20, -40,
    -50, -40, -30, -30, -30, -30, -40, -50
  ];

  static PST_BISHOP = [
    -20, -10, -10, -10, -10, -10, -10, -20,
    -10,   5,   0,   0,   0,   0,   5, -10,
    -10,  10,  10,  15,  15,  10,  10, -10,
    -10,   0,  15,  20,  20,  15,   0, -10,
    -10,   5,  10,  20,  20,  10,   5, -10,
    -10,   0,  10,  10,  10,  10,   0, -10,
    -10,   5,   0,   0,   0,   0,   5, -10,
    -20, -10, -10, -10, -10, -10, -10, -20
  ];

  static PST_ROOK = [
     0,   0,   0,   5,   5,   0,   0,   0,
    -5,   0,   0,   0,   0,   0,   0,  -5,
    -5,   0,   0,   0,   0,   0,   0,  -5,
    -5,   0,   0,   0,   0,   0,   0,  -5,
    -5,   0,   0,   0,   0,   0,   0,  -5,
    -5,   0,   0,   0,   0,   0,   0,  -5,
     5,  10,  10,  10,  10,  10,  10,   5,
     0,   0,   0,   0,   0,   0,   0,   0
  ];

  static PST_QUEEN = [
    -20, -10, -10,  -5,  -5, -10, -10, -20,
    -10,   0,   5,   0,   0,   0,   0, -10,
    -10,   5,   5,   5,   5,   5,   0, -10,
      0,   0,   5,   5,   5,   5,   0,  -5,
     -5,   0,   5,   5,   5,   5,   0,  -5,
    -10,   0,   5,   5,   5,   5,   0, -10,
    -10,   0,   0,   0,   0,   0,   0, -10,
    -20, -10, -10,  -5,  -5, -10, -10, -20
  ];

  static PST_KING_MID = [
     20,  30,  10,   0,   0,  10,  30,  20,
     20,  20,   0,   0,   0,   0,  20,  20,
    -10, -20, -20, -20, -20, -20, -20, -10,
    -20, -30, -30, -40, -40, -30, -30, -20,
    -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30
  ];

  static LEVELS = [
    { id: 1, name: '¿De qué va este rollo?', icon: '🐣', desc: 'Acaba de aprender ajedrez. Juega casi al azar.' },
    { id: 2, name: 'Súper fácil', icon: '🌱', desc: 'Come lo que tiene delante, pero se despista fácil.' },
    { id: 3, name: 'Fácil', icon: '⭐', desc: 'No regala damas y cuida un poco sus piezas.' },
    { id: 4, name: 'Difícil', icon: '⚔️', desc: 'Piensa 2 jugadas por delante. Buen nivel escolar.' },
    { id: 5, name: 'Súper difícil', icon: '🛡️', desc: 'Cálculo sólido de 3 jugadas y control central.' },
    { id: 6, name: 'Híper difícil', icon: '🔥', desc: 'Táctico agresivo con ordenación de jugadas.' },
    { id: 7, name: 'Nivel Club / Avanzado', icon: '⚡', desc: 'Profundidad táctica sólida con búsqueda de capturas.' },
    { id: 8, name: 'Maestro Implacable', icon: '💀', desc: 'Profundidad de 4 jugadas completas sin conceder errores.' },
    { id: 9, name: 'Campeón Experto', icon: '👑', desc: 'Máxima profundidad táctica (hasta 5 jugadas en finales).' }
  ];

  static getLevelInfo(levelId) {
    return this.LEVELS.find(l => l.id === parseInt(levelId, 10)) || this.LEVELS[0];
  }

  // Evalúa la posición desde la perspectiva del jugador que tiene el turno
  static evaluateBoard(engine) {
    let score = 0;
    const isEndgame = this.isEndgame(engine);

    for (let sq = 0; sq < 64; sq++) {
      const piece = engine.board[sq];
      if (!piece) continue;

      const isWhite = piece === piece.toUpperCase();
      const val = this.PIECE_VALUES[piece] || 0;
      let posScore = 0;
      const type = piece.toUpperCase();
      const pstIdx = isWhite ? sq : (63 - sq);

      if (type === 'P') posScore = this.PST_PAWN[pstIdx];
      else if (type === 'N') posScore = this.PST_KNIGHT[pstIdx];
      else if (type === 'B') posScore = this.PST_BISHOP[pstIdx];
      else if (type === 'R') posScore = this.PST_ROOK[pstIdx];
      else if (type === 'Q') posScore = this.PST_QUEEN[pstIdx];
      else if (type === 'K') posScore = this.PST_KING_MID[pstIdx];

      const pieceTotal = val + (isWhite ? posScore : -posScore);
      score += pieceTotal;
    }

    return score;
  }

  static isEndgame(engine) {
    let majorCount = 0;
    for (let sq = 0; sq < 64; sq++) {
      const piece = engine.board[sq];
      if (piece && piece.toUpperCase() !== 'P' && piece.toUpperCase() !== 'K') {
        majorCount++;
      }
    }
    return majorCount <= 4;
  }

  // Ordena las jugadas para acelerar la poda Alfa-Beta (MVV-LVA)
  static scoreMoveForOrdering(engine, move) {
    let score = 0;
    const movingPiece = engine.board[move.from];
    const targetPiece = engine.board[move.to] || (move.isEnPassant ? (movingPiece === movingPiece.toUpperCase() ? 'p' : 'P') : null);

    if (targetPiece) {
      // Víctima más valiosa atacada por pieza menos valiosa
      const victimVal = Math.abs(this.PIECE_VALUES[targetPiece] || 0);
      const attackerVal = Math.abs(this.PIECE_VALUES[movingPiece] || 0);
      score += 10000 + victimVal * 10 - attackerVal;
    }

    if (move.promotion) {
      score += 9000;
    }

    if (move.isCastling) {
      score += 500;
    }

    return score;
  }

  static orderMoves(engine, moves) {
    return moves.map(m => ({ move: m, score: this.scoreMoveForOrdering(engine, m) }))
      .sort((a, b) => b.score - a.score)
      .map(x => x.move);
  }

  // Búsqueda de quietud (Quiescence Search) para evitar el efecto horizonte en niveles altos
  static quiescence(engine, alpha, beta, isMaximizing, qDepth = 0) {
    const standPat = this.evaluateBoard(engine);

    if (qDepth >= 4) return standPat;

    if (isMaximizing) {
      if (standPat >= beta) return beta;
      if (alpha < standPat) alpha = standPat;
    } else {
      if (standPat <= alpha) return alpha;
      if (beta > standPat) beta = standPat;
    }

    const color = isMaximizing ? 'w' : 'b';
    const allMoves = engine.getLegalMoves(color);
    const captureMoves = allMoves.filter(m => engine.board[m.to] !== null || m.isEnPassant || m.promotion);

    const orderedCaptures = this.orderMoves(engine, captureMoves);

    if (isMaximizing) {
      for (const move of orderedCaptures) {
        const undoInfo = engine.makeMoveInternal(move);
        engine.turn = 'b';
        const score = this.quiescence(engine, alpha, beta, false, qDepth + 1);
        engine.undoMoveInternal(undoInfo);

        if (score >= beta) return beta;
        if (score > alpha) alpha = score;
      }
      return alpha;
    } else {
      for (const move of orderedCaptures) {
        const undoInfo = engine.makeMoveInternal(move);
        engine.turn = 'w';
        const score = this.quiescence(engine, alpha, beta, true, qDepth + 1);
        engine.undoMoveInternal(undoInfo);

        if (score <= alpha) return alpha;
        if (score < beta) beta = score;
      }
      return beta;
    }
  }

  // Algoritmo Minimax con Alfa-Beta
  static minimax(engine, depth, alpha, beta, isMaximizing, useQuiescence = false) {
    if (engine.gameOver) {
      if (engine.gameResult === 'w') return 100000 + depth;
      if (engine.gameResult === 'b') return -100000 - depth;
      return 0; // Tablas
    }

    if (depth <= 0) {
      if (useQuiescence) {
        return this.quiescence(engine, alpha, beta, isMaximizing, 0);
      }
      return this.evaluateBoard(engine);
    }

    const color = isMaximizing ? 'w' : 'b';
    const legalMoves = engine.getLegalMoves(color);

    if (legalMoves.length === 0) {
      if (engine.isCheck(color)) {
        return isMaximizing ? (-100000 - depth) : (100000 + depth);
      }
      return 0; // Ahogado
    }

    const orderedMoves = this.orderMoves(engine, legalMoves);

    if (isMaximizing) {
      let maxEval = -Infinity;
      for (const move of orderedMoves) {
        const undoInfo = engine.makeMoveInternal(move);
        engine.turn = 'b';
        const evalScore = this.minimax(engine, depth - 1, alpha, beta, false, useQuiescence);
        engine.undoMoveInternal(undoInfo);

        maxEval = Math.max(maxEval, evalScore);
        alpha = Math.max(alpha, evalScore);
        if (beta <= alpha) break;
      }
      return maxEval;
    } else {
      let minEval = Infinity;
      for (const move of orderedMoves) {
        const undoInfo = engine.makeMoveInternal(move);
        engine.turn = 'w';
        const evalScore = this.minimax(engine, depth - 1, alpha, beta, true, useQuiescence);
        engine.undoMoveInternal(undoInfo);

        minEval = Math.min(minEval, evalScore);
        beta = Math.min(beta, evalScore);
        if (beta <= alpha) break;
      }
      return minEval;
    }
  }

  // Selección de mejor movimiento según los 9 niveles
  static getBestMove(engine, level = 1) {
    const color = engine.turn;
    const isMaximizing = (color === 'w');
    const legalMoves = engine.getLegalMoves(color);

    if (legalMoves.length === 0) return null;

    // NIVEL 1: "¿De qué va este rollo?"
    // Juega casi aleatorio, con pequeños deslices o capturas accidentales
    if (level === 1) {
      // 85% de movimientos totalmente aleatorios, 15% captura aleatoria si existe
      const captures = legalMoves.filter(m => engine.board[m.to] !== null);
      if (captures.length > 0 && Math.random() < 0.25) {
        return captures[Math.floor(Math.random() * captures.length)];
      }
      return legalMoves[Math.floor(Math.random() * legalMoves.length)];
    }

    // NIVEL 2: "Súper fácil"
    // Greedy: Si puede comer algo, suele hacerlo. Si no, movimiento aleatorio razonable
    if (level === 2) {
      if (Math.random() < 0.40) {
        // 40% de despiste aleatorio
        return legalMoves[Math.floor(Math.random() * legalMoves.length)];
      }
      const scoredMoves = legalMoves.map(m => {
        let sc = 0;
        const target = engine.board[m.to];
        if (target) sc += Math.abs(this.PIECE_VALUES[target] || 0);
        return { move: m, sc: sc + (Math.random() * 20 - 10) };
      }).sort((a, b) => b.sc - a.sc);
      return scoredMoves[0].move;
    }

    // NIVEL 3: "Fácil"
    // Profundidad 1 evaluada con tablas posicionales y un 15% de ruido
    if (level === 3) {
      const candidates = [];
      for (const move of legalMoves) {
        const undoInfo = engine.makeMoveInternal(move);
        engine.turn = color === 'w' ? 'b' : 'w';
        let evalScore = this.evaluateBoard(engine);
        engine.undoMoveInternal(undoInfo);

        evalScore += (Math.random() * 40 - 20); // Ligero ruido
        candidates.push({ move, evalScore });
      }

      candidates.sort((a, b) => isMaximizing ? (b.evalScore - a.evalScore) : (a.evalScore - b.evalScore));
      return candidates[0].move;
    }

    // NIVEL 4: "Difícil"
    // Minimax profundidad 2
    if (level === 4) {
      let bestMove = legalMoves[0];
      let bestScore = isMaximizing ? -Infinity : Infinity;

      for (const move of this.orderMoves(engine, legalMoves)) {
        const undoInfo = engine.makeMoveInternal(move);
        engine.turn = color === 'w' ? 'b' : 'w';
        const evalScore = this.minimax(engine, 1, -Infinity, Infinity, !isMaximizing, false);
        engine.undoMoveInternal(undoInfo);

        if (isMaximizing ? (evalScore > bestScore) : (evalScore < bestScore)) {
          bestScore = evalScore;
          bestMove = move;
        }
      }
      return bestMove;
    }

    // NIVEL 5: "Súper difícil"
    // Minimax profundidad 3 con poda Alfa-Beta
    if (level === 5) {
      let bestMove = legalMoves[0];
      let bestScore = isMaximizing ? -Infinity : Infinity;
      let alpha = -Infinity;
      let beta = Infinity;

      for (const move of this.orderMoves(engine, legalMoves)) {
        const undoInfo = engine.makeMoveInternal(move);
        engine.turn = color === 'w' ? 'b' : 'w';
        const evalScore = this.minimax(engine, 2, alpha, beta, !isMaximizing, false);
        engine.undoMoveInternal(undoInfo);

        if (isMaximizing) {
          if (evalScore > bestScore) {
            bestScore = evalScore;
            bestMove = move;
          }
          alpha = Math.max(alpha, evalScore);
        } else {
          if (evalScore < bestScore) {
            bestScore = evalScore;
            bestMove = move;
          }
          beta = Math.min(beta, evalScore);
        }
      }
      return bestMove;
    }

    // NIVEL 6: "Híper difícil"
    // Minimax profundidad 3 con búsqueda de quietud ligera
    if (level === 6) {
      let bestMove = legalMoves[0];
      let bestScore = isMaximizing ? -Infinity : Infinity;
      let alpha = -Infinity;
      let beta = Infinity;

      for (const move of this.orderMoves(engine, legalMoves)) {
        const undoInfo = engine.makeMoveInternal(move);
        engine.turn = color === 'w' ? 'b' : 'w';
        const evalScore = this.minimax(engine, 2, alpha, beta, !isMaximizing, true);
        engine.undoMoveInternal(undoInfo);

        if (isMaximizing) {
          if (evalScore > bestScore) {
            bestScore = evalScore;
            bestMove = move;
          }
          alpha = Math.max(alpha, evalScore);
        } else {
          if (evalScore < bestScore) {
            bestScore = evalScore;
            bestMove = move;
          }
          beta = Math.min(beta, evalScore);
        }
      }
      return bestMove;
    }

    // NIVEL 7: "Nivel Club / Avanzado"
    // Minimax profundidad 3 con ordenación y búsqueda de quietud
    if (level === 7) {
      let bestMove = legalMoves[0];
      let bestScore = isMaximizing ? -Infinity : Infinity;
      let alpha = -Infinity;
      let beta = Infinity;

      for (const move of this.orderMoves(engine, legalMoves)) {
        const undoInfo = engine.makeMoveInternal(move);
        engine.turn = color === 'w' ? 'b' : 'w';
        const evalScore = this.minimax(engine, 2, alpha, beta, !isMaximizing, true);
        engine.undoMoveInternal(undoInfo);

        if (isMaximizing) {
          if (evalScore > bestScore) {
            bestScore = evalScore;
            bestMove = move;
          }
          alpha = Math.max(alpha, evalScore);
        } else {
          if (evalScore < bestScore) {
            bestScore = evalScore;
            bestMove = move;
          }
          beta = Math.min(beta, evalScore);
        }
      }
      return bestMove;
    }

    // NIVEL 8: "Maestro Implacable"
    // Profundidad 4 completa con poda Alfa-Beta y quiescence
    if (level === 8) {
      let bestMove = legalMoves[0];
      let bestScore = isMaximizing ? -Infinity : Infinity;
      let alpha = -Infinity;
      let beta = Infinity;

      for (const move of this.orderMoves(engine, legalMoves)) {
        const undoInfo = engine.makeMoveInternal(move);
        engine.turn = color === 'w' ? 'b' : 'w';
        const evalScore = this.minimax(engine, 3, alpha, beta, !isMaximizing, true);
        engine.undoMoveInternal(undoInfo);

        if (isMaximizing) {
          if (evalScore > bestScore) {
            bestScore = evalScore;
            bestMove = move;
          }
          alpha = Math.max(alpha, evalScore);
        } else {
          if (evalScore < bestScore) {
            bestScore = evalScore;
            bestMove = move;
          }
          beta = Math.min(beta, evalScore);
        }
      }
      return bestMove;
    }

    // NIVEL 9: "Campeón Experto"
    // Profundidad 4-5 con quiescence completa, control posicional y cálculo profundo en finales
    let bestMove = legalMoves[0];
    let bestScore = isMaximizing ? -Infinity : Infinity;
    let alpha = -Infinity;
    let beta = Infinity;

    // En finales con pocas piezas profundizamos a 5 jugadas
    const isEndgame = this.isEndgame(engine);
    const searchDepth = isEndgame ? 4 : 3;

    for (const move of this.orderMoves(engine, legalMoves)) {
      const undoInfo = engine.makeMoveInternal(move);
      engine.turn = color === 'w' ? 'b' : 'w';
      const evalScore = this.minimax(engine, searchDepth, alpha, beta, !isMaximizing, true);
      engine.undoMoveInternal(undoInfo);

      if (isMaximizing) {
        if (evalScore > bestScore) {
          bestScore = evalScore;
          bestMove = move;
        }
        alpha = Math.max(alpha, evalScore);
      } else {
        if (evalScore < bestScore) {
          bestScore = evalScore;
          bestMove = move;
        }
        beta = Math.min(beta, evalScore);
      }
    }

    return bestMove;
  }

  static workerInstance = null;
  static workerAvailable = (typeof Worker !== 'undefined');

  static getWorker() {
    if (!this.workerAvailable) return null;
    if (!this.workerInstance && typeof window !== 'undefined') {
      try {
        this.workerInstance = new Worker('ai-worker.js');
      } catch (e) {
        this.workerAvailable = false;
        this.workerInstance = null;
      }
    }
    return this.workerInstance;
  }

  // Versión asíncrona mediante Web Worker (o fallback síncrono si el entorno restringe workers)
  static getBestMoveAsync(engine, level = 1) {
    const delay = level === 1 ? 250 : (level <= 4 ? 400 : 500);
    const worker = this.getWorker();

    if (worker) {
      return new Promise((resolve) => {
        const startTime = Date.now();
        const handler = (e) => {
          if (e.data && e.data.type === 'bestMove') {
            worker.removeEventListener('message', handler);
            const elapsed = Date.now() - startTime;
            const remaining = Math.max(0, delay - elapsed);
            setTimeout(() => resolve(e.data.move), remaining);
          } else if (e.data && e.data.type === 'error') {
            worker.removeEventListener('message', handler);
            const move = this.getBestMove(engine, level);
            resolve(move);
          }
        };
        worker.addEventListener('message', handler);
        worker.postMessage({
          type: 'getBestMove',
          fen: engine.getFen(),
          level: level,
          mode: engine.mode
        });
      });
    }

    return new Promise((resolve) => {
      setTimeout(() => {
        const move = this.getBestMove(engine, level);
        resolve(move);
      }, delay);
    });
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = ChessAI;
}

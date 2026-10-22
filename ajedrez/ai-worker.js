/**
 * Web Worker para el cálculo de Inteligencia Artificial del Ajedrez LeoLand
 * Permite ejecutar Minimax y búsqueda de quietud en un hilo paralelo sin congelar la UI.
 */

if (typeof importScripts === 'function') {
  try {
    importScripts('chess-engine.js', 'ai.js');
  } catch (e) {
    console.warn('Error en importScripts del Worker:', e);
  }
}

self.onmessage = function(e) {
  const data = e.data;
  if (!data || data.type !== 'getBestMove') return;

  const { fen, level, mode, requestId } = data;

  try {
    const engine = new ChessEngine(mode || 'normal');
    engine.loadFen(fen);
    const bestMove = ChessAI.getBestMove(engine, level || 1);
    self.postMessage({
      type: 'bestMove',
      move: bestMove,
      requestId: requestId
    });
  } catch (err) {
    self.postMessage({
      type: 'error',
      error: err && err.message ? err.message : String(err),
      requestId: requestId
    });
  }
};

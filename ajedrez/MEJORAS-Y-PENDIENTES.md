# 👑 Ajedrez LeoLand — Plan de Mejoras, Riesgos y Tareas Pre-Lanzamiento

> **Documento de auditoría técnica y control de calidad.**  
> Utiliza esta lista de verificación (`[ ]` / `[x]`) para llevar el seguimiento de cada tarea antes de publicar el juego.

---

## 📋 Lista de Tareas y Seguimiento

### 🔴 Prioridad 0 — Críticas / Bloqueantes (Bugs Funcionales y Soft-locks)
- [x] **P0.1** Corregir bucle infinito en finales sin material (K vs K, K+N vs K, etc.) en Modo 1 ("Combate Total / Sin Tablas"). *(Resuelto en `chess-engine.js`)*
- [x] **P0.2** Solucionar soft-lock al restaurar partida guardada en el turno de la IA (la IA se queda esperando y no mueve). *(Resuelto en `app.js`)*
- [x] **P0.3** Bloquear el botón "Deshacer" (`btn-undo`) mientras la IA está pensando (`isAIThinking`) para evitar desincronización de jugadas. *(Resuelto en `app.js` y `styles.css`)*
- [x] **P0.4** Guardar y restaurar el contador `fullMoves` en `undoMoveInternal()` del motor de ajedrez. *(Resuelto en `chess-engine.js`)*
- [x] **P0.5** Forzar el giro correcto del tablero cuando se juega con color "Al azar (50/50)" y tocan Negras. *(Resuelto en `app.js`)*

---

### 🟠 Prioridad 1 — Alta (Experiencia de Usuario, Móvil y Sonido)
- [x] **P1.1** Compactar y adaptar la cabecera fija (`.site-header`) para pantallas móviles estrechas (< 600px) y apaisadas. *(Resuelto en `index.html` y `styles.css`)*
- [x] **P1.2** Desbloquear el `AudioContext` en el primer toque de usuario (`touchstart` / `click`) para garantizar sonido en Safari iOS. *(Resuelto en `sound.js`)*
- [x] **P1.3** Corregir el modal de coronación para que muestre piezas negras (`q`, `r`, `b`, `n`) cuando quien corona son las Negras. *(Resuelto en `app.js`)*
- [x] **P1.4** Añadir botón de cancelar o cerrar en el modal de coronación si el jugador arrastró el peón por error. *(Resuelto en `app.js`)*
- [x] **P1.5** Ajustar el mensaje del Stickman al recibir jaque cuando el jugador lleva Negras (no decir siempre "Tu rey blanco"). *(Resuelto en `app.js`)*

---

### 🟡 Prioridad 2 — Media (Robustez, Persistencia y Modos Especiales)
- [x] **P2.1** Sanitizar nombres de perfil (`escapeHtml`) para prevenir inyecciones HTML en `innerHTML` de los modales. *(Resuelto en `app.js`)*
- [x] **P2.2** Guardar y cargar el `adaptiveLevel` individualmente dentro de cada perfil (`ProfileSystem`), no en una clave global. *(Resuelto en `app.js` y `profile-system.js`)*
- [x] **P2.3** Guardar `initialFen` en el historial de partidas (`lastGameRecord`) para que el visor interactivo (Replay) funcione en partidas de Colocación Libre y Reto Diario. *(Resuelto en `app.js`)*
- [x] **P2.4** Indicar explícitamente en la interfaz que el Modo 3 (Colocación Libre) configura las piezas blancas y la máquina genera las negras. *(Resuelto en `index.html` y `app.js`)*

---

### 🔵 Prioridad 3 — Baja / Optimizaciones Futuras
- [x] **P3.1** Mover el algoritmo Minimax a un `Web Worker` para evitar microcongelamientos de la interfaz en móviles durante niveles altos. *(Resuelto en `ai-worker.js` y `ai.js`)*
- [x] **P3.2** Diferenciar las profundidades de cálculo entre los Niveles 7, 8 y 9 y ajustar los textos de ELO / Gran Maestro. *(Resuelto en `ai.js` e `index.html`)*
- [x] **P3.3** Ofrecer notación algebraica estándar de ajedrez (SAN: `e4`, `Cf3`, `Dxf7#`) en el registro de jugadas además de las coordenadas `e2→e4`. *(Resuelto en `chess-engine.js` y `app.js`)*

---

## 🔍 Detalle Técnico de los Puntos a Mejorar

---

### 🔴 PRIORIDAD 0: CRÍTICAS Y BUGS FUNCIONALES

#### P0.1. Bucle infinito en finales sin material en Modo 1
* **Archivos afectados:** `chess-engine.js` (Líneas 673–700)
* **Causa:** En el modo por defecto (`'normal'`), se desactivaron las tablas FIDE para que los niños siempre puedan ganar por arrinconamiento del rey. Sin embargo, también se desactivó la comprobación de **material insuficiente** (`isInsufficientMaterial`) y la regla de movimientos sin capturas. Si ambos reyes se quedan solos (Rey vs Rey), es matemáticamente imposible dar jaque mate o ahogado. La partida sigue corriendo para siempre sin fin posible.
* **Solución propuesta:** En `checkGameEndStatus()`, verificar si hay material insuficiente o límite de jugadas incluso en Modo 1:
  ```javascript
  if (this.isInsufficientMaterial()) {
    this.gameOver = true;
    this.gameResult = 'draw';
    this.gameResultReason = '¡Fin de partida! No queda material suficiente en el tablero para dar mate.';
    return;
  }
  ```

---

#### P0.2. Soft-lock al reanudar partida guardada en turno de la IA
* **Archivos afectados:** `app.js` (Líneas 767–824 en `restoreOngoingGameProcessIfAvailable()`)
* **Causa:** Si el jugador recarga la página o apaga el dispositivo en el turno de las negras (o cuando le tocaba mover a la máquina), la partida se restaura con el turno de la IA, pero nunca se llama a `playAIMove()`. Como el turno es de la IA, el usuario no puede mover piezas y el juego se queda atascado indefinidamente.
* **Solución propuesta:** Al final de `restoreOngoingGameProcessIfAvailable()`, disparar el turno de la IA si la partida no ha terminado:
  ```javascript
  if (opponentMode !== 'two_players' && !activePuzzle && engine.turn !== playerColor && !engine.gameOver) {
    setTimeout(() => { playAIMove(); }, 600);
  }
  ```

---

#### P0.3. Carrera crítica (Race Condition) en botón Deshacer
* **Archivos afectados:** `app.js` (Líneas 480–555 en `btnUndo`)
* **Causa:** El botón no comprueba si la IA está calculando (`if (isAIThinking) return;`). Si el usuario pulsa "Deshacer" mientras la IA está pensando, el tablero retrocede a la jugada anterior del jugador, pero la promesa asíncrona de la IA termina unos milisegundos después y ejecuta la jugada sobre el tablero revertido, corrompiendo la posición.
* **Solución propuesta:** Comprobar `if (isAIThinking) return;` al inicio del callback de `btnUndo` y deshabilitar visualmente el botón (opacidad/disabled) mientras `isAIThinking === true`.

---

#### P0.4. Contador `fullMoves` se incrementa sin límite al deshacer jugadas
* **Archivos afectados:** `chess-engine.js` (Líneas 479–555 en `makeMoveInternal` y `undoMoveInternal`)
* **Causa:** `playMove` suma `fullMoves++` cuando mueven las negras. Sin embargo, `makeMoveInternal` no almacena `fullMoves` en `undoInfo` y `undoMoveInternal` no lo restablece. Si un jugador mueve y deshace varias veces, el número de jugada del FEN sube sin límite (ej. jugada 30 estando al inicio).
* **Solución propuesta:**
  - En `makeMoveInternal`: añadir `fullMoves: this.fullMoves` dentro de `undoInfo`.
  - En `undoMoveInternal`: añadir `this.fullMoves = fullMoves;`.

---

#### P0.5. Orientación errónea en modo de color "Al azar (50/50)"
* **Archivos afectados:** `app.js` (Líneas 850–875 en `startNewGame()`)
* **Causa:** Cuando el selector de color es `'random'`, el color se sortea en tiempo de ejecución. Pero inmediatamente después, el tablero lee `localStorage.getItem('leoland_chess_board_flipped')`. Si en la partida anterior se jugó con blancas, la variable guardada es `'false'`, por lo que si el azar otorga Negras, el tablero no se gira y el jugador ve sus piezas arriba.
* **Solución propuesta:** Si el modo es `'random'`, ignorar la clave persistida y definir directamente `flipped = (playerColor === 'b')`.

---

### 🟠 PRIORIDAD 1: EXPERIENCIA DE USUARIO, MÓVIL Y SONIDO

#### P1.1. Cabecera fija demasiado alta en pantallas móviles
* **Archivos afectados:** `styles.css` (Líneas 37–57) e `index.html` (Líneas 12–37)
* **Causa:** `.site-header` tiene `position: sticky; top: 0;` y contiene 5 botones con texto largo (`Mis Partidas`, `Problemas de Mate`, `Academia Stickman`, `Sonido`, etc.). En teléfonos de 360–414px o en orientación horizontal (landscape), la cabecera ocupa múltiples líneas y roba entre el 30% y 50% de la pantalla útil.
* **Solución propuesta:**
  - En `@media (max-width: 650px)`, ocultar el texto de los botones de la cabecera mostrando únicamente su icono/emoji (`👑`, `📜`, `🧩`, `🎓`, `🔊`).
  - Reducir el padding de `.site-header` en móviles a `6px 10px`.

---

#### P1.2. Desbloqueo de AudioContext para Safari (iOS / iPadOS)
* **Archivos afectados:** `sound.js` (Líneas 16–26 en `SoundEffects.init`)
* **Causa:** En iOS Safari, un `AudioContext` solo puede reanudarse en respuesta directa a un gesto táctil (`touchstart` o `click`). Si el usuario juega con negras y la IA realiza la primera jugada dentro de un temporizador asíncrono, Safari bloquea el sonido de esa y las siguientes jugadas.
* **Solución propuesta:** Añadir un listener de un solo uso en `app.js` o `sound.js`:
  ```javascript
  const unlockAudio = () => {
    if (sounds && sounds.init) sounds.init();
    document.removeEventListener('touchstart', unlockAudio);
    document.removeEventListener('click', unlockAudio);
  };
  document.addEventListener('touchstart', unlockAudio, { once: true });
  document.addEventListener('click', unlockAudio, { once: true });
  ```

---

#### P1.3 y P1.4. Modal de coronación: piezas negras y botón cancelar
* **Archivos afectados:** `app.js` (Líneas 2000–2045 en `showPromotionModal()`)
* **Causa:** El modal siempre genera `ChessPieces.getSvg('Q')`, `'R'`, `'B'`, `'N'` en mayúsculas (blancas). Si el peón que corona es negro, se muestran iconos blancos. Además, si el jugador coronó por error al soltar el peón, no hay botón de cancelar.
* **Solución propuesta:**
  - Detectar el color del peón que corona (`const isWhite = (engine.turn === 'w');`) y pedir los glifos con mayúscula o minúscula según corresponda.
  - Añadir botón "✕ Cancelar" que limpie `pendingPromotion` y redibuje el tablero sin ejecutar la jugada.

---

#### P1.5. Mensajes del Stickman adaptados al color del jugador
* **Archivos afectados:** `app.js` (Línea 1257)
* **Causa:** Cuando la IA da jaque al jugador, el mensaje del Stickman está cableado en código a: `"¡Tu rey blanco está en JAQUE!"`. Si el usuario eligió jugar con Negras, el mensaje es contradictorio.
* **Solución propuesta:** Cambiar a:
  ```javascript
  const kColor = engine.turn === 'w' ? 'blanco' : 'negro';
  setCompanionSpeech('shocked', `¡¡CUIDADO!! 👑 ¡Tu rey ${kColor} está en JAQUE! ¡Debes defenderte!`);
  ```

---

### 🟡 PRIORIDAD 2: ROBUSTEZ, PERSISTENCIA Y MODOS ESPECIALES

#### P2.1. Sanitización de nombres de perfil contra inyección HTML
* **Archivos afectados:** `app.js` (Líneas 2353, 2615, 2648)
* **Causa:** Al crear o mostrar perfiles, el nombre `${p.name}` se inserta directamente en plantillas literales asignadas a `innerHTML`. Caracteres como `<`, `>`, `"` pueden romper el diseño o ejecutar código local no deseado.
* **Solución propuesta:** Crear una función auxiliar:
  ```javascript
  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }
  ```
  y usar `escapeHtml(p.name)` en todas las plantillas.

---

#### P2.2. Aislamiento de `adaptiveLevel` por cada perfil
* **Archivos afectados:** `app.js` (Líneas 1348, 1369) y `profile-system.js` (Línea 52)
* **Causa:** Al ganar o perder partidas adaptativas, el nivel se guarda únicamente en `localStorage.setItem('leoland_chess_adaptive_level', adaptiveLevel)`. Si juegan varios usuarios (ej. un niño de 6 años y un adulto), ambos comparten la misma progresión de dificultad.
* **Solución propuesta:** Al subir o bajar de nivel adaptativo, actualizar `profileSystem.updateActiveProfile({ adaptiveLevel })` y leerlo al cambiar de perfil en `loadPersistedSettings()`.

---

#### P2.3. Guardar `initialFen` para el visor interactivo de partidas
* **Archivos afectados:** `app.js` (Líneas 1282–1300 en `handleGameOver` y 2725–2737 en `openInteractiveReplay`)
* **Causa:** En `openInteractiveReplay`, la función `getBoardStateAtStep` siempre inicializa con `ChessEngine.resetToStandard()`. Si la partida procedía del Modo 3 (Colocación Libre) o del Reto Diario (piezas revueltas), las jugadas registradas fallan al ejecutarse sobre el tablero clásico.
* **Solución propuesta:** Registrar `initialFen: engine.history[0]?.undoInfo ? ... : startFen` en `lastGameRecord` y usarlo en el visor interactivo: `repEngine.loadFen(game.initialFen || standardFen)`.

---

### 🔵 PRIORIDAD 3: OPTIMIZACIONES Y FUTURAS MEJORAS

#### P3.1. Migración de Minimax a un Web Worker
* **Beneficio:** Elimina por completo cualquier bloqueo del hilo principal de renderizado en navegadores móviles durante el cálculo de los niveles 6 al 9. Permite además implementar un temporizador de cancelación si el cálculo excede cierto tiempo límite.

#### P3.2. Calibración de Niveles de IA y Expectativas
* **Beneficio:** Evita duplicidades (los niveles 7 y 8 ejecutan actualmente exactamente la misma función). Ajustar la terminología para no prometer "Gran Maestro Internacional" con un motor minimax sin tablas de transposición.

#### P3.3. Notación algebraica estándar (SAN)
* **Beneficio:** Mostrar jugadas como `e4`, `Cf3`, `Axf7+`, `O-O` aporta un valor pedagógico enorme a los niños y aficionados que están aprendiendo ajedrez real en escuelas o clubes.

---

##  Estado Actual Verificado del Sistema
- ✅ **25 Problemas de Mate:** Verificados al 100% mediante simulación con el motor (todos los movimientos y réplicas son legales y concluyen en mate).
- ✅ **12 Lecciones de la Academia Stickman:** Estructura interactiva y animaciones operativas.
- ✅ **Efectos de Sonido Sintetizados:** Procedurales con Web Audio API, sin dependencias de archivos externos ni enlaces rotos.
- ✅ **Piezas Vectoriales SVG:** Nítidas en cualquier resolución y dispositivo.

---

## 🛠️ Registro Detallado de Implementaciones Realizadas

### Tareas P0 (Críticas)
1. **P0.1 (Material insuficiente en Modo 1):** Modificado `checkGameEndStatus()` e `isInsufficientMaterial()` en `chess-engine.js`. La comprobación de material insuficiente ahora actúa en todos los modos, evitando que K vs K, K+N vs K, K+B vs K o alfiles en casillas de igual color se queden en bucle infinito. Añadido además límite de seguridad de 75 movimientos sin peones ni capturas.
2. **P0.2 (Soft-lock al reanudar partida en turno de IA):** En `restoreOngoingGameProcessIfAvailable()` de `app.js`, se detecta si la partida restaurada estaba en turno de la máquina y se invoca `playAIMove()` tras 600 ms.
3. **P0.3 (Condición de carrera y bloqueo de botón Deshacer):** En `playAIMove()` de `app.js`, se implementó el identificador de petición `aiRequestId` y se deshabilita `btnUndo` con clase `.disabled`. En `styles.css` se agregaron las reglas `.btn:disabled, .btn.disabled` con `pointer-events: none` y `opacity: 0.45`. Al terminar el cálculo se reactiva el botón.
4. **P0.4 (Restauración de fullMoves en undoMove):** En `chess-engine.js`, `makeMoveInternal()` guarda `fullMoves` en `undoInfo` y `undoMoveInternal()` lo restablece fielmente.
5. **P0.5 (Orientación en color Al azar):** En `startNewGame()` y `loadPersistedSettings()` de `app.js`, cuando el modo es `'random'`, el tablero se orienta directamente según el color sorteado (`flipped = (playerColor === 'b')`).

### Tareas P1 (Experiencia y Móvil)
1. **P1.1 (Cabecera responsive en móviles):** En `index.html` se envolvieron los textos de los botones en `<span class="btn-text">` y en `styles.css` se agregaron media queries para `< 800px` y `< 600px`. En pantallas estrechas o móviles en apaisado, los textos largos se ocultan automáticamente, conservando los emojis/iconos en una sola fila compacta y usable.
2. **P1.2 (Desbloqueo de AudioContext en iOS Safari):** En `sound.js`, se implementó `unlockAudioOnUserGesture()`, que escucha de forma global el primer gesto del usuario (`touchstart`, `touchend`, `click`, `keydown`) para ejecutar `this.init()` dentro del hilo de evento y desbloquear el audio en Safari iOS/iPadOS.
3. **P1.3 (Coronación con piezas negras):** En `showPromotionModal()` de `app.js`, se evalúa `engine.turn === 'w'`. Si quien corona son las Negras, se generan y muestran los SVGs de piezas negras (`q`, `r`, `b`, `n`), con el texto contextualizado ("peón negro").
4. **P1.4 (Botón Cancelar en coronación):** En `showPromotionModal()` de `app.js`, se incorporó tanto un botón de cierre en esquina (`btn-close-promo-x`) como un botón inferior (`btn-cancel-promo`), que limpian `pendingPromotion`, deseleccionan la casilla y repintan el tablero en su posición previa si el usuario soltó el peón por error.
5. **P1.5 (Avisos dinámicos de jaque al rey negro):** Tanto en la jugada del jugador como en `playAIMove()`, se parametrizó el nombre del color del rey en peligro (`engine.turn === 'w' ? 'blanco' : 'negro'`), evitando avisos contradictorios cuando el jugador conduce las piezas negras.

### Tareas P2 (Robustez y Persistencia)
1. **P2.1 (Sanitización XSS de nombres de perfil):** Creada la función `escapeHtml()` en `app.js` e implementada en `openProfileModal()`, `showDeleteConfirmationTwoSteps()` y `openGameHistoryModal()`, evitando que caracteres especiales o inyecciones de código en el nombre de jugador rompan el DOM o ejecuten scripts en plantillas literales.
2. **P2.2 (Aislamiento de adaptiveLevel por perfil):** Integrado el campo `adaptiveLevel` en `ProfileSystem` (con valor inicial por defecto 3) y sincronizado en `loadPersistedSettings()`, selector de dificultad y `handleGameOver()` (subida/bajada de nivel). Al cambiar de usuario activo, cada jugador conserva de forma estricta e independiente su propia dificultad adaptativa alcanzada.
3. **P2.3 (Preservación de initialFen para visor Replay):** Rastreo de `currentGameInitialFen` en `startNewGame` (`null`), `startDailyChallenge` (FEN revuelto diario), `startCustomGame` (FEN de colocación personalizada) y `restoreOngoingGameProcessIfAvailable`. En `handleGameOver()`, se guarda `initialFen` dentro de `lastGameRecord`, y en `openInteractiveReplay(game)` el tablero de repaso arranca con `repEngine.loadFen(game.initialFen)` si procede, garantizando que el visor interactivo reproduzca fielmente partidas del Modo 3 y Reto Diario.
4. **P2.4 (Aclaración de despliegue en Modo 3):** Actualizado el texto descriptivo del panel en `index.html` e incorporado mensaje pedagógico del Rey Stickman en `enterCustomPlacementMode()` (`app.js`), clarificando que el usuario ubica sus piezas blancas y que al pulsar "Empezar Batalla" la IA desplegará automáticamente sus tropas negras si no fueron colocadas manualmente.

### Tareas P3 (Optimizaciones y Notación Estándar)
1. **P3.1 (Web Worker para Minimax):** Creado el script independiente `ai-worker.js` con soporte para mensajes `getBestMove` e importación modular de scripts. En `ai.js`, el método `getBestMoveAsync()` delega el cómputo del árbol Minimax a un hilo de fondo (Web Worker), evitando congelamientos en dispositivos móviles. Incluye fallback transparente a `setTimeout` en caso de entornos con restricciones locales `file:///`.
2. **P3.2 (Calibración táctica de Niveles 7 a 9):**
   - **Nivel 7 ("Nivel Club / Avanzado"):** Profundidad táctica 3 con ordenación de movimientos agresivos (MVV-LVA) y búsqueda quiescence en capturas.
   - **Nivel 8 ("Maestro Implacable"):** Profundidad 4 completa con poda Alfa-Beta y quiescence.
   - **Nivel 9 ("Campeón Experto"):** Búsqueda táctica profunda de 4 a 5 niveles en finales de partida.
   - Ajustadas las descripciones en `ai.js` e `index.html` eliminando falsas promesas de títulos FIDE no acordes a motores de navegador sin libros de aperturas masivos.
3. **P3.3 (Notación algebraica SAN):** Implementado el método estático `ChessEngine.moveToSan(boardBefore, turnBefore, move, engineAfter)` en `chess-engine.js`, generando notación oficial en español (`e4`, `d5`, `exd5`, `Cf3`, `Axf7+`, `Dxf7#`, `O-O`, `O-O-O`, `d8=D`). La notación SAN se genera automáticamente al ejecutar cada jugada en `playMove()`, se visualiza en el panel lateral de movimientos (`#moves-log`) con tooltips de coordenadas amigables, y se integra en la tabla de jugadas del visor interactivo de partidas.

### Tareas Adicionales (Persistencia de Modos e Integración de Edad en Perfil)
1. **Ficherito de Guardado de Modos de Juego (`game-modes.js`):** Creada la clase `GameModesManager` en su propio módulo independiente para gestionar la persistencia y carga de los modos preferidos (modo de reglas, oponente, edad, color y dificultad). Ahora los cambios temporales en los selectores de la barra de control durante la partida no sobrescriben la configuración predeterminada; solo se hace permanente si el usuario pulsa el botón **"💾 Guardar Modos de Juego"**. Si el usuario apaga el ordenador o recarga la página sin pulsar dicho botón, el juego se inicia automáticamente con sus modos guardados anteriores (por ejemplo, 8 años y Colocación Libre).
2. **Integración de la Edad en el Perfil:** La edad del jugador se vincula de manera integral al perfil:
   - En el botón superior de perfil (`#btn-profile-top`) se muestra ahora el avatar, nombre y edad (ej. `👑 Leo (8 años)`).
   - En el modal de perfiles (`openProfileModal`) cada tarjeta de jugador incluye un selector directo de edad (`.profile-card-age-select`) para editar la edad de cualquier perfil sin salir de la ventana.
   - En la barra de controles la etiqueta de edad indica dinámicamente `🎂 Edad (<Nombre>):`, sincronizándose de forma bidireccional con el perfil activo.




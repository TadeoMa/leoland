# 🕹️ Estudio de Stack y Arquitectura: Beat 'em Up 2.5D en HTML5 Canvas

Documento de aprendizaje técnico elaborado a partir del análisis de ingeniería de ***Pataconia Adventures*** (`game.monjo.eu`), un *beat 'em up* arcade cooperativo en producción, con el objetivo de extraer patrones, trucos de rendimiento y decisiones de arquitectura directamente aplicables al desarrollo de **Ninja Enemy**.

---

## 1. Resumen del Stack Tecnológico

La conclusión principal del análisis es que **no hace falta ningún motor externo pesado** (ni Phaser, ni PixiJS, ni Kaboom/KAPLAY, ni Unity/Godot WebGL) para lograr un *beat 'em up* fluido, vistoso y completo en navegador:

* **Motor gráfico:** **HTML5 `<canvas>` 2D nativo** (`ctx = canvas.getContext('2d')`), sin WebGL.
* **Lenguaje y empaquetado:** **JavaScript / ES Modules vanilla** empaquetado con **Vite** en un único *bundle* muy ligero (~`229 KB` minificado).
* **Interfaz mixta (DOM + Canvas):** Los menús complejos viven en **HTML/CSS** superpuestos sobre el `<canvas>`, mientras que la acción, el HUD de combate y las cinemáticas corren dentro del lienzo.
* **Arte híbrido (PNG + Procedural):** Combina hojas de *sprites* y capas `.png` recortadas con `drawImage()` junto a efectos de luz, sombras, partículas y accesorios dibujados por código mediante primitivas vectoriales 2D.
* **Audio híbrido:** Pistas `.mp3` para música y voces puntuales + sintetizador **Web Audio API** (`AudioContext` y osciladores) para los efectos de sonido arcade instantáneos.

---

## 2. Arquitectura de Interfaz: HTML/CSS para Menús + `<canvas>` para la Acción

En lugar de programar botones, selectores, listas o formularios dentro del propio `<canvas>` (algo tedioso y difícil de hacer *responsive*), el diseño separa claramente dos capas dentro de un contenedor `<section id="cabinet">`:

1. **Capa inferior (`<canvas id="game" width="960" height="540">`):** Siempre presente a resolución interna fija `16:9`. Incluso en el menú principal sigue pintando el escenario y a los héroes en reposo de fondo para dar vida a la pantalla.
2. **Capa superior (`<div id="overlay">` y modales HTML):** Menú de inicio, selector de dificultad, armario de apariencias, tienda y guardado.
   * Al pulsar **Jugar**, el `#overlay` pasa a `display: none` (un `MutationObserver` añade la clase `.playing` al `<body>`) y el `<canvas>` toma el protagonismo absoluto, permitiendo además pantalla completa real con `cabinet.requestFullscreen()`.

> **Lección clave:** Usar HTML/CSS para menús ahorra cientos de líneas de código de UI y ofrece tipografía nítida, accesibilidad y soporte inmediato de ratón/táctil, reservando el `<canvas>` exclusivamente para el bucle a 60 FPS.

---

## 3. Escenarios Modulares: Parallax por Franjas en vez de un PNG Gigante

Un nivel largo de *beat 'em up* **no se diseña como un único `.png` kilométrico** (consumiría demasiada memoria RAM/VRAM y tardaría en cargar). En su lugar se emplean dos técnicas combinadas:

### 3.1. Corte en franjas horizontales (*Layer Slicing*) y repetición cíclica
En el nivel costero, una sola imagen base (`patacona-coast-layers.png`) contiene apilados verticalmente los distintos planos del paisaje. El motor la recorta horizontalmente con los 9 parámetros de `ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh)` y repite cada franja cada `960px` aplicando un multiplicador de *parallax* distinto según la posición `camera.x`:

| Plano del escenario | Franja vertical del PNG (`sy..sy+sh`) | Velocidad de *Parallax* | Sensación espacial |
| :--- | :--- | :---: | :--- |
| **Cielo (`sky`)** | `0% – 37%` | `0.08×` | Horizonte casi estático |
| **Mar (`sea`)** | `37% – 55%` | `0.22×` | Fondo lejano lento |
| **Arena (`sand`)** | `55% – 64.5%` | `0.48×` | Plano intermedio |
| **Decorados (`scenery`)** | *Atlas* secundario | `0.65×` | Edificios / chiringuitos |
| **Palmeras (`palms`)** | *Atlas* secundario | `0.90×` | Cerca de la acera |
| **Paseo / Suelo (`ground`)** | `64.5% – 100%` | `1.00×` | Suelo real donde pisan los actores |

*(En niveles interiores o industriales más complejos, en vez de cortar una sola imagen se cargan capas separadas `sky.png`, `far.png`, `mid.png`, `ground.png` y un primer plano `fore.png` que pasa por delante de los personajes).*

### 3.2. Estampado periódico de hitos (*Landmarks*)
Para que la repetición de las franjas no resulte monótona, el motor intercala recortes de un *atlas* de elementos singulares (`landmarks.png`, `scenery.png`) usando divisiones enteras de la cámara (`Math.floor((cameraX * parallax) / intervalo)`), colocando edificios, farolas, bancos o vehículos estrellados a intervalos distintos (cada `230px`, `470px`, `900px` o `1500px`) de forma que las capas nunca coinciden exactamente igual.

---

## 4. Mundo 2.5D: Ordenación por Eje `Y` y Siluetas de Colisión por Píxel

### 4.1. *Painter's Algorithm* unificado (*Y-Sorting*)
En cada fotograma, la función de renderizado agrupa en un **único array temporal** todos los elementos visibles en pantalla:
* Héroes vivos o cayendo (`kind: "actor"`)
* Enemigos (`kind: "actor"`)
* Objetos recolectables en el suelo (`kind: "item"`)
* Decorados rompibles y obstáculos (`kind: "prop"` / `"obstacle"`)

A cada elemento se le calcula su **coordenada `y` de base en el suelo** (descontando la elevación aérea `z` para que un personaje que salta en el mismo carril no cambie erróneamente de plano, salvo cuando está subido sobre una plataforma `supportId`), se ordena con `.sort((a, b) => a.y - b.y)` y se pinta de atrás hacia delante.

### 4.2. Truco avanzado: Mapa de alturas automático leyendo el canal Alfa del PNG
Para que los jugadores puedan **subirse encima de coches, barcas, gradas o barricadas** cuyos `.png` tienen formas irregulares (un capó más bajo que el techo del coche), en lugar de definir cajas de colisión complejas a mano:
1. La primera vez que se usa un obstáculo `.png`, se dibuja reducido en un `<canvas>` auxiliar oculto en memoria (`64×64` o `36×N`) creado con `getContext("2d", { willReadFrequently: true })`.
2. Se lee el *buffer* RGBA mediante `getImageData(0, 0, 64, 64).data`.
3. Columna por columna (`x = 0..63`), se busca desde arriba el primer píxel con opacidad suficiente (`alpha > 80`) y se guarda ese porcentaje vertical en un `Float32Array` cacheado en un `Map`.
4. Durante el juego, basta consultar esa tabla según la posición `x` del personaje para apoyar sus pies exactamente sobre la silueta visible del `.png`.

---

## 5. Arte Híbrido: Cuándo Usar `.png` y Cuándo Dibujar por Código

Uno de los mayores aciertos del stack analizado es **no intentar hacerlo todo solo con PNGs ni todo solo con código**, sino combinar lo mejor de cada enfoque:

* **Con hojas de *sprites* `.png` (`drawImage`):**
  * Animaciones de personajes principales, enemigos, mascotas, objetos rompibles (cajas, papeleras) y comida curativa. Aportan carisma artístico, detalle y volumen imposibles de igualar rápido con geometría básica.
* **Con primitivas vectoriales de Canvas 2D (`fillRect`, `arc`, `ellipse`, `createLinearGradient`, polígonos):**
  * **Sombras dinámicas en el suelo:** Elipses semitransparentes en `(x, y)` que se encogen cuando el personaje salta (`z > 0`).
  * **Efectos especiales y energía:** Rayos verticales con degradados lineales (`createLinearGradient`), ondas expansivas de golpes especiales, brillos animados sobre el agua (`Math.sin(tiempo)`), chispas de impacto y textos de daño/avisos.
  * **Accesorios / *Skins* ligeras:** Pequeñas funciones poligonales (`moveTo` / `lineTo`) ancladas a la cabeza o manos del *sprite* con `ctx.translate` y `ctx.scale`, permitiendo añadir cascos, gorros o armas sin tener que duplicar toda la hoja de *sprites* `.png`.

---

## 6. Bucle de Juego (*Game Loop*), *Game Feel* y Controles Multi-Dispositivo

### 6.1. Delta-Time seguro + *Hitstop* + *Screen Shake*
* **Paso de tiempo acotado:** `const dt = Math.min(0.04, (now - lastTime) / 1000);` — evita que si el navegador pierde el foco o da un tirón, los personajes atraviesen paredes al volver.
* **Pausa de impacto (*Hitstop*):** Un temporizador global de congelación (`if (hitstop > 0) { hitstop -= dt; return; }`) detiene unos milisegundos la actualización física tras un golpe contundente mientras el renderizado sigue activo, dando peso real a cada puñetazo.
* **Temblor de cámara (*Screen Shake*):** Antes de pintar el escenario se aplica `ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake)`, amortiguando `shake` hacia `0` en cada frame.

### 6.2. Entrada Unificada (Teclado + Táctil + Gamepad API)
* **Detección automática del método activo:** Cambia dinámicamente las ayudas visuales en pantalla según si el último evento provino de teclado, pantalla táctil (`touchstart`) o mando USB/Bluetooth (`navigator.getGamepads()`).
* **Identificación de marca de mando:** Inspecciona `gamepad.id` con expresiones regulares (`/playstation|dualsense|dualshock|sony|ps[45]/i` vs `/xbox|xinput|microsoft/i`) para mostrar los iconos/textos exactos (**Cuadrado / Cruz** frente a **X / A**).
* **Detección de flanco en mandos:** Como la *Gamepad API* no lanza eventos `keydown` para botones, guarda al final de cada fotograma el estado booleano previo de los 17 botones en un `Map` (`prevButtons`) para distinguir entre «botón mantenido» y «recién pulsado».

---

## 7. Aplicación Directa a **Ninja Enemy**

Comparativa de qué adoptamos directamente de este stack y qué adaptamos a las reglas propias de nuestro proyecto en LeoLand:

| Aspecto Técnico | En el Stack Analizado (`game.monjo.eu`) | Cómo lo aplicamos en **Ninja Enemy** |
| :--- | :--- | :--- |
| **Motor de render** | HTML5 `<canvas>` 2D vanilla (`960×540`) | HTML5 `<canvas>` 2D vanilla a **`640×360`** con escalado CSS `pixelated` para estética auténtica **16-Bit SNES**. |
| **Empaquetado** | Vite (genera *bundle* con servidor HTTP) | **Módulos JS limpios sin compilación obligatoria**, manteniendo compatibilidad directa tanto en servidor web como abriendo `index.html` en local (`file://`). |
| **UI vs Juego** | Menús en DOM HTML/CSS + Acción en Canvas | **Adoptado al 100%:** Selector de los 4 Shinobis, niveles y ajustes CRT en HTML/CSS sobre el `<canvas>`. |
| **Fondos y Parallax** | Franjas recortadas con `drawImage` + hitos repetibles | **Adoptado:** Dividir fondos nocturnos/urbanos en plano lejano (cielo/rascacielos), fachada media y acera/calzada `1.0×` despejada. |
| **Arte y Efectos** | *Spritesheets* PNG + sombras/efectos vectoriales | **Adoptado al 100%:** Shinobis, enemigos y cajas en `.png` pixel-art + sombras elípticas, destellos de golpe, *hitstop* y líneas cinéticas por código en Canvas. |
| **Lectura de Píxeles (`getImageData`)** | Contorno superior de coches/obstáculos | Usar siempre dentro de bloque `try / catch` (por seguridad CORS en `file://`) con *fallback* geométrico/CSS `hue-rotate` para no romper nunca en apertura local. |
| **Controles** | Teclado + Táctil + Gamepad API | Incorporar soporte de **Gamepad API** junto al teclado (con doble toque `→→` para sprint) y cruceta/botones táctiles móviles. |
| **Audio** | MP3 + Web Audio API | Sintetizador retro **Web Audio API** de latencia cero para golpes, saltos, *shurikens* y aviso `GO! ➔`, admitiendo pistas `.mp3` opcionales por nivel. |

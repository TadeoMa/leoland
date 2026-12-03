# 🥷 Ninja Enemy — Documento de Diseño y Arquitectura Técnica (16-Bit PNG)

Beat 'em up de acción 2.5D (*belt-scroller*) con **identidad propia** creado para **LeoLand** (`../index.html`) y **Ninja Party** (`../ninja-party/index.html`). Combina un apartado visual **Pixel-Art de 16 bits con *sprites* y escenarios `.png` reales** con una dirección jugable personal inspirada en la progresión, el botín y el combate expresivo de ***Castle Crashers*** y ***Lost Castle 2*** (**desmarcado de cualquier clon de *TMNT***).

> **📌 Para continuar el proyecto en otra sesión de IA:** Lee primero este `README.md` para entender la arquitectura, reglas cerradas y pipeline gráfico, y a continuación revisa **[PENDIENTES_Y_MEJORAS.md](PENDIENTES_Y_MEJORAS.md)** donde está detallado el estado exacto actual, las siguientes tareas prioritarias y las mejoras planificadas.

---

## 1. Dirección Visual Elegida (Validada)

La dirección definitiva del proyecto es **Pixel-Art 16-Bit con *sprites* y escenarios `.png` reales**:

* **Resolución interna del motor `<canvas>`:** `640 × 360` píxeles (relación panorámica `16:9`), escalada al contenedor mediante CSS `image-rendering: pixelated; image-rendering: crisp-edges;`.
* **Post-procesado retro opcional:** Capa CSS superpuesta de líneas de escaneo (**CRT Scanlines** + viñeteado suave) conmutable desde el menú y durante la partida.
* **Ordenación de profundidad 2.5D (*Painter's Algorithm*):** Todos los actores del mundo (jugadores, enemigos, cofres, cajas, bocas de incendio, proyectiles y botín) comparten una coordenada `y` de suelo y una altura aérea `z` (para saltos, malabarismos aéreos y rebote de objetos). En cada fotograma se ordenan de menor a mayor `y` antes de pintarse, con su sombra elíptica proyectada siempre en `(x, y)`.

---

## 2. Pipeline Técnico de Arte `.png` (Generación, Croma y Recorte BFS 2D)

### 2.1. Reglas para generar hojas de *sprites* (`spritesheets`)
1. **Fondo croma uniforme:** Generar siempre los personajes y objetos sobre **verde puro plano (`#00FF00`)**, especificando explícitamente **sin sombras en el suelo, sin líneas de horizonte y sin texto**.
2. **Disposición en tira horizontal:** Máximo **4 poses bien separadas por imagen** en una sola fila horizontal (`derecha` para héroes, `izquierda` para enemigos) manteniendo proporciones consistentes.
3. **Estilo gráfico:** Pixel-Art arcade de 16 bits con contorno oscuro definido de `1px`, sombreado rico de 3–4 tonos por material y siluetas limpias.

### 2.2. Procesamiento automático a `.png` RGBA transparente (Cero Halo Verde)
Los scripts reutilizables `tools/slice_spritesheet.ps1` (para tiras de animación de 4 frames alineadas al pie trasero) y `tools/slice_poses.ps1` (para poses independientes, objetos y jefes) aplican:
1. **Eliminación de croma y despill antiparasitario:** Elimina `#00FF00` y corrige los artefactos JPEG de borde para evitar cualquier halo verdoso.
2. **Segmentación por componentes conexas 2D (BFS de 8 vecinos):** Separa cada pose sin fusionar fotogramas aunque un puño extendido o maza comparta columna vertical `X` con otro elemento vecino, reescalando con `InterpolationMode.NearestNeighbor`.

### 2.3. Reglas para escenarios `.png` y ejecución local `file://`
* Escenarios de `640 × 360` píxeles con ~52% superior arquitectónico y ~48% inferior despejado como calzada transitable 2.5D.
* **Prohibido usar `ctx.getImageData()` sobre imágenes locales:** Para que el juego funcione abriendo `index.html` directamente mediante `file://` sin errores `SecurityError` (*tainted canvas*), `js/assets.js` realiza recortes y flashes de daño únicamente mediante `drawImage`, `globalCompositeOperation = 'source-atop'` y `ctx.filter`.

---

## 3. Diseño Jugable y Sello Propio del Proyecto

### 3.1. Los 4 Shinobis Elegibles y su Afinidad Elemental
Cada uno de los **4 protagonistas tiene su propio diseño corporal, rostro, silueta `.png` y remate elemental en el 3.er golpe del combo**:
1. **Ninja Kenji (`azul` — Chico Fuerte/Equilibrado):** Chaleco y máscara en azul real · Remate ***Relámpago Azul***.
2. **Ninja Kaiten (`negro` — Chico Ágil/Delgado con Cinta Roja):** Complexión fibrosa, rostro distinto, traje negro sigilo y cinta carmesí · Remate ***Llama Carmesí***.
3. **Ninja Sakura (`rosa` — Chica Esbelta y Ágil):** Coleta alta rubia dorada y traje shinobi rosa magenta · Remate ***Vendaval Sakura***.
4. **Kunoichi Morada (`morado` — Chica Atlética y Potente):** Cabello negro azabache corto en puntas y traje morado imperial · Remate ***Cristal Sombra***.

### 3.2. Progresión de Armas por Nivel (Regla Estricta)
Todos los ninjas **comienzan desarmados** en el Nivel 1 y desbloquean cada arma **únicamente cuando existe y se alcanza su nivel correspondiente** (`isWeaponAvailable()` en `js/game.js` comprueba `Math.min(saveData.unlockedLevel, LEVELS.length) >= weapon.unlockLevel`):
1. **Nivel 1 — Puñetazos y Patadas** *(Disponible desde el inicio; superar el Nivel 1 NO desbloquea la Katana mientras el Nivel 2 aún no se haya creado).*
2. **Nivel 2 — Katana** *(Se consigue en el Nivel 2).*
3. **Nivel 3 — Shuriken** *(Se consigue en el Nivel 3).*
4. **Nivel 4 — Cuchillas Ninja** *(Se consigue en el Nivel 4).*
5. **Nivel 5 — Nunchakus** *(Se consigue en el Nivel 5).*

### 3.3. Sistema de Combate, Botín y Controles
* **Combo + Remate Elemental (`Z` o `J`):** Combo de 3 golpes reproduciendo los fotogramas `.png` reales y liberando una explosión elemental en el 3.er impacto.
* **Patada y Malabarismo Aéreo (`X` o `K`):** Golpe pesado capaz de elevar rivales ligeros; golpear enemigos mientras están en el aire los mantiene flotando y suma combos `¡AÉREO xN!` al estilo *Castle Crashers*.
* **Salto y Patada Voladora (`Espacio` + `Z`/`X`)** y **Sprint con doble toque (`→ →` / `← ←`)**.
* **Lanzamiento Arrollador (`C` o `L`):** Agarra a un enemigo cercano y lo proyecta rodando por el suelo para arrollar como bolos (`¡PLENO!`) a toda la fila de rivales.
* **Cofres de Tesoro y Botín Saltarín:** Cofres en ruta y cofres que caen del cielo tras superar oleadas; al golpearlos se abren soltando fuentes saltarinas de **Monedas de Oro** (acumuladas en perfil), **Pociones Carmesí** (`+10` Vida + Energía) y **Ramen Caliente** (`+6` Vida).
* **Restricción expresa de diseño:** **NO incluir nunca ataque especial giratorio tipo «huracán / torbellino»** (descartado expresamente por el usuario).

### 3.4. Regla Obligatoria de Cambio de Pantalla: Zonas, Puertas y Vallas Colisionables
* **Prohibido pegar escenarios distintos lado a lado con líneas divisorias:** Nunca unir `bg_street.png` y `bg_boss.png` (ni futuros escenarios) en una misma tira continua ni pintar franjas/líneas para tapar costuras.
* **Estructura por sub-pantallas (`zones[]` en `js/levels.js`):** Cada nivel se compone de una lista ordenada de zonas independientes (`zoneIdx = 0, 1, ...`), cada una con su propio fondo `bgKey`, longitud `length`, oleadas `waves`, objetos `props`, **vallas bloqueadoras (`barriers`)** y **punto de salida (`exitPortal`)**.
* **Transición siempre mediante Puerta u Objeto de Paso (`exitPortal`):** Al final de una pantalla (p. ej. al final de *Street*), el cambio a la siguiente pantalla (*Boss* u otra zona) se produce **únicamente avanzando hacia delante a través de una puerta abierta** (`gate_closed.png` → `gate_open.png`) u otro acceso equivalente en niveles futuros (arco *torii*, escalera de piedra, puente levadizo, entrada a cueva, etc.). La puerta permanece cerrada y sólida hasta derrotar a los enemigos de la pantalla actual, abriéndose automáticamente con aviso visual (`⛩️ ENTRA A LA PUERTA ➔`) y fundido suave (`world.zoneTransition`).
* **Bloqueo físico de paso no permitido (`barriers` + `resolveObstacles` en `js/entities.js`):** Alrededor de cada puerta o límite de escenario se colocan objetos colisionables reales (`barrier_fence.png` — vallas de piedra y madera, muros, rocas o barandillas) con caja física 2.5D `(x, y, halfW, halfY)` que **impiden físicamente** tanto al jugador como a los enemigos avanzar o rodear por fuera del camino permitido.

### 3.5. Nivel 1 Actual: *Barrio Nocturno Carmesí* (`2 Zonas`)
* **Pantalla 1 (`street` — `bg_street.png`):** 3 oleadas con bloqueos de cámara, emboscadas de humo ninja, cajas, barriles explosivos, bocas de incendio, cofres de tesoro y cierre final con **Vallas de Piedra/Madera** (`barrier_fence.png`) + **Portón Japonés** (`gate_closed.png` / `gate_open.png`).
* **Pantalla 2 (`boss` — `bg_boss.png`):** Se accede cruzando el portón al final de la calle; santuario superior delimitado por vallas donde aguarda el jefe final **👹 General Kiba-Oni** (`boss_idle.png` y `boss_attack.png`) junto a su escolta.

---

## 4. Estructura Real del Proyecto

```text
ninja-enemy/
├── index.html                 # Portada japonesa animada, salón del Dojo, HUD, modales y controles adaptativos
├── styles.css                 # Estética japonesa (hinoki, laca carmesí y oro), escalado pixelado y CRT
├── README.md                  # Arquitectura técnica, regla de puertas/vallas y guía para sesiones futuras
├── PENDIENTES_Y_MEJORAS.md    # Estado actual, siguientes prioridades (animaciones, Nivel 2+) y evolución
├── tools/
│   ├── slice_spritesheet.ps1  # Limpieza croma #00FF00 + recorte BFS 2D para tiras animadas de 4 frames
│   └── slice_poses.ps1        # Limpieza croma #00FF00 + recorte BFS 2D para poses sueltas, puertas, vallas y jefes
├── img/
│   ├── stages/                # bg_title.png (casa japonesa, jardín, bosque y monte), bg_street, bg_boss, bg_bamboo, bg_forge
│   ├── heroes/                # 20 archivos PNG: azul_*, negro_*, rosa_*, morado_* (punch_strip, run_strip, kick, katana...)
│   ├── enemies/               # foot*, kunoichi*, brute*, boss_*, kensei_* (poses y tiras animadas mirando a la izq.)
│   ├── pets/                  # Tiras PNG animadas de 2 frames: dog_strip, cat_strip, sushi_strip, koala_strip, maki_strip
│   ├── props/                 # gate_closed.png, gate_open.png, barrier_fence.png, katana_altar*, chest_*, potion, ramen...
│   └── preview/               # Visor comparativo ver_sprites.html con combo y carrera de 4 frames de los 4 protagonistas
└── js/
    ├── config.js              # Constantes 640x360, fichas elementales de los 4 ninjas, armas y SaveManager (con oro)
    ├── assets.js              # Precarga de los 54 PNGs, recorte de tiras y flash de daño compatible con file://
    ├── audio.js               # Sintetizador Web Audio API 16-bit (koto/shakuhachi en portada + temas de acción/jefe)
    ├── input.js               # Detección automática Táctil/Teclado + soporte completo de Mando Xbox con vibración
    ├── levels.js              # Niveles divididos en zones[] independientes conectadas por exitPortal y barriers[]
    ├── entities.js            # Físicas 2.5D, colisión sólida contra vallas/puertas, air juggle e IA de Kiba-Oni
    ├── combat.js              # Combos con remate elemental, apertura de cofres, fuentes de botín y lanzamiento bolo
    ├── renderer.js            # Pintado 2.5D por zona (sin costuras ni líneas), puertas, vallas, cofres y HUD con Oro
    └── game.js                # Bucle 60fps, carga de zonas, transición al cruzar puertas, cofres y guardado
```

---

## 5. Notas Técnicas Críticas para Otra IA

1. **Transiciones entre pantallas SIEMPRE con Puerta/Acceso + Vallas (`zones[]`):** Al crear el Nivel 2, 3, 4, 5+, definir cada sub-escenario como un objeto dentro de `level.zones[]` (`js/levels.js`). Colocar siempre un `exitPortal` al final de cada sub-escenario (puerta, portón, escalinata, entrada de mazmorra, puente, etc.) y rodearlo de `barriers` colisionables (vallas, rocas, muros) que cubran desde `WALK_TOP (210)` hasta `WALK_BOTTOM (344)` para que el personaje nunca pueda salirse ni avanzar por donde no debe. Jamás pegar dos fondos distintos en horizontal ni dibujar líneas divisorias.
2. **Recorte BFS 2D obligatorio:** Usar siempre `tools/slice_spritesheet.ps1` o `tools/slice_poses.ps1` (nunca proyección 1D por columnas) para evitar que puños o armas solapados en `X` fusionen fotogramas contiguos.
3. **Orientación nativa de los `.png`:** Todos los héroes (`img/heroes/*`) miran a la **derecha (`+1`)**; todos los enemigos y jefes (`img/enemies/*`) miran a la **izquierda (`-1`)**. Si el generador entrega un enemigo o puerta lateral orientada al revés, invertirla con `RotateNoneFlipX` al exportar.
4. **Sin `getImageData()`:** Mantener `js/assets.js` libre de lectura de píxeles para no romper la ejecución directa desde `file://`.
5. **Clave de guardado:** `leoland_ninja_enemy_v1` en `localStorage` (`js/config.js`), que persiste `selectedHero`, `unlockedLevel`, `gold`, `bestScores`, `volume`, `muted` y `crtEnabled`.

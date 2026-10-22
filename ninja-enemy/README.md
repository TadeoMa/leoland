# 🥷 Ninja Enemy

Un beat 'em up **2.5D** al estilo tortugas ninja: un ninja corriente y moliente, con el color que elijas, avanza por **10 callejones largos con scroll**, en perspectiva de banda (puede moverse en profundidad, no solo a los lados). Combina **katana**, **estrellas ninja**, **cuchillas** y **puños cargados** que lanzan a los rivales por los aires para limpiar cada oleada que corta el paso, hasta enfrentarse a **4 jefes distintos** repartidos por la campaña.

## Características

- 10 niveles largos con scroll horizontal (de 46 a 127 celdas de ancho), generados de forma procedural determinista (misma semilla → mismo diseño siempre), cada vez más largos y con más oleadas.
- Perspectiva **2.5D**: el jugador y los enemigos se mueven libremente en las 8 direcciones dentro de una banda de profundidad, estrecha a propósito (arriba/abajo = más lejos/más cerca); los sprites se escalan según su posición en esa banda y se dibujan ordenados por profundidad, como en los clásicos arcade de ninjas.
- El camino se corta con **barreras de oleada**: cada tramo, bastante seguidos entre sí, aparecen varios rivales y no se puede avanzar hasta derrotarlos a todos, igual que en un beat 'em up clásico.
- **Ninja personalizable**: elige el color de tu personaje —gris, azul, rosa o morado— desde el menú principal.
- Cuatro formas de atacar:
  - **Katana** (`Espacio`): golpe cuerpo a cuerpo de alcance medio.
  - **Estrellas ninja** (`E`): proyectil a distancia con recarga breve.
  - **Cuchillas ninja** (`T`): como la katana pero más cortas y más dañinas, cuerpo a cuerpo puro.
  - **Puños cargados** (`W`): se cargan manteniendo pulsado y golpean al soltar, **lanzando al enemigo por los aires**; cuanto más se carga, más lejos vuela.
- 3 tipos de enemigos regulares —matón (ataca si te acercas), perseguidor (te persigue sin descanso) y lanzador (mantiene las distancias y te lanza shurikens)— más **4 jefes distintos**, cada uno con su propio diseño, color, velocidad y ataques: Ronin de Acero (nivel 3), Kunoichi Veneno (nivel 6), Titán Blindado (nivel 9) y, como enfrentamiento final, el Maestro Sombra (nivel 10). Todos alternan fases de acoso y ataques a distancia, con una segunda fase más agresiva a partir de la mitad de su vida.
- Cajas de madera rompibles (con katana, cuchillas, shuriken o puños) y monedas coleccionables.
- Fondo con parallax (skyline en dos capas) que se desplaza con la cámara para reforzar la sensación de profundidad.
- Progreso, mejor puntuación y mejor tiempo por nivel guardados en `localStorage`.
- Sonido y vibración procedurales (Web Audio API / `navigator.vibrate`), con ajustes de volumen, sonido y vibración.
- Controles por teclado y por pantalla táctil (soporta ratón y touch por igual).

## Cómo jugar

- Mover en las 4 direcciones (incluye avanzar/retroceder en la banda de profundidad): `↑` `↓` `←` `→` (también `A`/`S` para izquierda y abajo).
- Katana (cuerpo a cuerpo, alcance medio): `Espacio`.
- Estrellas ninja (a distancia, con recarga): `E`.
- Cuchillas ninja (cuerpo a cuerpo corto, más daño): `T`.
- Puños cargados (mantener para cargar, soltar para golpear y lanzar por los aires): `W`.
- En móvil: cruz direccional táctil ▲▼◀▶ para moverte, 🗡️ katana, ⭐ shuriken, 🔪 cuchillas y 👊 mantener pulsado y soltar para el puño cargado.
- Al cruzar cada tramo puede aparecer una barrera con una oleada de enemigos: derrótalos a todos para que se abra el paso. Llega al final del callejón (o derrota al jefe en los niveles 3, 6, 9 y 10) para superar el nivel. Evita el contacto con los enemigos y sus estrellas: pierdes una vida y quedas invencible unos instantes. Sin vidas, repites el nivel.

## Requisitos / instalación

Ninguno: HTML5 + CSS3 + JavaScript vanilla, sin dependencias ni build step. Basta con abrir `index.html` o servir la carpeta como archivos estáticos.

## Estructura de archivos

```
ninja-enemy/
├── index.html         # Pantallas del juego (menú con selector de color, juego, pausa, nivel superado, game over, victoria, ajustes, instrucciones)
├── styles.css          # Estilos, selector de color, barra de progreso, aviso en pantalla y controles táctiles
├── js/
│   ├── config.js         # Constantes, banda de profundidad, paletas del ninja, estado global
│   ├── audio.js           # Sonido procedural y vibración
│   ├── levels.js          # Metadatos de los 10 niveles, roster de jefes y generador procedural de callejones y oleadas
│   ├── physics.js         # Movimiento en 8 direcciones, colisiones, banda de profundidad, cámara y las 4 acciones de ataque
│   ├── entities.js        # Jugador, enemigos, jefes, shurikens, cajas, partículas, IA y físicas del lanzamiento por los aires
│   ├── rendering.js       # Dibujo con scroll, parallax, perspectiva de profundidad, colores del ninja y jefes
│   ├── input.js           # Teclado y controles táctiles
│   └── game.js            # Pantallas, selector de color, bucle principal, persistencia y flujo de niveles
└── README.md
```

## Paleta

Definida en `styles.css` (`:root`): rojo vincha (`--color-primary`), verde de paso libre (`--color-accent-1`), amarillo moneda (`--color-accent-2`) y morado perseguidor (`--color-accent-3`), sobre fondo blanco/crema en las tarjetas y degradado morado oscuro nocturno en el body. Los cuatro colores del ninja jugable (gris, azul, rosa, morado) están definidos en `config.js` (`NINJA_COLOR_PRESETS`).

## Sonidos

Todos generados con osciladores de Web Audio API (sin archivos externos): katana, cuchillas, puño (carga e impacto), aterrizaje tras salir volando, shuriken, impacto de shuriken, enemigo derrotado, moneda, caja rota, golpe recibido, paso libre, clic de menú, nivel superado, victoria final, game over, y varios propios de los jefes (rugido, ataque, cambio de fase). Silenciables desde el menú o los ajustes; volumen ajustable.

## Almacenamiento local

- `ninjaenemy_unlocked`: número de niveles desbloqueados.
- `ninjaenemy_best_score_<n>` / `ninjaenemy_best_time_<n>`: mejor puntuación y mejor tiempo por nivel.
- `ninjaenemy_settings`: sonido, vibración, volumen y color del ninja elegido.

## Sistema de puntuación

- Moneda recogida: **+10**.
- Caja de madera rota: **+5**.
- Enemigo regular derrotado (con cualquier ataque): **+30**.
- Jefe de capítulo o jefe final derrotado: **+300**.

## Niveles y jefes

Cada uno de los 10 niveles se genera con un generador procedural determinista (semilla fija por nivel) que reparte obstáculos, cajas y monedas a lo largo de un callejón con scroll cada vez más largo, dividido en varios tramos con barreras de oleada (de 2 tramos en el nivel 1 hasta 9 en el último). Los niveles 3, 6 y 9 añaden, al final del callejón, la arena de un jefe de capítulo (Ronin de Acero, Kunoichi Veneno y Titán Blindado respectivamente), y el nivel 10 cierra la campaña con el enfrentamiento final contra el Maestro Sombra.

## Versión

3.0.0 — 2026-09-27. Ninja personalizable (4 colores), sistema de combate con cuatro ataques (katana, estrellas, cuchillas y puños cargados que lanzan por los aires) y 4 jefes distintos repartidos en la campaña (capítulos en los niveles 3, 6 y 9, y jefe final en el 10).

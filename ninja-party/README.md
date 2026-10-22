# 🐰🥕 Ninja Party — Rabbit Ninja

Una de las dos modalidades de la colección **Ninja Party** (la otra es [Ninja Enemy](../ninja-enemy/README.md)); `index.html` abre primero un selector de modalidad. Rabbit Ninja es un brawler de sala cerrada (no un plataformas de scroll lateral): la coneja ninja queda encerrada en cada sala hasta derrotar las oleadas de enemigos y al **jefe final**, momento en el que se abre la puerta torii hacia el siguiente nivel. Ataca con su **katana de zanahoria** (cuerpo a cuerpo) y sus **estrellas ninja de zanahoria** (a distancia).

## Características

- Pantalla inicial **NINJA PARTY** con selector de modalidad (Rabbit Ninja / Ninja Enemy); desde el menú de Rabbit Ninja se puede volver a ese selector.
- 20 salas de combate cerradas (sin scroll de cámara) agrupadas en 5 zonas temáticas: Bosque de Bambú, Aldea Nocturna, Cuevas del Clan Sombra, Cumbres Heladas y Fortaleza del Shogún, con fondos propios (montañas, aldea nocturna, cueva, nieve, castillo/lava) en vez de las clásicas colinas y tuberías de los plataformas genéricos.
- Cada sala: 4 oleadas de esbirros que persiguen al jugador, seguidas de un **jefe final** con mucha vida y varios patrones de ataque telegrafiados (carga, onda de choque, lluvia de proyectiles, pinchos, teletransporte, invocación de refuerzos...). El aviso de ataque es un contorno pulsante alrededor del jefe (no tapa su diseño) y el jefe entra en una segunda fase más agresiva por debajo de la mitad de su vida.
- Los 5 jefes tienen un diseño propio con torso, brazos, piernas y arma (maza de bambú, colas de zorro, núcleo de jade, alas de dragón, katana samurái), no una figura genérica.
- Salas abiertas, sin columnas ni tuberías bloqueando el paso: solo muros laterales y una plataforma flotante opcional como cobertura.
- Un arquetipo de jefe por zona (Oni de Bambú, Kitsune Sombra, Gólem de Jade, Dragón Blanco, El Shogún Carmesí), escalado en vida y velocidad según el nivel dentro de la zona.
- La puerta torii permanece cerrada y encadenada hasta que el jefe cae; solo entonces se abre y puede cruzarse para superar el nivel.
- Movimiento con física de plataformas (gravedad, fricción) y **doble salto**, dentro de una sala con muros a ambos lados.
- Dos ataques: **katana** (cuerpo a cuerpo, instantánea) y **shuriken** (proyectil a distancia, de largo alcance — cruza toda la sala si no impacta antes —, con recarga breve). El contacto con el cuerpo de un jefe solo hace daño durante sus embestidas; entre ataques se puede golpear de cerca sin riesgo.
- 3 tipos de esbirros: sombras (persecución en tierra), tanukis acorazados (persecución + rebote vertical, aguantan 2 golpes) y cuervos shinobi (vuelo ondulante, a partir de la zona 2).
- Bloques de farolillo (sueltan zanahorias al golpearlos desde abajo), cajas de bambú rompibles y zanahorias que caen de los enemigos derrotados.
- Progreso, mejor puntuación y mejor tiempo por nivel guardados en `localStorage`.
- Sonido y vibración procedurales (Web Audio API / `navigator.vibrate`), con ajustes de volumen, sonido y vibración.
- Controles por teclado y por pantalla táctil (soporta ratón y touch por igual).

## Cómo jugar

- Mover: `←` `→`.
- Saltar (doble salto en el aire): `↑`.
- Katana (cuerpo a cuerpo): `Espacio`.
- Estrella ninja / shuriken (a distancia, con recarga breve): `D`.
- En móvil: botones táctiles en pantalla (◀ ▶ mover, ⤴️ saltar, 🗡️ katana, ⭐ shuriken).
- Derrota las oleadas de esbirros y luego al jefe final para que se abra la puerta torii. Recoge zanahorias flotantes, de farolillos o soltadas por enemigos para sumar puntos. Evita el contacto con enemigos y con los ataques telegrafiados del jefe: pierdes una vida y quedas invencible unos instantes. Si te quedas sin vidas, repites la sala desde el principio.

## Requisitos / instalación

Ninguno: HTML5 + CSS3 + JavaScript vanilla, sin dependencias ni build step. Basta con abrir `index.html` o servir la carpeta como archivos estáticos.

## Estructura de archivos

```
ninja-party/
├── index.html         # Pantallas del juego (menú, juego, pausa, nivel superado, game over, victoria, ajustes, instrucciones)
├── styles.css          # Estilos, barra de vida del jefe y controles táctiles
├── js/
│   ├── config.js        # Constantes, estado global (oleadas/jefe/puerta), paleta
│   ├── audio.js          # Sonido procedural y vibración
│   ├── levels.js         # Metadatos de los 20 niveles, arquetipos de jefe, oleadas y sala cerrada
│   ├── physics.js        # Movimiento del jugador y colisiones con la sala
│   ├── entities.js       # Jugador, esbirros, jefe (IA y ataques), peligros, zanahorias, shurikens, partículas
│   ├── rendering.js      # Dibujo de sprites, jefes, peligros, tiles y fondos por tema
│   └── game.js           # Pantallas, bucle principal, HUD de oleada/jefe, persistencia y flujo de niveles
└── README.md
```

## Paleta

Definida en `styles.css` (`:root`): naranja zanahoria (`--color-primary`), verde bambú (`--color-accent-1`), amarillo farolillo (`--color-accent-2`), azul del gi ninja (`--color-accent-3`) y rojo faja (`--color-accent-4`), sobre fondo blanco/crema en las tarjetas y degradado verde oscuro de bosque nocturno en el body.

## Sonidos

Todos generados con osciladores de Web Audio API (sin archivos externos): salto, doble salto, katana, shuriken, muerte de enemigo, zanahoria recogida, farolillo, caja rota, golpe recibido, clic de menú, nivel superado, victoria final y game over. Silenciables desde el menú o los ajustes; volumen ajustable.

## Almacenamiento local

- `ninjaparty_unlocked`: número de niveles desbloqueados.
- `ninjaparty_best_score_<n>` / `ninjaparty_best_time_<n>`: mejor puntuación y mejor tiempo por nivel.
- `ninjaparty_settings`: sonido, vibración y volumen.

## Sistema de puntuación

- Zanahoria recogida (flotante, de farolillo o soltada por un enemigo): **+10**.
- Esbirro derrotado (katana o shuriken): **+30**.
- Jefe derrotado: **+200**.

## Niveles y jefes

Cada sala es un cuarto cerrado de ancho fijo (sin scroll de cámara), con muros a ambos lados y una plataforma flotante opcional generados de forma determinista por nivel. La dificultad escala con el número de nivel: más esbirros por oleada, esbirros más rápidos y jefes con más vida. Los 20 niveles se agrupan en 5 zonas de 4 niveles, cada una con su propio jefe (más fuerte cuanto más avanzado el nivel dentro de la zona):

1. Bosque de Bambú — Oni de Bambú
2. Aldea Nocturna — Kitsune Sombra
3. Cuevas del Clan Sombra — Gólem de Jade
4. Cumbres Heladas — Dragón Blanco
5. Fortaleza del Shogún — El Shogún Carmesí (jefe final, con fase de furia y refuerzos)

## Versión

2.2.0 — 2026-09-27. Selector de modalidad compartido con Ninja Enemy; rediseño gráfico completo (jefes con anatomía propia, coneja con más detalle, suelos de madera y montañas en vez de colinas/tuberías de plataformas genéricas, aviso de ataque como contorno en vez de tapar al jefe); partidas más largas (4 oleadas por sala, jefes con aún más vida).

2.1.0 — 2026-09-04. Partidas más largas (3 oleadas por sala en vez de 2, jefes con más vida), columnas de bambú eliminadas de las salas y shurikens de mayor alcance.

2.0.0 — 2026-09-04. Rediseño de plataformas de scroll lateral a brawler de salas cerradas con oleadas y jefe final por nivel; nuevos controles (Espacio = katana, D = shuriken). El segundo juego de la colección Ninja Party se añadirá más adelante.

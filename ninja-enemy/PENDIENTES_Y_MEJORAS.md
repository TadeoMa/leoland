# 📋 Ninja Enemy — Tareas Pendientes y Evolución con Sello Propio

Este documento recoge **lo que ya está implementado** y **las tareas y mejoras pendientes** para que otra IA en futuras sesiones continúe **Ninja Enemy** conociendo al detalle la visión del proyecto.

> **⚠️ Directriz Creativa Fundamental:**
> **NO enfocar el juego ni sus futuras mejoras como un clon de *Turtles in Time* o *Shredder's Revenge*.** **Ninja Enemy tiene personalidad e identidad propias.** Cuando se busque inspiración para mecánicas, progresión, recompensas o variedad jugable, las referencias adecuadas son ***Castle Crashers*** y ***Lost Castle 2***.

*(Consulta también [README.md](README.md) para la arquitectura técnica de los 9 módulos JS y el uso de `tools/slice_spritesheet.ps1` y `tools/slice_poses.ps1`).*

---

## 1. Estado Actual del Proyecto (Qué está hecho ya)

* **Motor modular operativo (`js/`):** 9 módulos limpios sin dependencias externas (`config.js`, `assets.js`, `audio.js`, `input.js`, `levels.js`, `entities.js`, `combat.js`, `renderer.js`, `game.js`), compatibles tanto en servidor web como abriendo `index.html` con doble clic (`file://`).
* **Pantalla de inicio japonesa viva (`bg_title.png` + `<canvas>`):** Interior de casa japonesa (*tatami*, puertas *shōji* abiertas, lámpara *andon*, katanas y pergamino) con vistas al jardín japonés, fuente de bambú, bosque con niebla y gran montaña nevada, acompañada de música pentatónica de *koto* y *shakuhachi*.
* **Controles inteligentes (Táctil / Teclado / Mando Xbox):** Detección automática de pantalla táctil frente a PC y soporte completo de mando **Xbox** (menús, combate y vibración *Dual-Rumble*).
* **Sistema estándar de cambio de pantalla por Puertas y Vallas (`levels.js`, `entities.js`, `renderer.js`, `game.js`):**
  * Eliminada cualquier costura o línea divisoria entre escenarios.
  * Cada pantalla es una zona independiente (`zones[]`): al final de *Street* el paso está cerrado por **vallas colisionables de piedra y madera** (`barrier_fence.png`) y un **portón japonés** (`gate_closed.png` → `gate_open.png`) que se abre al derrotar a la guardia y al cruzarlo carga con fundido suave la pantalla *Boss* (`bg_boss.png`).
* **Nivel 1 con identidad propia (*Barrio Nocturno Carmesí* — `levels.js`):**
  * **Cero guiños residuales a *TMNT*:** Eliminadas cajas de pizza, alcantarillas, jefe tipo Shredder y lanzamiento al cristal de TV.
  * **Cofres de Tesoro y Física de Botín (estilo *Lost Castle 2* / *Castle Crashers*):** Cofres en el escenario y cofres de recompensa que caen del cielo al superar oleadas (`chest_closed.png` → `chest_open.png`), soltando fuentes saltarinas de **Monedas de Oro** (guardadas de forma persistente en `saveData.gold`), **Pociones Carmesí** (`potion.png`) y **Ramen Caliente** (`ramen.png`).
  * **Combate con Toque Personal:**
    * **Remate Elemental único por Shinobi** en el 3.er golpe del combo (*Relámpago Azul*, *Llama Carmesí*, *Vendaval Sakura* y *Cristal Sombra*).
    * **Malabarismo Aéreo (*Air Juggling*):** Las patadas y remates levantan a los rivales ligeros y golpearlos en el aire encadena combos aéreos (`¡AÉREO xN!`).
    * **Lanzamiento Arrollador (`C` / `L` / Xbox `B`):** Proyecta a un enemigo cercano rodando horizontalmente a toda velocidad para derribar como bolos (`¡PLENO!`) al resto de la fila.
  * **Jefe Original del Nivel 1 — General Kiba-Oni:** Demonio-samurái carmesí armado con maza *Kanabō* de hierro (`boss_idle.png` y `boss_attack.png`), con embestida demoníaca y ondas sísmicas.
* **Marcadores vivos de Monedas (`#menuCoinBoard`, `#hudCoinBoard`, `#shopCoinValue` y Canvas HUD):** Visibles en inicio, tienda y partida, con destello animado y aviso flotante `🪙 +N MONEDAS` cada vez que recoges monedas.
* **Nivel 2 Completo (*Senda de las Katanas Sagradas* — `levels.js`):**
  * **Zona 1 (`bg_bamboo.png`):** Sendero del bosque sagrado con el **Altar de las Katanas** (`katana_altar.png`) donde consigues las **Katanas Gemelas** (`saveData.katanaObtained = true`), cerrado al final por vallas colisionables y portón japonés.
  * **Zona 2 (`bg_forge.png`):** Pabellón de Jade al que accedes cruzando el portón para enfrentarte al **⚔️ Maestro Raiden-Kuro** (`kensei_idle.png` / `kensei_attack.png`).
* **Sala de Habilidades, Armas y Compañeros (`#armoryPanel`)** y **Tienda del Mercader (`#shopPanel`):**
  * **Regla de menús limpios sin elementos no hechos:** Las **Habilidades** permanecen vacías/bloqueadas mostrando únicamente el candado `🔒` sin nombre hasta que se decidan y creen; en **Armas** y **Compañeros** cualquier hueco bloqueado o aún no creado muestra únicamente `🔒` sin nombre; y en la **Tienda** solo aparecen los artículos realmente creados y jugables ahora mismo (**las 5 Mascotas Oficiales animadas en `.png`: `Perro`, `Gato`, `Sushi`, `Koala` y `Maki`**).
* **68 Activos `.png` Reales Integrados (`img/`):** 34 de héroes (incluyendo los 6 shinobis jugables —Kenji, Kaiten, Sakura, Morada, **Ninja Gato** y **Ninja Dino**— con todos los movimientos en tiras de 4 fotogramas de garras/coletazo, carrera, patada y katana para **Ninja Gato** y **Ninja Dino**), 12 de enemigos/jefes (incluidas tiras animadas de andar y atacar + el épico **Shōgun Raiden-Kuro** con fuerza x3), 5 tiras animadas de mascotas (`img/pets/`), 12 de objetos/puertas/vallas/altar y 5 escenarios (`bg_title.png`, `bg_street.png`, `bg_boss.png`, `bg_bamboo.png`, `bg_forge.png`).

---

## 2. Tareas Pendientes Prioritarias (Siguientes Pasos)

### P1. Ampliar los Fotogramas `.png` de Animación
* **Para los 4 protagonistas:**
  * **Hecho:** Ciclo fluido de caminar/correr de 4 fotogramas (`azul_run_strip.png`, `negro_run_strip.png`, `rosa_run_strip.png`, `morado_run_strip.png`), alineados al centro del torso (`-AlignTorsoCenter` en `tools/slice_spritesheet.ps1`) y reproducidos en `Assets.getHeroFrame(..., 'runStrip')` + `renderer.js`.
  * **Pendiente:** Combo de patadas en suelo (`*_kick_strip.png`) separado de la patada en salto.
  * **Pendiente:** Animaciones de recibir golpe, caer derribado y levantarse.
  * **Pendiente:** Tiras de ataque específicas para cada arma que se irá ganando: **Katana** (Nv. 2), **Shuriken** (Nv. 3), **Cuchillas Ninja** (Nv. 4) y **Nunchakus** (Nv. 5).
* **Para enemigos y jefes:**
  * **Hecho:** `foot`, `footRed`, `kunoichi` y `brute` tienen tira de 4 fotogramas (`*_strip.png`: 2 de andar, preparación de golpe y golpe con estela); **Kiba-Oni** y **Raiden-Kuro** tienen tira de andar de 2 fotogramas (`boss_walk_strip.png`, `kensei_walk_strip.png`). Se eligen en `Assets.getEnemyFrame()` según estado y temporizador, y `renderer.js` los centra con `anchorX`. Los jefes siguen usando sus poses originales para reposo y ataque.
  * **Pendiente:** animación de caer derrotado y poses de ataque con más fotogramas para los jefes. Las tiras se generaron por código (articulando cadera y torso), no dibujadas a mano; se pueden sustituir por arte generado manteniendo los mismos nombres y tamaños.

---

### P2. Crear los Niveles 3, 4, 5+ (Incluyendo Niveles Acuáticos para el Equipo de Tienda)
Habrá **más de 5 niveles** (conectando siempre cada sub-pantalla mediante `zones[]` + `exitPortal` + `barriers[]` sin costuras ni líneas divisorias):
* **Nivel 1 (Hecho):** Solo **Puños y Patadas** (*Barrio Nocturno Carmesí* → Portón Japonés → *Santuario del General Kiba-Oni*).
* **Nivel 2 (Hecho):** Se consiguen las **Katanas** en el Altar Sagrado (*Senda del Bosque Sagrado* → Portón Japonés → *Pabellón de Jade · Maestro Raiden-Kuro*).
* **Nivel 3 (Siguiente):** Se consigue el **Shuriken** (candidato ideal para estrenar tramos de agua e introducir nuevos tipos de enemigos como **ninjas surferos**).
* **Nivel 4:** Se consiguen las **Cuchillas Ninja**.
* **Nivel 5:** Se consiguen los **Nunchakus**.
* **Variedad de Villanos para Próximos Niveles (Pedido por el usuario):**
  * Ir cambiando los enemigos según la temática de cada nivel en vez de repetir siempre los mismos:
    * **Ninjas Monstruos** (criaturas/monstruos con artes ninja).
    * **Ninjas Surferos** (ninjas malvados sobre tablas para niveles costeros/acuáticos).
    * **Villano Samurái** (enemigo samurái dedicado en alguno de los próximos niveles).
* **Personajes Desbloqueables por Monedas (Completados con todos sus movimientos):**
  * **Ninja Gato** (`20.000 🪙`): gato blanco ninja con traje negro, patadas de poco daño, ataque devastador con **garras ninja** (`12` / `14` / `22` de daño + zarpazo veloz en carrera) y tiras animadas completas de garras, carrera, patada, salto y katana.
  * **Ninja Dino** (`30.000 🪙`): dinosaurio ninja con máscara negra, **patada hacia delante** animada en 4 fotogramas, **coletazo brutal con tiempo de recarga** (`24` de daño), combo jurásico + embestida mientras recarga y tira animada de katana.

---

## 3. Evolución Jugable con Sello Propio (Inspiración *Castle Crashers* y *Lost Castle 2*)

Con el sistema de **Oro persistente**, **Cofres**, **Afinidad Elemental** y **Malabarismo Aéreo** ya funcionando en el Nivel 1, los siguientes sistemas recomendados son:

1. **Elección de Reliquias / Amuletos Pasivos al Abrir Cofres Grandes (*Lost Castle 2*):**
   * Que los cofres especiales de mitad de nivel ofrezcan elegir **1 Reliquia entre 2 o 3** para la partida activa:
     * *Colmillo Ígneo* (quemadura en golpes fuertes), *Sandalias de Pluma* (doble salto), *Imán de Oro*, *Máscara Espinosa* (devuelve daño al contacto) o *Pergamino de Sombra* (señuelo al esquivar).

2. **Campamento / Mercader Ninja y Mejora de Atributos (*Castle Crashers*):**
   * Dar uso al **Oro acumulado (`saveData.gold`)** permitiendo subir 4 atributos sencillos de cada Shinobi (**Fuerza**, **Agilidad**, **Resistencia** y **Maestría Elemental**) o comprar pociones de bolsillo antes de entrar a un nivel.

3. **Habilidad Única por Arma (*Weapon Skills* estilo *Lost Castle 2*):**
   * Dotar a cada arma desbloqueada de una **técnica especial propia** (sin usar nunca ataques giratorios tipo huracán):
     * *Puños:* Golpe sísmico rompedor de guardia.
     * *Katana (Nv. 2):* Corte relámpago (*Iaijutsu*) atravesando en línea recta a una fila de enemigos.
     * *Shuriken (Nv. 3):* Abanico triple de estrellas o kunai explosivo.
     * *Cuchillas Ninja (Nv. 4):* Salto acrobático con doble tajo cruzado.
     * *Nunchakus (Nv. 5):* Ráfaga frontal rapidísima capaz de desviar proyectiles enemigos.

4. **Compañeros / Mascotas Espirituales (*Animal Orbs* de *Castle Crashers*):**
   * Esconder en distintos niveles **mascotas coleccionables** que acompañen al jugador:
     * *Zorro Kitsune* (recoge oro y pociones cercanas), *Dragón Bebé* (escupe una bolita de fuego periódica), *Sapo Shinobi* (empuja rivales) o *Búho Nocturno* (revela cofres secretos).

5. **Enemigos con Escudo y Arquetipos Tácticos:**
   * Combinar rivales ligeros (ideales para *Air Juggling*) con guardias acorazados que bloquean de frente y obligan a romperles la defensa, saltar por encima o estrellarles otro enemigo con el Lanzamiento Arrollador (`C` / `L`).

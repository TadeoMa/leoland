# 🎹 Tu Piano — LeoLand

Un juego y academia musical interactiva desarrollada con tecnologías web estándar (**HTML5**, **CSS3**, **JavaScript ES6+** y la **Web Audio API**), sin librerías externas pesadas ni dependencias que puedan fallar sin conexión.

Diseñado especialmente para personas sin conocimientos previos de música, ofreciendo una experiencia visual, divertida e intuitiva desde el primer segundo.

---

## 🌟 Modos de Juego

### 1. 🟢 Modo Principal / Básico (Do-Re-Mi)
* **Diseñado para principiantes:** Teclado amigable de **8 notas** (escala natural básica: *Do, Re, Mi, Fa, Sol, La, Si, Do*) con opción de ampliar a **10 notas** (*Do a Mi*).
* **Colores estilo arcoíris:** Cada nota tiene un color vibrante característico que facilita su identificación inmediata.
* **Control dual instantáneo:**
  * **Con ratón o pantalla táctil:** Haz clic o desliza el dedo (*glissando*) sobre las teclas.
  * **Con teclado del ordenador (PC):** Pulsa los números `1, 2, 3, 4, 5, 6, 7, 8` o las letras `A, S, D, F, G, H, J, K`.
* **Selector rápido de sonido:** Cambia el timbre a Piano, Flauta, Guitarra, Batería o Trompeta directamente desde la barra superior sin salir del modo básico.

### 2. 🔵 Modo Avanzado (Teclado Completo)
* **Teclado cromático de piano:** Teclas blancas y negras (sostenidos y bemoles ♯/♭).
* **Control de octavas:** Desplaza el registro arriba o abajo con los botones `◄ Octava -` y `Octava + ►`.
* **Polifonía real:** Toca acordes completos pulsando múltiples teclas a la vez.
* **Mapeo de teclado físico:**
  * **Teclas blancas:** Fila inferior (`A, S, D, F, G, H, J, K, L, Ñ` o `Z, X, C, V...`).
  * **Teclas negras:** Fila superior (`W, E, T, Y, U, O, P`).

### 3. 🎺 Modo Instrumentos & Sonidos
Permite transformar por completo el timbre sonoro del teclado con síntesis procedural pura:
1. 🎹 **Piano de Cola Acústico:** Ataque percusivo de martillo de fieltro y resonancia armónica.
2. 🪈 **Flauta Dulce:** Timbre senoidal puro con respiración/aliento (*breath noise*) y vibrato natural.
3. 🎸 **Guitarra Acústica:** Punteo con púa (*pick attack*), amortiguación de cuerda y resonancia de madera.
4. 🥁 **Batería & Percusión:**
   * **Set de Drum Pads interactivos:** 9 pads gigantes táctiles:
     * `1 / Q`: 🥁 **Bombo** (*Kick*)
     * `2 / W`: 🪘 **Caja** (*Snare*)
     * `3 / E`: 🥢 **Hi-Hat Cerrado**
     * `4 / R`: 🥢 **Hi-Hat Abierto**
     * `5 / A`: 👏 **Palmas** (*Clap*)
     * `6 / S`: 🪘 **Tom Grave**
     * `7 / D`: 🪘 **Tom Agudo**
     * `8 / F`: 💥 **Platillo Crash**
     * `9 / G`: 🔔 **Cencerro** (*Cowbell*)
   * Las teclas del piano también disparan los instrumentos de batería correspondientes.
5. 🎺 **Trompeta / Viento Metal:** Tono brillante y enérgico con filtro formante.
6. ⚡ **Piano Eléctrico Rhodes:** Síntesis FM con campana cristalina metálica.
7. ⛪ **Órgano de Tubos:** Armónicos drawbar solemnes y majestuosos.
8. 🎻 **Cuerdas Sinfónicas:** Envolvente lenta y etérea estilo orquesta.
9. 👾 **Retro 8-Bit:** Sonido chiptune arcade clásico.
10. 🔔 **Xilófono / Campana:** Marimba cristalina percusiva.

* **Consola de estudio:** Ajuste de Reverberación (Hall, Room, Catedral), Eco/Delay, Chorus, Pedal de Sustain (también mediante la `Barra Espaciadora`), Metrónomo con pulso LED y Grabadora de canciones integrada con almacenamiento local (*localStorage*).

### 4. ⭐ Modo Aprender Canciones
Cancionero guiado con más de 19 canciones clasificadas por categoría (*Principiantes*, *Rock*, *Pop*, *Videojuegos & Cine*, *Clásica*):
* **Canciones para principiantes:**
  * 🎂 *Cumpleaños Feliz*
  * ⭐ *Estrellita Dónde Estás (Twinkle Twinkle)*
  * 🕊️ *Himno a la Alegría (Beethoven)*
  * 🔔 *Campanitas del Lugar (Jingle Bells)*
* **Canciones famosas:**
  * 🍄 *Super Mario Bros*
  * 🚀 *Star Wars*
  * ⚡ *Back in Black (AC/DC)*
  * 🧤 *Billie Jean (Michael Jackson)*
  * 🐯 *Eye of the Tiger (Survivor)*
  * 🎼 *Para Elisa (Beethoven)*
  * Y más...

* **Submodos de aprendizaje:**
  * 🎓 **Paso a Paso:** La tecla se ilumina con brillo dorado y una indicación clara de qué nota es y qué tecla pulsar en el ordenador (ej: *Pulsa 1 o A o clic con el ratón*). Espera a que toques la tecla adecuada antes de avanzar.
  * ✨ **Ritmo en Vivo:** Las notas brillan al compás del ritmo; anticipación visual y puntuación por precisión y combos.
  * 🎮 **Modo Cascada (Synthesia):** Visualizador de notas cayendo sobre el teclado en tiempo real sobre lienzo Canvas.
  * 🎧 **Demostración:** El piano interpreta la canción automáticamente para que la escuches antes de tocarla.

### 5. 🎙️ Estudio de Grabación y Mis Grabaciones
* **Barra de Grabación siempre accesible sobre el piano:**
  * **🔴 Iniciar Grabar:** Comienza a registrar en tiempo real cada nota que toques, su duración y el instrumento utilizado.
  * **⏹ Parar:** Detiene la grabación activa o la reproducción en curso.
  * **▶ Reproducir:** Reproduce tu grabación mostrando en todo momento **qué nota está sonando en ese instante** tanto en el **Visor de Nota en Tiempo Real**, como en la **tira de notas de la grabación** y directamente **sobre la tecla iluminada del piano**.
  * **💾 Guardar y Poner Nombre:** Abre el cuadro de guardado donde puedes asignarle un nombre personalizado a tu grabación y ver todas las notas registradas.
  * **🎓 Practicar Notas:** Carga las notas guardadas en tu grabación dentro del modo interactivo de práctica (**Paso a Paso**, **Ritmo en Vivo**, **Modo Cascada** o **Demostración**) para que puedas practicar tu propia canción nota por nota.
  * **📂 Listado de Grabaciones:** Te lleva al panel de **Mis Grabaciones**, donde puedes consultar todas tus melodías guardadas, ver la secuencia completa de notas que tocaste en cada una, reproducirlas, practicarlas, cambiarles el nombre o eliminarlas.

---

## 🎮 Controles

| Acción | Ratón / Táctil | Teclado del Ordenador (PC) |
| :--- | :--- | :--- |
| **Tocar notas básicas** | Clic o arrastre (*glissando*) | `1, 2, 3, 4, 5, 6, 7, 8, 9, 0` o `A, S, D, F, G, H, J, K, L, Ñ` |
| **Teclas sostenidas (negras)** | Clic directo en tecla negra | `W, E, T, Y, U, O, P` |
| **Pads de batería** | Clic en pad | `1-9` o letras `Q, W, E, R, A, S, D, F, G` |
| **Pedal de Sustain** | Botón Sustain | `Barra Espaciadora` |
| **Octava arriba / abajo** | Botones `Octava + / -` | Botones en panel superior |

# chessBattle

Ajedrez reglamentario sobre una maqueta isométrica nocturna, en la línea de [Cinderwatch](https://github.com/kevintngo/cinderwatch). Peones, alfiles, damas y reyes son personas articuladas que caminan por el tablero; el caballo es un caballo de guerra y las torres son torres de asedio con brasero. Cada captura es una escena de combate distinta según la pieza que ataca.

Todo es procedural (modelos, luces, partículas y sonido) y el juego se compila en **un solo `index.html`** que abre desde `file://`, sin servidor ni red.

## Jugar

Abrí `index.html` en el navegador. Arranca en modo **Vigía** (IA contra IA); `C` toma el mando o `Esc` abre el menú para empezar una partida.

| Tecla | Acción |
|---|---|
| `Q` / `E` | Girar la cámara 90° |
| `+` / `−`, rueda, pellizco | Zoom |
| `F` | Voltear el tablero |
| `Z` | Deshacer (contra la IA deshace tu jugada y la respuesta) |
| `T` | Vista clásica 2D (sin escenas) |
| `Espacio` | Saltear la escena en curso |
| `C` | Tomar o ceder el mando |
| `H` | Pista |
| `M` | Sonido / silencio |
| `Esc` | Menú / deseleccionar |

Parámetros por URL: `?manual` (empieza jugando en vez de mirar), `?biome=hielo` (territorio: `ceniza`, `hielo`, `cienaga`, `ascuas`, `ocaso`), `?seed=123` (decorado reproducible), `?noscale` (render a resolución completa), `?nopost` (sin post-proceso), `?noweather` (sin clima).

## Desarrollo

```
python3 tools/build.py      # genera index.html (todo inline) y dev.html
```

`dev.html` carga `vendor/` y `src/*.js` por separado: editás un módulo y recargás, sin rebuild. Para abrirlo hace falta un servidor local (`python3 -m http.server`), porque carga archivos sueltos.

Pruebas del motor (solo Node):

```
node tools/engine-test.js   # perft en 5 posiciones, mates y los 17 problemas
```

Prueba de humo (opcional, requiere Chrome y `npm i -D puppeteer-core`):

```
python3 -m http.server 8766 &
node tools/smoke.js
```

### Estructura

```
src/
  shell.html     marcado del HUD, menú y modales
  style.css      estilos
  00-util.js     constantes, azar con semilla, easing, tweens, storage
  10-gfx.js      renderer, escena, cámara, cachés, encuadre
  20-post.js     post-proceso: tilt-shift por profundidad, brillo, ACES, dithering, grano, viñeta
  30-biome.js    los cinco territorios: paleta, luz, niebla, cielo, decorado y clima
  31-board.js    diorama, casillas, coordenadas, decorado por territorio, luces, marcadores
  40-fx.js       partículas, destellos, proyectiles
  41-weather.js  clima: ceniza, nieve, luciérnagas, brasas, polvo
  50-rig.js      humanoide (rodillas y codos), caballo, torre rodante, reposo vivo
  51-cast.js     casas, escalas, alta/baja de piezas
  52-moves.js    girar, caminar, galopar, rodar
  53-combat.js   6 ataques, gesto defensivo, caídas, derrumbe de torre
  60-rules.js    chess.js, notación en español, resultado
  61-ai.js       motor propio (0x88, alfa-beta) en Web Worker; 5 niveles y pista
  62-match.js    modos, turnos, reloj, IA, deshacer, arena
  63-puzzles.js  problemas de mate verificados
  70-ui.js       HUD, selección, vista 2D, menú, PGN, input
  80-audio.js    sonido sintetizado con WebAudio
  90-main.js     loop y arranque
tools/build.py   compila
tools/smoke.js   prueba de humo
tools/engine-test.js  perft, mates y verificación de los problemas
vendor/          three.js r149 (MIT) y chess.js 0.10.3 (BSD-2), con sus licencias
docs/propuesta.html  documento de diseño
```

Los módulos comparten el ámbito global y se cargan en orden numérico. El audio arranca con el primer clic o tecla (política de autoplay de los navegadores). Las animaciones son promesas (`await travel(); await strike(); ...`) que avanza el loop principal, así que `Espacio` puede acelerarlas todas a la vez.

Se usa three.js r149 porque es la última versión con build UMD, que se puede incrustar inline sin módulos ES.

## Estado

- [x] F0 · Prototipo: diorama, rig articulado, 6 coreografías de ataque
- [x] F1 · Reglas e interfaz: modos (contra IA, dos jugadores, Vigía), bando, reloj con incremento, deshacer, cámara 4 ángulos + zoom, voltear, vista 2D, saltear escena, coronación con elección, enroque y al paso animados, PGN, fin de partida, guardado local
- [x] F2 · Rig final: rodillas y codos, vestuario por pieza (tabardo, capucha, coraza, hombreras, capas con vuelo), caballo con patas de dos segmentos, torre con ruedas y estandarte, reposo vivo, gesto defensivo de la víctima, armas que caen, caballo que cae de costado, torre que se derrumba en bloques, audio 100% sintetizado (pasos, cascos, rodado, golpes, metal, orbe, fuego, explosión, derrumbe, UI, jaque)
- [x] F3 · Post-proceso en un pase (tilt-shift por profundidad con foco en la pieza elegida o el combate, brillo del fuego, ACES, dithering Bayer, grano, viñeta, cielo en degradé) con niveles completo/suave/apagado; cinco territorios (Paso de Ceniza, Hielo Alto, Ciénaga, Ascuas, Meseta del Ocaso) con paleta, luz, niebla, decorado y clima propios
- [x] F4 · Motor propio (0x88, alfa-beta con profundización iterativa, quiescencia, tabla de transposición, killers, repeticiones; validado con perft) en un Web Worker desde `blob:` con respaldo en el hilo principal. Cinco niveles (Recluta, Escudero, Caballero, Capitán, Señor de la guerra), el reloj corre mientras piensa, pista con `H`. 17 problemas de mate en 1, 2 y 3 verificados con el motor, con progreso guardado
- [ ] F5 · Pulido, problemas de mate, rendimiento en móviles

## Motor de ajedrez

El motor está en `src/61-ai.js` entre las marcas `ENGINE-START` y `ENGINE-END`: una función autocontenida que se serializa a un Web Worker. Los niveles combinan tiempo, profundidad y ruido en la evaluación de la raíz (los niveles bajos se equivocan a propósito). Recorre unos 600 mil nodos por segundo en una PC común.

## Licencia

Código propio bajo MIT (ver `LICENSE`). Dependencias en `vendor/` con sus licencias.

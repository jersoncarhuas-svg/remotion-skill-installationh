# Hipótesis 404 — Proyecto de Remotion

Shorts verticales de ciencia (1080 × 1920, 9:16, 30 fps) con **Remotion + React + Three.js**, protagonizados por la mascota del canal: un esqueleto 3D con ojos grandes y expresivos.

Episodios incluidos:
- **001 · ¿Qué pasaría si nunca volvieras a dormir?** (composición `SinDormir`, 52,7 s).
- **002 · ¿Y si la Tierra dejara de girar 5 segundos?** (composición `TierraSinRotacion`, 54,9 s).

---

## 1. Requisitos

| Herramienta | Versión | Para qué |
|---|---|---|
| Node.js | 20.19+ o 22.13+ | Remotion, React, Three.js |
| npm | el que trae Node | instalar dependencias |
| Python | 3.10+ (opcional) | regenerar música/efectos, voz y tiempos |
| FFmpeg | cualquiera reciente (opcional) | lo usan los scripts de Python |

Windows, macOS o Linux. No hace falta tarjeta gráfica; con GPU el render es más rápido.

## 2. Instalación

```bash
npm ci
```

Para los scripts de Python (solo si vas a regenerar audio o tiempos):

```bash
pip install numpy scipy soundfile piper-tts sherpa-onnx
```

## 3. Uso diario

| Acción | Comando |
|---|---|
| Abrir el editor visual (Remotion Studio) | `npm run studio` |
| Sacar un fotograma de prueba | `npm run still` |
| Renderizar el MP4 final | `npm run render` |
| Regenerar la mezcla de audio | `npm run audio` |

`npm run render` crea `out/Hipotesis404_001_Sin_Dormir_FINAL.mp4` (H.264, CRF 16, AAC 320 kbps).
La primera vez, Remotion descarga su propio Chrome Headless. Si prefieres usar un Chrome ya instalado:
`REMOTION_CHROME=/ruta/a/chrome npm run render`.

## 4. Estructura

```
src/
  Root.tsx                 Registro de la composición "SinDormir" (1080×1920, 30 fps)
  Video.tsx                Montaje: escenas, HUD de horas, etiquetas, EEG, subtítulos, cierre, audio
  timeline.json            Inicio/fin de cada escena y cada corte de plano (segundos)
  voice-timings.json       Inicio/fin de cada frase y de cada palabra (subtítulos)
  timemap.json             Mapa de tiempos voz anterior → voz ElevenLabs
  lib/util.ts              Interpolaciones, easing, cámara, ruido determinista
  three/
    Skeleton.tsx           ★ PERSONAJE: esqueleto 3D con párpados, cejas, mandíbula, ojos, cerebro
    Brain.tsx              Cerebro 3D con pliegues, neuronas y señales (errores, apagado, sueño)
    Props.tsx              Reloj, taza, polvo/partículas, brillos, dormitorio, sombras alucinación
    Sets.tsx               Escenarios: oficina, escritorio, cocina, encimera, vacío rayos X
    Organs.tsx             Corazón, termómetro, células inmunes, adenosina, teléfono, recuerdos
    Stage.tsx              Lienzo 3D (ThreeCanvas) + niebla + cámara
    CameraRig.tsx          Cámara controlada por fotograma
  scenes/Scene1..6.tsx     Las 6 escenas (cada una con 2–4 planos)
  ui/Subtitles.tsx         Subtítulos dinámicos (amarillo/rojo/blanco, palabra activa)
  ui/Overlays.tsx          Grano de película, viñeta, flashes, apagones, glitch, HUD, etiquetas, EEG
  legacy/                  Tiempos de la primera versión (voz Piper)
public/
  fonts/                   Bebas Neue + Montserrat (licencia OFL)
  audio/elevenlabs/        Narración definitiva (ElevenLabs), sin modificar
  audio/final/             mix_elevenlabs.wav (mezcla final) · musica_y_efectos.wav (sin voz)
  audio/piper/             Voz y mezcla de la versión original
scripts/
  lines.json               Texto del guion con marcas de color (*amarillo*  !rojo!)
  tts.py                   Voz sintética gratuita (Piper, es_MX) + tiempos por palabra
  timeline.py              Cortes de plano a partir de la voz Piper (versión original)
  retime_elevenlabs.py     Sincroniza escenas y subtítulos con la voz de ElevenLabs
  audio.py                 Música de suspenso + efectos, sintetizados y mezclados con la voz
GUION.md / GUION_002.md    Guion exacto, tiempos y fuentes científicas
PUBLICACION.md / PUBLICACION_002.md  Títulos, descripción, etiquetas, comentario fijado y fuentes
canal/                     Logo, banner, portada y vista por dispositivo
src/branding/              Fuente editable del logo, banner y portada
originales/                Video original (voz Piper)
out/                       Video final
```

## 4b. Episodio 002 (`src/ep002/`)

```
src/ep002/
  EarthVideo.tsx           Montaje: 24 tomas, datos en pantalla, cronómetro "tiempo real", subtítulos, cierre, audio
  Shots.tsx                Las 24 tomas (cámara, personaje, efectos)
  time.ts                  Tabla de tomas y tiempos clave (frenazo, reinicio, segundo golpe) tomados de la voz
  voice-timings.json       Tiempos de frases y palabras de la narración 002
  ui.tsx                   Velocímetro, cronómetro, textos de impacto, etiquetas
  world/Earth.tsx          Tierra 3D (continentes reales de Natural Earth / world-atlas), nubes, atmósfera, estrellas, Luna
  world/City.tsx           Ciudad: cielo, edificios que se parten, autos, árboles, personas, faroles, calle
  world/Ocean.tsx          Océano con ola gigante y espuma
  world/Fx.tsx             Ráfagas de viento, ondas de choque, cono de Mach, flechas, barras, hielo, bandera
scripts/lines_002.json     Guion 002 con colores de subtítulos
scripts/retime_002.py      Tiempos de palabras desde la voz 002
scripts/audio_002.py       Música cinematográfica + efectos + mezcla con la voz 002
public/audio/elevenlabs002/  Narración 002 original (sin modificar)
public/audio/final002/     mix_002.wav · musica_y_efectos_002.wav
```

| Acción | Comando |
|---|---|
| Regenerar tiempos de la voz 002 | `python3 scripts/retime_002.py` |
| Regenerar música y mezcla 002 | `npm run audio:002` |
| Renderizar el MP4 002 | `npm run render:002` |

## 5. Cómo está hecho el personaje

`<Skeleton pose={...} />` (en `src/three/Skeleton.tsx`). Todo se controla con el objeto `pose`; cada valor se calcula por fotograma:

| Propiedad | Efecto |
|---|---|
| `lid`, `lidL`, `lidR` | párpados (0 abiertos · 1 cerrados) |
| `lower` | párpado inferior (cansancio) |
| `look`, `lookL`, `lookR` | dirección de las pupilas `[x, y]` |
| `pupil` | tamaño de pupila (0,5 = susto) |
| `red`, `bags` | ojos rojos y ojeras (0–1) |
| `browL`, `browR` | cejas (-1 enfado · 1 sorpresa) |
| `jaw` | boca abierta (bostezo, grito) |
| `head`, `body`, `spine` | rotación de cabeza, cuerpo y encorvarse |
| `armL/R`, `elbowL/R`, `handL/R` | brazos |
| `sit`, `legs` | sentado / ocultar piernas |
| `xray`, `skull` | modo rayos X y transparencia del cráneo |
| `brain`, `brainActivity`, `brainError`, `brainOff`, `brainSleep`, `brainPressure` | cerebro visible y su estado |

Ejemplo:

```tsx
<Skeleton pose={{ lid: 0.6, red: 0.8, bags: 1, jaw: 0.4, browL: 1, browR: 1 }} />
```

Regla de Remotion: **toda animación sale de `useCurrentFrame()`**. Nunca uses `useFrame()` de React Three Fiber ni animaciones CSS.

## 6. Cambiar la narración (otra voz u otro idioma)

1. Pon el nuevo audio en `public/audio/elevenlabs/`.
2. En `scripts/retime_elevenlabs.py`, ajusta `AUDIO` y la lista `NEW` con el inicio y fin de cada frase en segundos (se miden con `ffmpeg -i audio.mp3 -af silencedetect=noise=-35dB:d=0.07 -f null -`).
3. Ejecuta:

```bash
python3 scripts/retime_elevenlabs.py
```

```bash
python3 scripts/audio.py public/audio/final/mix_elevenlabs.wav public/audio/elevenlabs/narracion_elevenlabs.mp3
```

```bash
npm run render
```

El script reacomoda escenas, cortes y subtítulos a la nueva voz sin tocar el contenido visual. La voz solo recibe un ajuste lineal de volumen (sin cambiar tono, velocidad ni calidad), y la música se mezcla 10 dB por debajo mientras se habla.

## 7. Crear un episodio nuevo

1. Copia `src/scenes/` a una carpeta nueva y reutiliza `Skeleton`, `Brain`, `Props`, `Sets` y `Organs`.
2. Escribe el guion en un `lines.json` nuevo y genera la voz:
   - **Voz gratuita (Piper):** `python3 scripts/tts.py 1.07` necesita la voz `es_MX-claude-high`, descargable gratis de `https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/vits-piper-es_MX-claude-high.tar.bz2`. Descomprímela en `.tts/`.
   - **ElevenLabs u otra voz:** sigue el apartado 6.
3. Define los cortes de plano en `timeline.json` (con `scripts/timeline.py` como plantilla).
4. Registra la composición en `src/Root.tsx`, revisa en `npm run studio` y renderiza.

## 8. Comprobaciones antes de publicar

```bash
npx tsc --noEmit
```

- Mirar en Studio el inicio y el final de cada escena.
- Verificar el audio y el render con FFmpeg:

```bash
ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate,nb_frames -of compact out/Hipotesis404_001_Sin_Dormir_FINAL.mp4
```

Los apagones negros del minuto 0:15–0:22 son intencionales: representan los microsueños.

## 9. Identidad del canal (logo, banner, portada)

Están en `src/branding/Branding.tsx` y se renderizan con el mismo personaje:

| Imagen | Comando |
|---|---|
| Logo 800×800 | `npx remotion still Avatar canal/Hipotesis404_Logo_800x800.png` |
| Banner 2560×1440 | `npx remotion still Banner canal/Hipotesis404_Banner_2560x1440.png` |
| Portada del Short 1080×1920 | `npx remotion still PortadaSinDormir canal/Hipotesis404_001_Portada_1080x1920.png` |

En el banner, el personaje (cabeza), el título y el eslogan quedan dentro del área segura de YouTube (1546×423 px centrada). Las imágenes finales y la vista por dispositivo están en `canal/`.
Los textos para publicar (título, descripción, etiquetas y comentario fijado) están en `PUBLICACION.md`.

## 10. Créditos y licencias

- Remotion: gratis para personas y empresas de hasta 3 personas (https://www.remotion.dev/license).
- Fuentes Bebas Neue y Montserrat: SIL Open Font License.
- Mapa de continentes (episodio 002): Natural Earth vía `world-atlas` (dominio público / ISC).
- Música y efectos: sintetizados por código en `scripts/audio.py`, sin muestras de terceros.
- Narración: ElevenLabs (sujeta a los términos de tu cuenta de ElevenLabs).
- No contiene claves API ni credenciales.

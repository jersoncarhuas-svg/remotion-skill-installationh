import timings from "./voice-timings.json";

export const VT = timings;
const WORDS = timings.lines.flatMap((l) => l.words);
const norm = (s: string) => s.toLowerCase().replace(/[¿?¡!,.:…]/g, "");
/** start time of the n-th occurrence of a word in the narration */
export const at = (text: string, n = 0) => {
  const hits = WORDS.filter((w) => norm(w.text) === norm(text));
  if (!hits[n]) throw new Error(`word not found: ${text}#${n}`);
  return hits[n].start;
};
export const line = (i: number) => timings.lines[i];

export const STOP = at("golpe", 0); // the planet stops
export const RESTART = at("girar", 1); // rotation resumes
export const HIT2 = at("golpe", 1); // second impact
export const END = timings.duration;
export const VOICE_END = timings.voiceEnd;

/** shot table (absolute seconds) */
export const SHOTS: [string, number, number][] = [
  ["Espacio: la Tierra gira", 0, 2.1],
  ["Espacio: la Tierra se detiene", 2.1, 3.84],
  ["Ecuador: velocidad", 3.84, 6.7],
  ["Ciudad en calma", 6.7, 9.3],
  ["No lo sientes", 9.3, 10.55],
  ["Frenazo", 10.55, 13.85],
  ["Disparado al este", 13.85, 16.0],
  ["Más rápido que el sonido", 16.0, 17.86],
  ["Todo arrastrado (calle)", 17.86, 20.4],
  ["Todo arrastrado (aéreo)", 20.4, 23.44],
  ["La atmósfera sigue", 23.44, 25.65],
  ["Vientos extremos", 25.65, 28.2],
  ["Récord de viento", 28.2, 30.17],
  ["Edificios resisten", 30.17, 31.95],
  ["Edificios se parten", 31.95, 33.45],
  ["Océano se levanta", 33.45, 34.9],
  ["Ola sobre la costa", 34.9, 36.25],
  ["Latitudes y polos", 36.25, 38.5],
  ["Polo norte", 38.5, 40.32],
  ["Segundo cinco", 40.32, 42.96],
  ["La Tierra vuelve a girar", 42.96, 44.8],
  ["Segundo golpe", 44.8, 47.9],
  ["Sentido contrario", 47.9, 49.75],
  ["Final: el planeta sigue girando", 49.75, END],
];

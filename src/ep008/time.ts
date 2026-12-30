import timings from "./voice-timings.json";

export const VT = timings;
const WORDS = timings.lines.flatMap((l) => l.words);
const norm = (s: string) => s.toLowerCase().replace(/[¿?¡!,.:…~]/g, "");
export const at = (text: string, n = 0) => {
  const hits = WORDS.filter((w) => norm(w.text) === norm(text));
  if (!hits[n]) throw new Error(`word not found: ${text}#${n}`);
  return hits[n].start;
};
export const END = timings.duration;
export const VOICE_END = timings.voiceEnd;
export const SHOTS: [string, number, number][] = [
  ["Neymar y Ronaldinho", 0, 2.9],
  ["La fusión", 2.9, 5.6],
  ["Freestyle", 5.6, 9.25],
  ["Espectáculo personal", 9.25, 10.6],
  ["Agilidad", 10.6, 15.6],
  ["Pase sin mirar", 15.6, 19.95],
  ["Elástica", 19.95, 22.6],
  ["Cinco defensores", 22.6, 25.75],
  ["Túnel", 25.75, 27.45],
  ["Bicicleta", 27.45, 29.3],
  ["Sombrerito", 29.3, 31.2],
  ["Los otros dos", 31.2, 34.45],
  ["Peor enemigo", 34.45, 38.65],
  ["Humillar", 38.65, 41.5],
  ["Gol rival", 41.5, 43.7],
  ["La lección", 43.7, 48.5],
  ["Última jugada", 48.5, 50.0],
  ["Superar al portero", 50.0, 51.15],
  ["Rabona", 51.15, 52.85],
  ["El estadio enloquece", 52.85, 54.5],
  ["¿Qué combinación?", 54.5, 59.85],
  ["Suscríbete · final", 59.85, END],
];
/** match events */
export const GR = 43.2; // rival goal
export const GW = 52.6; // rabona goal
export const scoreAt = (t: number): [number, number] => [t >= GW ? 1 : 0, t >= GR ? 1 : 0];

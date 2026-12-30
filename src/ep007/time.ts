import timings from "./voice-timings.json";

export const VT = timings;
const WORDS = timings.lines.flatMap((l) => l.words);
const norm = (s: string) => s.toLowerCase().replace(/[¿?¡!,.:…]/g, "");
export const at = (text: string, n = 0) => {
  const hits = WORDS.filter((w) => norm(w.text) === norm(text));
  if (!hits[n]) throw new Error(`word not found: ${text}#${n}`);
  return hits[n].start;
};
export const END = timings.duration;
export const VOICE_END = timings.voiceEnd;
export const SHOTS: [string, number, number][] = [
  ["La fusión imposible", 0, 3.2],
  ["Ojos y camiseta", 3.2, 5.9],
  ["Máquina de fútbol", 5.9, 9.3],
  ["Lado Messi", 9.3, 13.15],
  ["Lado CR7", 13.15, 17.45],
  ["Anticipación", 17.45, 20.1],
  ["Superar y saltar", 20.1, 23.4],
  ["El problema", 23.4, 25.35],
  ["Cerebro", 25.35, 27.0],
  ["Límite humano", 27.0, 32.3],
  ["Final del Mundial", 32.3, 35.0],
  ["0-2 · cinco minutos", 35.0, 38.7],
  ["Gol 1: regate", 38.7, 41.45],
  ["Gol 2: cabeza", 41.45, 43.85],
  ["Gol 3: desde fuera", 43.85, 47.45],
  ["¡Gol! Celebración", 47.45, 50.15],
  ["Equipo", 50.15, 54.1],
  ["¿A quiénes combinamos?", 54.1, 56.65],
  ["Suscríbete · final", 56.65, END],
];
/** match events (real time) */
export const G1 = 41.0, G2 = 43.54, G3 = 47.25;
export const scoreAt = (t: number) => (t >= G3 ? 3 : t >= G2 ? 2 : t >= G1 ? 1 : 0);
/** match clock seconds: 85:00 at 35.0 → 89:59 by the last shot */
export const matchClock = (t: number) => {
  const s = t < 35 ? 85 * 60 : Math.min(89 * 60 + 59, 85 * 60 + ((t - 35) / (46.6 - 35)) * (4 * 60 + 59));
  const m = Math.floor(s / 60), x = Math.floor(s % 60);
  return `${m}:${String(x).padStart(2, "0")}`;
};

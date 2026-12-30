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
  ["Gancho: disparo imposible", 0, 2.25],
  ["CR7 y H404: chispa dorada", 2.25, 5.0],
  ["Despierta: 24:00:00", 5.0, 7.7],
  ["Hora 1: el balón", 7.7, 10.4],
  ["Dominadas", 10.4, 13.5],
  ["Hora 5: carrera", 13.5, 16.2],
  ["Regate", 16.2, 18.45],
  ["Ángulo imposible", 18.45, 21.0],
  ["Gol + repetición", 21.0, 23.25],
  ["Hora 10: el centro", 23.25, 25.9],
  ["Salto en cámara lenta", 25.9, 28.3],
  ["Cabezazo", 28.3, 30.4],
  ["Agotamiento", 30.4, 33.0],
  ["Músculos al límite", 33.0, 36.8],
  ["Hora 23: el estadio", 36.8, 40.5],
  ["Carrera decisiva", 40.5, 42.6],
  ["Primeros planos", 42.6, 45.1],
  ["Disparo", 45.1, 46.6],
  ["¡Gol!", 46.6, 47.85],
  ["SIUUU", 47.85, 50.2],
  ["Cuenta final", 50.2, 51.9],
  ["00:00:00", 51.9, 54.25],
  ["Vuelves a ser tú", 54.25, 55.65],
  ["Contrato millonario", 55.65, 59.6],
  ["¿Y ahora qué?", 59.6, END],
];
/** seconds left on the 24 h clock at narrative time t */
const CK: [number, number][] = [
  [0, 86400], [5.3, 86400], [7.6, 86398], [7.95, 82800], [13.4, 82795], [13.75, 68400], [23.1, 68391], [23.45, 50400],
  [36.7, 50387], [37.1, 3600], [50.2, 5], [52.77, 0],
];
export const remaining = (t: number) => {
  if (t >= CK[CK.length - 1][0]) return 0;
  for (let i = 1; i < CK.length; i++)
    if (t < CK[i][0]) {
      const [a, va] = CK[i - 1], [b, vb] = CK[i];
      return va + (vb - va) * ((t - a) / (b - a));
    }
  return 0;
};
export const clockStr = (sec: number) => {
  const s = Math.max(0, Math.ceil(sec - 1e-6));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
  return [h, m, x].map((v) => String(v).padStart(2, "0")).join(":");
};

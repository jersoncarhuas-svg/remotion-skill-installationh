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
  ["Gancho: regate junto a Messi", 0, 2.2],
  ["Botines y balón", 2.2, 4.25],
  ["Despierta: energía azul", 4.25, 6.95],
  ["Hora 1: pie izquierdo", 6.95, 10.65],
  ["Slalom sin mirar", 10.65, 14.2],
  ["Hora 5: rodeado", 14.2, 16.9],
  ["Cerebro", 16.9, 18.3],
  ["Visión de juego", 18.3, 21.25],
  ["Hora 12: cinco defensores", 21.25, 24.3],
  ["Uno por uno", 24.3, 26.3],
  ["Gol y silencio", 26.3, 28.75],
  ["Hora 20: fama mundial", 28.75, 31.6],
  ["Todos quieren ficharlo", 31.6, 33.95],
  ["04:00:00", 33.95, 36.1],
  ["Hora 23: la final", 36.1, 39.0],
  ["Tensión del penal", 39.0, 42.6],
  ["Carrera al balón", 42.6, 45.2],
  ["00:00:00", 45.2, 47.3],
  ["Penal a las tribunas", 47.3, 49.75],
  ["De héroe a meme", 49.75, 53.35],
  ["Messi vs CR7", 53.35, 58.2],
  ["Suscríbete", 58.2, 60.75],
  ["¿Messi + CR7?", 60.75, END],
];
/** seconds left on the 24 h clock at narrative time t */
export const ZERO = 45.3;
const CK: [number, number][] = [
  [0, 86400], [4.6, 86400], [6.8, 86398], [7.15, 82800], [14.1, 82793], [14.45, 68400], [21.1, 68393], [21.45, 43200],
  [28.7, 43193], [29.05, 14400], [36.0, 14393], [36.35, 3600], [44.0, 10], [ZERO, 0],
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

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
  ["Espejo: algo falta", 0, 2.4],
  ["Reflejo: ¿qué me falta?", 2.4, 5.1],
  ["Camina a la mesa", 5.1, 7.0],
  ["Tres perfumes", 7.0, 10.1],
  ["Toma Mandarin Sky", 10.1, 11.45],
  ["Explosión cítrica", 11.45, 15.3],
  ["Es Mandarin Sky", 15.3, 17.1],
  ["Toma Khamrah Qahwa", 17.1, 19.0],
  ["Salón dorado", 19.0, 21.6],
  ["Cálido y envolvente", 21.6, 24.4],
  ["Es Khamrah Qahwa", 24.4, 26.1],
  ["Cae la noche", 26.1, 27.6],
  ["Ciudad nocturna", 27.6, 30.45],
  ["Misterioso y decidido", 30.45, 33.45],
  ["Es Afnan 9PM", 33.45, 35.6],
  ["Tres personalidades", 35.6, 37.1],
  ["Conquistar los sentidos", 37.1, 39.45],
  ["La pregunta", 39.45, 43.8],
  ["Elige cómo te recuerden", 43.8, 48.1],
  ["Haz tu pedido", 48.1, END],
];

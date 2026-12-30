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
export const SUB = at("suscríbete");

export const SHOTS: [string, number, number][] = [
  ["Gancho: te arrastra", 0, 1.7],
  ["Plano general: la caída", 1.7, 2.9],
  ["Convertido en espagueti", 2.9, 4.62],
  ["Desde lejos", 4.62, 6.6],
  ["El tiempo se detiene", 6.6, 9.85],
  ["La gravedad: embudo", 9.85, 11.5],
  ["Tira de tus pies", 11.5, 13.3],
  ["Pies vs cabeza", 13.3, 15.2],
  ["Empieza a estirarse", 15.2, 16.9],
  ["Hasta desgarrarse", 16.9, 18.5],
  ["Los científicos", 18.5, 20.3],
  ["ESPAGUETIFICACIÓN", 20.3, 21.75],
  ["El observador", 21.75, 23.9],
  ["Cada vez más lento", 23.9, 26.6],
  ["Tu imagen se desvanece", 26.6, 29.75],
  ["Para ti: normal", 29.75, 31.5],
  ["Tu reloj sigue", 31.5, 33.45],
  ["Horizonte de sucesos", 33.45, 35.6],
  ["Sin vuelta atrás", 35.6, 36.9],
  ["Ni la luz escapa", 36.9, 39.35],
  ["¿El centro?", 39.35, 41.2],
  ["Sin respuesta definitiva", 41.2, 44.4],
  ["Compártelo", 44.4, 47.55],
  ["Suscríbete", 47.55, END],
];

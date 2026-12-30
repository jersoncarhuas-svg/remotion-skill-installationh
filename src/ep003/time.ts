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
export const SUB = 63.36; // "Suscríbete" (measured on the audio)

export const SHOTS: [string, number, number][] = [
  ["Gancho: la ballena sube", 0, 1.7],
  ["La boca te atrapa", 1.7, 3.41],
  ["Todo oscuro", 3.41, 5.1],
  ["Sin aire", 5.1, 7.08],
  ["Intentas escapar", 7.08, 8.9],
  ["Rodeado de agua", 8.9, 10.2],
  ["La lengua gigante", 10.2, 12.75],
  ["Algo podría salvarte", 12.75, 15.87],
  ["Ballena jorobada", 15.87, 18.0],
  ["Boca vs garganta", 18.0, 20.5],
  ["Del tamaño de un puño", 20.5, 22.71],
  ["Te escupe", 22.71, 24.69],
  ["Caso real: Chile", 24.69, 27.3],
  ["Lo soltó en segundos", 27.3, 30.09],
  ["Aparece el cachalote", 30.09, 31.83],
  ["Tamaño del cachalote", 31.83, 33.88],
  ["La única garganta", 33.88, 36.26],
  ["Tragado entero", 36.26, 38.68],
  ["Calamar gigante", 38.68, 41.57],
  ["Estómago", 41.57, 44.0],
  ["Jugos digestivos", 44.0, 45.67],
  ["Casi imposible", 45.67, 48.18],
  ["Fósforo de película", 48.18, 50.3],
  ["No te salvaría", 50.3, 52.12],
  ["Sin oxígeno no hay fuego", 52.12, 54.9],
  ["De vuelta al mar", 54.9, 57.0],
  ["La pregunta", 57.0, 59.07],
  ["Suscríbete", 59.07, END],
];

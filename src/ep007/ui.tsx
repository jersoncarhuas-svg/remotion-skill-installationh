import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { easeOut, seg } from "../lib/util";
import { matchClock, scoreAt } from "./time";

const useTime = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return frame / fps;
};
const CEL = "#7FD3FF";
const GOLD = "#FFC23A";
const fade = (t: number, a: number, b: number, f = 0.25) => seg(t, a, a + f, easeOut) * (1 - seg(t, b - f, b));
const BIG: React.CSSProperties = { fontFamily: "Bebas", lineHeight: 0.9, WebkitTextStroke: "5px rgba(0,0,0,0.5)" };
const glow = (c: string) => `0 0 40px ${c}, 0 10px 0 rgba(0,0,0,0.6)`;

/** hook: MESSI + CR7 from the first frame */
export const HookTitle: React.FC<{ from: number; to: number }> = ({ from, to }) => {
  const t = useTime();
  if (t < from || t > to) return null;
  const k = 1 - seg(t, to - 0.25, to);
  const pop = 1 + 0.12 * Math.max(0, 1 - t / 0.35);
  const plus = 1 + 0.08 * Math.sin(t * 8);
  return (
    <div style={{ position: "absolute", top: 140, left: 0, right: 0, textAlign: "center", opacity: k }}>
      <div style={{ ...BIG, fontSize: 210, color: "#fff", scale: String(pop), textShadow: "0 0 30px rgba(0,0,0,0.8), 0 8px 0 rgba(0,0,0,0.6)" }}>
        <span style={{ color: CEL, textShadow: glow(CEL) }}>MESSI</span> <span style={{ display: "inline-block", scale: String(plus) }}>+</span> <span style={{ color: GOLD, textShadow: glow(GOLD) }}>CR7</span>
      </div>
      <div style={{ marginTop: 8, fontFamily: "Mont", fontWeight: 700, fontSize: 24, color: "rgba(255,255,255,0.85)", textShadow: "0 2px 6px #000" }}>
        Simulación ficticia · Sin relación oficial con Lionel Messi ni Cristiano Ronaldo
      </div>
    </div>
  );
};

export const Pill: React.FC<{ from: number; to: number; text: string; color: string; y?: number; blinkDot?: boolean; size?: number }> = ({ from, to, text, color, y = 300, blinkDot, size = 40 }) => {
  const t = useTime();
  if (t < from || t > to) return null;
  const k = fade(t, from, to, 0.2);
  return (
    <div style={{ position: "absolute", top: y, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: k }}>
      <div style={{ scale: String(0.7 + 0.3 * k), fontFamily: "Mont", fontWeight: 900, fontSize: size, color: "#fff", background: "rgba(5,6,12,0.75)", border: `4px solid ${color}`, borderRadius: 40, padding: "10px 30px", boxShadow: `0 0 26px ${color}99`, letterSpacing: 3 }}>
        {blinkDot && <span style={{ color, opacity: Math.sin(t * 12) > 0 ? 1 : 0.2 }}>● </span>}
        {text}
      </div>
    </div>
  );
};

export const BigText: React.FC<{ from: number; to: number; text: React.ReactNode; color?: string; y?: number; size?: number; rot?: number }> = ({ from, to, text, color = "#fff", y = 200, size = 170, rot = 0 }) => {
  const t = useTime();
  if (t < from || t > to) return null;
  const k = seg(t, from, from + 0.2, easeOut);
  const out = 1 - seg(t, to - 0.2, to);
  return (
    <div style={{ position: "absolute", top: y, left: 0, right: 0, textAlign: "center", opacity: k * out }}>
      <div style={{ ...BIG, display: "inline-block", fontSize: size, color, rotate: `${rot}deg`, scale: String(1.8 - 0.8 * k), textShadow: glow(color) }}>{text}</div>
    </div>
  );
};

/** split screen labels */
const SIDE: [string, string, string[], number[]][] = [
  ["LADO MESSI", CEL, ["REGATES", "CONTROL", "PRECISIÓN", "CAMBIOS DE DIRECCIÓN"], [9.6, 10.1, 11.05, 11.8]],
  ["LADO CR7", GOLD, ["ACELERACIÓN", "DISPAROS", "DEFINICIÓN", "SALTOS"], [13.4, 14.7, 15.3, 15.7]],
];
export const SplitLabels: React.FC<{ from: number; mid: number; to: number }> = ({ from, mid, to }) => {
  const t = useTime();
  if (t < from || t > to) return null;
  const k = fade(t, from, to, 0.2);
  return (
    <>
      {SIDE.map(([name, c, items, times], s) => {
        const active = s === 0 ? t < mid : t >= mid;
        return (
          <div key={name} style={{ position: "absolute", top: 300, left: s * 540, width: 540, textAlign: "center", opacity: k * (active ? 1 : 0.55) }}>
            <div style={{ display: "inline-block", fontFamily: "Bebas", fontSize: 76, lineHeight: 1, color: "#111", background: c, padding: "6px 22px 0", borderRadius: 14, boxShadow: active ? `0 0 30px ${c}` : "none" }}>{name}</div>
            <div style={{ marginTop: 14, display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
              {items.map((it, i) => {
                const ki = seg(t, times[i], times[i] + 0.2, easeOut);
                return (
                  <div key={it} style={{ opacity: ki, scale: String(0.8 + 0.2 * ki), fontFamily: "Mont", fontWeight: 900, fontSize: 28, color: "#fff", background: "rgba(5,6,12,0.72)", border: `3px solid ${c}`, borderRadius: 24, padding: "4px 16px" }}>
                    ✔ {it}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </>
  );
};

/** anatomy chips (no medical figures) */
export const Chips: React.FC<{ items: [string, string, number][]; to: number; y?: number }> = ({ items, to, y = 300 }) => {
  const t = useTime();
  if (t < items[0][2] || t > to) return null;
  return (
    <div style={{ position: "absolute", top: y, left: 40, display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 12 }}>
      {items.map(([n, c, a]) => {
        const k = fade(t, a, to, 0.2);
        return (
          <div key={n} style={{ opacity: k, translate: `${(1 - k) * -60}px 0`, fontFamily: "Mont", fontWeight: 900, fontSize: 32, color: "#fff", letterSpacing: 2, background: "rgba(5,6,12,0.72)", border: `3px solid ${c}`, borderRadius: 30, padding: "6px 22px", boxShadow: `0 0 18px ${c}88` }}>
            <span style={{ color: c }}>● </span>
            {n}
          </div>
        );
      })}
    </div>
  );
};

/** falling energy bar */
export const Energy: React.FC<{ from: number; to: number }> = ({ from, to }) => {
  const t = useTime();
  if (t < from || t > to) return null;
  const k = fade(t, from, to, 0.25);
  const v = 1 - 0.9 * seg(t, from + 0.3, to - 0.5);
  const c = v > 0.6 ? "#5DFFB0" : v > 0.3 ? GOLD : "#FF3B4E";
  const blinkOn = v < 0.3 ? 0.55 + 0.45 * Math.sin(t * 14) : 1;
  return (
    <div style={{ position: "absolute", top: 120, right: 40, opacity: k, textAlign: "right" }}>
      <div style={{ fontFamily: "Mont", fontWeight: 900, fontSize: 26, letterSpacing: 4, color: "#fff", textShadow: "0 2px 6px #000" }}>🔋 ENERGÍA FÍSICA</div>
      <div style={{ marginTop: 8, width: 400, height: 44, border: `4px solid ${c}`, borderRadius: 14, background: "rgba(5,6,12,0.7)", padding: 4, boxShadow: `0 0 22px ${c}88` }}>
        <div style={{ height: "100%", width: `${v * 100}%`, borderRadius: 8, background: c, opacity: blinkOn }} />
      </div>
    </div>
  );
};

/** dynamic scoreboard */
export const Score: React.FC<{ from: number; to: number }> = ({ from, to }) => {
  const t = useTime();
  if (t < from || t > to) return null;
  const k = fade(t, from, to, 0.25);
  const s = scoreAt(t);
  const goals = [41.0, 43.54, 47.25];
  const last = goals.filter((g) => t >= g).pop();
  const pop = last ? 1 + 0.35 * Math.max(0, 1 - (t - last) / 0.45) : 1;
  return (
    <div style={{ position: "absolute", top: 120, left: 40, opacity: k, display: "flex", alignItems: "stretch", borderRadius: 16, overflow: "hidden", boxShadow: "0 6px 20px rgba(0,0,0,0.6)", fontFamily: "Mont", fontWeight: 900 }}>
      <div style={{ background: "linear-gradient(90deg,#75AADB 50%,#c8102e 50%)", color: "#fff", fontSize: 32, padding: "10px 16px", textShadow: "0 2px 4px #000" }}>H404</div>
      <div style={{ background: "#0b0d14", color: "#fff", fontSize: 48, padding: "2px 18px", display: "flex", gap: 14, alignItems: "center", fontVariantNumeric: "tabular-nums" }}>
        <span style={{ display: "inline-block", scale: String(pop), color: last ? "#FFE14D" : "#fff" }}>{s}</span>
        <span style={{ opacity: 0.6 }}>-</span>
        <span>2</span>
      </div>
      <div style={{ background: "#7a1f2b", color: "#fff", fontSize: 32, padding: "10px 16px" }}>RIVAL</div>
      <div style={{ background: "#FFE14D", color: "#111", fontSize: 30, padding: "12px 12px", fontVariantNumeric: "tabular-nums" }}>{matchClock(t)}</div>
    </div>
  );
};

/** ¿A QUIÉNES COMBINAMOS AHORA? */
export const NextQ: React.FC<{ from: number; to: number }> = ({ from, to }) => {
  const t = useTime();
  if (t < from || t > to) return null;
  const k = seg(t, from, from + 0.3, easeOut) * (1 - seg(t, to - 0.2, to));
  const k2 = seg(t, from + 0.9, from + 1.2, easeOut);
  return (
    <>
      <div style={{ position: "absolute", top: 170, left: 0, right: 0, textAlign: "center", opacity: k }}>
        <div style={{ ...BIG, fontSize: 132, color: "#fff", scale: String(1.5 - 0.5 * k), textShadow: "0 0 30px rgba(0,0,0,0.8), 0 8px 0 rgba(0,0,0,0.6)" }}>
          ¿A QUIÉNES
          <br />
          <span style={{ color: GOLD, textShadow: glow(GOLD) }}>COMBINAMOS</span> <span style={{ color: CEL, textShadow: glow(CEL) }}>AHORA</span>?
        </div>
      </div>
      <div style={{ position: "absolute", top: 1545, left: 0, right: 0, textAlign: "center", opacity: k2 * k }}>
        <span style={{ fontFamily: "Mont", fontWeight: 900, fontSize: 38, color: "#fff", background: "rgba(5,6,12,0.75)", border: `4px solid ${GOLD}`, borderRadius: 40, padding: "10px 30px" }}>💬 ESCRÍBELO EN LOS COMENTARIOS</span>
      </div>
    </>
  );
};

export const Bell: React.FC<{ at: number; to: number }> = ({ at, to }) => {
  const t = useTime();
  if (t < at || t > to) return null;
  const k = seg(t, at, at + 0.2, easeOut) * (1 - seg(t, to - 0.2, to));
  const u = t - at;
  const ring = Math.sin(u * 30) * 22 * Math.exp(-u * 1.6);
  return (
    <div style={{ position: "absolute", top: 330, right: 110, opacity: k, scale: String(0.6 + 0.4 * k), textAlign: "center" }}>
      <div style={{ width: 170, height: 170, borderRadius: 85, background: "#e02020", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 0 40px #ff3030aa, 0 8px 0 rgba(0,0,0,0.4)" }}>
        <span style={{ fontSize: 100, rotate: `${ring}deg`, transformOrigin: "50% 10%", display: "inline-block" }}>🔔</span>
      </div>
      <div style={{ marginTop: 10, fontFamily: "Mont", fontWeight: 900, fontSize: 28, color: "#fff", textShadow: "0 2px 8px #000" }}>¡ACTIVA LA CAMPANA!</div>
    </div>
  );
};

/** brand: HIPÓTESIS 404 · DESCUBRE LO IMPOSIBLE */
export const Brand: React.FC<{ from: number }> = ({ from }) => {
  const t = useTime();
  if (t < from) return null;
  const k = seg(t, from, from + 0.35, easeOut);
  const k2 = seg(t, from + 0.5, from + 0.85, easeOut);
  return (
    <div style={{ position: "absolute", top: 170, left: 0, right: 0, textAlign: "center" }}>
      <div style={{ ...BIG, display: "inline-block", opacity: k, scale: String(1.5 - 0.5 * k), fontSize: 190, color: "#fff", textShadow: `0 0 40px ${CEL}, 0 10px 0 rgba(0,0,0,0.6)` }}>
        HIPÓTESIS <span style={{ color: GOLD, textShadow: glow(GOLD) }}>404</span>
      </div>
      <div style={{ marginTop: 14, opacity: k2, fontFamily: "Mont", fontWeight: 900, fontSize: 48, letterSpacing: 8, color: CEL, textShadow: "0 0 18px #59c3ff, 0 3px 6px #000" }}>DESCUBRE LO IMPOSIBLE</div>
    </div>
  );
};

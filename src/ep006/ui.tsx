import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { easeOut, seg } from "../lib/util";
import { clockStr, remaining } from "./time";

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

/** 24 h countdown: big centered or compact pill */
export const Countdown: React.FC<{ from: number; to: number; big?: [number, number][]; y?: number }> = ({ from, to, big = [], y = 120 }) => {
  const t = useTime();
  if (t < from || t > to) return null;
  const isBig = big.some(([a, b]) => t >= a && t < b);
  const r = remaining(t);
  const low = r < 14400.5;
  const zero = r <= 0;
  const col = zero ? "#FF3B4E" : r < 3600.5 ? "#FF7A3A" : low ? GOLD : CEL;
  const k = fade(t, from, to, 0.2);
  const pulse = zero || low ? 1 + 0.05 * Math.sin(t * (zero ? 25 : 12)) : 1;
  if (isBig) {
    const a = big.find(([s, e]) => t >= s && t < e)!;
    const kb = fade(t, a[0], a[1], 0.2);
    return (
      <div style={{ position: "absolute", top: y + 60, left: 0, right: 0, textAlign: "center", opacity: kb, scale: String((0.85 + 0.15 * kb) * pulse) }}>
        <div style={{ fontFamily: "Mont", fontWeight: 900, fontSize: 34, letterSpacing: 8, color: "#fff", textShadow: "0 3px 10px #000" }}>{zero ? "TIEMPO AGOTADO" : "TIEMPO RESTANTE"}</div>
        <div style={{ display: "inline-block", marginTop: 8, fontFamily: "Bebas", fontSize: 190, lineHeight: 1, letterSpacing: 6, color: col, background: "rgba(5,6,12,0.72)", border: `5px solid ${col}`, borderRadius: 28, padding: "10px 40px 0", textShadow: `0 0 34px ${col}`, boxShadow: `0 0 40px ${col}88`, fontVariantNumeric: "tabular-nums" }}>
          {clockStr(r)}
        </div>
      </div>
    );
  }
  return (
    <div style={{ position: "absolute", top: 120, right: 40, opacity: k, scale: String(pulse), background: "rgba(5,6,12,0.72)", border: `3px solid ${col}`, borderRadius: 18, padding: "8px 18px 2px", boxShadow: `0 0 22px ${col}77`, textAlign: "center" }}>
      <div style={{ fontFamily: "Mont", fontWeight: 900, fontSize: 18, letterSpacing: 4, color: "#fff" }}>⏱ MODO MESSI</div>
      <div style={{ fontFamily: "Bebas", fontSize: 64, lineHeight: 1, color: col, fontVariantNumeric: "tabular-nums" }}>{clockStr(r)}</div>
    </div>
  );
};

export const HookTitle: React.FC<{ from: number; to: number }> = ({ from, to }) => {
  const t = useTime();
  if (t < from || t > to) return null;
  const k = fade(t, from, to, 0.15);
  const k2 = seg(t, from + 0.12, from + 0.4, easeOut);
  return (
    <div style={{ position: "absolute", top: 150, left: 0, right: 0, textAlign: "center", opacity: k }}>
      <div style={{ ...BIG, fontSize: 176, color: "#fff", scale: String(1.6 - 0.6 * k), textShadow: "0 0 30px rgba(0,0,0,0.8), 0 8px 0 rgba(0,0,0,0.6)" }}>
        <span style={{ color: CEL, textShadow: glow(CEL) }}>MESSI</span> POR 24 HORAS
      </div>
      <div style={{ marginTop: 10, opacity: k2, fontFamily: "Mont", fontWeight: 700, fontSize: 24, color: "rgba(255,255,255,0.85)", textShadow: "0 2px 6px #000" }}>
        Simulación ficticia · Sin relación oficial con Lionel Messi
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

/** brain region chips */
export const BrainChips: React.FC<{ from: number; to: number }> = ({ from, to }) => {
  const t = useTime();
  if (t < from || t > to) return null;
  const items: [string, string, number][] = [["COORDINACIÓN MOTORA", "#5DFFB0", 0], ["PROCESAMIENTO VISUAL", CEL, 0.25], ["ANTICIPACIÓN", GOLD, 0.5]];
  return (
    <div style={{ position: "absolute", top: 300, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
      {items.map(([n, c, d]) => {
        const k = fade(t, from + d, to, 0.2);
        return (
          <div key={n} style={{ opacity: k, translate: `${(1 - k) * -60}px 0`, fontFamily: "Mont", fontWeight: 900, fontSize: 36, color: "#fff", letterSpacing: 2, background: "rgba(5,6,12,0.7)", border: `3px solid ${c}`, borderRadius: 30, padding: "8px 26px", boxShadow: `0 0 20px ${c}88` }}>
            <span style={{ color: c }}>● </span>
            {n}
          </div>
        );
      })}
    </div>
  );
};

/** fictional scoreboard 2-2, 90:00 */
export const Score: React.FC<{ from: number; to: number }> = ({ from, to }) => {
  const t = useTime();
  if (t < from || t > to) return null;
  const k = fade(t, from, to, 0.25);
  const sec = Math.min(59, Math.floor((t - from) * 4));
  return (
    <div style={{ position: "absolute", top: 120, left: 40, opacity: k, display: "flex", alignItems: "stretch", borderRadius: 16, overflow: "hidden", boxShadow: "0 6px 20px rgba(0,0,0,0.6)", fontFamily: "Mont", fontWeight: 900 }}>
      <div style={{ background: "#75AADB", color: "#0b1530", fontSize: 30, padding: "10px 16px" }}>H404</div>
      <div style={{ background: "#0b0d14", color: "#fff", fontSize: 44, padding: "2px 18px", display: "flex", gap: 14, alignItems: "center", fontVariantNumeric: "tabular-nums" }}>
        <span>2</span>
        <span style={{ opacity: 0.6 }}>-</span>
        <span>2</span>
      </div>
      <div style={{ background: "#7a1f2b", color: "#fff", fontSize: 30, padding: "10px 16px" }}>RIVAL</div>
      <div style={{ background: "#FFE14D", color: "#111", fontSize: 28, padding: "12px 12px", fontVariantNumeric: "tabular-nums" }}>90:{String(sec).padStart(2, "0")}</div>
    </div>
  );
};

/** news-style headline */
export const Headline: React.FC<{ from: number; to: number; title: string; sub: string }> = ({ from, to, title, sub }) => {
  const t = useTime();
  if (t < from || t > to) return null;
  const k = fade(t, from, to, 0.25);
  return (
    <div style={{ position: "absolute", top: 1520, left: 0, right: 0, opacity: k, translate: `${(1 - k) * 200}px 0` }}>
      <div style={{ display: "inline-block", background: "#e02020", color: "#fff", fontFamily: "Mont", fontWeight: 900, fontSize: 32, padding: "6px 22px", letterSpacing: 3 }}>● ÚLTIMA HORA</div>
      <div style={{ background: "rgba(5,8,20,0.88)", borderTop: `5px solid ${CEL}`, padding: "10px 26px" }}>
        <div style={{ fontFamily: "Bebas", fontSize: 76, lineHeight: 1, color: "#fff" }}>{title}</div>
        <div style={{ fontFamily: "Mont", fontWeight: 700, fontSize: 28, color: CEL }}>{sub}</div>
      </div>
    </div>
  );
};

/** title slam with optional subtitle */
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

/** meme cards around the hero */
const MEMES: [string, number, number, number, string][] = [
  ["ERROR 404:\nPUNTERÍA NO ENCONTRADA", 60, 520, -6, "#FF3B4E"],
  ["PENAL A LA LUNA 🚀", 560, 600, 5, GOLD],
  ["BALÓN DE ORO ➜\nBALÓN PERDIDO", 90, 1060, 4, CEL],
  ["😂😂😂", 700, 1000, -8, "#ffffff"],
];
export const Memes: React.FC<{ from: number; to: number }> = ({ from, to }) => {
  const t = useTime();
  if (t < from || t > to) return null;
  return (
    <>
      {MEMES.map(([txt, x, y, r, c], i) => {
        const a = from + i * 0.35;
        const k = seg(t, a, a + 0.2, easeOut) * (1 - seg(t, to - 0.2, to));
        if (k <= 0) return null;
        const pop = 1 + 0.25 * Math.max(0, 1 - (t - a) / 0.25);
        return (
          <div key={i} style={{ position: "absolute", left: x, top: y, rotate: `${r + Math.sin(t * 3 + i) * 1.5}deg`, scale: String(k * pop), opacity: k, background: "#fff", color: "#111", borderRadius: 14, padding: "12px 20px", fontFamily: "Mont", fontWeight: 900, fontSize: i === 3 ? 64 : 34, lineHeight: 1.1, whiteSpace: "pre", boxShadow: `0 8px 0 rgba(0,0,0,0.4), 0 0 0 5px ${c}` }}>
            {txt}
          </div>
        );
      })}
    </>
  );
};

/** ¿TEAM MESSI O TEAM CR7? */
export const TeamVS: React.FC<{ from: number; to: number }> = ({ from, to }) => {
  const t = useTime();
  if (t < from || t > to) return null;
  const k = seg(t, from, from + 0.3, easeOut) * (1 - seg(t, to - 0.2, to));
  const k2 = seg(t, from + 0.8, from + 1.1, easeOut);
  return (
    <>
      <div style={{ position: "absolute", top: 170, left: 0, right: 0, textAlign: "center", opacity: k }}>
        <div style={{ ...BIG, fontSize: 132, color: "#fff", scale: String(1.5 - 0.5 * k), textShadow: "0 0 30px rgba(0,0,0,0.8), 0 8px 0 rgba(0,0,0,0.6)" }}>
          ¿TEAM <span style={{ color: CEL, textShadow: glow(CEL) }}>MESSI</span>
          <br />O TEAM <span style={{ color: "#FF5A2A", textShadow: glow("#FF5A2A") }}>CR7</span>?
        </div>
      </div>
      <div style={{ position: "absolute", top: 1545, left: 0, right: 0, textAlign: "center", opacity: k2 * k }}>
        <span style={{ fontFamily: "Mont", fontWeight: 900, fontSize: 38, color: "#fff", background: "rgba(5,6,12,0.75)", border: `4px solid ${GOLD}`, borderRadius: 40, padding: "10px 30px" }}>💬 ESCRÍBELO EN LOS COMENTARIOS</span>
      </div>
    </>
  );
};

/** bell that rings after subscribing */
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

/** final teaser: ¿MESSI + CR7? → PRÓXIMA HIPÓTESIS → HIPÓTESIS 404 */
export const Finale: React.FC<{ from: number; nextAt: number; brandAt: number }> = ({ from, nextAt, brandAt }) => {
  const t = useTime();
  if (t < from) return null;
  const k = seg(t, from, from + 0.3, easeOut);
  const kn = seg(t, nextAt, nextAt + 0.3, easeOut);
  const kb = seg(t, brandAt, brandAt + 0.4, easeOut);
  const wob = Math.sin(t * 9) * 1.5;
  return (
    <>
      <div style={{ position: "absolute", top: 180, left: 0, right: 0, textAlign: "center", opacity: k }}>
        <div style={{ ...BIG, display: "inline-block", fontSize: 200, rotate: `${wob}deg`, scale: String(1.6 - 0.6 * k), color: "#fff", textShadow: "0 0 30px rgba(0,0,0,0.8), 0 10px 0 rgba(0,0,0,0.6)" }}>
          ¿<span style={{ color: CEL, textShadow: glow(CEL) }}>MESSI</span> + <span style={{ color: GOLD, textShadow: glow(GOLD) }}>CR7</span>?
        </div>
      </div>
      <div style={{ position: "absolute", top: 1450, left: 0, right: 0, textAlign: "center", opacity: kn }}>
        <span style={{ display: "inline-block", scale: String(1.4 - 0.4 * kn), fontFamily: "Mont", fontWeight: 900, fontSize: 46, letterSpacing: 6, color: "#111", background: GOLD, padding: "12px 34px", borderRadius: 14, boxShadow: `0 0 30px ${GOLD}` }}>▶ PRÓXIMA HIPÓTESIS</span>
      </div>
      <div style={{ position: "absolute", top: 1600, left: 0, right: 0, textAlign: "center", opacity: kb }}>
        <span style={{ fontFamily: "Bebas", fontSize: 86, letterSpacing: 8, color: CEL, background: "rgba(5,6,12,0.65)", padding: "4px 30px", borderRadius: 20, textShadow: `0 0 20px ${CEL}` }}>HIPÓTESIS 404</span>
      </div>
    </>
  );
};

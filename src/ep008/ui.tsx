import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { easeOut, seg } from "../lib/util";
import { GR, GW, scoreAt } from "./time";

const useTime = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return frame / fps;
};
const CEL = "#7FD3FF";
const VER = "#3EE07A";
const GOLD = "#FFC23A";
const fade = (t: number, a: number, b: number, f = 0.25) => seg(t, a, a + f, easeOut) * (1 - seg(t, b - f, b));
const BIG: React.CSSProperties = { fontFamily: "Bebas", lineHeight: 0.9, WebkitTextStroke: "5px rgba(0,0,0,0.5)" };
const glow = (c: string) => `0 0 40px ${c}, 0 10px 0 rgba(0,0,0,0.6)`;

/** hook: NEYMAR + RONALDINHO from the first frame */
export const HookTitle: React.FC<{ from: number; to: number; popA: number; popB: number }> = ({ from, to, popA, popB }) => {
  const t = useTime();
  if (t < from || t > to) return null;
  const k = 1 - seg(t, to - 0.25, to);
  const pop = 1 + 0.12 * Math.max(0, 1 - t / 0.35);
  const pa = 1 + 0.18 * Math.exp(-(((t - popA - 0.1) / 0.12) ** 2));
  const pb = 1 + 0.18 * Math.exp(-(((t - popB - 0.1) / 0.12) ** 2));
  return (
    <div style={{ position: "absolute", top: 120, left: 0, right: 0, textAlign: "center", opacity: k }}>
      <div style={{ ...BIG, fontSize: 190, color: "#fff", scale: String(pop), textShadow: "0 0 30px rgba(0,0,0,0.8), 0 8px 0 rgba(0,0,0,0.6)" }}>
        <span style={{ display: "inline-block", scale: String(pa), color: VER, textShadow: glow(VER) }}>NEYMAR</span>
        <span style={{ display: "inline-block", margin: "0 18px", scale: String(1 + 0.08 * Math.sin(t * 8)) }}>+</span>
        <br />
        <span style={{ display: "inline-block", scale: String(pb), color: GOLD, textShadow: glow(GOLD) }}>RONALDINHO</span>
      </div>
      <div style={{ marginTop: 8, fontFamily: "Mont", fontWeight: 700, fontSize: 24, color: "rgba(255,255,255,0.85)", textShadow: "0 2px 6px #000" }}>
        Simulación ficticia · Figuras estilizadas · Sin relación oficial con Neymar Jr. ni Ronaldinho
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

/** dynamic scoreboard */
export const Score: React.FC<{ from: number; to: number }> = ({ from, to }) => {
  const t = useTime();
  if (t < from || t > to) return null;
  const k = fade(t, from, to, 0.25);
  const [a, b] = scoreAt(t);
  const popA = t >= GW ? 1 + 0.35 * Math.max(0, 1 - (t - GW) / 0.45) : 1;
  const popB = t >= GR ? 1 + 0.35 * Math.max(0, 1 - (t - GR) / 0.45) : 1;
  return (
    <div style={{ position: "absolute", top: 120, left: 40, opacity: k, display: "flex", alignItems: "stretch", borderRadius: 16, overflow: "hidden", boxShadow: "0 6px 20px rgba(0,0,0,0.6)", fontFamily: "Mont", fontWeight: 900 }}>
      <div style={{ background: "#FFD21F", color: "#0E6B34", fontSize: 32, padding: "10px 16px" }}>H404</div>
      <div style={{ background: "#0b0d14", color: "#fff", fontSize: 48, padding: "2px 18px", display: "flex", gap: 14, alignItems: "center", fontVariantNumeric: "tabular-nums" }}>
        <span style={{ display: "inline-block", scale: String(popA), color: t >= GW ? "#FFE14D" : "#fff" }}>{a}</span>
        <span style={{ opacity: 0.6 }}>-</span>
        <span style={{ display: "inline-block", scale: String(popB), color: t >= GR && t < GW ? "#FF3B4E" : "#fff" }}>{b}</span>
      </div>
      <div style={{ background: "#7a1f2b", color: "#fff", fontSize: 32, padding: "10px 16px" }}>RIVAL</div>
      <div style={{ background: "#FFE14D", color: "#111", fontSize: 30, padding: "12px 12px" }}>{t < 48.5 ? "88'" : "90+3'"}</div>
    </div>
  );
};

/** Messi + CR7 vs Neymar + Ronaldinho */
export const Versus: React.FC<{ from: number; to: number; a: number; b: number }> = ({ from, to, a, b }) => {
  const t = useTime();
  if (t < from || t > to) return null;
  const k = seg(t, from, from + 0.3, easeOut) * (1 - seg(t, to - 0.2, to));
  const ka = seg(t, a, a + 0.25, easeOut), kb = seg(t, b, b + 0.25, easeOut);
  const card = (txt: React.ReactNode, c: string, kk: number, active: boolean): React.ReactNode => (
    <div style={{ opacity: 0.35 + 0.65 * kk, scale: String(0.85 + 0.15 * kk + (active ? 0.06 : 0)), fontFamily: "Bebas", fontSize: 66, lineHeight: 0.95, color: "#fff", background: "rgba(5,6,12,0.8)", border: `5px solid ${c}`, borderRadius: 24, padding: "14px 20px 6px", boxShadow: active ? `0 0 40px ${c}` : "none", width: 360, textAlign: "center" }}>{txt}</div>
  );
  return (
    <>
      <div style={{ position: "absolute", top: 150, left: 0, right: 0, textAlign: "center", opacity: k }}>
        <div style={{ ...BIG, fontSize: 120, color: "#fff", scale: String(1.5 - 0.5 * k), textShadow: "0 0 30px rgba(0,0,0,0.8), 0 8px 0 rgba(0,0,0,0.6)" }}>
          ¿QUÉ <span style={{ color: GOLD, textShadow: glow(GOLD) }}>COMBINACIÓN</span>
          <br />
          ES <span style={{ color: VER, textShadow: glow(VER) }}>MEJOR</span>?
        </div>
      </div>
      <div style={{ position: "absolute", top: 1480, left: 0, right: 0, display: "flex", justifyContent: "center", alignItems: "center", gap: 22, opacity: k }}>
        {card(<><span style={{ color: CEL }}>MESSI</span> + <span style={{ color: GOLD }}>CR7</span></>, CEL, ka, t >= a && t < b)}
        <div style={{ ...BIG, fontSize: 80, color: "#fff", textShadow: glow("#ff3b4e") }}>VS</div>
        {card(<><span style={{ color: VER }}>NEYMAR</span> + <span style={{ color: GOLD }}>RONALDINHO</span></>, VER, kb, t >= b)}
      </div>
      <div style={{ position: "absolute", top: 1710, left: 0, right: 0, textAlign: "center", opacity: k * seg(t, b + 0.9, b + 1.2, easeOut) }}>
        <span style={{ fontFamily: "Mont", fontWeight: 900, fontSize: 36, color: "#fff", background: "rgba(5,6,12,0.75)", border: `4px solid ${GOLD}`, borderRadius: 40, padding: "10px 30px" }}>💬 ESCRÍBELO EN LOS COMENTARIOS</span>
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
      <div style={{ ...BIG, display: "inline-block", opacity: k, scale: String(1.5 - 0.5 * k), fontSize: 190, color: "#fff", textShadow: `0 0 40px ${VER}, 0 10px 0 rgba(0,0,0,0.6)` }}>
        HIPÓTESIS <span style={{ color: GOLD, textShadow: glow(GOLD) }}>404</span>
      </div>
      <div style={{ marginTop: 14, opacity: k2, fontFamily: "Mont", fontWeight: 900, fontSize: 48, letterSpacing: 8, color: VER, textShadow: "0 0 18px #22d36a, 0 3px 6px #000" }}>DESCUBRE LO IMPOSIBLE</div>
    </div>
  );
};

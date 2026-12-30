import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS } from "../ui/Overlays";
import { clamp01, easeOut, seg } from "../lib/util";

const fmt = (v: number) => Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");

/** big speed readout: label + number + KM/H */
export const SpeedHud: React.FC<{ from: number; to: number; a: number; b: number; rampA: number; rampB: number; label: string; color: string; prefix?: string; top?: number }> = ({
  from, to, a, b, rampA, rampB, label, color, prefix = "", top = 200,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  if (t < from || t > to) return null;
  const show = seg(t, from, from + 0.2) * (1 - seg(t, to - 0.2, to));
  const v = a + (b - a) * seg(t, rampA, rampB, easeOut);
  return (
    <div style={{ position: "absolute", top, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", opacity: show, scale: String(0.85 + 0.15 * show) }}>
      <div style={{ fontFamily: "Mont", fontWeight: 700, fontSize: 30, letterSpacing: 6, color: "#fff", background: "rgba(0,0,0,0.45)", padding: "8px 22px", borderRadius: 40, border: `2px solid ${color}` }}>{label}</div>
      <div style={{ fontFamily: "Bebas", fontSize: 180, lineHeight: 1, marginTop: 6, color, textShadow: `0 0 30px ${color}, 0 6px 0 rgba(0,0,0,0.6)`, WebkitTextStroke: "3px rgba(0,0,0,0.5)" }}>
        {prefix}
        {fmt(v)}
        <span style={{ fontSize: 78, marginLeft: 12 }}>KM/H</span>
      </div>
    </div>
  );
};

/** "real time" stopwatch shown while the planet is stopped (narration runs in slow motion) */
export const RealTimer: React.FC<{ from: number; to: number; hold: number }> = ({ from, to, hold }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  if (t < from || t > hold) return null;
  const v = 5 * clamp01((t - from) / (to - from));
  const show = seg(t, from, from + 0.25) * (1 - seg(t, hold - 0.25, hold));
  const done = t >= to;
  const col = v > 4 ? COLORS.red : COLORS.yellow;
  return (
    <div style={{ position: "absolute", top: 96, right: 44, opacity: show, width: 300, background: "rgba(6,10,24,0.72)", border: `3px solid ${col}`, borderRadius: 20, padding: "12px 18px", boxShadow: `0 0 24px ${col}66` }}>
      <div style={{ fontFamily: "Mont", fontWeight: 700, fontSize: 22, letterSpacing: 3, color: "#fff" }}>{done ? "LA TIERRA GIRA" : "TIERRA DETENIDA"}</div>
      <div style={{ fontFamily: "Bebas", fontSize: 76, lineHeight: 1, color: col }}>
        {v.toFixed(1).replace(".", ",")} <span style={{ fontSize: 40 }}>/ 5 S</span>
      </div>
      <div style={{ height: 10, background: "rgba(255,255,255,0.15)", borderRadius: 6, marginTop: 6 }}>
        <div style={{ height: 10, width: `${(v / 5) * 100}%`, background: col, borderRadius: 6 }} />
      </div>
    </div>
  );
};

/** huge slam number (e.g. the 5th second) */
export const Slam: React.FC<{ at: number; to: number; text: string; sub?: string; color: string; y?: number; size?: number }> = ({ at, to, text, sub, color, y = 330, size = 300 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  if (t < at || t > to) return null;
  const k = seg(t, at, at + 0.18, easeOut);
  const out = 1 - seg(t, to - 0.2, to);
  return (
    <div style={{ position: "absolute", top: y, left: 0, right: 0, textAlign: "center", opacity: out }}>
      <div style={{ fontFamily: "Bebas", fontSize: size, lineHeight: 0.9, color, scale: String(2.2 - 1.2 * k), opacity: k, textShadow: `0 0 50px ${color}, 0 10px 0 rgba(0,0,0,0.6)`, WebkitTextStroke: "5px rgba(0,0,0,0.5)" }}>{text}</div>
      {sub && <div style={{ fontFamily: "Mont", fontWeight: 900, fontSize: 46, color: "#fff", opacity: k, WebkitTextStroke: "8px #000", paintOrder: "stroke fill" }}>{sub}</div>}
    </div>
  );
};

/** label pinned to a screen position, with a leader dot */
export const Tag: React.FC<{ from: number; to: number; x: number; y: number; text: string; sub?: string; color: string; align?: "left" | "right" | "center" }> = ({ from, to, x, y, text, sub, color, align = "center" }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  if (t < from || t > to) return null;
  const k = seg(t, from, from + 0.25, easeOut) * (1 - seg(t, to - 0.2, to));
  const tx = align === "center" ? "-50%" : align === "left" ? "0%" : "-100%";
  return (
    <div style={{ position: "absolute", left: x, top: y, translate: `${tx} -50%`, opacity: k, scale: String(0.7 + 0.3 * k), textAlign: align }}>
      <div style={{ fontFamily: "Bebas", fontSize: 84, lineHeight: 0.95, color, textShadow: `0 0 24px ${color}aa, 0 5px 0 rgba(0,0,0,0.7)`, WebkitTextStroke: "3px rgba(0,0,0,0.6)" }}>{text}</div>
      {sub && <div style={{ fontFamily: "Mont", fontWeight: 700, fontSize: 30, color: "#fff", textShadow: "0 3px 8px #000" }}>{sub}</div>}
    </div>
  );
};

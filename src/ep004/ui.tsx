import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS } from "../ui/Overlays";
import { easeOut, seg } from "../lib/util";

const useTime = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return frame / fps;
};

const Dial: React.FC<{ minutes: number; color: string; label: string; sub: string; dim?: number }> = ({ minutes, color, label, sub, dim = 0 }) => {
  const mA = (minutes % 60) * 6, hA = (minutes / 60) * 30;
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8, opacity: 1 - dim * 0.55 }}>
      <svg width={230} height={230} viewBox="-115 -115 230 230" style={{ filter: `drop-shadow(0 0 18px ${color})` }}>
        <circle r={104} fill="rgba(5,8,20,0.82)" stroke={color} strokeWidth={9} />
        {Array.from({ length: 12 }).map((_, i) => (
          <line key={i} x1={0} y1={-86} x2={0} y2={i % 3 ? -76 : -66} stroke="#fff" strokeWidth={i % 3 ? 4 : 8} transform={`rotate(${i * 30})`} strokeLinecap="round" />
        ))}
        <line x1={0} y1={10} x2={0} y2={-50} stroke="#fff" strokeWidth={12} strokeLinecap="round" transform={`rotate(${hA})`} />
        <line x1={0} y1={14} x2={0} y2={-80} stroke={color} strokeWidth={7} strokeLinecap="round" transform={`rotate(${mA})`} />
        <circle r={10} fill="#fff" />
      </svg>
      <div style={{ fontFamily: "Bebas", fontSize: 64, lineHeight: 0.9, color, textShadow: `0 0 20px ${color}, 0 4px 0 #000` }}>{label}</div>
      <div style={{ fontFamily: "Mont", fontWeight: 900, fontSize: 30, color: "#fff", WebkitTextStroke: "6px #000", paintOrder: "stroke fill" }}>{sub}</div>
    </div>
  );
};

/** two clocks: yours runs normally, the one seen from far away slows down to a stop */
export const DualClock: React.FC<{ from: number; to: number; stopAt: number; y?: number }> = ({ from, to, stopAt, y = 230 }) => {
  const t = useTime();
  if (t < from || t > to) return null;
  const k = seg(t, from, from + 0.35, easeOut) * (1 - seg(t, to - 0.25, to));
  const lt = t - from, F = stopAt - from;
  const far = lt < F ? lt - (lt * lt) / (2 * F) : F / 2;
  const speed = Math.max(0, 1 - lt / F);
  return (
    <div style={{ position: "absolute", top: y, left: 0, right: 0, display: "flex", justifyContent: "center", gap: 120, opacity: k, scale: String(0.8 + 0.2 * k) }}>
      <Dial minutes={lt * 40} color={COLORS.cyan} label="TU RELOJ" sub="NORMAL ✓" />
      <Dial minutes={far * 40} color={COLORS.red} label="DESDE LEJOS" sub={speed < 0.03 ? "¿DETENIDO?" : `${speed.toFixed(2)}×`} dim={1 - speed} />
    </div>
  );
};

/** telescope vignette + crosshair */
export const Scope: React.FC<{ from: number; to: number }> = ({ from, to }) => {
  const t = useTime();
  if (t < from || t > to) return null;
  const k = seg(t, from, from + 0.3, easeOut) * (1 - seg(t, to - 0.2, to));
  const r = 470 + (1 - k) * 400;
  return (
    <div style={{ position: "absolute", inset: 0, opacity: k }}>
      <div style={{ position: "absolute", inset: 0, background: `radial-gradient(circle at 50% 50%, transparent ${r}px, rgba(0,0,0,0.92) ${r + 14}px)` }} />
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        <circle cx={540} cy={960} r={r} fill="none" stroke="rgba(63,224,255,0.55)" strokeWidth={4} />
        <line x1={540 - r} y1={960} x2={540 - 60} y2={960} stroke="rgba(63,224,255,0.35)" strokeWidth={3} />
        <line x1={540 + 60} y1={960} x2={540 + r} y2={960} stroke="rgba(63,224,255,0.35)" strokeWidth={3} />
        <line x1={540} y1={960 - r} x2={540} y2={960 - 60} stroke="rgba(63,224,255,0.35)" strokeWidth={3} />
        <line x1={540} y1={960 + 60} x2={540} y2={960 + r} stroke="rgba(63,224,255,0.35)" strokeWidth={3} />
      </svg>
      <div style={{ position: "absolute", top: 1440, left: 0, right: 0, textAlign: "center", fontFamily: "Mont", fontWeight: 900, fontSize: 34, color: COLORS.cyan, letterSpacing: 4, textShadow: "0 0 12px #3fe0ff, 0 3px 0 #000" }}>
        ◉ VISTA DEL OBSERVADOR LEJANO
      </div>
    </div>
  );
};

/** time-rate readout for the hook */
export const TimeHud: React.FC<{ from: number; to: number }> = ({ from, to }) => {
  const t = useTime();
  if (t < from || t > to) return null;
  const k = seg(t, from, from + 0.2, easeOut) * (1 - seg(t, to - 0.2, to));
  const v = Math.max(0.01, 1 - seg(t, from + 0.2, to - 0.3) ** 0.7 * 0.99);
  const red = v < 0.3;
  return (
    <div style={{ position: "absolute", top: 230, left: 60, opacity: k, fontFamily: "Mont", fontWeight: 900, color: "#fff", background: "rgba(5,8,20,0.72)", border: `4px solid ${red ? COLORS.red : COLORS.cyan}`, borderRadius: 22, padding: "12px 26px", boxShadow: `0 0 24px ${red ? COLORS.red : COLORS.cyan}` }}>
      <div style={{ fontSize: 26, letterSpacing: 3, color: red ? COLORS.red : COLORS.cyan }}>⏱ TIEMPO VISTO DESDE LEJOS</div>
      <div style={{ fontSize: 64, fontVariantNumeric: "tabular-nums" }}>{v.toFixed(2)}×</div>
    </div>
  );
};

/** points at the Shorts share button (right side) */
export const ShareCue: React.FC<{ from: number; to: number }> = ({ from, to }) => {
  const t = useTime();
  if (t < from || t > to) return null;
  const k = seg(t, from, from + 0.3, easeOut) * (1 - seg(t, to - 0.25, to));
  const bob = Math.sin(t * 9) * 14;
  return (
    <div style={{ position: "absolute", top: 1330, right: 150 + bob, opacity: k, scale: String(0.7 + 0.3 * k), display: "flex", alignItems: "center", gap: 14 }}>
      <div style={{ fontFamily: "Mont", fontWeight: 900, fontSize: 46, color: "#fff", background: "#1FA463", padding: "12px 30px", borderRadius: 50, border: "5px solid #fff", boxShadow: "0 0 30px #1FA463" }}>COMPÁRTELO</div>
      <div style={{ fontSize: 80, filter: "drop-shadow(0 0 10px #5DFFB0)" }}>👉</div>
    </div>
  );
};

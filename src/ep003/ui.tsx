import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS } from "../ui/Overlays";
import { easeOut, seg } from "../lib/util";

/** oxygen meter: keys = [time, percent] */
export const O2: React.FC<{ keys: [number, number][]; windows: [number, number][] }> = ({ keys, windows }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const w = windows.find(([a, b]) => t >= a && t <= b);
  if (!w) return null;
  const show = seg(t, w[0], w[0] + 0.25) * (1 - seg(t, w[1] - 0.25, w[1]));
  let v = keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) if (t >= keys[i][0]) v = keys[i][1] + (keys[i + 1][1] - keys[i][1]) * Math.min(1, (t - keys[i][0]) / (keys[i + 1][0] - keys[i][0]));
  const col = v > 50 ? COLORS.cyan : v > 20 ? COLORS.yellow : COLORS.red;
  const blink = v < 10 ? 0.55 + 0.45 * Math.sin(t * 14) : 1;
  return (
    <div style={{ position: "absolute", top: 96, right: 44, opacity: show, width: 300, background: "rgba(6,10,24,0.72)", border: `3px solid ${col}`, borderRadius: 20, padding: "12px 18px", boxShadow: `0 0 24px ${col}66` }}>
      <div style={{ fontFamily: "Mont", fontWeight: 700, fontSize: 22, letterSpacing: 3, color: "#fff" }}>OXÍGENO</div>
      <div style={{ fontFamily: "Bebas", fontSize: 76, lineHeight: 1, color: col, opacity: blink }}>{Math.max(0, Math.round(v))}%</div>
      <div style={{ height: 12, background: "rgba(255,255,255,0.15)", borderRadius: 6, marginTop: 6 }}>
        <div style={{ height: 12, width: `${Math.max(0, v)}%`, background: col, borderRadius: 6 }} />
      </div>
    </div>
  );
};

/** comment poll */
export const Poll: React.FC<{ from: number; to: number; y?: number }> = ({ from, to, y = 300 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  if (t < from || t > to) return null;
  const out = 1 - seg(t, to - 0.25, to);
  const pill = (label: string, color: string, i: number) => {
    const k = seg(t, from + i * 0.15, from + i * 0.15 + 0.3, easeOut);
    return (
      <div style={{ opacity: k * out, scale: String(0.6 + 0.4 * k), fontFamily: "Mont", fontWeight: 900, fontSize: 64, color: "#fff", background: color, padding: "14px 48px", borderRadius: 60, border: "5px solid #fff", boxShadow: `0 0 34px ${color}` }}>
        {label}
      </div>
    );
  };
  const k3 = seg(t, from + 0.4, from + 0.7, easeOut) * out;
  return (
    <div style={{ position: "absolute", top: y, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 22 }}>
      <div style={{ display: "flex", gap: 40 }}>
        {pill("SÍ 🏊", "#1FA463", 0)}
        {pill("NO 🙅", "#E0283E", 1)}
      </div>
      <div style={{ opacity: k3, fontFamily: "Mont", fontWeight: 900, fontSize: 44, color: COLORS.yellow, WebkitTextStroke: "8px #000", paintOrder: "stroke fill" }}>COMENTA TU RESPUESTA 👇</div>
    </div>
  );
};

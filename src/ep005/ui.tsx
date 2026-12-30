import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { easeOut, seg } from "../lib/util";
import { clockStr, remaining } from "./time";

const useTime = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return frame / fps;
};
const GOLD = "#FFC23A";
const fade = (t: number, a: number, b: number, f = 0.25) => seg(t, a, a + f, easeOut) * (1 - seg(t, b - f, b));

/** digital 24 h countdown: big (centered) or compact pill */
export const Countdown: React.FC<{ from: number; to: number; big?: [number, number][]; y?: number }> = ({ from, to, big = [], y = 120 }) => {
  const t = useTime();
  if (t < from || t > to) return null;
  const isBig = big.some(([a, b]) => t >= a && t < b);
  const r = remaining(t);
  const low = r < 3600.5;
  const zero = r <= 0;
  const col = zero ? "#FF3B4E" : low ? "#FF7A3A" : GOLD;
  const k = fade(t, from, to, 0.2);
  const pulse = zero ? 1 + 0.06 * Math.sin(t * 25) : 1;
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
    <div style={{ position: "absolute", top: 120, right: 40, opacity: k, background: "rgba(5,6,12,0.72)", border: `3px solid ${col}`, borderRadius: 18, padding: "8px 18px 2px", boxShadow: `0 0 22px ${col}77`, textAlign: "center" }}>
      <div style={{ fontFamily: "Mont", fontWeight: 900, fontSize: 18, letterSpacing: 4, color: "#fff" }}>⏱ CR7 MODE</div>
      <div style={{ fontFamily: "Bebas", fontSize: 64, lineHeight: 1, color: col, fontVariantNumeric: "tabular-nums" }}>{clockStr(r)}</div>
    </div>
  );
};

/** hook title */
export const HookTitle: React.FC<{ from: number; to: number }> = ({ from, to }) => {
  const t = useTime();
  if (t < from || t > to) return null;
  const k = fade(t, from, to, 0.15);
  const k2 = seg(t, from + 0.12, from + 0.4, easeOut);
  return (
    <div style={{ position: "absolute", top: 150, left: 0, right: 0, textAlign: "center", opacity: k }}>
      <div style={{ fontFamily: "Bebas", fontSize: 168, lineHeight: 0.9, color: "#fff", scale: String(1.6 - 0.6 * k), textShadow: "0 0 30px rgba(0,0,0,0.8), 0 8px 0 rgba(0,0,0,0.6)", WebkitTextStroke: "4px rgba(0,0,0,0.5)" }}>
        CR7 <span style={{ color: GOLD, textShadow: `0 0 40px ${GOLD}, 0 8px 0 rgba(0,0,0,0.6)` }}>POR 24 HORAS</span>
      </div>
      <div style={{ marginTop: 10, opacity: k2, fontFamily: "Mont", fontWeight: 700, fontSize: 24, color: "rgba(255,255,255,0.85)", textShadow: "0 2px 6px #000" }}>
        Simulación ficticia · Sin relación oficial con Cristiano Ronaldo
      </div>
    </div>
  );
};

/** jump meters (no real figures) */
export const Meters: React.FC<{ from: number; to: number; peak: number }> = ({ from, to, peak }) => {
  const t = useTime();
  if (t < from || t > to) return null;
  const k = fade(t, from, to, 0.25);
  const items: [string, string, number][] = [["ALTURA", "#3FE0FF", 0], ["COORDINACIÓN", "#5DFFB0", 0.15], ["POTENCIA", "#FF3B4E", 0.3]];
  return (
    <div style={{ position: "absolute", top: 300, left: 50, opacity: k, display: "flex", flexDirection: "column", gap: 16 }}>
      {items.map(([n, c, d]) => {
        const v = seg(t, from + 0.3 + d, peak + d * 0.3, easeOut);
        const max = v > 0.98;
        return (
          <div key={n} style={{ background: "rgba(5,6,12,0.7)", border: `3px solid ${c}`, borderRadius: 16, padding: "8px 16px", width: 380, boxShadow: `0 0 18px ${c}66` }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontFamily: "Mont", fontWeight: 900, fontSize: 24, color: "#fff", letterSpacing: 2 }}>
              <span>{n}</span>
              <span style={{ color: c }}>{max ? "MÁX" : ""}</span>
            </div>
            <div style={{ height: 18, marginTop: 6, borderRadius: 9, background: "rgba(255,255,255,0.15)", overflow: "hidden" }}>
              <div style={{ height: "100%", width: `${v * 100}%`, background: `linear-gradient(90deg, ${c}88, ${c})`, boxShadow: `0 0 14px ${c}` }} />
            </div>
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
  const v = 1 - 0.88 * seg(t, from + 0.3, to - 0.4);
  const c = v > 0.6 ? "#5DFFB0" : v > 0.3 ? "#FFC23A" : "#FF3B4E";
  const blinkOn = v < 0.3 ? 0.55 + 0.45 * Math.sin(t * 14) : 1;
  return (
    <div style={{ position: "absolute", top: 300, left: 50, opacity: k }}>
      <div style={{ fontFamily: "Mont", fontWeight: 900, fontSize: 28, letterSpacing: 4, color: "#fff", textShadow: "0 2px 6px #000" }}>🔋 ENERGÍA FÍSICA</div>
      <div style={{ marginTop: 8, width: 420, height: 46, border: `4px solid ${c}`, borderRadius: 14, background: "rgba(5,6,12,0.7)", padding: 4, boxShadow: `0 0 22px ${c}88` }}>
        <div style={{ height: "100%", width: `${v * 100}%`, borderRadius: 8, background: c, opacity: blinkOn }} />
      </div>
    </div>
  );
};

/** fictional scoreboard */
export const Score: React.FC<{ from: number; to: number; goalAt: number }> = ({ from, to, goalAt }) => {
  const t = useTime();
  if (t < from || t > to) return null;
  const k = fade(t, from, to, 0.25);
  const g = t >= goalAt;
  const pop = g ? 1 + 0.25 * Math.max(0, 1 - (t - goalAt) / 0.4) : 1;
  const sec = Math.floor((t - from) * 9) % 60;
  const min = 89 + Math.floor((t - from) * 9 / 60);
  return (
    <div style={{ position: "absolute", top: 120, left: 40, opacity: k, display: "flex", alignItems: "stretch", borderRadius: 16, overflow: "hidden", boxShadow: "0 6px 20px rgba(0,0,0,0.6)", fontFamily: "Mont", fontWeight: 900 }}>
      <div style={{ background: "#c8102e", color: "#fff", fontSize: 30, padding: "10px 16px" }}>H404 FC</div>
      <div style={{ background: "#0b0d14", color: "#fff", fontSize: 44, padding: "2px 18px", display: "flex", gap: 14, alignItems: "center", fontVariantNumeric: "tabular-nums" }}>
        <span style={{ display: "inline-block", scale: String(pop), color: g ? "#FFE14D" : "#fff" }}>{g ? 3 : 2}</span>
        <span style={{ opacity: 0.6 }}>-</span>
        <span>2</span>
      </div>
      <div style={{ background: "#1d3fa8", color: "#fff", fontSize: 30, padding: "10px 16px" }}>RIVAL</div>
      <div style={{ background: "#FFE14D", color: "#111", fontSize: 28, padding: "12px 12px", fontVariantNumeric: "tabular-nums" }}>
        {min}:{String(sec).padStart(2, "0")}
      </div>
    </div>
  );
};

/** small pill label */
export const Pill: React.FC<{ from: number; to: number; text: string; color: string; y?: number; blinkDot?: boolean }> = ({ from, to, text, color, y = 300, blinkDot }) => {
  const t = useTime();
  if (t < from || t > to) return null;
  const k = fade(t, from, to, 0.2);
  return (
    <div style={{ position: "absolute", top: y, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: k }}>
      <div style={{ scale: String(0.7 + 0.3 * k), fontFamily: "Mont", fontWeight: 900, fontSize: 40, color: "#fff", background: "rgba(5,6,12,0.75)", border: `4px solid ${color}`, borderRadius: 40, padding: "10px 30px", boxShadow: `0 0 26px ${color}99`, letterSpacing: 3 }}>
        {blinkDot && <span style={{ color, opacity: Math.sin(t * 12) > 0 ? 1 : 0.2 }}>● </span>}
        {text}
      </div>
    </div>
  );
};

/** final question + brand */
export const Ending: React.FC<{ from: number; brandAt: number }> = ({ from, brandAt }) => {
  const t = useTime();
  if (t < from) return null;
  const k = seg(t, from, from + 0.3, easeOut);
  const kb = seg(t, brandAt, brandAt + 0.4, easeOut);
  const wob = Math.sin(t * 18) * 2 * k;
  return (
    <>
      <div style={{ position: "absolute", top: 190, left: 0, right: 0, textAlign: "center", opacity: k }}>
        <div style={{ display: "inline-block", rotate: `${-3 + wob * 0.3}deg`, scale: String(1.5 - 0.5 * k), fontFamily: "Bebas", fontSize: 190, lineHeight: 0.9, color: "#FF3B4E", textShadow: "0 0 40px #ff3b4e, 0 10px 0 rgba(0,0,0,0.6)", WebkitTextStroke: "5px rgba(0,0,0,0.5)" }}>
          ¿Y AHORA QUÉ?
        </div>
      </div>
      <div style={{ position: "absolute", top: 1620, left: 0, right: 0, textAlign: "center", opacity: kb }}>
        <span style={{ fontFamily: "Mont", fontWeight: 900, fontSize: 30, letterSpacing: 6, color: "#3FE0FF", background: "rgba(5,6,12,0.6)", padding: "8px 22px", borderRadius: 30, textShadow: "0 0 14px #3fe0ff" }}>HIPÓTESIS 404</span>
      </div>
    </>
  );
};

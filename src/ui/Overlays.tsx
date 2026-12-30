import { loadFont } from "@remotion/fonts";
import React from "react";
import { AbsoluteFill, interpolate, random, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { easeOut, seg } from "../lib/util";

loadFont({ family: "Bebas", url: staticFile("fonts/bebas.woff2"), weight: "400" });
loadFont({ family: "Mont", url: staticFile("fonts/montserrat900.woff2"), weight: "900" });
loadFont({ family: "Mont", url: staticFile("fonts/montserrat700.woff2"), weight: "700" });

export const COLORS = { yellow: "#FFE14D", red: "#FF3B4E", white: "#FFFFFF", cyan: "#3FE0FF", purple: "#B98CFF" };

/** Vignette + film grain + subtle scanlines */
export const FilmLook: React.FC<{ strength?: number }> = ({ strength = 1 }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 75% 60% at 50% 45%, rgba(0,0,0,0) 45%, rgba(0,0,0,${0.75 * strength}) 100%)`,
        }}
      />
      <svg width="100%" height="100%" style={{ position: "absolute", opacity: 0.11, mixBlendMode: "overlay" }}>
        <filter id={`g${frame}`}>
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={2} seed={frame % 97} />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter={`url(#g${frame})`} />
      </svg>
      <AbsoluteFill
        style={{
          backgroundImage: "repeating-linear-gradient(0deg, rgba(0,0,0,0.07) 0px, rgba(0,0,0,0.07) 2px, transparent 2px, transparent 5px)",
        }}
      />
    </AbsoluteFill>
  );
};

/** quick white/colour flash at a cut */
export const Flash: React.FC<{ at: number; color?: string; len?: number; peak?: number }> = ({ at, color = "#fff", len = 0.18, peak = 0.55 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const o = interpolate(t, [at - 0.001, at, at + len], [0, peak, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  if (o <= 0) return null;
  return <AbsoluteFill style={{ backgroundColor: color, opacity: o, mixBlendMode: "screen" }} />;
};

/** Eyelid-shaped blackout (microsleep) between a and b seconds */
export const Blackout: React.FC<{ a: number; b: number }> = ({ a, b }) => {
  const frame = useCurrentFrame();
  const { fps, height } = useVideoConfig();
  const t = frame / fps;
  if (t < a - 0.2 || t > b + 0.25) return null;
  const close = seg(t, a - 0.18, a, easeOut);
  const open = seg(t, b, b + 0.22, easeOut);
  const k = close * (1 - open);
  const h = (height / 2) * k + 6;
  const lid = (top: boolean) => (
    <div
      style={{
        position: "absolute",
        left: -100,
        right: -100,
        height: h + 120,
        [top ? "top" : "bottom"]: -120,
        background: "#000",
        borderRadius: top ? "0 0 50% 50% / 0 0 120px 120px" : "50% 50% 0 0 / 120px 120px 0 0",
      }}
    />
  );
  return (
    <AbsoluteFill>
      {lid(true)}
      {lid(false)}
      {k > 0.95 && (
        <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
          <div
            style={{
              fontFamily: "Bebas",
              fontSize: 120,
              color: "#ff3b4e",
              letterSpacing: 8,
              opacity: 0.85,
              translate: `${(random(frame) - 0.5) * 18}px 0px`,
              textShadow: "4px 0 #00e5ff, -4px 0 #ff00aa",
            }}
          >
            MICROSUEÑO
          </div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

/** RGB-split glitch slices */
export const Glitch: React.FC<{ at: number; len?: number }> = ({ at, len = 0.3 }) => {
  const frame = useCurrentFrame();
  const { fps, height } = useVideoConfig();
  const t = frame / fps;
  if (t < at || t > at + len) return null;
  return (
    <AbsoluteFill style={{ mixBlendMode: "screen" }}>
      {Array.from({ length: 9 }).map((_, i) => {
        const y = random(`gy${frame}${i}`) * height;
        const h = 10 + random(`gh${frame}${i}`) * 90;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              top: y,
              left: 0,
              right: 0,
              height: h,
              background: i % 3 === 0 ? "rgba(255,0,90,0.45)" : i % 3 === 1 ? "rgba(0,229,255,0.4)" : "rgba(255,255,255,0.25)",
              translate: `${(random(`gx${frame}${i}`) - 0.5) * 200}px 0px`,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

/** Top HUD: hours without sleep */
export const Hud: React.FC<{ value: number; label: string; color: string; show: number; glitch?: boolean }> = ({
  value,
  label,
  color,
  show,
  glitch,
}) => {
  const frame = useCurrentFrame();
  if (show <= 0.01) return null;
  const jitter = glitch ? (random(`h${frame}`) - 0.5) * 10 : 0;
  return (
    <div
      style={{
        position: "absolute",
        top: 210,
        left: 0,
        right: 0,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        opacity: show,
        scale: String(0.85 + 0.15 * show),
        translate: `${jitter}px 0px`,
      }}
    >
      <div
        style={{
          fontFamily: "Mont",
          fontWeight: 700,
          fontSize: 30,
          letterSpacing: 6,
          color: "#fff",
          background: "rgba(0,0,0,0.45)",
          padding: "8px 22px",
          borderRadius: 40,
          border: `2px solid ${color}`,
        }}
      >
        {label}
      </div>
      <div
        style={{
          fontFamily: "Bebas",
          fontSize: 190,
          lineHeight: 1,
          marginTop: 6,
          color,
          textShadow: `0 0 30px ${color}, 0 6px 0 rgba(0,0,0,0.6)`,
          WebkitTextStroke: "3px rgba(0,0,0,0.5)",
        }}
      >
        {String(Math.round(value)).padStart(2, "0")}
        <span style={{ fontSize: 90, marginLeft: 8 }}>H</span>
      </div>
    </div>
  );
};

/** Floating info chip with a pop-in */
export const Chip: React.FC<{ text: string; sub?: string; from: number; to: number; x: number; y: number; color: string; icon?: string }> = ({
  text,
  sub,
  from,
  to,
  x,
  y,
  color,
  icon,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  if (t < from || t > to) return null;
  const k = seg(t, from, from + 0.3, easeOut) * (1 - seg(t, to - 0.2, to));
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        translate: "-50% -50%",
        scale: String(0.6 + 0.4 * k),
        opacity: k,
        display: "flex",
        alignItems: "center",
        gap: 16,
        background: "rgba(6,10,24,0.72)",
        border: `3px solid ${color}`,
        boxShadow: `0 0 28px ${color}88`,
        borderRadius: 22,
        padding: "14px 26px",
      }}
    >
      {icon && <div style={{ fontFamily: "Bebas", fontSize: 64, color, lineHeight: 1 }}>{icon}</div>}
      <div>
        <div style={{ fontFamily: "Mont", fontWeight: 900, fontSize: 40, color: "#fff", lineHeight: 1.05 }}>{text}</div>
        {sub && <div style={{ fontFamily: "Mont", fontWeight: 700, fontSize: 28, color, marginTop: 4 }}>{sub}</div>}
      </div>
    </div>
  );
};

/** EEG / ECG trace drawn with SVG */
export const Trace: React.FC<{
  from: number;
  to: number;
  y: number;
  color: string;
  mode: "fast" | "slow" | "flat" | "ecg";
  label?: string;
}> = ({ from, to, y, color, mode, label }) => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const t = frame / fps;
  if (t < from || t > to) return null;
  const k = seg(t, from, from + 0.3) * (1 - seg(t, to - 0.2, to));
  const pts: string[] = [];
  const W = width - 160;
  for (let i = 0; i <= 220; i++) {
    const x = i / 220;
    const tt = t * 1.6 + x * 3;
    let v = 0;
    if (mode === "fast") v = Math.sin(tt * 40) * 0.5 + Math.sin(tt * 67 + 1) * 0.35 + (random(`e${i}${frame}`) - 0.5) * 0.5;
    else if (mode === "slow") v = Math.sin(tt * 4.2) * 0.9 + Math.sin(tt * 9) * 0.1;
    else if (mode === "flat") v = (random(`f${i}${frame}`) - 0.5) * 0.12;
    else {
      const ph = (tt * 1.9 + 0.2 * Math.sin(tt * 1.3)) % 1;
      v = ph < 0.04 ? -ph * 25 : ph < 0.08 ? (ph - 0.04) * 50 - 1 : ph < 0.12 ? 1 - (ph - 0.08) * 25 : Math.sin((ph - 0.2) * 12) * 0.12 * (ph > 0.2 && ph < 0.46 ? 1 : 0);
      v = -v;
    }
    // reveal from left
    if (x > seg(t, from, from + 0.6) * 1.0 + 0.001) break;
    pts.push(`${80 + x * W},${y + v * 70}`);
  }
  return (
    <div style={{ position: "absolute", inset: 0, opacity: k }}>
      <svg width="100%" height="100%" style={{ position: "absolute" }}>
        <polyline points={pts.join(" ")} fill="none" stroke={color} strokeWidth={14} strokeOpacity={0.25} strokeLinejoin="round" />
        <polyline points={pts.join(" ")} fill="none" stroke={color} strokeWidth={5} strokeLinejoin="round" />
      </svg>
      {label && (
        <div
          style={{
            position: "absolute",
            left: 80,
            top: y - 140,
            fontFamily: "Mont",
            fontWeight: 900,
            fontSize: 34,
            color,
            letterSpacing: 3,
            textShadow: "0 3px 8px rgba(0,0,0,0.8)",
          }}
        >
          {label}
        </div>
      )}
    </div>
  );
};

/** big impact title */
export const Title: React.FC<{ lines: { text: string; color: string }[]; from: number; to: number; y: number; size?: number }> = ({
  lines,
  from,
  to,
  y,
  size = 150,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  if (t < from || t > to) return null;
  return (
    <div style={{ position: "absolute", top: y, left: 40, right: 40, textAlign: "center" }}>
      {lines.map((l, i) => {
        const k = seg(t, from + i * 0.25, from + i * 0.25 + 0.35, easeOut) * (1 - seg(t, to - 0.25, to));
        return (
          <div
            key={i}
            style={{
              fontFamily: "Bebas",
              fontSize: size,
              lineHeight: 0.95,
              color: l.color,
              opacity: k,
              scale: String(1.4 - 0.4 * k),
              textShadow: `0 0 40px ${l.color}99, 0 8px 0 rgba(0,0,0,0.65)`,
              WebkitTextStroke: "4px rgba(0,0,0,0.55)",
              filter: `blur(${(1 - k) * 8}px)`,
            }}
          >
            {l.text}
          </div>
        );
      })}
    </div>
  );
};

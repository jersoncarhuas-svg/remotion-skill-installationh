import React from "react";
import { AbsoluteFill } from "remotion";
import { Glow } from "../three/Props";
import { Sparks } from "../c001/world/Props";
import { Field, Hero } from "./Shots";
import { Athlete, BALL_R, Ball, CR_LOOK } from "./world/Football";

/** cover for episode 005 (1080×1920) */
export const Cover005: React.FC = () => {
  const t = 2.3;
  return (
    <AbsoluteFill style={{ backgroundColor: "#03050d" }}>
      <Field cam={{ p: [0.1, 0.8, 4.3], t: [0, 0.95, 0], fov: 46 }} t={t} cheer={1} flashes={0.6} grass={[0, 0, 1.5]}>
        <Hero
          p={[0.55, 0, 0.2]}
          ry={-0.25}
          t={t}
          aura={1}
          pose={{ legL: [0, 0, -0.3], legR: [0, 0, 0.3], kneeL: 0.2, kneeR: 0.2, armL: [0.2, 0, -0.65], armR: [0.2, 0, 0.65], elbowL: -0.05, elbowR: -0.05, spine: -0.2, head: [-0.15, 0, 0], jaw: 0.8, browL: 0.9, browR: 0.9 }}
        />
        <Athlete look={CR_LOOK} position={[-0.6, 0, -0.2]} ry={0.45} pose={{ armR: [-1.5, 0.35, -0.1], elbowR: -0.1, armL: [0, 0, -0.2], smile: 1, jaw: 0.25, brow: 0.5, head: [0, -0.3, 0] }} />
        <Ball p={[-0.05, BALL_R, 1.1]} spin={[0.4, 0.8, 0]} glow={0.25} />
        <Glow position={[-0.05, 0.2, 1.1]} color="#ffd27a" size={1.1} opacity={0.5} />
        <Sparks t={t} n={260} box={[5, 4, 3]} center={[0, 1.8, -0.5]} color="#ffd27a" size={0.03} o={0.9} seed="cov" />
      </Field>
      <div style={{ position: "absolute", top: 120, left: 20, right: 20, textAlign: "center" }}>
        <div style={{ fontFamily: "Bebas", fontSize: 250, lineHeight: 0.85, color: "#fff", textShadow: "0 0 40px rgba(0,0,0,0.9), 0 10px 0 rgba(0,0,0,0.6)", WebkitTextStroke: "4px rgba(0,0,0,0.5)" }}>CR7</div>
        <div style={{ fontFamily: "Bebas", fontSize: 150, lineHeight: 0.95, color: "#FFC23A", textShadow: "0 0 50px #ffc23a, 0 8px 0 rgba(0,0,0,0.6)", WebkitTextStroke: "3px rgba(0,0,0,0.5)" }}>POR 24 HORAS</div>
      </div>
      <div style={{ position: "absolute", top: 1520, left: "50%", translate: "-50% 0", rotate: "-3deg", fontFamily: "Bebas", fontSize: 120, lineHeight: 1, color: "#FFC23A", background: "rgba(5,6,12,0.8)", border: "6px solid #FFC23A", borderRadius: 28, padding: "10px 40px 0", boxShadow: "0 0 50px #ffc23a99", whiteSpace: "nowrap", letterSpacing: 4 }}>
        24:00:00
      </div>
      <div style={{ position: "absolute", top: 1700, left: 40, right: 40, textAlign: "center", fontFamily: "Mont", fontWeight: 900, fontSize: 46, color: "#fff", WebkitTextStroke: "10px #000", paintOrder: "stroke fill" }}>
        ¿Y SI TUVIERAS SUS HABILIDADES?
      </div>
    </AbsoluteFill>
  );
};

import React from "react";
import { AbsoluteFill } from "remotion";
import { Glow } from "../three/Props";
import { Sparks } from "../c001/world/Props";
import { Field } from "../ep006/base";
import { BALL_R, Ball } from "../ep005/world/Football";
import { Hero8 } from "./hero";
import { Star } from "./world/Stars";

/** cover for episode 008 (1080×1920) */
export const Cover008: React.FC = () => {
  const t = 2.3;
  return (
    <AbsoluteFill style={{ backgroundColor: "#03050d" }}>
      <Field cam={{ p: [0, 1.0, 5.2], t: [0, 1.05, 0], fov: 46 }} t={t} cheer={1} flashes={0.7} grass={[0, 0, 1.5]}>
        <Hero8 p={[0, 0, 0.4]} t={t} aura={1} glow={0.5}
          pose={{ legL: [0, 0, -0.3], legR: [0, 0, 0.3], kneeL: 0.2, kneeR: 0.2, armL: [-2.6, 0, -0.6], armR: [-2.6, 0, 0.6], elbowL: -0.1, elbowR: -0.1, spine: -0.2, head: [-0.15, 0, 0], jaw: 0.8, browL: 0.9, browR: 0.9 }} />
        <Star who="ney" position={[-1.05, 0, -0.4]} ry={0.35} pose={{ armR: [-1.2, 0.3, 0.3], elbowR: -0.3, smile: 1, jaw: 0.25, brow: 0.5, head: [0, 0.25, 0] }} />
        <Star who="ron" position={[1.05, 0, -0.4]} ry={-0.35} pose={{ armL: [-1.2, -0.3, -0.3], elbowL: -0.3, smile: 1, jaw: 0.45, brow: 0.5, head: [0, -0.25, 0] }} />
        <Ball p={[0, BALL_R, 1.4]} spin={[0.4, 0.8, 0]} glow={0.3} />
        <Glow position={[-0.15, 0.2, 1.4]} color="#22d36a" size={1.0} opacity={0.5} />
        <Glow position={[0.15, 0.2, 1.4]} color="#ffc61a" size={1.0} opacity={0.5} />
        <Glow position={[-1.1, 1.2, -0.8]} color="#22d36a" size={4} opacity={0.4} />
        <Glow position={[1.1, 1.2, -0.8]} color="#ffc61a" size={4} opacity={0.4} />
        <Sparks t={t} n={200} box={[2.5, 4, 3]} center={[-1.3, 1.8, -0.5]} color="#8dffb5" size={0.03} o={0.9} seed="c8a" />
        <Sparks t={t} n={200} box={[2.5, 4, 3]} center={[1.3, 1.8, -0.5]} color="#ffe27a" size={0.03} o={0.9} seed="c8b" />
      </Field>
      <div style={{ position: "absolute", top: 90, left: 20, right: 20, textAlign: "center" }}>
        <div style={{ fontFamily: "Bebas", fontSize: 200, lineHeight: 0.85, color: "#fff", textShadow: "0 0 40px rgba(0,0,0,0.9), 0 10px 0 rgba(0,0,0,0.6)", WebkitTextStroke: "4px rgba(0,0,0,0.5)" }}>
          <span style={{ color: "#3EE07A", textShadow: "0 0 50px #22d36a, 0 10px 0 rgba(0,0,0,0.6)" }}>NEYMAR</span> +<br />
          <span style={{ color: "#FFC23A", textShadow: "0 0 50px #ffc23a, 0 10px 0 rgba(0,0,0,0.6)" }}>RONALDINHO</span>
        </div>
      </div>
      <div style={{ position: "absolute", top: 1560, left: "50%", translate: "-50% 0", rotate: "-3deg", fontFamily: "Bebas", fontSize: 112, lineHeight: 1, color: "#fff", background: "rgba(5,6,12,0.82)", border: "6px solid #3EE07A", borderRadius: 28, padding: "10px 36px 0", boxShadow: "0 0 50px #3ee07a99", whiteSpace: "nowrap", letterSpacing: 3 }}>
        ¿EL <span style={{ color: "#FFC23A" }}>ESPECTÁCULO</span> TOTAL?
      </div>
    </AbsoluteFill>
  );
};

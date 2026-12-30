import React from "react";
import { AbsoluteFill } from "remotion";
import { Glow } from "../three/Props";
import { Sparks } from "../c001/world/Props";
import { Field } from "../ep006/base";
import { Athlete, BALL_R, Ball, CR_LOOK } from "../ep005/world/Football";
import { MESSI } from "../ep006/Shots";
import { Hero7 } from "./hero";

/** cover for episode 007 (1080×1920) */
export const Cover007: React.FC = () => {
  const t = 2.3;
  return (
    <AbsoluteFill style={{ backgroundColor: "#03050d" }}>
      <Field cam={{ p: [0, 1.0, 5.2], t: [0, 1.05, 0], fov: 46 }} t={t} cheer={1} flashes={0.7} grass={[0, 0, 1.5]}>
        <Hero7 p={[0, 0, 0.4]} t={t} aura={1} glow={0.5}
          pose={{ legL: [0, 0, -0.3], legR: [0, 0, 0.3], kneeL: 0.2, kneeR: 0.2, armL: [-2.6, 0, -0.6], armR: [-2.6, 0, 0.6], elbowL: -0.1, elbowR: -0.1, spine: -0.2, head: [-0.15, 0, 0], jaw: 0.8, browL: 0.9, browR: 0.9 }} />
        <Athlete look={MESSI} scale={0.94} position={[-1.05, 0, -0.4]} ry={0.35} pose={{ armR: [-1.2, 0.3, 0.3], elbowR: -0.3, smile: 1, jaw: 0.25, brow: 0.5, head: [0, 0.25, 0] }} />
        <Athlete look={CR_LOOK} position={[1.05, 0, -0.4]} ry={-0.35} pose={{ armL: [-1.2, -0.3, -0.3], elbowL: -0.3, smile: 1, jaw: 0.3, brow: 0.5, head: [0, -0.25, 0] }} />
        <Ball p={[0, BALL_R, 1.4]} spin={[0.4, 0.8, 0]} glow={0.3} />
        <Glow position={[-0.15, 0.2, 1.4]} color="#59c3ff" size={1.0} opacity={0.5} />
        <Glow position={[0.15, 0.2, 1.4]} color="#ffb627" size={1.0} opacity={0.5} />
        <Glow position={[-1.1, 1.2, -0.8]} color="#59c3ff" size={4} opacity={0.4} />
        <Glow position={[1.1, 1.2, -0.8]} color="#ffb627" size={4} opacity={0.4} />
        <Sparks t={t} n={200} box={[2.5, 4, 3]} center={[-1.3, 1.8, -0.5]} color="#bfe8ff" size={0.03} o={0.9} seed="c7a" />
        <Sparks t={t} n={200} box={[2.5, 4, 3]} center={[1.3, 1.8, -0.5]} color="#ffd27a" size={0.03} o={0.9} seed="c7b" />
      </Field>
      <div style={{ position: "absolute", top: 110, left: 20, right: 20, textAlign: "center" }}>
        <div style={{ fontFamily: "Bebas", fontSize: 230, lineHeight: 0.85, color: "#fff", textShadow: "0 0 40px rgba(0,0,0,0.9), 0 10px 0 rgba(0,0,0,0.6)", WebkitTextStroke: "4px rgba(0,0,0,0.5)" }}>
          <span style={{ color: "#7FD3FF", textShadow: "0 0 50px #59c3ff, 0 10px 0 rgba(0,0,0,0.6)" }}>MESSI</span> + <span style={{ color: "#FFC23A", textShadow: "0 0 50px #ffc23a, 0 10px 0 rgba(0,0,0,0.6)" }}>CR7</span>
        </div>
      </div>
      <div style={{ position: "absolute", top: 1560, left: "50%", translate: "-50% 0", rotate: "-3deg", fontFamily: "Bebas", fontSize: 118, lineHeight: 1, color: "#fff", background: "rgba(5,6,12,0.82)", border: "6px solid #FFC23A", borderRadius: 28, padding: "10px 36px 0", boxShadow: "0 0 50px #ffc23a99", whiteSpace: "nowrap", letterSpacing: 3 }}>
        ¿EL JUGADOR <span style={{ color: "#FFC23A" }}>PERFECTO</span>?
      </div>
    </AbsoluteFill>
  );
};

import React from "react";
import { AbsoluteFill } from "remotion";
import { Stage } from "../three/Stage";
import { Skeleton } from "../three/Skeleton";
import { Glow } from "../three/Props";
import { COLORS } from "../ui/Overlays";
import { Humpback } from "./world/Whale";
import { Bubbles, FishSchool, Underwater } from "./world/Sea";

/** Short cover for episode 003 (1080×1920) */
export const Cover003: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#0f5a7e" }}>
    <Stage cam={{ p: [4.6, 1.4, 8.2], t: [0, -2.2, 0], fov: 60 }} bg="#0f5a7e" fog={[5, 60]}>
      <Underwater t={2} center={[0, 0, 0]} />
      <FishSchool t={2} center={[0, -1.2, 0]} r={4.5} n={110} scatter={0.5} />
      <Humpback t={2} position={[-0.2, -8.3, 0]} rotation={[0, 0.2, Math.PI / 2]} open={1} />
      <Bubbles t={2} center={[0, -4, 0]} box={[8, 9, 8]} n={60} size={0.09} />
      <Glow position={[0.2, -0.9, 0.6]} color="#bfeaff" size={4} opacity={0.35} />
      <Skeleton
        position={[0.2, -1.75, 0.6]}
        rotation={[0.15, 0.6, 0.1]}
        scale={0.42}
        pose={{ lid: -0.15, pupil: 0.55, look: [0.1, -0.6], browL: 1, browR: 1, jaw: 0.7, armL: [-2.6, 0, -0.7], armR: [-2.6, 0, 0.7], elbowL: -0.3, elbowR: -0.3 }}
      />
    </Stage>
    <div style={{ position: "absolute", top: 82, left: 0, right: 0, textAlign: "center", fontFamily: "Bebas", fontSize: 46, letterSpacing: 10, color: COLORS.cyan, textShadow: "0 0 18px #3fe0ff" }}>HIPÓTESIS 404</div>
    <div style={{ position: "absolute", top: 150, left: 30, right: 30, textAlign: "center" }}>
      <div style={{ fontFamily: "Bebas", fontSize: 168, lineHeight: 0.9, color: "#fff", WebkitTextStroke: "6px rgba(0,0,0,0.6)", textShadow: "0 0 40px rgba(0,0,0,0.7), 0 10px 0 rgba(0,0,0,0.6)" }}>
        ¿Y SI TE TRAGA
        <br />
        <span style={{ color: COLORS.red }}>UNA BALLENA?</span>
      </div>
    </div>
    <div style={{ position: "absolute", top: 1330, left: "50%", translate: "-50% 0", rotate: "-4deg", fontFamily: "Bebas", fontSize: 120, lineHeight: 1, color: COLORS.yellow, background: "rgba(6,8,26,0.85)", border: `6px solid ${COLORS.yellow}`, borderRadius: 30, padding: "12px 38px 2px", boxShadow: `0 0 50px ${COLORS.yellow}88`, textShadow: `0 0 26px ${COLORS.yellow}`, whiteSpace: "nowrap" }}>
      ¿SOBREVIVIRÍAS?
    </div>
    <div style={{ position: "absolute", top: 1520, left: 40, right: 40, textAlign: "center", fontFamily: "Mont", fontWeight: 900, fontSize: 60, color: "#fff", WebkitTextStroke: "12px #000", paintOrder: "stroke fill" }}>
      SOLO UNA BALLENA
      <br />
      <span style={{ color: COLORS.red }}>PODRÍA TRAGARTE</span>
    </div>
  </AbsoluteFill>
);

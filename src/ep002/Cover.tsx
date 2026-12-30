import React from "react";
import { AbsoluteFill } from "remotion";
import { Stage } from "../three/Stage";
import { Skeleton } from "../three/Skeleton";
import { Glow } from "../three/Props";
import { COLORS } from "../ui/Overlays";
import { Earth, Starfield, faceLon } from "./world/Earth";
import { Streaks } from "./world/Fx";

/** Short cover / thumbnail for episode 002 (1080×1920) */
export const Cover002: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#02030a" }}>
    <Stage cam={{ p: [0, 2.2, 30], t: [0, 0.6, 0], fov: 42 }} bg="#02030a">
      <Starfield />
      <ambientLight intensity={0.15} />
      <directionalLight position={[-30, 20, 25]} intensity={3.2} color="#fff4e0" />
      <pointLight position={[0, 9, 8]} intensity={60} distance={25} color="#ff6a4e" />
      <Earth position={[0, -9.5, 0]} radius={10} spin={faceLon(-75)} tilt={0.3} atmo="#ff8a5c" atmoK={1.6} equator={1} equatorColor="#FF3B4E" lights={0.5} />
      <Glow position={[0.5, 3.2, 2]} color="#ffb36b" size={8} opacity={0.5} />
      <Streaks t={1} speed={60} n={90} box={[16, 6, 6]} center={[-6, 3.2, 1]} len={3} opacity={0.7} />
      <Skeleton
        position={[-2.6, 2.2, 4]}
        rotation={[0.15, 0.35, -1.2]}
        scale={1.05}
        pose={{ lid: -0.15, pupil: 0.55, look: [0.2, 0.3], browL: 1, browR: 1, jaw: 0.85, armL: [-2.9, 0, -0.6], armR: [-2.9, 0, 0.6], elbowL: -0.25, elbowR: -0.25 }}
      />
    </Stage>
    <div style={{ position: "absolute", top: 150, left: 40, right: 40, textAlign: "center" }}>
      <div style={{ fontFamily: "Bebas", fontSize: 176, lineHeight: 0.9, color: "#fff", WebkitTextStroke: "6px rgba(0,0,0,0.6)", textShadow: "0 0 40px rgba(255,90,60,0.7), 0 10px 0 rgba(0,0,0,0.6)" }}>
        ¿Y SI LA TIERRA
        <br />
        <span style={{ color: COLORS.red }}>SE DETIENE?</span>
      </div>
    </div>
    <div style={{ position: "absolute", top: 1290, left: "50%", translate: "-50% 0", rotate: "-4deg", fontFamily: "Bebas", fontSize: 128, lineHeight: 1, color: COLORS.yellow, background: "rgba(6,8,26,0.85)", border: `6px solid ${COLORS.yellow}`, borderRadius: 30, padding: "12px 38px 2px", boxShadow: `0 0 50px ${COLORS.yellow}88`, textShadow: `0 0 26px ${COLORS.yellow}`, whiteSpace: "nowrap" }}>
      SOLO <span style={{ color: "#fff" }}>5 SEGUNDOS</span>
    </div>
    <div style={{ position: "absolute", top: 1490, left: 40, right: 40, textAlign: "center", fontFamily: "Mont", fontWeight: 900, fontSize: 64, color: "#fff", WebkitTextStroke: "12px #000", paintOrder: "stroke fill" }}>
      SALDRÍAS DISPARADO
      <br />A <span style={{ color: COLORS.red }}>1.670 KM/H</span>
    </div>
    <div style={{ position: "absolute", top: 82, left: 0, right: 0, textAlign: "center", fontFamily: "Bebas", fontSize: 46, letterSpacing: 10, color: COLORS.cyan, textShadow: "0 0 18px #3fe0ff" }}>HIPÓTESIS 404</div>
  </AbsoluteFill>
);

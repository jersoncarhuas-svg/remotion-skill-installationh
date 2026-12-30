import React from "react";
import { AbsoluteFill } from "remotion";
import { Skeleton } from "../three/Skeleton";
import { Glow } from "../three/Props";
import { COLORS } from "../ui/Overlays";
import { BlackHole, Inflow, Space } from "./world/Space";
import { Cam, V3 } from "../lib/util";

/** Short cover for episode 004 (1080×1920) */
export const Cover004: React.FC = () => {
  const cam: Cam = { p: [0.4, 0.5, 5.4], t: [0, -0.9, -10], fov: 58 };
  const bh: V3 = [0, -9, -40];
  const s = 1.7;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <Space cam={cam} bh={bh} R={11}>
        <BlackHole t={3} cam={cam} position={bh} R={11} tilt={[0.16, 0, 0.12]} bright={1.25} />
        <group position={bh}>
          <Inflow t={3} R={11} n={500} />
        </group>
        <group position={[0, -0.6, 0]} rotation={[0.55, 0.25, 0.12]}>
          <group scale={[0.8, s, 0.8]}>
            <Skeleton
              position={[0, -0.88, 0]}
              scale={0.34}
              pose={{ lid: -0.15, pupil: 0.5, look: [0, 0.4], browL: 1, browR: 1, jaw: 0.85, head: [-0.55, 0, 0], armL: [-1.5, 0, -0.6], armR: [-1.5, 0, 0.6], elbowL: -0.2, elbowR: -0.2 }}
            />
          </group>
        </group>
        <Glow position={[0, -1.2, -1]} color="#ffb070" size={5} opacity={0.3} />
        <pointLight position={[1.5, 1, 3]} intensity={9} distance={10} color="#dfe8ff" />
        <pointLight position={[0, -3, -1]} intensity={7} distance={10} color="#ff8a3a" />
      </Space>
      <div style={{ position: "absolute", top: 82, left: 0, right: 0, textAlign: "center", fontFamily: "Bebas", fontSize: 46, letterSpacing: 10, color: COLORS.cyan, textShadow: "0 0 18px #3fe0ff" }}>HIPÓTESIS 404</div>
      <div style={{ position: "absolute", top: 150, left: 30, right: 30, textAlign: "center" }}>
        <div style={{ fontFamily: "Bebas", fontSize: 160, lineHeight: 0.9, color: "#fff", WebkitTextStroke: "6px rgba(0,0,0,0.6)", textShadow: "0 0 40px rgba(0,0,0,0.8), 0 10px 0 rgba(0,0,0,0.6)" }}>
          ¿Y SI CAES EN UN
          <br />
          <span style={{ color: "#FF8A2A" }}>AGUJERO NEGRO?</span>
        </div>
      </div>
      <div style={{ position: "absolute", top: 1360, left: "50%", translate: "-50% 0", rotate: "-4deg", fontFamily: "Bebas", fontSize: 118, lineHeight: 1, color: COLORS.yellow, background: "rgba(6,8,26,0.85)", border: `6px solid ${COLORS.yellow}`, borderRadius: 30, padding: "12px 38px 2px", boxShadow: `0 0 50px ${COLORS.yellow}88`, textShadow: `0 0 26px ${COLORS.yellow}`, whiteSpace: "nowrap" }}>
        ESPAGUETIFICACIÓN
      </div>
      <div style={{ position: "absolute", top: 1550, left: 40, right: 40, textAlign: "center", fontFamily: "Mont", fontWeight: 900, fontSize: 60, color: "#fff", WebkitTextStroke: "12px #000", paintOrder: "stroke fill" }}>
        EL TIEMPO SE DETIENE…
        <br />
        <span style={{ color: COLORS.red }}>¿Y TÚ SOBREVIVES?</span>
      </div>
    </AbsoluteFill>
  );
};

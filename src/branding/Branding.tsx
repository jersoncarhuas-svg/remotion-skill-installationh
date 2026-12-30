import React from "react";
import { AbsoluteFill } from "remotion";
import { Skeleton, Pose } from "../three/Skeleton";
import { Stage } from "../three/Stage";
import { Dust, Glow } from "../three/Props";
import { COLORS } from "../ui/Overlays";

const T = 1.3; // fixed "time" for deterministic particles/brain

const curious: Pose = {
  lid: 0.08,
  lower: 0.05,
  look: [0.35, 0.3],
  pupil: 1.05,
  browL: 1,
  browR: -0.35,
  jaw: 0.18,
  head: [-0.06, -0.1, 0.08],
  xray: 0.1,
  skull: 0.85,
  brain: 1,
  brainT: T,
  brainActivity: 1,
  irisColor: "#2fd4ff",
};

const Lights: React.FC = () => (
  <>
    <ambientLight intensity={0.45} color="#8d9cff" />
    <spotLight position={[3, 9, 10]} angle={0.5} penumbra={0.8} intensity={170} distance={40} decay={1.5} color="#fff6ee" />
    <pointLight position={[-5, 6, 1]} intensity={40} distance={16} color="#ff3fd0" />
    <pointLight position={[5, 4, -1]} intensity={40} distance={16} color="#2fd4ff" />
    <directionalLight position={[0, 4, -8]} intensity={2.5} color="#7a5cff" />
  </>
);

const Atom: React.FC<{ position: [number, number, number]; scale?: number }> = ({ position, scale = 1 }) => (
  <group position={position} scale={scale}>
    <mesh>
      <sphereGeometry args={[0.18, 24, 16]} />
      <meshBasicMaterial color="#ffe14d" />
    </mesh>
    <Glow color="#ffe14d" size={1.2} opacity={0.7} />
    {[0, 1, 2].map((i) => (
      <mesh key={i} rotation={[Math.PI / 2 + i * 1.05, i * 0.6, 0]}>
        <torusGeometry args={[0.7, 0.018, 8, 64]} />
        <meshBasicMaterial color="#3fe0ff" transparent opacity={0.85} />
      </mesh>
    ))}
  </group>
);

const Rings: React.FC<{ position: [number, number, number]; color: string; r: number }> = ({ position, color, r }) => (
  <group position={position}>
    {[0, 1, 2].map((i) => (
      <mesh key={i} rotation={[0, 0, i]}>
        <torusGeometry args={[r + i * 0.35, 0.02, 8, 120]} />
        <meshBasicMaterial color={color} transparent opacity={0.5 - i * 0.13} />
      </mesh>
    ))}
  </group>
);

const Bg: React.FC = () => (
  <AbsoluteFill
    style={{
      background:
        "radial-gradient(circle at 30% 40%, rgba(122,92,255,0.35), transparent 55%), radial-gradient(circle at 75% 60%, rgba(47,212,255,0.25), transparent 50%), linear-gradient(160deg, #070a1f 0%, #10082a 55%, #04111c 100%)",
    }}
  />
);

const Grid: React.FC<{ opacity?: number }> = ({ opacity = 0.18 }) => (
  <AbsoluteFill
    style={{
      backgroundImage:
        "linear-gradient(rgba(63,224,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(63,224,255,0.5) 1px, transparent 1px)",
      backgroundSize: "64px 64px",
      opacity,
      maskImage: "radial-gradient(ellipse at center, black 20%, transparent 75%)",
    }}
  />
);

/** 800×800 profile picture (YouTube crops it to a circle) */
export const Avatar: React.FC = () => (
  <AbsoluteFill>
    <Bg />
    <Grid opacity={0.12} />
    <AbsoluteFill>
      <Stage cam={{ p: [0.3, 4.75, 6.6], t: [0, 4.55, 0], fov: 30 }} bg="transparent">
        <Lights />
        <Rings position={[0, 4.8, -1.5]} color="#3fe0ff" r={2.05} />
        <Glow position={[0, 4.9, -1.2]} color="#7a5cff" size={7} opacity={0.55} />
        <Skeleton pose={curious} />
        <Dust t={T} n={90} box={[8, 6, 4]} center={[0, 4.8, -1]} color="#bfe9ff" size={0.05} />
      </Stage>
    </AbsoluteFill>
    {/* 404 badge – inside the circle crop */}
    <div
      style={{
        position: "absolute",
        bottom: 64,
        left: "50%",
        translate: "-50% 0",
        fontFamily: "Bebas",
        fontSize: 78,
        letterSpacing: 6,
        lineHeight: 1,
        color: COLORS.yellow,
        background: "rgba(6,8,26,0.82)",
        border: `4px solid ${COLORS.cyan}`,
        borderRadius: 26,
        padding: "8px 26px 2px",
        boxShadow: `0 0 34px ${COLORS.cyan}aa`,
        textShadow: `0 0 18px ${COLORS.yellow}`,
      }}
    >
      H<span style={{ color: COLORS.cyan }}>404</span>
    </div>
  </AbsoluteFill>
);

/**
 * 2560×1440 channel banner.
 * YouTube safe area for all devices: 1546×423 centred (x 507–2053, y 508–931).
 * Character + title + tagline live inside it; the rest is extendable scenery.
 */
export const Banner: React.FC<{ hide?: "text" | "char" }> = ({ hide }) => (
  <AbsoluteFill>
    <Bg />
    <Grid />
    <AbsoluteFill>
      <Stage cam={{ p: [0, 4.75, 16], t: [0, 4.75, 0], fov: 30 }} bg="transparent">
        <Lights />
        <Glow position={[-3.0, 4.8, -1]} color="#7a5cff" size={8} opacity={0.6} />
        <Rings position={[-3.0, 4.75, -1.5]} color="#3fe0ff" r={1.45} />
        {hide !== "char" && <Skeleton
          position={[-3.0, 0.05, 0]}
          rotation={[0, 0.35, 0]}
          pose={{
            ...curious,
            look: [0.55, 0.25],
            head: [-0.05, 0.05, 0.12],
            armR: [-2.45, 0, -0.55],
            elbowR: -2.2,
            handR: [0.3, 0, 0],
          }}
        />}
        <Atom position={[-8.4, 6.6, -2]} scale={1.1} />
        <Atom position={[8.6, 2.6, -3]} scale={0.9} />
        <Rings position={[9.5, 7.2, -4]} color="#ff3fd0" r={0.9} />
        <Dust t={T} n={300} box={[30, 14, 8]} center={[0, 4.5, -2]} color="#bfe9ff" size={0.06} />
      </Stage>
    </AbsoluteFill>
    {/* floating question marks / 404 outside the safe area (decor only) */}
    {[
      { x: 180, y: 300, s: 220, c: COLORS.cyan, t: "?" },
      { x: 2280, y: 1060, s: 260, c: COLORS.purple, t: "?" },
      { x: 2290, y: 210, s: 120, c: COLORS.yellow, t: "404" },
      { x: 260, y: 1120, s: 110, c: "#ff3fd0", t: "ERROR" },
    ].map((q, i) => (
      <div
        key={i}
        style={{
          position: "absolute",
          left: q.x,
          top: q.y,
          translate: "-50% -50%",
          fontFamily: "Bebas",
          fontSize: q.s,
          color: q.c,
          opacity: 0.35,
          rotate: `${i % 2 ? 12 : -10}deg`,
          textShadow: `0 0 40px ${q.c}`,
        }}
      >
        {q.t}
      </div>
    ))}
    {/* title block inside the safe area */}
    <div style={{ position: "absolute", left: 995, top: 530, width: 1040, opacity: hide === "text" ? 0 : 1 }}>
      <div
        style={{
          fontFamily: "Mont",
          fontWeight: 700,
          fontSize: 30,
          letterSpacing: 7,
          whiteSpace: "nowrap",
          color: COLORS.cyan,
          textShadow: `0 0 16px ${COLORS.cyan}`,
        }}
      >
        CIENCIA · CUERPO HUMANO · LO IMPOSIBLE
      </div>
      <div
        style={{
          fontFamily: "Bebas",
          fontSize: 230,
          lineHeight: 0.9,
          marginTop: 6,
          color: "#fff",
          textShadow: "0 0 50px rgba(122,92,255,0.8), 0 10px 0 rgba(0,0,0,0.5)",
          whiteSpace: "nowrap",
        }}
      >
        HIPÓTESIS <span style={{ color: COLORS.yellow, textShadow: `0 0 40px ${COLORS.yellow}` }}>404</span>
      </div>
      <div
        style={{
          marginTop: 14,
          display: "inline-block",
          fontFamily: "Mont",
          fontWeight: 900,
          fontSize: 46,
          color: "#fff",
          background: "rgba(6,8,26,0.7)",
          border: `3px solid ${COLORS.purple}`,
          borderRadius: 18,
          padding: "10px 26px",
          boxShadow: `0 0 30px ${COLORS.purple}88`,
        }}
      >
        ¿Qué pasaría si...? <span style={{ color: COLORS.yellow }}>Te lo explicamos.</span>
      </div>
    </div>
  </AbsoluteFill>
);

/** 1080×1920 Short cover: the mascot forcing its eyes open, brain glowing */
export const ShortCover: React.FC = () => (
  <AbsoluteFill>
    <Bg />
    <Grid opacity={0.14} />
    <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 48%, rgba(255,40,80,0.28), transparent 45%)" }} />
    <AbsoluteFill>
      <Stage cam={{ p: [0.25, 4.3, 7.6], t: [0, 4.35, 0], fov: 34 }} bg="transparent">
        <Lights />
        <pointLight position={[0, 6.5, 2]} intensity={30} distance={8} color="#b05cff" />
        <Glow position={[0, 4.95, -0.6]} color="#a85cff" size={4.5} opacity={0.75} />
        <Rings position={[0, 4.6, -1.6]} color="#ff3b4e" r={2.1} />
        <Skeleton
          pose={{
            sit: 0,
            lid: 0,
            lower: 0.05,
            pupil: 0.62,
            red: 1,
            bags: 1,
            look: [0, 0.05],
            browL: 1,
            browR: 1,
            jaw: 0.55,
            head: [-0.05, 0, 0],
            armL: [-2.16, 0, 0.22],
            armR: [-2.16, 0, -0.22],
            elbowL: -0.78,
            elbowR: -0.78,
            handL: [-0.4, 0, 0],
            handR: [-0.4, 0, 0],
            xray: 0.15,
            skull: 0.8,
            brain: 1,
            brainT: T,
            brainPressure: 0.9,
            brainActivity: 1,
          }}
        />
        <Dust t={T} n={160} box={[9, 12, 4]} center={[0, 4.5, -1]} color="#ffd1e6" size={0.05} />
      </Stage>
    </AbsoluteFill>
    {/* top hook */}
    <div style={{ position: "absolute", top: 150, left: 40, right: 40, textAlign: "center" }}>
      <div
        style={{
          fontFamily: "Bebas",
          fontSize: 178,
          lineHeight: 0.9,
          color: "#fff",
          WebkitTextStroke: "6px rgba(0,0,0,0.6)",
          textShadow: "0 0 40px rgba(255,59,78,0.7), 0 10px 0 rgba(0,0,0,0.6)",
        }}
      >
        ¿NUNCA MÁS
        <br />
        <span style={{ color: COLORS.red }}>DORMIR?</span>
      </div>
    </div>
    {/* 72H badge */}
    <div
      style={{
        position: "absolute",
        top: 1270,
        left: "50%",
        translate: "-50% 0",
        rotate: "-4deg",
        fontFamily: "Bebas",
        fontSize: 128,
        lineHeight: 1,
        color: COLORS.yellow,
        background: "rgba(6,8,26,0.85)",
        border: `6px solid ${COLORS.yellow}`,
        borderRadius: 30,
        padding: "12px 38px 2px",
        boxShadow: `0 0 50px ${COLORS.yellow}88`,
        textShadow: `0 0 26px ${COLORS.yellow}`,
        whiteSpace: "nowrap",
      }}
    >
      72 HORAS <span style={{ color: "#fff" }}>DESPIERTO</span>
    </div>
    <div
      style={{
        position: "absolute",
        top: 1490,
        left: 0,
        right: 0,
        textAlign: "center",
        fontFamily: "Mont",
        fontWeight: 900,
        fontSize: 60,
        color: "#fff",
        WebkitTextStroke: "10px #000",
        paintOrder: "stroke fill",
      }}
    >
      ESTO LE PASA A TU <span style={{ color: COLORS.cyan }}>CEREBRO</span>
    </div>
  </AbsoluteFill>
);

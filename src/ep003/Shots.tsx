import React from "react";
import * as THREE from "three";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { Cam, V3, camLerp, clamp01, easeIn, easeInOut, easeOut, lerp, noise1, seg, shake } from "../lib/util";
import { Stage } from "../three/Stage";
import { Pose, Skeleton } from "../three/Skeleton";
import { Dust, Glow } from "../three/Props";
import { Humpback, SpermWhale } from "./world/Whale";
import { Bubbles, FishSchool, Kayak, Match, Squid, Stomach, SubButton, Underwater } from "./world/Sea";
import { SUB, at } from "./time";

export type ShotProps = { from: number; dur: number };
const useT = (from: number) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const lt = frame / fps;
  return { lt, t: from + lt };
};
const sh = (c: Cam, t: number, amp: number, seed = 1): Cam => {
  const s = shake(t, amp, seed);
  return { ...c, p: [c.p[0] + s[0], c.p[1] + s[1], c.p[2] + s[2]] };
};
const hit = (t: number, a: number, amp: number, len = 0.7) => (t < a ? 0 : amp * Math.max(0, 1 - (t - a) / len) ** 2);
const blink = (t: number, seed = 0) => {
  const ph = (t + seed) % 2.9;
  return ph < 0.12 ? Math.sin((ph / 0.12) * Math.PI) : 0;
};

/* ---------------- mascot (≈1.85 m) ---------------- */
const MS = 0.34;
const tread = (t: number, k = 1): Pose => ({
  armL: [0.35 * Math.sin(t * 4 * k), 0, -1.05 - 0.3 * Math.sin(t * 4 * k)],
  armR: [0.35 * Math.sin(t * 4 * k + 1), 0, 1.05 + 0.3 * Math.sin(t * 4 * k + 1)],
  elbowL: -0.5 - 0.3 * Math.sin(t * 4 * k),
  elbowR: -0.5 - 0.3 * Math.sin(t * 4 * k + 1),
});
const calm = (t: number): Pose => ({ ...tread(t, 0.6), lid: 0.1 + blink(t) * 0.85, look: [0.2 * Math.sin(t * 0.8), 0.05], browL: 0.2, browR: 0.2, jaw: 0.08 });
const fear = (t: number, k = 1): Pose => ({
  ...tread(t, 1.8),
  lid: -0.12 * k,
  pupil: 1 - 0.45 * k,
  look: [0.2 * noise1(t * 6, 3), 0.15 * noise1(t * 5, 4)],
  browL: 1,
  browR: 1,
  jaw: 0.2 + 0.4 * k,
});
const Bones: React.FC<{ pose: Pose; position: V3; rotation?: V3; scale?: number }> = ({ pose, position, rotation, scale = MS }) => (
  <Skeleton pose={pose} position={position} rotation={rotation} scale={scale} />
);
const bob = (t: number, a = 0.06): V3 => [0, Math.sin(t * 1.6) * a, 0];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

/* ---------------- stages ---------------- */
const SHALLOW = "#0f5a7e";
const DEEP = "#04182b";
const Sea: React.FC<{ cam: Cam; t: number; depth?: number; fog?: [number, number]; children: React.ReactNode; rays?: number; filter?: string; surface?: boolean }> = ({
  cam, t, depth = 0, fog = [6, 70], children, rays = 1, filter, surface = true,
}) => {
  const bg = new THREE.Color(SHALLOW).lerp(new THREE.Color(DEEP), clamp01(depth)).getStyle();
  return (
    <Stage cam={cam} bg={bg} fog={fog} filter={filter}>
      <Underwater t={t} depth={depth} rays={rays} surface={surface} center={[cam.t[0], 0, cam.t[2]]} />
      {children}
    </Stage>
  );
};

/** inside the humpback's mouth: dark fleshy walls, tongue, baleen curtain with light leaking in */
const Mouth: React.FC<{ t: number; light: number; tongue?: number; children?: React.ReactNode }> = ({ t, light, tongue = 0, children }) => (
  <>
    <ambientLight intensity={0.08 + 0.1 * light} color="#5a7fff" />
    <mesh scale={[9, 4.2, 5]}>
      <sphereGeometry args={[1, 64, 40]} />
      <meshStandardMaterial color="#3a1620" roughness={0.45} side={THREE.BackSide} emissive="#1a0508" emissiveIntensity={0.4} />
    </mesh>
    {/* tongue: a huge soft mound under the mascot */}
    <mesh position={[0, -4.6 + tongue * 2.6, 0]} scale={[7, 2.4 + tongue * 0.4, 3.8]}>
      <sphereGeometry args={[1, 48, 32]} />
      <meshStandardMaterial color="#b8616c" roughness={0.4} emissive="#3a0c12" emissiveIntensity={0.35} />
    </mesh>
    {/* baleen curtain (front) with light leaking between plates */}
    {Array.from({ length: 46 }).map((_, i) => {
      const x = -6 + i * 0.27;
      return (
        <mesh key={i} position={[x, 1.0 - Math.abs(x) * 0.08, -3.9 + Math.abs(x) * 0.05]} rotation={[0.1, 0, 0]}>
          <boxGeometry args={[0.13, 4.2 - Math.abs(x) * 0.25, 0.05]} />
          <meshStandardMaterial color="#1e1915" roughness={0.9} />
        </mesh>
      );
    })}
    <mesh position={[0, 1, -4.4]}>
      <planeGeometry args={[14, 5]} />
      <meshBasicMaterial color="#5ccfff" transparent opacity={0.55 * light} toneMapped={false} />
    </mesh>
    <Glow position={[0, 1, -4.2]} color="#7fe0ff" size={10} opacity={0.35 * light} />
    <pointLight position={[0, 1.5, -2.5]} intensity={18 * light} distance={10} color="#7fd0ff" />
    <pointLight position={[2, 2, 3]} intensity={5} distance={9} color="#ff6a7a" />
    <Dust t={t} n={140} box={[10, 6, 7]} center={[0, 0.5, 0]} color="#ffd0d8" size={0.035} speed={0.05} opacity={0.6} seed="mth" />
    {children}
  </>
);

/* ================= SHOTS ================= */

/** 1 · a giant open mouth rises from the deep right under you */
export const W01: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const k = seg(lt, 0, 1.7, easeIn);
  const wy = lerp(-14, -8.9, k);
  const cam = sh(camLerp({ p: [5.5, 0.8, 8.5], t: [0, -2.6, 0], fov: 58 }, { p: [4.5, 1.2, 7], t: [0, -2.2, 0], fov: 62 }, seg(lt, 0, 1.7, easeOut)), t, 0.02 + k * 0.05, 1);
  return (
    <Sea cam={cam} t={t} fog={[4, 60]}>
      <FishSchool t={t} center={[0, -1.5, 0]} r={4.5} n={110} scatter={k * 0.6} />
      <Humpback t={t} position={[-0.2, wy, 0]} rotation={[0, 0.2, Math.PI / 2]} open={1} />
      <Bones position={add([0, -0.9, 0], bob(t))} rotation={[0.35, 0.4, 0]} pose={lt < 0.5 ? calm(t) : { ...fear(t, seg(lt, 0.5, 0.8)), look: [0, -0.9] }} />
      <Bubbles t={t} center={[0, -6, 0]} box={[8, 10, 8]} n={50} />
    </Sea>
  );
};

/** 2 · side view: the lunge. The jaws close over you */
export const W02: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const close = at("boca") - from;
  const k = seg(lt, 0, close + 0.2, easeOut);
  const wy = lerp(-14, -4.2, k);
  const open = 1 - seg(lt, close - 0.05, close + 0.35, easeIn) * 0.92;
  const gone = lt > close + 0.15;
  const cam = sh(camLerp({ p: [10, 1, 24], t: [0, -2, 0], fov: 44 }, { p: [9, 2.5, 21], t: [0, 0, 0], fov: 46 }, k), t, 0.04 + hit(lt, close + 0.2, 0.35), 2);
  return (
    <Sea cam={cam} t={t} fog={[8, 80]}>
      <FishSchool t={t} center={[0, 0, 0]} r={4} n={120} scatter={seg(lt, 0.4, close, easeOut)} />
      <Humpback t={t} position={[-0.3, wy, 0]} rotation={[0, 0.25, Math.PI / 2 - 0.08]} open={open} />
      {!gone && <Bones position={[0.4, -0.6, 0.4]} rotation={[0, 0.3, 0.3 * Math.sin(t * 5)]} pose={{ ...fear(t), look: [0, -0.7] }} />}
      <Bubbles t={t} center={[0, 1, 0]} box={[7, 8, 7]} n={70} burst={seg(lt, close, close + 0.6)} size={0.1} />
    </Sea>
  );
};

/** 3 · darkness inside the mouth */
export const W03: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const dark = seg(t, at("oscuro") - 0.2, at("oscuro") + 0.5);
  const cam = camLerp({ p: [0.8, 1.2, 4.2], t: [0, 0.9, 0], fov: 46 }, { p: [0.4, 1.1, 3.2], t: [0, 1.0, 0], fov: 42 }, seg(lt, 0, 1.7, easeOut));
  return (
    <Stage cam={sh(cam, t, 0.02, 3)} bg="#050208" fog={[3, 14]}>
      <Mouth t={t} light={1 - dark * 0.85}>
        <Bones position={add([0, 0.05, 0], bob(t, 0.08))} rotation={[0, 0.2 * Math.sin(t * 1.5), 0.1 * Math.sin(t * 2)]} pose={{ ...fear(t, 0.8), look: [0.8 * Math.sin(t * 2.2), 0.3] }} />
        <spotLight position={[1.5, 3, 3]} angle={0.4} penumbra={1} intensity={30 * (1 - dark * 0.6)} distance={8} color="#9fc8ff" />
        <Bubbles t={t} center={[0, 1, 0]} box={[3, 4, 3]} n={30} size={0.05} />
      </Mouth>
    </Stage>
  );
};

/** 4 · holding the breath: bubbles escape from the mouth */
export const W04: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const cam = camLerp({ p: [0.25, 1.55, 2.6], t: [0, 1.35, 0], fov: 40 }, { p: [0.1, 1.55, 2.1], t: [0, 1.4, 0], fov: 40 }, seg(lt, 0, 2, easeInOut));
  const gasp = Math.max(0, Math.sin(lt * 5));
  return (
    <Stage cam={sh(cam, t, 0.008, 4)} bg="#050208" fog={[2, 12]}>
      <Mouth t={t} light={0.25}>
        <spotLight position={[0.8, 2.5, 2]} angle={0.5} penumbra={1} intensity={22} distance={6} color="#a9c8ff" />
        <Bones position={[0, 0, 0]} rotation={[0, 0, 0.04 * Math.sin(t * 3)]} pose={{ ...fear(t, 0.6), lid: 0.2, lower: 0.3, browL: 0.9, browR: 0.6, jaw: 0.05 + gasp * 0.12, look: [0, 0.6] }} />
        <Bubbles t={t} center={[0.05, 1.95, 0.25]} box={[0.25, 1.2, 0.2]} n={18} size={0.025} speed={1.2} seed="br" />
      </Mouth>
    </Stage>
  );
};

/** 5 · swims to the light: baleen bars block the way */
export const W05: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const z = lerp(0.5, -3.1, seg(lt, 0, 1.3, easeOut));
  const pushback = lt > 1.3 ? 0.12 * Math.sin((lt - 1.3) * 18) : 0;
  const cam = sh(camLerp({ p: [1.5, 1.8, 3.6], t: [0, 1.1, -2.5], fov: 48 }, { p: [1.2, 1.4, -0.4], t: [0, 1.2, -3.6], fov: 44 }, seg(lt, 0, 1.8, easeInOut)), t, 0.03, 5);
  return (
    <Stage cam={cam} bg="#050208" fog={[3, 16]}>
      <Mouth t={t} light={0.9}>
        <Bones position={[0, 0.2, z + pushback]} rotation={[-0.35, Math.PI, 0]} pose={{ ...fear(t), armL: [-2.6 + 0.4 * Math.sin(t * 12), 0, -0.4], armR: [-2.6 + 0.4 * Math.sin(t * 12 + 1.5), 0, 0.4] }} />
        <Bubbles t={t} center={[0, 1, z + 0.5]} box={[1.2, 3, 1.5]} n={30} size={0.04} speed={2.2} seed="sw" />
      </Mouth>
    </Stage>
  );
};

/** 6 · pull back: tiny inside a cave of water */
export const W06: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const cam = sh(camLerp({ p: [1.5, 1.5, 2.5], t: [0, 0.8, 0], fov: 46, roll: 0.05 }, { p: [5.5, 3, 4.2], t: [-0.5, 0.6, -0.5], fov: 62, roll: -0.08 }, seg(lt, 0, 1.3, easeOut)), t, 0.03, 6);
  return (
    <Stage cam={cam} bg="#050208" fog={[4, 22]}>
      <Mouth t={t} light={0.8}>
        <FishSchool t={t * 1.5} center={[0, 0.8, 0]} r={3.2} n={70} size={0.12} seed="mf" />
        <Bones position={add([0, -0.2, 0], bob(t, 0.12))} rotation={[0, 0.6 + t * 0.6, 0]} pose={fear(t)} />
        <Bubbles t={t} center={[0, 0.5, 0]} box={[8, 5, 6]} n={60} size={0.06} />
      </Mouth>
    </Stage>
  );
};

/** 7 · the gigantic tongue rises and lifts you */
export const W07: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const tg = seg(t, at("lengua") - 0.2, at("lengua") + 0.9, easeInOut);
  const y = -2.1 + tg * 2.4;
  const cam = sh(camLerp({ p: [4.5, -1.6, 4.5], t: [0, 0.2, 0], fov: 58 }, { p: [3.8, -0.8, 3.6], t: [0, 0.8, 0], fov: 60 }, seg(lt, 0, 2.5, easeInOut)), t, 0.03 + tg * 0.02, 7);
  return (
    <Stage cam={cam} bg="#050208" fog={[4, 20]}>
      <Mouth t={t} light={0.7} tongue={tg}>
        <Bones position={[0.2, y, 0]} rotation={[0.1, 0.5, 0.2 * Math.sin(t * 4)]} pose={{ ...fear(t), look: [0, -0.8], armL: [0, 0, -1.6], armR: [0, 0, 1.6] }} />
        <pointLight position={[0, -1, 3]} intensity={14} distance={8} color="#ff8a9a" />
      </Mouth>
    </Stage>
  );
};

/** 8 · x-ray: something could save you (the throat) */
export const W08: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const g = seg(t, at("salvarte") - 0.6, at("salvarte"));
  const cam = camLerp({ p: [2, 1, 24], t: [1.5, -0.3, 0], fov: 40 }, { p: [3.5, 0.2, 13], t: [2.6, -0.3, 0], fov: 38 }, seg(lt, 0, 3.1, easeInOut));
  return (
    <Sea cam={cam} t={t} depth={0.4} rays={0.5}>
      <Humpback t={t} position={[-1, 0, 0]} xray={1} throatGlow={g * (0.7 + 0.3 * Math.sin(t * 8))} swim={0.5} />
      <Bones position={[4.6, -0.75, 0]} scale={MS * 0.9} rotation={[0, 0.6, 0]} pose={fear(t, 0.7)} />
      <Glow position={[4.6, -0.3, 0]} color="#3FE0FF" size={1.5} opacity={0.6} />
    </Sea>
  );
};

/** 9 · the humpback: majestic side view */
export const W09: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const cam = camLerp({ p: [10, -2, 26], t: [2, 0, 0], fov: 46 }, { p: [-2, -3, 24], t: [-1, 0, 0], fov: 46 }, seg(lt, 0, 2.1, easeInOut));
  return (
    <Sea cam={cam} t={t} fog={[10, 110]}>
      <Humpback t={t} position={[lt * 2.2 - 2, 0, 0]} rotation={[0.15, 0, 0.05]} swim={1.2} />
      <Bones position={[11, 1.5, 3]} pose={{ ...fear(t, 0.5), look: [-0.8, 0] }} rotation={[0, -0.8, 0]} />
      <FishSchool t={t} center={[-10, 4, -6]} r={3} n={60} />
    </Sea>
  );
};

/** 10 · x-ray anatomy: huge mouth, narrow throat */
export const W10: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const mg = seg(lt, 0.1, 0.5);
  const tg = seg(t, at("garganta") - 0.1, at("garganta") + 0.3);
  const cam = camLerp({ p: [4, 0.5, 15], t: [3, -0.3, 0], fov: 40 }, { p: [2.6, 0, 9], t: [2.2, -0.3, 0], fov: 40 }, seg(lt, 0, 2.5, easeInOut));
  return (
    <Sea cam={cam} t={t} depth={0.5} rays={0.3}>
      <Humpback t={t} position={[-1, 0, 0]} xray={1} mouthGlow={mg * (1 - tg * 0.4)} throatGlow={tg * (0.8 + 0.2 * Math.sin(t * 10))} open={0.25} swim={0.3} />
    </Sea>
  );
};

/** 11 · fist-sized: the mascot's head does not fit */
export const W11: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const tryK = Math.max(0, Math.sin(lt * 4)) * seg(lt, 0.2, 0.5);
  const cam = camLerp({ p: [0.9, 1.45, 3.2], t: [0.55, 1.4, 0], fov: 40 }, { p: [1.0, 1.5, 2.7], t: [0.65, 1.45, 0], fov: 40 }, seg(lt, 0, 2.2, easeInOut));
  return (
    <Stage cam={cam} bg="#08030a" fog={[2, 10]}>
      <ambientLight intensity={0.3} color="#8fb0ff" />
      <pointLight position={[1.5, 2.5, 2]} intensity={20} distance={8} color="#ffffff" />
      <mesh scale={[4, 3, 3]}>
        <sphereGeometry args={[1, 48, 32]} />
        <meshStandardMaterial color="#3a1620" side={THREE.BackSide} roughness={0.5} />
      </mesh>
      {/* the throat: a fist-sized hole */}
      <group position={[1.0, 1.55, 0.25]} rotation={[0, -0.9, 0]}>
        <mesh>
          <torusGeometry args={[0.12, 0.04, 16, 40]} />
          <meshStandardMaterial color="#8a2c38" roughness={0.4} emissive="#ff3b4e" emissiveIntensity={0.5} />
        </mesh>
        <mesh position={[0, 0, -0.02]}>
          <circleGeometry args={[0.1, 32]} />
          <meshBasicMaterial color="#000000" />
        </mesh>
        <Glow position={[0, 0, 0.05]} color="#FF3B4E" size={0.7} opacity={0.6} />
      </group>
      <Bones position={[0.32 + tryK * 0.1, 0, 0]} rotation={[0, Math.PI / 2 - 0.2, tryK * 0.1]} pose={{ ...fear(t, 0.4), browL: -0.5, browR: 0.8, jaw: 0.15, look: [-0.2, 0], armL: [-1.5, 0, -0.3], armR: [-1.9, 0, 0.2], elbowR: -1.4, handR: [0, 0, 0] }} />
    </Stage>
  );
};

/** 12 · spat out with a jet of water */
export const W12: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const spit = at("escupiera") - from + 0.1;
  const f = Math.max(0, lt - spit);
  const cam = sh(camLerp({ p: [16, -0.5, 9], t: [4, -0.3, 0], fov: 44 }, { p: [18, 0, 7], t: [9, 0.4, 1], fov: 48 }, seg(lt, spit, spit + 1, easeOut)), t, 0.03 + hit(lt, spit, 0.3), 12);
  const open = seg(lt, spit - 0.4, spit, easeOut) * 0.8;
  const mx = 6.2 + f * 9, my = -0.3 + f * 1.6 - f * f * 0.6;
  return (
    <Sea cam={cam} t={t}>
      <Humpback t={t} position={[-1, 0, 0]} open={open} swim={0.6} />
      {lt > spit - 0.05 && (
        <>
          <Bones position={[mx, my, f * 1.5]} rotation={[f * 3, 0.4, -f * 4]} pose={{ ...fear(t), jaw: 0.6, armL: [-2.5, 0, -0.8], armR: [-2.5, 0, 0.8] }} />
          <Bubbles t={t} center={[6 + f * 5, 0, 0]} box={[2 + f * 8, 2.5, 2.5]} n={90} burst={f * 0.6} size={0.08} speed={3} seed="sp" />
        </>
      )}
    </Sea>
  );
};

/** 13 · real case (Chile, 2025): from below, a humpback rises around a yellow kayak */
export const W13: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const k = seg(lt, 0, 2.4, easeOut);
  const cam = camLerp({ p: [6, -16, 12], t: [0, 0, 0], fov: 50 }, { p: [7, -12, 10], t: [0, 1, 0], fov: 52 }, k);
  return (
    <Sea cam={cam} t={t} fog={[10, 90]} rays={1.2}>
      <Kayak position={[0, 25.6, 0]} rotation={[0, 0.3, 0.05 * Math.sin(t * 2)]} paddle={Math.sin(t * 3) * 0.4} />
      <Humpback t={t} position={[-0.2, lerp(-6, 12, k), 0]} rotation={[0, 0.3, Math.PI / 2 - 0.05]} open={1 - seg(lt, 1.8, 2.6) * 0.6} swim={0.8} />
      <FishSchool t={t} center={[0, 22, 0]} r={3} n={60} scatter={k} seed="kf" />
      <Bubbles t={t} center={[0, 16, 0]} box={[8, 16, 8]} n={60} size={0.12} speed={4} />
    </Sea>
  );
};

/** 14 · released in seconds */
export const W14: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const k = seg(lt, 0, 2.8, easeInOut);
  const cam = camLerp({ p: [5, 18, 12], t: [0, 24.5, 0], fov: 46 }, { p: [3, 21, 9], t: [0, 25.2, 0], fov: 44 }, k);
  return (
    <Sea cam={cam} t={t} fog={[8, 80]} rays={1.4}>
      <Kayak position={[0, 25.6 + Math.sin(t * 3) * 0.1, 0]} rotation={[0.1 * Math.sin(t * 2), 0.3 + k * 0.4, 0.08 * Math.sin(t * 2.5)]} paddle={Math.sin(t * 5) * 0.6} />
      <Humpback t={t} position={[-1, lerp(14, 4, k), -2]} rotation={[0, 0.3, Math.PI / 2 + 0.4 + k * 0.4]} open={0.3 * (1 - k)} swim={1} />
      <Bubbles t={t} center={[0, 22, 0]} box={[8, 8, 8]} n={70} size={0.12} speed={3} burst={0.3} />
    </Sea>
  );
};

/** 15 · out of the dark: the sperm whale */
export const W15: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const k = seg(lt, 0, 1.74, easeOut);
  const cam = sh({ p: [1.2, 1.9, 5.5], t: [0.2, 1.2, -6], fov: 50 }, t, 0.015, 15);
  return (
    <Sea cam={cam} t={t} depth={0.85} fog={[4, lerp(24, 44, k)]} rays={0} surface={false}>
      <spotLight position={[0, 12, -8]} angle={0.8} penumbra={1} intensity={400} distance={70} color="#8fbaff" />
      <pointLight position={[0, 2, -6]} intensity={60} distance={30} color="#6fa8ff" />
      <SpermWhale t={t} position={[0, 0.2, lerp(-30, -14, k)]} rotation={[0.05, Math.PI / 2 - 0.05, 0]} swim={0.6} />
      <Bones position={[0.4, 0, 0]} rotation={[0, lerp(0, Math.PI * 0.85, seg(lt, 0.4, 1.2, easeInOut)), 0]} pose={{ ...fear(t, seg(lt, 0.9, 1.3)), look: [0, 0] }} />
    </Sea>
  );
};

/** 16 · scale: a 16 m sperm whale glides over you */
export const W16: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const cam = camLerp({ p: [2.5, -3.5, 8], t: [0, 3, -2], fov: 60 }, { p: [3.5, -3, 7], t: [-1, 4, -2], fov: 62 }, seg(lt, 0, 2, easeInOut));
  return (
    <Sea cam={cam} t={t} depth={0.75} fog={[6, 60]} rays={0.4}>
      <SpermWhale t={t} position={[lerp(10, -6, seg(lt, 0, 2.05)), 6, -3]} rotation={[0, Math.PI, 0.05]} swim={1} />
      <Bones position={[0, -1.6, 0]} rotation={[0.3, 0.3, 0]} pose={{ ...fear(t, 0.8), look: [0, 1] }} />
    </Sea>
  );
};

/** 17 · x-ray: the only throat wide enough */
export const W17: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const g = seg(t, at("garganta", 1) - 0.2, at("garganta", 1) + 0.3);
  const cam = camLerp({ p: [-2, 0.5, 26], t: [0, -0.5, 0], fov: 40 }, { p: [3, -0.2, 15], t: [2.5, -0.8, 0], fov: 40 }, seg(lt, 0, 2.38, easeInOut));
  return (
    <Sea cam={cam} t={t} depth={0.8} rays={0}>
      <SpermWhale t={t} xray={1} throatGlow={Math.max(0.15, g) * (0.85 + 0.15 * Math.sin(t * 8))} swim={0.4} />
      <Bones position={[7.5, -2.2, 2]} rotation={[0, -0.5, 0]} pose={fear(t, 0.5)} />
    </Sea>
  );
};

/** 18 · swallowed whole: down the throat (x-ray) */
export const W18: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const k = seg(lt, 0.2, 2.2, easeInOut);
  const p: V3 = [lerp(3.6, -1.6, k), lerp(-1.3, -0.5, k), 0];
  const cam = camLerp({ p: [4.5, -0.4, 9], t: [2.5, -1, 0], fov: 40 }, { p: [0.8, 0, 8], t: [-0.5, -0.8, 0], fov: 40 }, k);
  return (
    <Sea cam={cam} t={t} depth={0.8} rays={0}>
      <SpermWhale t={t} xray={1} throatGlow={0.9} swim={0.3} />
      <Bones position={p} scale={MS * 0.8} rotation={[0, 0, Math.PI / 2 + 0.2 + Math.sin(t * 6) * 0.2]} pose={{ ...fear(t), armL: [-3, 0, -0.2], armR: [-3, 0, 0.2] }} />
      <Glow position={[p[0], p[1], 0.3]} color="#5DFFB0" size={1.6} opacity={0.7} />
    </Sea>
  );
};

/** 19 · it swallows giant squid whole */
export const W19: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const gulp = at("completos") - from;
  const k = seg(lt, 0, gulp, easeIn);
  const sq = seg(lt, gulp - 0.3, gulp + 0.35, easeIn);
  const cam = sh(camLerp({ p: [15, 1.5, 11], t: [3, -1, 0], fov: 46 }, { p: [13, 0.8, 9], t: [4, -1.2, 0], fov: 46 }, seg(lt, 0, 2.9, easeInOut)), t, 0.02 + hit(lt, gulp, 0.2), 19);
  return (
    <Sea cam={cam} t={t} depth={0.75} fog={[6, 55]} rays={0} surface={false}>
      <spotLight position={[4, 12, 8]} angle={0.8} penumbra={1} intensity={500} distance={60} color="#9fc6ff" />
      <pointLight position={[6, 0, 6]} intensity={40} distance={20} color="#ffb0a0" />
      <SpermWhale t={t} position={[lerp(-8, -3, k), 0, 0]} open={(1 - sq) * seg(lt, 0.3, 1.2)} swim={1} />
      {sq < 0.98 && <Squid t={t} position={[lerp(9, 5.4, sq), lerp(-1.6, -1.5, sq), 0]} rotation={[0, 0, Math.sin(t * 2) * 0.1]} scale={0.8 * (1 - sq * 0.9)} />}
    </Sea>
  );
};

/** 20-22 · stomach (hypothetical, non-graphic) */
const StomachShot: React.FC<{ from: number; mode: 0 | 1 | 2 }> = ({ from, mode }) => {
  const { lt, t } = useT(from);
  const fluid = mode === 0 ? 0.25 : mode === 1 ? lerp(0.25, 0.55, seg(lt, 0, 1.6, easeInOut)) : 0.55;
  const tired = mode === 2 ? seg(lt, 0, 2.4) : mode === 1 ? 0.3 : 0.1;
  let cam: Cam;
  if (mode === 0) cam = camLerp({ p: [4, 2.5, 6], t: [0, 0, 0], fov: 56, roll: 0.08 }, { p: [2.4, 1.2, 4.2], t: [0, 0.4, 0], fov: 52, roll: -0.05 }, seg(lt, 0, 2.4, easeInOut));
  else if (mode === 1) cam = camLerp({ p: [2.2, -0.6, 3.5], t: [0, 0, 0], fov: 50 }, { p: [1.8, -0.9, 3.0], t: [0, 0.2, 0], fov: 50 }, seg(lt, 0, 1.6));
  else cam = camLerp({ p: [0.3, 0.95, 2.9], t: [0, 0.75, 0], fov: 40 }, { p: [0.1, 0.95, 2.3], t: [0, 0.85, 0], fov: 40 }, seg(lt, 0, 2.5, easeIn));
  const pulse = 0.5 + 0.5 * Math.sin(t * 7.5);
  return (
    <Stage cam={sh(cam, t, 0.01 + tired * 0.01, 20 + mode)} bg="#140308" fog={[3, 18]}>
      <ambientLight intensity={0.2} color="#ff8a95" />
      <pointLight position={[1.5, 3, 2]} intensity={8 + 8 * pulse * tired} distance={12} color="#ff4a5c" />
      <spotLight position={[0.5, 2.5, 4]} angle={0.45} penumbra={1} intensity={28} distance={9} color="#fff2e0" />
      <pointLight position={[-2, -2, 1]} intensity={8} distance={10} color="#d4e06a" />
      <Stomach t={t} fluid={fluid} />
      <Bones
        position={add([0, -0.6, 0], bob(t, 0.1))}
        rotation={[0.1, 0.4 * Math.sin(t * 0.5), 0.15 * Math.sin(t * 0.9)]}
        pose={{ ...fear(t, 1 - tired * 0.5), ...tread(t, 0.8 - tired * 0.5), lid: 0.05 + tired * 0.55, lower: tired * 0.3, bags: tired, red: tired * 0.6, jaw: 0.15 + tired * 0.15, browL: 1 - tired * 0.6, browR: 1 - tired * 0.6, look: [0, 0.4 - tired * 0.4] }}
      />
      <Bubbles t={t} center={[0, -4, 0]} box={[8, 4, 6]} n={40} size={0.1} speed={0.8} seed="st" o={0.5} />
      <Dust t={t} n={160} box={[12, 8, 10]} center={[0, 0, 0]} color="#e8d27a" size={0.05} speed={0.04} opacity={0.5} seed="sd" />
    </Stage>
  );
};
export const W20: React.FC<ShotProps> = ({ from }) => <StomachShot from={from} mode={0} />;
export const W21: React.FC<ShotProps> = ({ from }) => <StomachShot from={from} mode={1} />;
export const W22: React.FC<ShotProps> = ({ from }) => <StomachShot from={from} mode={2} />;

/** 23-25 · the match */
const MatchShot: React.FC<{ from: number; mode: 0 | 1 | 2 }> = ({ from, mode }) => {
  const { lt, t } = useT(from);
  let flame = 0, spark = 0, smoke = 0;
  if (mode === 0) flame = seg(lt, 0.45, 0.75, easeOut);
  if (mode === 1) flame = 1 - seg(lt, 0.25, 0.7, easeIn);
  if (mode === 2) {
    const strike = at("oxígeno", 1) - from + 0.15;
    spark = seg(lt, strike, strike + 0.05) * (1 - seg(lt, strike + 0.1, strike + 0.4));
    smoke = seg(lt, strike + 0.2, strike + 1.6);
  }
  const movie = mode === 0 || (mode === 1 && lt < 0.25);
  const cam = mode === 2
    ? camLerp({ p: [0.3, 1.3, 2.7], t: [0.12, 1.15, 0], fov: 40 }, { p: [0.25, 1.32, 2.3], t: [0.1, 1.2, 0], fov: 40 }, seg(lt, 0, 2.7))
    : camLerp({ p: [-0.5, 1.25, 3.0], t: [0.12, 1.1, 0], fov: 42 }, { p: [-0.35, 1.3, 2.6], t: [0.12, 1.15, 0], fov: 42 }, seg(lt, 0, 2.1));
  const smug = mode === 0 ? 1 : 0;
  const deadpan = mode === 2 ? seg(lt, 1.2, 1.6) : mode === 1 ? 0.6 : 0;
  return (
    <Stage cam={cam} bg="#140308" fog={[3, 18]} filter={movie ? "sepia(0.45) saturate(1.4) contrast(1.05)" : mode === 1 ? "saturate(0.35)" : undefined}>
      <ambientLight intensity={0.2} color="#ff8a95" />
      <pointLight position={[1.5, 3, 2]} intensity={7} distance={12} color="#ff4a5c" />
      <spotLight position={[-0.5, 2.5, 4]} angle={0.45} penumbra={1} intensity={mode === 0 ? 8 : 24} distance={9} color="#fff2e0" />
      <Stomach t={t} fluid={0.55} pulse={0.6} />
      <Bones
        position={[0, 0, 0]}
        rotation={[0, -0.15, 0]}
        pose={{
          ...tread(t, 0.4),
          armR: [-1.45, -0.2, 0.35],
          elbowR: -1.1,
          lid: smug ? 0.25 : 0.1 + deadpan * 0.45,
          lower: deadpan * 0.2,
          browL: smug ? 0.6 : 0.2 - deadpan * 0.6,
          browR: smug ? -0.2 : 0.2 - deadpan * 0.6,
          jaw: smug ? 0.25 : 0.06,
          look: mode === 2 && lt > 1.3 ? [0.1, 0.1] : [0.4, -0.1],
          bags: 0.6,
        }}
      />
      <Match t={t} position={[0.36, 1.12, 0.38]} rotation={[0, 0, -0.2]} scale={0.32} flame={flame} spark={spark} smoke={smoke} />
    </Stage>
  );
};
export const W23: React.FC<ShotProps> = ({ from }) => <MatchShot from={from} mode={0} />;
export const W24: React.FC<ShotProps> = ({ from }) => <MatchShot from={from} mode={1} />;
export const W25: React.FC<ShotProps> = ({ from }) => <MatchShot from={from} mode={2} />;

/** 26 · back in the open ocean... with a shadow passing below */
export const W26: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const cam = camLerp({ p: [0.5, 2.4, 6.2], t: [0, -0.6, 0], fov: 56 }, { p: [1.2, 2.0, 5.2], t: [0, -1.0, 0], fov: 58 }, seg(lt, 0, 2.1, easeInOut));
  return (
    <Sea cam={cam} t={t} fog={[8, 70]} rays={1.3}>
      <Bones position={add([0, 0, 0], bob(t, 0.1))} rotation={[0, 0.4 * Math.sin(t * 1.3), 0]} pose={{ ...calm(t), look: [0.6 * Math.sin(t * 2.5), -0.5], browL: 0.8, browR: 0.5 }} />
      <Humpback t={t} position={[lerp(-16, 10, seg(lt, 0, 2.1)), -9, -3]} rotation={[0, 0.2, 0]} swim={1} />
      <FishSchool t={t} center={[6, 3, -8]} r={2.5} n={40} seed="end" />
    </Sea>
  );
};

/** 27 · the question, straight to camera */
export const W27: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const cam = camLerp({ p: [0.3, 1.55, 3.0], t: [0, 1.35, 0], fov: 40 }, { p: [0.1, 1.55, 2.3], t: [0, 1.4, 0], fov: 40 }, seg(lt, 0, 2.07, easeOut));
  return (
    <Sea cam={cam} t={t} fog={[6, 60]} rays={1.3}>
      <Bones position={add([0, 0, 0], bob(t, 0.05))} pose={{ ...tread(t, 0.5), lid: 0.08 + blink(t, 0.4) * 0.8, browL: 0.9, browR: 0.3, look: [0, 0], jaw: 0.1 + 0.08 * Math.max(0, Math.sin(t * 9)), head: [0, 0, 0.15 * Math.sin(t * 1.2)] }} />
      <Bubbles t={t} center={[0, 1, -1]} box={[4, 4, 3]} n={25} size={0.05} />
    </Sea>
  );
};

/** 28 · subscribe: the mascot presses an underwater subscribe button */
export const W28: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const rise = seg(t, at("nosotros") - 0.2, at("nosotros") + 0.8, easeOut);
  const press = seg(t, SUB - 0.15, SUB + 0.2);
  const pressed = t >= SUB ? 0.5 + seg(t, SUB, SUB + 1.4) * 0.5 : press * 0.5;
  const reach = seg(t, SUB - 0.6, SUB - 0.1, easeInOut) * (1 - seg(t, SUB + 0.6, SUB + 1.0));
  const cam = camLerp({ p: [0.35, 1.3, 5.4], t: [0.3, 0.9, 0], fov: 44 }, { p: [0.35, 1.2, 4.8], t: [0.3, 0.85, 0], fov: 44 }, seg(lt, 0, 6.9, easeInOut));
  const happy = t >= SUB ? 1 : 0;
  return (
    <Sea cam={sh(cam, t, hit(t, SUB, 0.05, 0.4), 28)} t={t} fog={[6, 60]} rays={1.3}>
      <Bones
        position={add([lerp(-0.6, -0.35, reach), 0, 0], bob(t, 0.05))}
        rotation={[0, 0.35, 0]}
        pose={{
          ...tread(t, 0.5),
          lid: happy ? 0.35 : 0.08 + blink(t) * 0.8,
          lower: happy ? 0.35 : 0,
          browL: happy ? 0.7 : 0.5,
          browR: happy ? 0.7 : 0.5,
          jaw: happy ? 0.35 : 0.1,
          look: rise > 0.5 && !happy && lt > 3 ? [0.6, -0.5] : [0, 0],
          armR: [lerp(0.2, -2.2, reach), lerp(0, -0.3, reach), lerp(1.1, 0.7, reach)],
          elbowR: lerp(-0.5, -0.1, reach),
        }}
      />
      <SubButton t={t} position={[0.42, lerp(-2.5, 1.2, rise), 0.3]} rotation={[0, -0.2, 0]} scale={0.25} pressed={pressed} />
      <Bubbles t={t} center={[0.42, 1.2, 0.3]} box={[2, 2, 1]} n={40} size={0.04} burst={seg(t, SUB, SUB + 0.8)} seed="sub" o={press > 0 ? 0.9 : 0.4} />
      {happy > 0 && <Glow position={[0.42, 1.2, 0.5]} color="#FFE14D" size={2.5 * (1 - seg(t, SUB, SUB + 0.8))} opacity={0.8} />}
      <FishSchool t={t} center={[-1, 2.5, -5]} r={2.5} n={40} seed="sbf" />
    </Sea>
  );
};

export const SHOT_COMPONENTS = [W01, W02, W03, W04, W05, W06, W07, W08, W09, W10, W11, W12, W13, W14, W15, W16, W17, W18, W19, W20, W21, W22, W23, W24, W25, W26, W27, W28];

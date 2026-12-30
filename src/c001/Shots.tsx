import React, { useMemo } from "react";
import * as THREE from "three";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { Cam, V3, camLerp, clamp01, easeIn, easeInOut, easeOut, lerp, noise1, seg, shake } from "../lib/util";
import { Stage } from "../three/Stage";
import { Pose, Skeleton } from "../three/Skeleton";
import { Glow } from "../three/Props";
import { Ring } from "../ep002/world/Fx";
import { Building, SkyDome, makeBuildings } from "../ep002/world/City";
import {
  Caramel, Cinnamon, CoffeeBean, MandarinFruit, Mist, OrangeSlice, PRODUCTS, Platform, Product, ProductId, Room, Shades, Smoke, Sparks, Suit, Table, useFloaters,
} from "./world/Props";
import { at } from "./time";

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
const blink = (t: number, seed = 0) => {
  const ph = (t + seed) % 2.7;
  return ph < 0.12 ? Math.sin((ph / 0.12) * Math.PI) : 0;
};
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mixP = (a: Pose, b: Pose, k: number): Pose => {
  const out: Pose = { ...a };
  const K = clamp01(k);
  (Object.keys(b) as (keyof Pose)[]).forEach((key) => {
    const va = a[key] as unknown, vb = b[key] as unknown;
    if (typeof vb === "number") (out as Record<string, unknown>)[key] = lerp(typeof va === "number" ? va : 0, vb, K);
    else if (Array.isArray(vb)) (out as Record<string, unknown>)[key] = (vb as number[]).map((x, i) => lerp(Array.isArray(va) ? (va as number[])[i] ?? 0 : 0, x, K));
    else (out as Record<string, unknown>)[key] = K > 0.5 ? vb : va;
  });
  return out;
};

/* ---------------- H404 the salesman ---------------- */
const MS = 0.34;
type Look = { suit?: number; shades?: number; slide?: number };
const Me: React.FC<{ pose: Pose; p: V3; ry?: number; hold?: ProductId | null; holdL?: ProductId | null; look?: Look; holdH?: number; holdOff?: V3; ghost?: number }> = ({
  pose, p, ry = 0, hold = null, holdL = null, look = {}, holdH = 1.05, holdOff = [0, -0.5, 0.25], ghost = 0,
}) => (
  <Skeleton
    pose={pose}
    position={p}
    rotation={[0, ry, 0]}
    scale={MS}
    ghost={ghost}
    holdR={hold ? <Product id={hold} h={holdH} position={holdOff} front /> : null}
    holdL={holdL ? <Product id={holdL} h={holdH} position={[-holdOff[0], holdOff[1], holdOff[2]]} front /> : null}
    torsoWear={look.suit ? <Suit k={look.suit} /> : null}
    headWear={look.shades ? <Shades k={look.shades} slide={look.slide ?? 0} /> : null}
  />
);
const idle = (t: number, mood = 0.3): Pose => ({
  armL: [0.05 * Math.sin(t * 1.3), 0, -0.15 - 0.03 * Math.sin(t * 1.6)],
  armR: [0.05 * Math.sin(t * 1.3 + 1), 0, 0.15 + 0.03 * Math.sin(t * 1.6)],
  elbowL: -0.25,
  elbowR: -0.25,
  lid: 0.05 + blink(t) * 0.9,
  look: [0.1 * Math.sin(t * 0.7), 0],
  browL: mood,
  browR: mood,
  jaw: 0.08,
  body: [0, 0, 0.02 * Math.sin(t * 1.4)],
});
const walkP = (t: number, k = 1, speed = 6): Pose => {
  const ph = t * speed;
  return {
    legL: [-0.42 * Math.sin(ph) * k, 0, 0],
    legR: [0.42 * Math.sin(ph) * k, 0, 0],
    kneeL: 0.6 * Math.max(0, Math.sin(ph + 1.7)) * k,
    kneeR: 0.6 * Math.max(0, Math.sin(ph + 1.7 + Math.PI)) * k,
    armL: [0.4 * Math.sin(ph) * k, 0, -0.12],
    armR: [-0.4 * Math.sin(ph) * k, 0, 0.12],
    body: [0.03 * k, 0, 0.04 * Math.sin(ph) * k],
  };
};
const walkBob = (t: number, k = 1, speed = 6) => 0.025 * Math.abs(Math.sin(t * speed)) * k;
/** right hand presenting the bottle to the camera */
const PRESENT: Pose = { armR: [-1.25, -0.25, 0.5], elbowR: -1.0, handR: [0, 0, 0] };
/** right hand at the neck (spraying) */
const SPRAY: Pose = { armR: [-1.0, -0.55, 0.85], elbowR: -2.2, head: [-0.12, 0.25, -0.25] };
const POINT: Pose = { armR: [-1.45, 0, 0.12], elbowR: -0.05 };
const CHIN: Pose = { armR: [-0.55, 0.3, 0.55], elbowR: -2.4, head: [0.1, 0, 0.2] };
const smile = (t: number, k = 1): Pose => ({ jaw: 0.35 * k, browL: 0.5 * k, browR: 0.5 * k, lid: blink(t, 0.4) * 0.9 });
const tint = (c: string, i: number, p: V3, d = 8) => <pointLight position={p} intensity={i} distance={d} color={c} />;

/* ================= 1 · THE MIRROR ================= */
const ROOM_LIGHTS: React.FC<{ k?: number; night?: number }> = ({ k = 1, night = 0 }) => (
  <>
    <ambientLight intensity={0.35 * k} color={night > 0.5 ? "#6070b0" : "#ffe6c8"} />
    <directionalLight position={[3, 5, 4]} intensity={1.4 * k} color={night > 0.5 ? "#8090ff" : "#fff1dc"} />
    {tint(night > 0.5 ? "#5060ff" : "#ffcf90", 6 * k, [0, 3.5, 1.5], 10)}
  </>
);
export const K01: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const hp: V3 = [0, 0, -1.55];
  const tilt = seg(lt, 0.9, 1.5, easeInOut);
  const pose: Pose = mixP(idle(t), { head: [0.05, 0, 0.32], armR: [-0.4, 0.3, 0.5], elbowR: -2.0, browL: 0.9, browR: -0.2, jaw: 0.1 }, tilt);
  const me = <Me p={hp} ry={Math.PI} pose={pose} />;
  const cam = camLerp({ p: [2.0, 1.5, 1.2], t: [-0.4, 1.3, -3], fov: 44 }, { p: [1.55, 1.5, 0.35], t: [-0.35, 1.35, -3], fov: 44 }, seg(lt, 0, 2.4, easeInOut));
  return (
    <Stage cam={cam} bg="#0d1414">
      <ROOM_LIGHTS />
      <Room reflect={me} />
      {me}
      <Table position={[2.4, 0, -1.6]} lit={[0, 0, 0]} />
    </Stage>
  );
};
export const K02: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const hp: V3 = [0, 0, -1.55];
  const pat = seg(lt, 0.2, 0.6, easeOut) * (1 - seg(lt, 1.4, 1.7));
  const shrug = seg(lt, 1.6, 1.9, easeOut);
  let pose: Pose = mixP(idle(t), { armL: [-0.6, 0, -0.3], elbowL: -1.6 + 0.3 * Math.sin(t * 14), armR: [-0.6, 0, 0.3], elbowR: -1.6 + 0.3 * Math.sin(t * 14 + 1), look: [0, -0.6], head: [0.35, 0, 0] }, pat);
  pose = mixP(pose, { armL: [0, 0, -0.9], armR: [0, 0, 0.9], elbowL: -1.4, elbowR: -1.4, head: [0, 0, -0.18], browL: 1, browR: 1, jaw: 0.3, look: [0, 0.1] }, shrug);
  const me = <Me p={hp} ry={Math.PI} pose={pose} />;
  // view into the mirror: we see the reflection's face
  const cam = camLerp({ p: [1.0, 1.65, 0.7], t: [-0.4, 1.4, -4.4], fov: 42 }, { p: [0.85, 1.6, 0.15], t: [-0.4, 1.45, -4.4], fov: 40 }, seg(lt, 0, 2.7, easeInOut));
  return (
    <Stage cam={cam} bg="#0d1414">
      <ROOM_LIGHTS />
      <Room reflect={me} />
      {me}
    </Stage>
  );
};
export const K03: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const turn = seg(lt, 0, 0.5, easeInOut);
  const wk = seg(lt, 0.35, 0.6) * (1 - seg(lt, 1.6, 1.9));
  const x = lerp(0, 1.65, seg(lt, 0.4, 1.8, easeInOut));
  const hp: V3 = [x, walkBob(t, wk), lerp(-1.55, -1.05, seg(lt, 0.4, 1.8))];
  const pose: Pose = { ...idle(t, 0.6), ...walkP(t, wk), look: [0.5, 0], head: [0, 0.3, 0] };
  const me = <Me p={hp} ry={lerp(Math.PI, Math.PI / 2 - 0.2, turn)} pose={pose} />;
  const lit = seg(lt, 1.1, 1.4);
  const cam = camLerp({ p: [0.4, 1.45, 3.2], t: [0.6, 1.0, -1.6], fov: 46 }, { p: [1.5, 1.4, 2.8], t: [1.9, 1.0, -1.6], fov: 44 }, seg(lt, 0, 1.9, easeInOut));
  return (
    <Stage cam={cam} bg="#0d1414">
      <ROOM_LIGHTS k={1 - lit * 0.3} />
      <Room reflect={me} />
      {me}
      <Table position={[2.4, 0, -1.6]} lit={[lit, lit, lit]} />
    </Stage>
  );
};
export const K04: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const tres = [at("tres", 1), at("tres", 2), at("huella") - 0.2].map((x) => x - from);
  const lit: [number, number, number] = [seg(lt, tres[0] - 0.1, tres[0] + 0.1), seg(lt, tres[1] - 0.1, tres[1] + 0.1), seg(lt, tres[2] - 0.1, tres[2] + 0.1)];
  const lookCam = seg(lt, 2.1, 2.5, easeOut);
  const hp: V3 = [2.4, 0, -2.3];
  const lean = seg(lt, 0, 0.6, easeOut) * (1 - lookCam * 0.6);
  const pose: Pose = {
    ...idle(t, 0.7),
    spine: 0.25 * lean,
    head: [0.35 * lean * (1 - lookCam), 0, 0.15 * lookCam],
    look: [lookCam ? 0.3 : 0.5, lookCam ? 0.1 : -0.4],
    browL: 0.4 + 0.6 * lookCam,
    browR: -0.1 + 0.9 * lookCam,
    jaw: 0.1 + 0.25 * lookCam,
    armL: [-0.3, 0, -0.35],
    elbowL: -1.2,
  };
  const me = <Me p={hp} ry={0} pose={pose} />;
  const cam = sh(camLerp({ p: [2.55, 1.5, 1.6], t: [2.4, 1.1, -1.8], fov: 46 }, { p: [2.45, 1.4, 1.0], t: [2.4, 1.15, -1.8], fov: 44 }, seg(lt, 0, 3.1, easeInOut)), t, 0.006, 4);
  return (
    <Stage cam={cam} bg="#0d1414">
      <ROOM_LIGHTS k={0.7} />
      <Room reflect={me} />
      {me}
      <Table position={[2.4, 0, -1.6]} lit={lit} />
    </Stage>
  );
};

/* ================= 2 · MANDARIN SKY ================= */
export const K05: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const grab = seg(lt, 0, 0.35, easeOut);
  const lift = seg(lt, 0.3, 0.75, easeInOut);
  const spray = seg(lt, 0.95, 1.2, easeInOut);
  const hp: V3 = [2.4, 0, -2.3];
  let pose: Pose = mixP({ ...idle(t, 0.6), armR: [-0.9, 0.3, 0.3], elbowR: -0.4 }, { ...PRESENT, ...smile(t), look: [0, 0.1] }, lift);
  pose = mixP(pose, { ...SPRAY, ...smile(t), lid: 0.6 }, spray);
  const me = <Me p={hp} ry={0.1 * (1 - lift)} pose={pose} hold={grab > 0.5 ? "mandarin" : null} />;
  const cam = camLerp({ p: [2.6, 1.5, 0.9], t: [2.4, 1.25, -1.9], fov: 44 }, { p: [2.5, 1.5, 0.3], t: [2.4, 1.35, -1.9], fov: 42 }, seg(lt, 0, 1.35, easeInOut));
  return (
    <Stage cam={cam} bg="#0d1414">
      <ROOM_LIGHTS k={0.8} />
      <Room reflect={me} />
      {me}
      <Table position={[2.4, 0, -1.6]} lit={[1, 0.3, 0.3]} hide={grab > 0.5 ? ["mandarin"] : []} />
      <Mist k={seg(lt, 1.0, 1.35)} position={add(hp, [0.1, 1.42, 0.2])} dir={[-0.2, 0.2, -0.3]} color="#ffb35a" />
    </Stage>
  );
};
const CitrusWorld: React.FC<{ t: number; k: number }> = ({ t, k }) => {
  const fl = useFloaters("cit", 26, [7, 4.5, 5], [0, 1.6, -0.5], 0.8, 1.6);
  const sl = useFloaters("sli", 18, [7, 4.5, 5], [0, 1.8, -0.5], 0.8, 1.5);
  const cr = useFloaters("car", 5, [5, 1, 3], [0, 1.6, -1.8], 0.6, 1.0);
  const E = easeOut(clamp01(k));
  return (
    <>
      <SkyDome top="#ff7a00" mid="#ffc46b" bot="#ff9a2a" sun={[0.2, 0.4, -1]} sunColor="#fff4c0" sunK={1.2} r={60} />
      <ambientLight intensity={0.7} color="#ffd9a8" />
      <directionalLight position={[2, 5, 4]} intensity={2} color="#fff0d0" />
      {tint("#ff8a1e", 12, [0, 2, 2], 10)}
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[4, 64]} />
        <meshPhysicalMaterial color="#ff9a2a" roughness={0.15} clearcoat={1} />
      </mesh>
      {fl.map((f, i) => (
        <MandarinFruit key={i} position={[f.p[0] * E, f.p[1] + Math.sin(t * 1.2 + f.ph) * 0.15, f.p[2] * E]} rotation={[f.r[0] + t * 0.4, f.r[1] + t * 0.6, 0]} s={f.s * E} />
      ))}
      {sl.map((f, i) => (
        <OrangeSlice key={i} position={[f.p[0] * E, f.p[1] + Math.sin(t + f.ph) * 0.2, f.p[2] * E]} rotation={[f.r[0] + t * 1.5, f.r[1] + t * 2, f.r[2]]} s={f.s * E} />
      ))}
      {cr.map((f, i) => (
        <Caramel key={i} t={t + f.ph} position={[f.p[0] * E, f.p[1], f.p[2]]} rotation={[0.3, f.r[1], 0.2]} s={f.s * E} />
      ))}
      <Sparks t={t} n={300} box={[8, 5, 6]} center={[0, 2, 0]} color="#ffe08a" size={0.04} />
      <Ring k={seg(k, 0, 1)} position={[0, 1.2, 0]} rotation={[-Math.PI / 2, 0, 0]} r0={0.2} r1={6} color="#ffe2a0" width={0.05} />
    </>
  );
};
export const K06: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const k = seg(lt, 0, 0.9);
  const jump = Math.max(0, Math.sin(t * 7)) * 0.12 * seg(lt, 0.6, 1);
  const hp: V3 = [0, jump, 0];
  const dance = seg(lt, 0.5, 0.9);
  const pose: Pose = mixP(
    { ...SPRAY, ...smile(t), lid: 0.6 },
    {
      armR: [-2.4 + 0.3 * Math.sin(t * 7), 0, 0.5],
      elbowR: -0.5,
      armL: [0.2 * Math.sin(t * 7), 0, -2.3 - 0.3 * Math.sin(t * 7)],
      elbowL: -0.6,
      jaw: 0.55,
      browL: 0.8,
      browR: 0.8,
      lid: blink(t) * 0.9,
      look: [0.2 * Math.sin(t * 2), 0.2],
      body: [0, 0, 0.12 * Math.sin(t * 3.5)],
      legL: [-0.25 * Math.max(0, Math.sin(t * 7)), 0, -0.1],
      legR: [0, 0, 0.1],
      kneeL: 0.6 * Math.max(0, Math.sin(t * 7)),
    },
    dance,
  );
  const a = 0.5 - lt * 0.35;
  const cam = sh({ p: [Math.sin(a) * 3.8, 1.5 + Math.sin(lt) * 0.2, Math.cos(a) * 3.8], t: [0, 1.25, 0], fov: 46 }, t, 0.015 + 0.04 * (1 - seg(lt, 0, 0.5)), 6);
  return (
    <Stage cam={cam} bg="#ff9a2a">
      <CitrusWorld t={t} k={k} />
      <Me p={hp} ry={0.15 * Math.sin(t * 1.5)} pose={pose} hold="mandarin" holdOff={[0, -0.55, 0.3]} />
    </Stage>
  );
};
/** product hero shot: the real photo (bottle + box), the character beside it */
const HeroShot: React.FC<{ id: ProductId; t: number; lt: number; world: React.ReactNode; bg: string; pose: Pose; look?: Look; side?: number }> = ({ id, t, lt, world, bg, pose, look, side = 1 }) => {
  const k = seg(lt, 0, 0.5, easeOut);
  const cam = camLerp({ p: [0.25 * side, 1.3, 3.9], t: [0.1 * side, 1.15, 0], fov: 42 }, { p: [0.1 * side, 1.25, 3.3], t: [0.1 * side, 1.15, 0], fov: 42 }, seg(lt, 0, 1.8, easeInOut));
  return (
    <Stage cam={cam} bg={bg}>
      {world}
      <group position={[-0.12 * side, 0, 0.6]}>
        <mesh position={[0, 0.45, 0]}>
          <cylinderGeometry args={[0.55, 0.6, 0.9, 48]} />
          <meshPhysicalMaterial color="#111114" roughness={0.15} clearcoat={1} />
        </mesh>
        <mesh position={[0, 0.9, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.55, 0.015, 8, 64]} />
          <meshStandardMaterial color="#e2b04f" metalness={0.9} roughness={0.2} />
        </mesh>
        <Glow position={[0, 1.25, -0.2]} color={PRODUCTS[id].color} size={2.6} opacity={0.35} />
        <group position={[0, 0.9 + 0.28 * k, 0]} rotation={[0, 0, 0]}>
          <Product id={id} set h={0.56 * k} />
        </group>
      </group>
      <Me p={[0.62 * side, 0, -0.45]} ry={-0.4 * side} pose={pose} look={look} />
    </Stage>
  );
};
export const K07: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  return (
    <HeroShot
      id="mandarin"
      t={t}
      lt={lt}
      bg="#ff9a2a"
      world={<CitrusWorld t={t} k={1} />}
      pose={{ ...smile(t), armL: [-1.3, 0.2, -0.5], elbowL: -0.3, armR: [-0.3, 0, 0.9], elbowR: -1.9 + 0.2 * Math.sin(t * 8), look: [-0.4, 0.05], head: [0, -0.25, 0], body: [0, 0, 0.05 * Math.sin(t * 6)] }}
    />
  );
};

/* ================= 3 · KHAMRAH QAHWA ================= */
export const K08: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const grab = seg(lt, 0.1, 0.45, easeOut);
  const lift = seg(lt, 0.4, 0.9, easeInOut);
  const spray = seg(lt, 1.35, 1.6, easeInOut);
  const hp: V3 = [2.4, 0, -2.3];
  let pose: Pose = mixP({ ...idle(t, 0.1), armR: [-0.9, 0.3, 0.3], elbowR: -0.4, lid: 0.35 }, { ...PRESENT, lid: 0.4, browL: -0.2, browR: 0.3, jaw: 0.05, look: [0, 0.1] }, lift);
  pose = mixP(pose, { ...SPRAY, lid: 0.85, jaw: 0.1 }, spray);
  const me = <Me p={hp} ry={0} pose={pose} hold={grab > 0.5 ? "khamrah" : null} />;
  const cam = camLerp({ p: [2.0, 1.45, 0.9], t: [2.4, 1.25, -1.9], fov: 44 }, { p: [2.2, 1.5, 0.3], t: [2.4, 1.35, -1.9], fov: 42 }, seg(lt, 0, 1.9, easeInOut));
  return (
    <Stage cam={cam} bg="#0d1414">
      <ROOM_LIGHTS k={0.55} />
      {tint("#e9b44c", 5, [1.6, 2, 0], 5)}
      <Room reflect={me} />
      {me}
      <Table position={[2.4, 0, -1.6]} lit={[0.2, 1, 0.2]} hide={["mandarin", ...(grab > 0.5 ? (["khamrah"] as ProductId[]) : [])]} />
      <Mist k={seg(lt, 1.4, 1.85)} position={add(hp, [0.05, 1.42, 0.2])} dir={[-0.2, 0.2, -0.3]} color="#ffd590" />
    </Stage>
  );
};
let MARBLE: THREE.Texture | null = null;
const marble = () => {
  if (MARBLE) return MARBLE;
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d")!;
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? "#1a120c" : "#d9c7a6"; g.fillRect(x * 64, y * 64, 64, 64); }
  MARBLE = new THREE.CanvasTexture(c);
  MARBLE.colorSpace = THREE.SRGBColorSpace;
  MARBLE.wrapS = MARBLE.wrapT = THREE.RepeatWrapping;
  MARBLE.repeat.set(3, 3);
  return MARBLE;
};
const Salon: React.FC<{ t: number; k?: number }> = ({ t, k = 1 }) => {
  const beans = useFloaters("bean", 40, [7, 4, 6], [0, 1.8, -1], 0.9, 1.6);
  const sticks = useFloaters("cin", 12, [7, 4, 6], [0, 1.8, -1], 0.8, 1.2);
  const E = easeOut(clamp01(k));
  return (
    <>
      <ambientLight intensity={0.35} color="#ffd9a0" />
      <directionalLight position={[-3, 5, 3]} intensity={1.3} color="#ffe0b0" />
      {tint("#ffb347", 14, [0, 3.6, 0.5], 10)}
      {tint("#ff9a3a", 6, [-2.5, 1.5, -2], 8)}
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[16, 16]} />
        <meshPhysicalMaterial map={marble()} roughness={0.12} clearcoat={1} />
      </mesh>
      <mesh position={[0, 3, -4]}>
        <planeGeometry args={[16, 6]} />
        <meshStandardMaterial color="#2a1408" roughness={0.6} />
      </mesh>
      {[-3, -1, 1, 3].map((x) => (
        <group key={x} position={[x * 1.15, 0, -3.6]}>
          <mesh position={[0, 2.4, 0]}>
            <cylinderGeometry args={[0.18, 0.2, 4.8, 24]} />
            <meshStandardMaterial color="#c9952f" metalness={0.85} roughness={0.25} />
          </mesh>
          <Glow position={[0, 3.6, 0.3]} color="#ffcf70" size={1.4} opacity={0.4} />
        </group>
      ))}
      {/* chandelier */}
      <group position={[0, 4.1, -1]}>
        {Array.from({ length: 10 }).map((_, i) => (
          <Glow key={i} position={[Math.cos(i * 0.63) * 0.7, Math.sin(i * 1.7) * 0.15, Math.sin(i * 0.63) * 0.7]} color="#fff1c0" size={0.5} opacity={0.9} />
        ))}
        <Glow color="#ffd080" size={4} opacity={0.35} />
      </group>
      {beans.map((f, i) => (
        <CoffeeBean key={i} position={[f.p[0], f.p[1] + Math.sin(t * 0.8 + f.ph) * 0.12, f.p[2]]} rotation={[f.r[0] + t * 0.5, f.r[1] + t * 0.7, 0]} s={f.s * E * 1.4} />
      ))}
      {sticks.map((f, i) => (
        <Cinnamon key={i} position={[f.p[0], f.p[1] + Math.sin(t * 0.6 + f.ph) * 0.15, f.p[2]]} rotation={[f.r[0] + t * 0.3, 0, f.r[2] + t * 0.2]} s={f.s * E} />
      ))}
      <Smoke t={t} center={[0, 0.2, -0.5]} n={22} o={0.35 * E} spread={4} />
      <Sparks t={t} n={260} box={[8, 5, 7]} center={[0, 2, -1]} color="#ffd27a" size={0.03} speed={0.06} />
    </>
  );
};
export const K09: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const suit = seg(lt, 0.05, 0.6, easeOut);
  const wk = seg(lt, 0.5, 0.8);
  const z = lerp(-2.4, -0.6, seg(lt, 0.5, 2.6, (x) => x));
  const hp: V3 = [0, walkBob(t, wk, 4), z];
  const pose: Pose = { ...walkP(t, wk * 0.8, 4), lid: 0.35 + blink(t) * 0.6, browL: -0.2, browR: 0.25, jaw: 0.05, look: [0, 0.05], head: [-0.05, 0, 0], armR: [-0.7, -0.1, 0.3], elbowR: -1.3 };
  const cam = camLerp({ p: [0.9, 1.0, 2.4], t: [0, 1.1, -1.5], fov: 44 }, { p: [0.6, 1.1, 1.9], t: [0, 1.15, -0.8], fov: 44 }, seg(lt, 0, 2.6, easeInOut));
  return (
    <Stage cam={cam} bg="#1a0e06">
      <Salon t={t} k={seg(lt, 0, 0.8)} />
      <Ring k={seg(lt, 0, 0.8)} position={[0, 1.2, -2]} rotation={[-Math.PI / 2, 0, 0]} r0={0.2} r1={5} color="#ffd27a" width={0.04} />
      <Me p={hp} pose={pose} hold="khamrah" look={{ suit }} holdOff={[0, -0.5, 0.3]} />
    </Stage>
  );
};
export const K10: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const sniff = seg(lt, 0.3, 0.8, easeInOut);
  const hp: V3 = [0, 0, -0.6];
  const pose: Pose = {
    ...idle(t, 0.2),
    lid: lerp(0.3, 0.92, sniff),
    head: [-0.2 * sniff, 0.15 * Math.sin(t * 0.8), 0.12 * sniff],
    jaw: 0.12 + 0.15 * sniff,
    browL: 0.5,
    browR: 0.5,
    armR: [-0.95, -0.2, 0.55],
    elbowR: -1.9,
    armL: [-0.2, 0, -0.4],
    elbowL: -1.4,
  };
  const a = -0.4 + lt * 0.22;
  const cam: Cam = { p: [Math.sin(a) * 2.5, 1.45, -0.6 + Math.cos(a) * 2.5], t: [0, 1.3, -0.6], fov: 42 };
  return (
    <Stage cam={cam} bg="#1a0e06">
      <Salon t={t} />
      <Smoke t={t} center={[0, 0.9, -0.4]} n={14} o={0.45} spread={1.6} seed="sm2" />
      <Me p={hp} pose={pose} hold="khamrah" look={{ suit: 1 }} holdOff={[0, -0.45, 0.25]} />
    </Stage>
  );
};
export const K11: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  return (
    <HeroShot
      id="khamrah"
      t={t}
      lt={lt}
      bg="#1a0e06"
      side={-1}
      world={<Salon t={t} />}
      look={{ suit: 1 }}
      pose={{ ...idle(t, 0.1), lid: 0.35, browL: -0.1, browR: 0.35, jaw: 0.12, armR: [-1.1, 0.25, 0.75], elbowR: -0.35, head: [0, 0.25, 0], look: [0.35, 0.05], armL: [-0.2, 0, -0.4], elbowL: -1.5 }}
    />
  );
};

/* ================= 4 · AFNAN 9PM ================= */
export const K12: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const night = seg(lt, 0, 0.7);
  const grab = seg(lt, 0.25, 0.5);
  const spray = seg(lt, 1.0, 1.25, easeInOut);
  const hp: V3 = [2.4, 0, -2.3];
  let pose: Pose = mixP({ ...idle(t, 0.1), armR: [-0.9, 0.3, 0.3], elbowR: -0.4, look: [0.6, 0.2] }, { ...PRESENT, browL: -0.6, browR: 0.4, lid: 0.3, jaw: 0.05 }, seg(lt, 0.4, 0.8, easeInOut));
  pose = mixP(pose, { ...SPRAY, lid: 0.6 }, spray);
  const me = <Me p={hp} ry={0} pose={pose} hold={grab > 0.5 ? "9pm" : null} />;
  const cam = camLerp({ p: [2.9, 1.55, 0.9], t: [2.4, 1.25, -1.9], fov: 44 }, { p: [2.7, 1.5, 0.3], t: [2.4, 1.35, -1.9], fov: 42 }, seg(lt, 0, 1.5, easeInOut));
  return (
    <Stage cam={cam} bg="#070a14">
      <ROOM_LIGHTS k={1 - night * 0.7} night={night} />
      {tint("#8fa0ff", 6 * night, [3, 2.5, 0], 6)}
      <Room reflect={me} lamp={1 - night * 0.8} />
      {me}
      <Table position={[2.4, 0, -1.6]} lit={[0, 0, 1]} hide={["mandarin", "khamrah", ...(grab > 0.5 ? (["9pm"] as ProductId[]) : [])]} />
      <Mist k={seg(lt, 1.05, 1.45)} position={add(hp, [0.08, 1.42, 0.2])} dir={[-0.2, 0.2, -0.3]} color="#c6d2ff" />
    </Stage>
  );
};
let NEON = new Map<string, THREE.Texture>();
const neonTex = (txt: string, color: string) => {
  const key = txt + color;
  if (NEON.has(key)) return NEON.get(key)!;
  const c = document.createElement("canvas");
  c.width = 512; c.height = 160;
  const g = c.getContext("2d")!;
  g.font = "bold 110px Arial";
  g.textAlign = "center"; g.textBaseline = "middle";
  g.shadowColor = color; g.shadowBlur = 30; g.fillStyle = color;
  g.fillText(txt, 256, 84); g.fillText(txt, 256, 84);
  g.shadowBlur = 0; g.fillStyle = "#ffffff"; g.globalAlpha = 0.7; g.fillText(txt, 256, 84);
  const tx = new THREE.CanvasTexture(c);
  tx.colorSpace = THREE.SRGBColorSpace;
  NEON.set(key, tx);
  return tx;
};
const Neon: React.FC<{ txt: string; color: string; position: V3; rotation?: V3; w?: number; flick?: number }> = ({ txt, color, position, rotation, w = 3, flick = 1 }) => (
  <group position={position} rotation={rotation}>
    <mesh>
      <planeGeometry args={[w, (w * 160) / 512]} />
      <meshBasicMaterial map={neonTex(txt, color)} transparent toneMapped={false} opacity={flick} blending={THREE.AdditiveBlending} depthWrite={false} />
    </mesh>
    <pointLight color={color} intensity={6 * flick} distance={8} position={[0, 0, 1]} />
  </group>
);
const City: React.FC<{ t: number }> = ({ t }) => {
  const L = useMemo(() => makeBuildings("nightL", -120, 30, -9, -20, 14, 48), []);
  const R = useMemo(() => makeBuildings("nightR", -120, 30, 9, 20, 14, 48), []);
  return (
    <>
      <SkyDome top="#02030a" mid="#14183a" bot="#0a0c18" sun={[-0.3, 0.3, -1]} sunColor="#cfd8ff" sunK={0.6} r={400} />
      <ambientLight intensity={0.25} color="#6a7cff" />
      <directionalLight position={[-4, 6, 3]} intensity={0.6} color="#9fb0ff" />
      {[...L, ...R].map((b, i) => (
        <Building key={i} b={b} night={1} />
      ))}
      {/* wet street with fake reflections */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-40, 0, 0]}>
        <planeGeometry args={[200, 18]} />
        <meshPhysicalMaterial color="#07080d" roughness={0.18} metalness={0.7} clearcoat={1} />
      </mesh>
      {Array.from({ length: 14 }).map((_, i) => (
        <group key={i} position={[8 - i * 9, 0, (i % 2 ? 1 : -1) * 6.5]}>
          <mesh position={[0, 3, 0]}>
            <cylinderGeometry args={[0.07, 0.1, 6, 10]} />
            <meshStandardMaterial color="#2a2f3a" metalness={0.7} roughness={0.3} />
          </mesh>
          <Glow position={[0, 6, 0]} color="#ffd9a0" size={1.6} opacity={0.9} />
          <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[0.6, 3.5, 1]}>
            <circleGeometry args={[1, 32]} />
            <meshBasicMaterial color="#ffcf8a" transparent opacity={0.12} depthWrite={false} blending={THREE.AdditiveBlending} />
          </mesh>
        </group>
      ))}
      <Neon txt="9PM" color="#8fa8ff" position={[-6, 6.5, -8.8]} w={4.5} flick={0.85 + 0.15 * Math.sin(t * 13)} />
      <Neon txt="NIGHT" color="#ff3fa8" position={[-16, 8, 8.8]} rotation={[0, Math.PI, 0]} w={5} />
      <Neon txt="LUXE" color="#3fe0ff" position={[-26, 7, -8.8]} w={4} />
      {/* neon reflections on the wet road */}
      {[["#8fa8ff", -6, -4], ["#ff3fa8", -16, 4], ["#3fe0ff", -26, -4]].map(([c, x, z], i) => (
        <mesh key={i} position={[x as number, 0.02, z as number]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.2, 5, 1]}>
          <circleGeometry args={[1, 32]} />
          <meshBasicMaterial color={c as string} transparent opacity={0.18} depthWrite={false} blending={THREE.AdditiveBlending} />
        </mesh>
      ))}
      <Sparks t={t} n={260} box={[20, 8, 14]} center={[-4, 3, 0]} color="#cfdcff" size={0.05} speed={0.04} />
    </>
  );
};
export const K13: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const shades = seg(lt, 0.1, 0.5, easeOut);
  const x = lerp(-9, -3.2, seg(lt, 0, 2.85, (q) => q));
  const hp: V3 = [x, walkBob(t, 1, 5), 0];
  const pose: Pose = { ...walkP(t, 1, 5), browL: -0.5, browR: 0.3, jaw: 0.05, lid: 0.2, armR: [-0.6 - 0.2 * Math.sin(t * 5), 0, 0.2], elbowR: -0.9 };
  const cam = sh(camLerp({ p: [1.5, 0.6, 2.2], t: [-6, 1.6, 0], fov: 46 }, { p: [0.5, 0.5, 1.5], t: [-4, 1.5, 0], fov: 46 }, seg(lt, 0, 2.85, easeInOut)), t, 0.01, 13);
  return (
    <Stage cam={cam} bg="#05060c">
      <City t={t} />
      <Me p={hp} ry={Math.PI / 2} pose={pose} hold="9pm" look={{ shades }} holdOff={[0, -0.5, 0.3]} />
      {tint("#9fb0ff", 8, add(hp, [1.5, 2, 1.5]), 6)}
      {tint("#ff3fa8", 4, add(hp, [-1, 1.5, 2]), 6)}
    </Stage>
  );
};
export const K14: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const kd = at("decidido") - from;
  const adj = seg(lt, kd - 0.35, kd + 0.05, easeInOut) * (1 - seg(lt, kd + 0.6, kd + 1.0));
  const hp: V3 = [-3, 0, 0];
  const pose: Pose = mixP(
    { ...idle(t, -0.3), browL: -0.6, browR: 0.4, jaw: 0.05, lid: 0.2, armR: [-0.6, 0, 0.25], elbowR: -0.9, head: [0, 0.25 * Math.sin(t * 0.7), 0], legL: [0, 0, -0.08], legR: [0, 0, 0.12] },
    { armL: [-1.3, -0.5, -0.9], elbowL: -2.3, head: [-0.1, 0.1, 0], jaw: 0.25 },
    adj,
  );
  const a = 1.9 - lt * 0.32;
  const cam = sh({ p: [hp[0] + Math.sin(a) * 2.6, 0.45 + lt * 0.1, Math.cos(a) * 2.6], t: [hp[0], 1.35, 0], fov: 50 }, t, 0.008, 14);
  return (
    <Stage cam={cam} bg="#05060c">
      <City t={t} />
      <Me p={hp} ry={Math.PI / 2 + 0.25} pose={pose} hold="9pm" look={{ shades: 1, slide: adj > 0.3 ? 0.6 * (1 - seg(lt, kd - 0.1, kd + 0.15)) + 0 : 0 }} holdOff={[0, -0.5, 0.3]} />
      {tint("#9fb0ff", 8, add(hp, [1.5, 2, 1.5]), 6)}
      {tint("#ff3fa8", 5, add(hp, [-1, 1.5, -2]), 6)}
    </Stage>
  );
};
export const K15: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  return (
    <HeroShot
      id="9pm"
      t={t}
      lt={lt}
      bg="#05060c"
      world={
        <group position={[3, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
          <City t={t} />
        </group>
      }
      look={{ shades: 1 }}
      pose={{ ...idle(t, -0.3), browL: -0.6, browR: 0.4, jaw: 0.15, armL: [-1.3, 0.2, -0.5], elbowL: -0.25, armR: [-0.2, 0, 0.3], elbowR: -1.6, look: [-0.4, 0], head: [0, -0.25, 0] }}
    />
  );
};

/* ================= 5 · THREE PERSONALITIES ================= */
const Trio: React.FC<{ t: number; lt: number; cam: Cam }> = ({ t, cam }) => {
  const jump = Math.max(0, Math.sin(t * 6)) * 0.08;
  return (
    <Stage cam={cam} bg="#060608">
      <ambientLight intensity={0.3} />
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[20, 20]} />
        <meshPhysicalMaterial color="#0c0c10" roughness={0.2} clearcoat={1} />
      </mesh>
      {/* three colour zones */}
      {[["#ff8a1e", -1.05], ["#e9b44c", 0], ["#5f74ff", 1.05]].map(([c, x], i) => (
        <group key={i} position={[x as number, 0, -1.4]}>
          <mesh position={[0, 2, -0.3]}>
            <planeGeometry args={[1.02, 4]} />
            <meshStandardMaterial color={c as string} emissive={c as string} emissiveIntensity={0.25} roughness={0.8} />
          </mesh>
          <mesh position={[0, 2.5, 1.3]}>
            <coneGeometry args={[0.75, 5, 32, 1, true]} />
            <meshBasicMaterial color={c as string} transparent opacity={0.06} depthWrite={false} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} />
          </mesh>
          <pointLight position={[0, 3, 2.2]} intensity={7} distance={6} color={c as string} />
        </group>
      ))}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.525, 2, -1.55]}>
          <boxGeometry args={[0.04, 4, 0.04]} />
          <meshStandardMaterial color="#e2b04f" metalness={0.9} roughness={0.2} emissive="#7a5410" emissiveIntensity={0.5} />
        </mesh>
      ))}
      {Array.from({ length: 8 }).map((_, i) => (
        <MandarinFruit key={i} position={[-1.05 + Math.sin(i * 2.3) * 0.4, 1 + (i % 4) * 0.7 + Math.sin(t * 1.5 + i) * 0.1, -1.2]} rotation={[t + i, t * 0.7, 0]} s={0.9} />
      ))}
      <Smoke t={t} center={[0, 0.2, -1.1]} n={10} o={0.3} spread={1} seed="trio" />
      <Sparks t={t} n={120} box={[0.9, 4, 1]} center={[1.05, 2, -1.1]} color="#cfdcff" size={0.04} />
      <Sparks t={t} n={120} box={[1.4, 4, 1]} center={[0, 2, -1.1]} color="#ffd27a" size={0.035} seed="g" speed={0.05} />
      {/* energetic · elegant · nocturnal */}
      <Me p={[-1.05, jump, -0.4]} ry={0.15} hold="mandarin" holdOff={[0, -0.5, 0.3]} pose={{ ...smile(t), jaw: 0.5, armR: [-2.3, 0, 0.4], elbowR: -0.5, armL: [0, 0, -2.2 + 0.3 * Math.sin(t * 6)], elbowL: -0.5, body: [0, 0, 0.1 * Math.sin(t * 6)] }} />
      <Me p={[0, 0, -0.4]} hold="khamrah" holdOff={[0, -0.5, 0.3]} look={{ suit: 1 }} pose={{ ...idle(t, 0.1), lid: 0.35, browL: -0.1, browR: 0.35, jaw: 0.1, ...PRESENT }} />
      <Me p={[1.05, 0, -0.4]} ry={-0.2} hold="9pm" holdOff={[0, -0.5, 0.3]} look={{ shades: 1 }} pose={{ ...idle(t, -0.4), browL: -0.6, browR: 0.4, jaw: 0.05, armR: [-0.7, -0.2, 0.3], elbowR: -1.4, armL: [0, 0, -0.1], elbowL: -0.2, legL: [0, 0, -0.1], legR: [0, 0, 0.15], body: [0, 0, -0.05] }} />
    </Stage>
  );
};
export const K16: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const cam = camLerp({ p: [0, 1.9, 6.2], t: [0, 1.05, -0.6], fov: 44 }, { p: [0, 1.5, 5.4], t: [0, 1.05, -0.6], fov: 44 }, seg(lt, 0, 1.5, easeOut));
  return <Trio t={t} lt={lt} cam={cam} />;
};
export const K17: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const a = -0.35 + lt * 0.3;
  const cam: Cam = { p: [Math.sin(a) * 5.6, 1.25, -0.4 + Math.cos(a) * 5.6], t: [0, 1.1, -0.6], fov: 42 };
  return <Trio t={t} lt={lt} cam={cam} />;
};

/* ================= 6 · CLOSING: LUXURY PLATFORM ================= */
const Showroom: React.FC<{ t: number; cam: Cam; pose: Pose; extra?: React.ReactNode }> = ({ t, cam, pose, extra }) => (
  <Stage cam={cam} bg="#060506">
    <ambientLight intensity={0.3} color="#ffe6c8" />
    <directionalLight position={[2, 5, 4]} intensity={1.1} color="#fff1dc" />
    {tint("#ffd790", 10, [0, 3.2, 2], 8)}
    <mesh rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[20, 20]} />
      <meshPhysicalMaterial color="#0d0b0c" roughness={0.15} clearcoat={1} />
    </mesh>
    <mesh position={[0, 3, -3]}>
      <planeGeometry args={[20, 6]} />
      <meshStandardMaterial color="#120d0a" roughness={0.7} />
    </mesh>
    {[-2.4, 2.4].map((x) => (
      <mesh key={x} position={[x, 2.5, -2.9]}>
        <boxGeometry args={[0.05, 5, 0.05]} />
        <meshStandardMaterial color="#e2b04f" metalness={0.9} roughness={0.2} emissive="#7a5410" emissiveIntensity={0.6} />
      </mesh>
    ))}
    <group scale={[1, 0.67, 1]}>
      <Platform t={t} position={[0, 0, 0.5]} />
    </group>
    {(["mandarin", "khamrah", "9pm"] as ProductId[]).map((id, i) => (
      <group key={id} position={[(i - 1) * 0.43, 0.6, 0.95 - Math.abs(i - 1) * 0.12]}>
        <Product id={id} h={0.44} position={[0, 0.22, 0]} />
        <Glow position={[0, 0.3, -0.2]} color={PRODUCTS[id].color} size={1.6} opacity={0.3} />
        <pointLight position={[0, 1, 0.8]} intensity={2} distance={2.5} color={PRODUCTS[id].color} />
      </group>
    ))}
    <Me p={[0, 0, -0.65]} pose={pose} />
    <Sparks t={t} n={200} box={[6, 4, 3]} center={[0, 2, -0.5]} color="#ffd790" size={0.03} speed={0.05} />
    {extra}
  </Stage>
);
export const K18: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const kc = at("cuál") - from;
  const pointAt = seg(lt, 0.3, 0.7, easeOut) * (1 - seg(lt, kc - 0.3, kc));
  const think = seg(lt, kc - 0.3, kc + 0.1, easeInOut);
  let pose: Pose = mixP({ ...idle(t, 0.4), ...smile(t, 0.6) }, { armR: [-0.9, 0.5, 0.6 + 0.35 * Math.sin(t * 2.2)], elbowR: -0.2, head: [0.3, -0.3 + 0.35 * Math.sin(t * 2.2), 0], look: [0, -0.6] }, pointAt);
  pose = mixP(pose, { ...CHIN, look: [0, 0.1], browL: 1, browR: 0.1, jaw: 0.1 }, think);
  const cam = camLerp({ p: [0.5, 1.7, 4.9], t: [0, 0.95, 0], fov: 42 }, { p: [0.2, 1.5, 4.2], t: [0, 0.95, 0], fov: 42 }, seg(lt, 0, 4.3, easeInOut));
  return <Showroom t={t} cam={cam} pose={pose} />;
};
export const K19: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const kp = at("perfume") - from, ke = at("elige") - from;
  const products = seg(lt, 0.2, 0.6, easeOut) * (1 - seg(lt, ke - 0.35, ke - 0.05));
  const you = seg(lt, ke - 0.3, ke + 0.05, easeOut);
  let pose: Pose = mixP({ ...idle(t, 0.5), ...smile(t, 0.6) }, { armL: [-0.8, -0.4, -0.7], elbowL: -0.15, armR: [-0.8, 0.4, 0.7], elbowR: -0.15, head: [0.35, 0, 0], look: [0, -0.7], jaw: 0.25 }, products);
  pose = mixP(pose, { ...POINT, armL: [0, 0, -0.15], elbowL: -0.3, head: [0, 0, 0], look: [0, 0.05], browL: 0.7, browR: 0.7, jaw: 0.3, lid: 0 }, you);
  void kp;
  const cam = sh(camLerp({ p: [0, 1.5, 4.5], t: [0, 0.95, 0], fov: 42 }, { p: [0, 1.45, 4.0], t: [0, 1.0, 0], fov: 42 }, seg(lt, ke - 0.4, ke + 0.4, easeOut)), t, 0.004, 19);
  return <Showroom t={t} cam={cam} pose={pose} />;
};
export const K20: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const open = seg(lt, 0.1, 0.5, easeOut);
  const pose: Pose = mixP({ ...POINT, ...smile(t) }, { armL: [-0.3, 0, -1.4 + 0.05 * Math.sin(t * 3)], elbowL: -0.3, armR: [-0.3, 0, 1.4 - 0.05 * Math.sin(t * 3)], elbowR: -0.3, jaw: 0.4, browL: 0.7, browR: 0.7, lid: blink(t) * 0.9, look: [0, 0.05] }, open);
  const cam = camLerp({ p: [0, 1.45, 4.1], t: [0, 1.0, 0], fov: 42 }, { p: [0, 1.7, 5.0], t: [0, 0.95, 0], fov: 42 }, seg(lt, 0, 3.5, easeInOut));
  return <Showroom t={t} cam={cam} pose={pose} extra={<Ring k={seg(lt, 0.1, 1.2)} position={[0, 0.62, 0.5]} rotation={[-Math.PI / 2, 0, 0]} r0={0.5} r1={4} color="#ffd790" width={0.04} />} />;
};

export const SHOT_COMPONENTS: React.FC<ShotProps>[] = [K01, K02, K03, K04, K05, K06, K07, K08, K09, K10, K11, K12, K13, K14, K15, K16, K17, K18, K19, K20];
// silence unused helpers kept for tuning
void noise1;
void easeIn;

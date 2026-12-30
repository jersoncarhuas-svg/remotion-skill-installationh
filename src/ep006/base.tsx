/* shared helpers for episode 006 (derived from episode 005, which stays untouched) */
import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { Cam, V3, clamp01, lerp, shake } from "../lib/util";
import { Stage } from "../three/Stage";
import { Pose, Skeleton } from "../three/Skeleton";
import { Glow } from "../three/Props";
import { SkyDome } from "../ep002/world/City";
import { Sparks } from "../c001/world/Props";
import { Jersey10, Sleeve10 } from "./world/Kit10";
import { AP, Athlete, BALL_R, Goal, Grass, Look, MuscleLimb, MuscleTorso, Pitch, Shadow, ShortsHip, ShortsLeg, SockBoot, Stadium } from "../ep005/world/Football";

export type ShotProps = { from: number; dur: number };
export const useT = (from: number) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const lt = frame / fps;
  return { lt, t: from + lt };
};
export const R = BALL_R;
export const GZ = -18;
export const MS = 0.34;
export const sh = (c: Cam, t: number, amp: number, seed = 1): Cam => {
  const s = shake(t, amp, seed);
  return { ...c, p: [c.p[0] + s[0], c.p[1] + s[1], c.p[2] + s[2]] };
};
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const scl = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const fwd = (ry: number): V3 => [Math.sin(ry), 0, Math.cos(ry)];
export const yaw = (a: V3, b: V3) => Math.atan2(b[0] - a[0], b[2] - a[2]);
export const blink = (t: number, seed = 0) => {
  const ph = (t + seed) % 2.9;
  return ph < 0.12 ? Math.sin((ph / 0.12) * Math.PI) : 0;
};
/** smooth keyframe interpolation */
export const kf = (t: number, keys: [number, number][]) => {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++)
    if (t < keys[i][0]) {
      const [a, va] = keys[i - 1], [b, vb] = keys[i];
      const u = (t - a) / (b - a);
      return va + (vb - va) * u * u * (3 - 2 * u);
    }
  return keys[keys.length - 1][1];
};
export const mixP = (a: Pose, b: Pose, k: number): Pose => {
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
export const mixA = mixP as unknown as (a: AP, b: AP, k: number) => AP;

/* ---------------- H404 forward kinematics (skeleton units → world) ---------------- */
export const fk = (p: V3, ry: number, a: number, b: number, s: 1 | -1, pt: V3 = [0, -0.84, 0.2]): V3 => {
  const ky = 1.7 - 0.85 * Math.cos(a), kz = -0.85 * Math.sin(a);
  const c = a + b;
  const y = ky + pt[1] * Math.cos(c) - pt[2] * Math.sin(c);
  const z = kz + pt[1] * Math.sin(c) + pt[2] * Math.cos(c);
  const x = s * 0.27;
  return [p[0] + MS * (x * Math.cos(ry) + z * Math.sin(ry)), p[1] + MS * y, p[2] + MS * (-x * Math.sin(ry) + z * Math.cos(ry))];
};
/** where the ball sits relative to the root at the moment of a right-foot strike */
export const STRIKE_A = -0.9, STRIKE_B = 0.3;
export const strikeOffset = (ry: number): V3 => {
  const f = fk([0, 0, 0], ry, STRIKE_A, STRIKE_B, 1, [0, -0.84, 0.22]);
  const d = fwd(ry);
  return [f[0] + d[0] * R, R, f[2] + d[2] * R];
};
export const rootForStrike = (ball: V3, ry: number): V3 => {
  const o = strikeOffset(ry);
  return [ball[0] - o[0], 0, ball[2] - o[2]];
};
export const kickPose = (u: number): Pose => ({
  legR: [kf(u, [[-0.5, 0], [-0.22, 0.95], [0, STRIKE_A], [0.25, -1.5], [0.75, -0.1]]), 0, 0],
  kneeR: kf(u, [[-0.5, 0.3], [-0.22, 1.6], [0, STRIKE_B], [0.25, 0.1], [0.75, 0.3]]),
  legL: [0.12, 0, -0.05],
  kneeL: 0.25,
  armL: [-0.7, 0, -1.0],
  armR: [0.7, 0, 0.85],
  elbowL: -0.5,
  elbowR: -0.6,
  spine: 0.15,
  body: [0, 0, 0],
});
/** keepy-up touch pose: k = 0..1 */
export const TOUCH_A = -0.85, TOUCH_B = 0.55;
export const touchPose = (s: 1 | -1, k: number): Pose =>
  s === 1 ? { legR: [TOUCH_A * k, 0, 0], kneeR: TOUCH_B * k } : { legL: [TOUCH_A * k, 0, 0], kneeL: TOUCH_B * k };
export const touchPoint = (p: V3, ry: number, s: 1 | -1): V3 => add(fk(p, ry, TOUCH_A, TOUCH_B, s, [0, -0.8, 0.12]), [0, R, 0]);
export const headTop = (p: V3): V3 => [p[0], p[1] + 5.86 * MS + R, p[2] - 0.02];
export const forehead = (p: V3, ry: number): V3 => add(add(p, [0, 5.1 * MS, 0]), scl(fwd(ry), 0.29 + R));

/* ---------------- poses ---------------- */
export const idle = (t: number, mood = 0.3): Pose => ({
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
export const runP = (t: number, k = 1, sp = 12): Pose => {
  const ph = t * sp;
  return {
    legL: [-0.8 * Math.sin(ph) * k, 0, 0],
    legR: [0.8 * Math.sin(ph) * k, 0, 0],
    kneeL: (0.2 + 1.1 * Math.max(0, Math.sin(ph + 1.9))) * k,
    kneeR: (0.2 + 1.1 * Math.max(0, Math.sin(ph + 1.9 + Math.PI))) * k,
    armL: [0.75 * Math.sin(ph) * k, 0, -0.22],
    armR: [-0.75 * Math.sin(ph) * k, 0, 0.22],
    elbowL: -1.3 * k - 0.2,
    elbowR: -1.3 * k - 0.2,
    spine: 0.2 * k,
    head: [-0.12 * k, 0, 0],
    body: [0, 0, 0.04 * Math.sin(ph) * k],
  };
};
export const runBob = (t: number, k = 1, sp = 12) => 0.05 * Math.abs(Math.sin(t * sp)) * k;
export const FOCUS: Pose = { browL: -0.55, browR: -0.55, lid: 0.22, jaw: 0.05, look: [0, -0.1] };
export const WOW: Pose = { browL: 1, browR: 1, jaw: 0.55, lid: 0, pupil: 0.8 };
export const JOY: Pose = { browL: 0.7, browR: 0.7, jaw: 0.75, lid: 0.0 };
export const PANIC: Pose = { browL: 1, browR: 1, jaw: 0.85, lid: 0, lower: 0, pupil: 0.45 };

/* ---------------- the hero ---------------- */
export type Mus = { heat: number; pulse: number } | null;
export const Hero: React.FC<{
  pose: Pose; p: V3; ry?: number; rx?: number; t?: number; aura?: number; kit?: boolean; muscles?: Mus; ghost?: number; holdR?: React.ReactNode; holdL?: React.ReactNode; shadow?: boolean; sparks?: number; auraColor?: string; auraIris?: string; headWear?: React.ReactNode; sparkColor?: string;
}> = ({ pose, p, ry = 0, rx = 0, t = 0, aura = 0, kit = true, muscles = null, ghost = 0, holdR, holdL, shadow = true, sparks, auraColor = "#59c3ff", auraIris = "#9fe0ff", headWear, sparkColor = "#bfe8ff" }) => {
  const m = muscles;
  const pz: Pose = { ...pose, aura, irisColor: pose.irisColor ?? (aura > 0.45 ? auraIris : undefined), auraColor: pose.auraColor ?? auraColor };
  const sp = sparks ?? aura;
  return (
    <>
      <Skeleton
        pose={pz}
        position={p}
        rotation={[rx, ry, 0]}
        scale={MS}
        ghost={ghost}
        holdR={holdR}
        holdL={holdL}
        headWear={headWear}
        torsoWear={(kit || m) && <>{kit && <Jersey10 />}{m && <MuscleTorso heat={m.heat} pulse={m.pulse} />}</>}
        armWear={(kit || m) && <>{kit && <Sleeve10 />}{m && <MuscleLimb heat={m.heat} pulse={m.pulse} len={0.92} r={0.13} at={0.4} front={0.06} />}</>}
        hipWear={kit ? <ShortsHip color="#1b2a5a" /> : null}
        thighWear={(kit || m) && <>{kit && <ShortsLeg color="#1b2a5a" />}{m && <MuscleLimb heat={m.heat} pulse={m.pulse} len={0.85} r={0.17} at={0.5} front={0.07} />}</>}
        shinWear={(kit || m) && <>{kit && <SockBoot sock="#f4f4f4" boot="#101418" />}{m && <MuscleLimb heat={m.heat} pulse={m.pulse} len={0.8} r={0.12} at={0.35} front={-0.07} />}</>}
      />
      {shadow && ghost === 0 && <Shadow p={[p[0], 0, p[2] + 0.02]} r={0.55 / (1 + p[1] * 0.8)} o={0.7 / (1 + p[1] * 1.2)} sx={1.2} />}
      {sp > 0.01 && <Sparks t={t} n={90} box={[1.0, 2.2, 1.0]} center={[p[0], p[1] + 1.0, p[2]]} color={sparkColor} size={0.04} o={sp} seed="aura" speed={0.5} />}
      {aura > 0.01 && <Glow position={[p[0], p[1] + 1.1, p[2]]} color={auraColor} size={2.6} opacity={0.22 * aura} />}
    </>
  );
};

/* ---------------- characters ---------------- */
export const DEFS: Look[] = [
  { shirt: "#1d3fa8", shorts: "#f4f4f4", socks: "#1d3fa8", boots: "#111", skin: "#e8b48f", hair: "#3b2414", hairStyle: "buzz", num: null },
  { shirt: "#1d3fa8", shorts: "#f4f4f4", socks: "#1d3fa8", boots: "#111", skin: "#7a4e33", hair: "#0d0a08", hairStyle: "curly", num: null },
  { shirt: "#1d3fa8", shorts: "#f4f4f4", socks: "#1d3fa8", boots: "#e3e3e3", skin: "#f0c8a0", hair: "#b88a4a", hairStyle: "buzz", num: null, beard: true },
];
export const KEEPER: Look = { shirt: "#1fa35a", shorts: "#111318", socks: "#1fa35a", boots: "#111", skin: "#d9a27b", hair: "#2a1a10", hairStyle: "bald", num: null };
export const AGENT: Look = { shirt: "#1b2236", shorts: "#1b2236", socks: "#1b2236", boots: "#0b0b0d", skin: "#e6b896", hair: "#5a5a5e", hairStyle: "buzz", num: null, suit: true, beard: true };
export type Char = { p: V3; ry: number; pose: AP; rx?: number; rz?: number; look: Look };
export const stance = (t: number, seed = 0): AP => ({
  legL: -0.25, legR: 0.25, kneeL: 0.45, kneeR: 0.45, spreadL: 0.12, spreadR: 0.12, spine: 0.35,
  armL: [-0.3, 0, -0.55], armR: [-0.3, 0, 0.55], elbowL: -0.6, elbowR: -0.6, head: [-0.25, 0.1 * Math.sin(t * 2 + seed), 0], brow: -0.6, blink: blink(t, seed),
});
export const lunge = (k: number): AP => ({ legL: -1.0 * k, kneeL: 0.2, legR: 0.6 * k, kneeR: 0.4, spine: 0.45, armL: [-1.2 * k, 0, -0.8], armR: [0.4, 0, 0.9], elbowL: -0.3, elbowR: -0.4, jaw: 0.4 * k, brow: 0.6 });
export const People: React.FC<{ list: Char[] }> = ({ list }) => (
  <>
    {list.map((c, i) => (
      <Athlete key={i} look={c.look} pose={c.pose} position={c.p} ry={c.ry} rx={c.rx ?? 0} rz={c.rz ?? 0} />
    ))}
  </>
);

/* ---------------- environments ---------------- */
export const NightLights = () => (
  <>
    <ambientLight intensity={0.5} color="#c0cbff" />
    <hemisphereLight args={["#9fb0ff", "#1d3a1a", 0.7]} />
    <directionalLight position={[18, 30, 22]} intensity={2.3} color="#fffaf0" />
    <directionalLight position={[-20, 26, -18]} intensity={1.3} color="#e8eeff" />
  </>
);
export const DayLights = () => (
  <>
    <ambientLight intensity={0.55} color="#ffe3c4" />
    <hemisphereLight args={["#ffd8a8", "#284a1e", 0.6]} />
    <directionalLight position={[-22, 16, 14]} intensity={2.6} color="#ffd59e" />
    <directionalLight position={[15, 10, -10]} intensity={0.6} color="#a8c0ff" />
  </>
);
export type Hit = { x: number; y: number; dt: number; amp?: number } | null;
export const Field: React.FC<{ cam: Cam; t: number; night?: boolean; cheer?: number; hit?: Hit; grass?: V3 | null; flashes?: number; filter?: string; children: React.ReactNode }> = ({
  cam, t, night = true, cheer = 0.1, hit = null, grass = null, flashes, filter, children,
}) => (
  <Stage cam={cam} bg={night ? "#03050d" : "#e9a066"} fog={[70, 220]} fogColor={night ? "#060a18" : "#e9b48a"} filter={filter}>
    {night ? <NightLights /> : <DayLights />}
    {night ? <SkyDome top="#020309" mid="#0a1330" bot="#16204a" sunK={0} r={260} /> : <SkyDome top="#3b62a6" mid="#f1a56a" bot="#ffd39a" sun={[-0.6, 0.12, -0.5]} sunColor="#fff0c8" sunK={1.2} r={260} />}
    <Pitch gz={GZ} />
    <Goal position={[0, 0, GZ]} hit={hit} />
    <Stadium t={t} cheer={cheer} flashes={flashes ?? (night ? 0.3 : 0.03)} lights={night ? 1 : 0.5} />
    {grass && <Grass center={grass} />}
    {children}
  </Stage>
);
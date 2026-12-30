import React from "react";
import { random, useCurrentFrame, useVideoConfig } from "remotion";
import { Cam, V3, camLerp, clamp01, easeIn, easeInOut, easeOut, lerp, lerp3, seg, shake } from "../lib/util";
import { Stage } from "../three/Stage";
import { Pose, Skeleton } from "../three/Skeleton";
import { Bedroom, Clock, Glow } from "../three/Props";
import { Heart, Stars } from "../three/Organs";
import { SkyDome } from "../ep002/world/City";
import { Sparks } from "../c001/world/Props";
import {
  AP, Athlete, BALL_R, Ball, CR_LOOK, Confetti, Dirt, GOAL_D, Goal, Grass, Jersey, Look, MuscleLimb, MuscleTorso, Pitch, Shadow, ShortsHip, ShortsLeg, Sleeve,
  SockBoot, Stadium, canvasTex, hop, runA,
} from "./world/Football";

export type ShotProps = { from: number; dur: number };
const useT = (from: number) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const lt = frame / fps;
  return { lt, t: from + lt };
};
const R = BALL_R;
const GZ = -18;
const MS = 0.34;
const sh = (c: Cam, t: number, amp: number, seed = 1): Cam => {
  const s = shake(t, amp, seed);
  return { ...c, p: [c.p[0] + s[0], c.p[1] + s[1], c.p[2] + s[2]] };
};
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const scl = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
const fwd = (ry: number): V3 => [Math.sin(ry), 0, Math.cos(ry)];
const yaw = (a: V3, b: V3) => Math.atan2(b[0] - a[0], b[2] - a[2]);
const blink = (t: number, seed = 0) => {
  const ph = (t + seed) % 2.9;
  return ph < 0.12 ? Math.sin((ph / 0.12) * Math.PI) : 0;
};
/** smooth keyframe interpolation */
const kf = (t: number, keys: [number, number][]) => {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++)
    if (t < keys[i][0]) {
      const [a, va] = keys[i - 1], [b, vb] = keys[i];
      const u = (t - a) / (b - a);
      return va + (vb - va) * u * u * (3 - 2 * u);
    }
  return keys[keys.length - 1][1];
};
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
const mixA = mixP as unknown as (a: AP, b: AP, k: number) => AP;

/* ---------------- H404 forward kinematics (skeleton units → world) ---------------- */
const fk = (p: V3, ry: number, a: number, b: number, s: 1 | -1, pt: V3 = [0, -0.84, 0.2]): V3 => {
  const ky = 1.7 - 0.85 * Math.cos(a), kz = -0.85 * Math.sin(a);
  const c = a + b;
  const y = ky + pt[1] * Math.cos(c) - pt[2] * Math.sin(c);
  const z = kz + pt[1] * Math.sin(c) + pt[2] * Math.cos(c);
  const x = s * 0.27;
  return [p[0] + MS * (x * Math.cos(ry) + z * Math.sin(ry)), p[1] + MS * y, p[2] + MS * (-x * Math.sin(ry) + z * Math.cos(ry))];
};
/** where the ball sits relative to the root at the moment of a right-foot strike */
const STRIKE_A = -0.9, STRIKE_B = 0.3;
const strikeOffset = (ry: number): V3 => {
  const f = fk([0, 0, 0], ry, STRIKE_A, STRIKE_B, 1, [0, -0.84, 0.22]);
  const d = fwd(ry);
  return [f[0] + d[0] * R, R, f[2] + d[2] * R];
};
const rootForStrike = (ball: V3, ry: number): V3 => {
  const o = strikeOffset(ry);
  return [ball[0] - o[0], 0, ball[2] - o[2]];
};
const kickPose = (u: number): Pose => ({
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
const TOUCH_A = -0.85, TOUCH_B = 0.55;
const touchPose = (s: 1 | -1, k: number): Pose =>
  s === 1 ? { legR: [TOUCH_A * k, 0, 0], kneeR: TOUCH_B * k } : { legL: [TOUCH_A * k, 0, 0], kneeL: TOUCH_B * k };
const touchPoint = (p: V3, ry: number, s: 1 | -1): V3 => add(fk(p, ry, TOUCH_A, TOUCH_B, s, [0, -0.8, 0.12]), [0, R, 0]);
const headTop = (p: V3): V3 => [p[0], p[1] + 5.86 * MS + R, p[2] - 0.02];
const forehead = (p: V3, ry: number): V3 => add(add(p, [0, 5.1 * MS, 0]), scl(fwd(ry), 0.29 + R));

/* ---------------- poses ---------------- */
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
const runP = (t: number, k = 1, sp = 12): Pose => {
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
const runBob = (t: number, k = 1, sp = 12) => 0.05 * Math.abs(Math.sin(t * sp)) * k;
const FOCUS: Pose = { browL: -0.55, browR: -0.55, lid: 0.22, jaw: 0.05, look: [0, -0.1] };
const WOW: Pose = { browL: 1, browR: 1, jaw: 0.55, lid: 0, pupil: 0.8 };
const JOY: Pose = { browL: 0.7, browR: 0.7, jaw: 0.75, lid: 0.0 };
const PANIC: Pose = { browL: 1, browR: 1, jaw: 0.85, lid: 0, lower: 0, pupil: 0.45 };

/* ---------------- the hero ---------------- */
type Mus = { heat: number; pulse: number } | null;
export const Hero: React.FC<{
  pose: Pose; p: V3; ry?: number; rx?: number; t?: number; aura?: number; kit?: boolean; muscles?: Mus; ghost?: number; holdR?: React.ReactNode; holdL?: React.ReactNode; shadow?: boolean; sparks?: number;
}> = ({ pose, p, ry = 0, rx = 0, t = 0, aura = 0, kit = true, muscles = null, ghost = 0, holdR, holdL, shadow = true, sparks }) => {
  const m = muscles;
  const pz: Pose = { ...pose, aura, irisColor: pose.irisColor ?? (aura > 0.45 ? "#ffc23a" : undefined) };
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
        torsoWear={(kit || m) && <>{kit && <Jersey />}{m && <MuscleTorso heat={m.heat} pulse={m.pulse} />}</>}
        armWear={(kit || m) && <>{kit && <Sleeve />}{m && <MuscleLimb heat={m.heat} pulse={m.pulse} len={0.92} r={0.13} at={0.4} front={0.06} />}</>}
        hipWear={kit ? <ShortsHip /> : null}
        thighWear={(kit || m) && <>{kit && <ShortsLeg />}{m && <MuscleLimb heat={m.heat} pulse={m.pulse} len={0.85} r={0.17} at={0.5} front={0.07} />}</>}
        shinWear={(kit || m) && <>{kit && <SockBoot />}{m && <MuscleLimb heat={m.heat} pulse={m.pulse} len={0.8} r={0.12} at={0.35} front={-0.07} />}</>}
      />
      {shadow && ghost === 0 && <Shadow p={[p[0], 0, p[2] + 0.02]} r={0.55 / (1 + p[1] * 0.8)} o={0.7 / (1 + p[1] * 1.2)} sx={1.2} />}
      {sp > 0.01 && <Sparks t={t} n={90} box={[1.0, 2.2, 1.0]} center={[p[0], p[1] + 1.0, p[2]]} color="#ffc23a" size={0.04} o={sp} seed="aura" speed={0.5} />}
      {aura > 0.01 && <Glow position={[p[0], p[1] + 1.1, p[2]]} color="#ffb627" size={2.6} opacity={0.22 * aura} />}
    </>
  );
};

/* ---------------- characters ---------------- */
const DEFS: Look[] = [
  { shirt: "#1d3fa8", shorts: "#f4f4f4", socks: "#1d3fa8", boots: "#111", skin: "#e8b48f", hair: "#3b2414", hairStyle: "buzz", num: null },
  { shirt: "#1d3fa8", shorts: "#f4f4f4", socks: "#1d3fa8", boots: "#111", skin: "#7a4e33", hair: "#0d0a08", hairStyle: "curly", num: null },
  { shirt: "#1d3fa8", shorts: "#f4f4f4", socks: "#1d3fa8", boots: "#e3e3e3", skin: "#f0c8a0", hair: "#b88a4a", hairStyle: "buzz", num: null, beard: true },
];
const KEEPER: Look = { shirt: "#1fa35a", shorts: "#111318", socks: "#1fa35a", boots: "#111", skin: "#d9a27b", hair: "#2a1a10", hairStyle: "bald", num: null };
const AGENT: Look = { shirt: "#1b2236", shorts: "#1b2236", socks: "#1b2236", boots: "#0b0b0d", skin: "#e6b896", hair: "#5a5a5e", hairStyle: "buzz", num: null, suit: true, beard: true };
type Char = { p: V3; ry: number; pose: AP; rx?: number; rz?: number; look: Look };
const stance = (t: number, seed = 0): AP => ({
  legL: -0.25, legR: 0.25, kneeL: 0.45, kneeR: 0.45, spreadL: 0.12, spreadR: 0.12, spine: 0.35,
  armL: [-0.3, 0, -0.55], armR: [-0.3, 0, 0.55], elbowL: -0.6, elbowR: -0.6, head: [-0.25, 0.1 * Math.sin(t * 2 + seed), 0], brow: -0.6, blink: blink(t, seed),
});
const lunge = (k: number): AP => ({ legL: -1.0 * k, kneeL: 0.2, legR: 0.6 * k, kneeR: 0.4, spine: 0.45, armL: [-1.2 * k, 0, -0.8], armR: [0.4, 0, 0.9], elbowL: -0.3, elbowR: -0.4, jaw: 0.4 * k, brow: 0.6 });
const People: React.FC<{ list: Char[] }> = ({ list }) => (
  <>
    {list.map((c, i) => (
      <Athlete key={i} look={c.look} pose={c.pose} position={c.p} ry={c.ry} rx={c.rx ?? 0} rz={c.rz ?? 0} />
    ))}
  </>
);

/* ---------------- environments ---------------- */
const NightLights = () => (
  <>
    <ambientLight intensity={0.5} color="#c0cbff" />
    <hemisphereLight args={["#9fb0ff", "#1d3a1a", 0.7]} />
    <directionalLight position={[18, 30, 22]} intensity={2.3} color="#fffaf0" />
    <directionalLight position={[-20, 26, -18]} intensity={1.3} color="#e8eeff" />
  </>
);
const DayLights = () => (
  <>
    <ambientLight intensity={0.55} color="#ffe3c4" />
    <hemisphereLight args={["#ffd8a8", "#284a1e", 0.6]} />
    <directionalLight position={[-22, 16, 14]} intensity={2.6} color="#ffd59e" />
    <directionalLight position={[15, 10, -10]} intensity={0.6} color="#a8c0ff" />
  </>
);
type Hit = { x: number; y: number; dt: number; amp?: number } | null;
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
const ROOM_P: V3 = [1.0, 0, -1.2];
const Room: React.FC<{ cam: Cam; t: number; children: React.ReactNode; alarm?: number }> = ({ cam, t, children, alarm = 0 }) => (
  <Stage cam={cam} bg="#1a2140">
    <ambientLight intensity={0.55} color="#ffe2c6" />
    <directionalLight position={[4, 6, 3]} intensity={1.5} color="#ffe9d0" />
    <pointLight position={[3.6, 4.5, -4]} intensity={18} distance={12} color="#ffd9a6" />
    <Bedroom t={t} />
    <group position={[0.15, 1.45, -4.1]} rotation={[0, 0, alarm * 0.12 * Math.sin(t * 60)]}>
      <Clock hours={7} scale={0.2} glow={1 + alarm} />
    </group>
    {alarm > 0 && <Glow position={[0.15, 1.45, -3.9]} color="#ff5050" size={1.4} opacity={0.35 * alarm * (0.6 + 0.4 * Math.sin(t * 20))} />}
    <mesh position={[2.0, 0.01, -0.6]} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[1.6, 48]} />
      <meshStandardMaterial color="#8a3b4a" roughness={0.95} />
    </mesh>
    {children}
  </Stage>
);

/* ======================= PLAY 1 · HORA CINCO ======================= */
const P1 = { TS: 20.5, target: [-2.25, 1.82, GZ] as V3, arrive: 21.2 };
const p1Strike: V3 = [7.1, R, -14.4];
const p1Ry = yaw(p1Strike, [-1, 0, GZ]);
const play1 = (T: number) => {
  let hp: V3, hry: number, pose: Pose;
  let ball: V3, spin: V3;
  const defs: Char[] = [];
  const sp = 13;
  const dribble = (p: V3, ry: number, t: number): V3 => {
    const f = ((t * sp) / (2 * Math.PI)) % 1;
    return add(add(p, scl(fwd(ry), 0.42 + 0.32 * f)), [0, R, 0]);
  };
  if (T < 18.45) {
    // straight sprint + cut
    const z = 16 - (T - 13.5) * 2.85;
    const cut = seg(T, 17.0, 17.4, easeInOut);
    hp = [lerp(0, -1.5, cut), runBob(T, 1, sp), z];
    hry = Math.PI + Math.sin(cut * Math.PI) * 0.5;
    pose = mixP(runP(T, 1, sp), FOCUS, 1);
    if (T > 16.85 && T < 17.3) pose = mixP(pose, { legR: [-0.3, 0, -0.5], kneeR: 0.4, body: [0, 0, -0.15], spine: 0.35 }, Math.sin(seg(T, 16.85, 17.3) * Math.PI));
    ball = dribble([hp[0], 0, hp[2]], hry, T);
    ball[0] = lerp(ball[0], hp[0] - 0.15, cut * (1 - cut) * 2);
    spin = [-T * 18, 0, 0];
    // D1 cut victim
    const d1z = 6.4 - (T - 13.5) * 0.5;
    const lk = seg(T, 16.95, 17.3, easeOut), fall = seg(T, 17.25, 17.75, easeIn);
    defs.push({ look: DEFS[0], p: [0.25 + lk * 0.8, 0, d1z], ry: 0, rz: -fall * 1.35, pose: lk > 0 ? mixA(stance(T), lunge(1), lk) : stance(T) });
    defs.push({ look: DEFS[1], p: [-2.6 + (T - 13.5) * 0.15, 0, 2.6], ry: 0.3, pose: T < 17.4 ? stance(T, 2) : mixA(stance(T, 2), runA(T, 0.8), seg(T, 17.4, 17.7)) });
    defs.push({ look: DEFS[2], p: [2.4, 0, 0.8], ry: -0.4, pose: stance(T, 4) });
  } else {
    const a: V3 = [2.6, 0, -3.2];
    const rs = rootForStrike(p1Strike, p1Ry);
    const k = clamp01((T - 18.45) / (P1.TS - 18.45));
    const u = T - P1.TS;
    hp = u < 0 ? [lerp(a[0], rs[0], k), runBob(T, 1, 14), lerp(a[2], rs[2], k)] : add(rs, scl(fwd(p1Ry), Math.min(u, 0.6) * 1.5));
    hry = u < -0.35 ? yaw(a, rs) : p1Ry;
    if (u > -0.6 && u < -0.35) hry = lerp(yaw(a, rs), p1Ry, seg(u, -0.6, -0.35));
    pose = mixP(runP(T, 1 - seg(u, -0.35, -0.2), 14), FOCUS, 1);
    if (u > -0.5) pose = mixP(pose, kickPose(u), seg(u, -0.5, -0.3));
    if (u > 0.9) pose = mixP(pose, { ...JOY, armL: [-0.2, 0, -2.4], armR: [-0.2, 0, 2.4], elbowL: -0.3, elbowR: -0.3, spine: -0.15 }, seg(u, 0.9, 1.3, easeOut));
    if (u < -0.4) ball = dribble([hp[0], 0, hp[2]], hry, T);
    else if (u < 0) ball = lerp3(dribble([hp[0], 0, hp[2]], hry, P1.TS - 0.4), p1Strike, seg(u, -0.4, -0.1));
    else {
      const v = clamp01(u / (P1.arrive - P1.TS));
      const b = hop(p1Strike, P1.target, 0.9, v);
      b[2] += Math.sin(v * Math.PI) * 2.4; // curl
      b[0] += Math.sin(v * Math.PI) * -0.6;
      ball = v < 1 ? b : [P1.target[0], Math.max(R, P1.target[1] - 4.9 * (T - P1.arrive) ** 2 * 1.5), GZ - GOAL_D * 0.7];
    }
    spin = [-T * 25, T * 9, 0];
    // defenders being passed
    const d2k = seg(T, 19.05, 19.35, easeOut);
    defs.push({ look: DEFS[1], p: [4.9 + d2k * 0.6, 0, -8.2], ry: Math.PI * 0.1, rz: -seg(T, 19.3, 19.8, easeIn) * 1.3, pose: d2k > 0 ? mixA(stance(T, 1), lunge(1), d2k) : stance(T, 1) });
    const d3 = seg(T, 19.6, 20.3);
    defs.push({ look: DEFS[2], p: [lerp(5.0, 6.4, d3), 0, lerp(-11.2, -12.6, d3)], ry: lerp(-0.6, -2.4, d3), pose: d3 > 0 ? runA(T, 0.9) : stance(T, 3) });
  }
  // keeper
  const kd = seg(T, 20.7, 21.15, easeOut);
  const kx = lerp(0, 1.6, seg(T, 18.6, 20.5)) - kd * 3.1;
  const keeper: Char = {
    look: KEEPER, p: [kx, Math.sin(kd * Math.PI) * 0.5, GZ + 0.7], ry: 0, rz: kd * 1.25,
    pose: mixA(stance(T, 5), { armL: [0, 0, -2.6], armR: [0, 0, -0.6 + 2.0 * 0], elbowL: 0, elbowR: 0, legL: -0.2, legR: 0.3, brow: 0.8, jaw: 0.5 }, kd),
  };
  const hit: Hit = T > P1.arrive ? { x: P1.target[0], y: P1.target[1], dt: T - P1.arrive } : null;
  return { hp, hry, pose, ball, spin, defs, keeper, hit };
};
const PlayRender: React.FC<{ st: ReturnType<typeof play1>; t: number; aura?: number; trail?: number }> = ({ st, t, aura = 0.7, trail = 0 }) => (
  <>
    <Hero pose={{ ...st.pose, lid: (st.pose.lid ?? 0) + blink(t) * 0.8 }} p={st.hp} ry={st.hry} t={t} aura={aura} />
    {trail > 0 &&
      [1, 2].map((i) => (
        <Skeleton key={i} pose={{ ...runP(t - i * 0.06, 1, 13), aura: 1 }} position={add(st.hp, scl(fwd(st.hry), -0.38 * i))} rotation={[0, st.hry, 0]} scale={MS} ghost={0.55 + i * 0.18} />
      ))}
    <Ball p={st.ball} spin={st.spin} glow={aura * 0.15} />
    <People list={[...st.defs, st.keeper]} />
  </>
);

/* ======================= PLAY 2 · HORA DIEZ ======================= */
const tau2 = (T: number) => (T < 26.4 ? T : T < 28.6 ? 26.4 + (T - 26.4) * 0.35 : 27.17 + (T - 28.6));
const P2 = { take: 26.62, apex: 26.92, contact: 26.96, land: 27.26, run0: 23.25, hp0: [3.2, 0, -2.5] as V3, jumpAt: [0.6, 0, -10.6] as V3, target: [1.7, 0.55, GZ] as V3, inNet: 27.3 };
const cross0: V3 = [-23, 0.9, -12];
const play2 = (T: number) => {
  const τ = tau2(T);
  const ry2 = yaw(P2.hp0, P2.jumpAt);
  let hp: V3, pose: Pose, hry = ry2;
  const sp = 13;
  if (τ < P2.take) {
    const k = clamp01((τ - P2.run0) / (P2.take - P2.run0));
    hp = [lerp(P2.hp0[0], P2.jumpAt[0], k), runBob(τ, 1, sp), lerp(P2.hp0[2], P2.jumpAt[2], k)];
    pose = mixP(runP(τ, 1, sp), { ...FOCUS, head: [-0.3, -0.4, 0] }, 1);
    if (τ > P2.take - 0.15) pose = mixP(pose, { kneeL: 1.0, kneeR: 1.0, legL: [-0.5, 0, 0], legR: [-0.5, 0, 0], spine: 0.4, armL: [0.6, 0, -0.3], armR: [0.6, 0, 0.3] }, seg(τ, P2.take - 0.15, P2.take));
  } else {
    const u = clamp01((τ - P2.take) / (P2.land - P2.take));
    const y = 4 * 0.95 * u * (1 - u);
    hp = [P2.jumpAt[0], y, P2.jumpAt[2] - u * 0.3];
    hry = lerp(ry2, yaw(P2.jumpAt, [P2.target[0], 0, GZ]), seg(τ, P2.take, P2.contact));
    pose = {
      ...FOCUS,
      legL: [-0.5 + u * 0.4, 0, -0.1], legR: [0.3, 0, 0.1], kneeL: 0.9, kneeR: 1.4,
      armL: [-1.2, 0, -1.3], armR: [-1.2, 0, 1.3], elbowL: -0.4, elbowR: -0.4,
      spine: lerp(-0.35, 0.35, seg(τ, P2.contact - 0.08, P2.contact + 0.03)), head: [lerp(-0.3, 0.35, seg(τ, P2.contact - 0.08, P2.contact + 0.03)), 0, 0],
      jaw: 0.2,
    };
    if (τ > P2.land) pose = mixP(runP(τ, 0.5, 8), JOY, 1);
    if (τ > P2.land) hp = [P2.jumpAt[0], 0, P2.jumpAt[2] - 0.3 - (τ - P2.land) * 1.2];
  }
  // ball: cross → head → net
  const headPt = forehead([P2.jumpAt[0], 4 * 0.95 * ((P2.contact - P2.take) / (P2.land - P2.take)) * (1 - (P2.contact - P2.take) / (P2.land - P2.take)), P2.jumpAt[2] - 0.3 * ((P2.contact - P2.take) / (P2.land - P2.take))], yaw(P2.jumpAt, [P2.target[0], 0, GZ]));
  let ball: V3;
  if (τ < 25.4) ball = [cross0[0], R, cross0[2]];
  else if (τ < P2.contact) ball = hop([cross0[0], R, cross0[2]], headPt, 5.5, (τ - 25.4) / (P2.contact - 25.4));
  else if (τ < P2.inNet) ball = hop(headPt, P2.target, 0.05, (τ - P2.contact) / (P2.inNet - P2.contact));
  else ball = [P2.target[0], Math.max(R, P2.target[1] - 3 * (τ - P2.inNet)), GZ - GOAL_D * 0.75];
  const spin: V3 = [-τ * 14, τ * 6, 0];
  // defenders jumping too
  const dj = (d: number) => {
    const u = clamp01((τ - P2.take - d) / 0.55);
    return 4 * 0.42 * u * (1 - u);
  };
  const defs: Char[] = [
    { look: DEFS[0], p: [lerp(2.0, -0.05, clamp01((τ - 23.25) / 3.4)), dj(0.02), lerp(-5.0, -10.35, clamp01((τ - 23.25) / 3.4))], ry: Math.PI + 0.3, pose: τ < P2.take ? runA(τ, 1, 12) : { armL: [-2.4, 0, -0.3], armR: [-2.4, 0, 0.3], legL: -0.3, kneeL: 0.6, kneeR: 0.8, jaw: 0.5, brow: 0.5, head: [-0.4, 0, 0] } },
    { look: DEFS[1], p: [lerp(-1.8, 1.25, clamp01((τ - 23.25) / 3.4)), dj(0.06), lerp(-7.6, -10.9, clamp01((τ - 23.25) / 3.4))], ry: Math.PI - 0.4, pose: τ < P2.take ? runA(τ + 0.3, 1, 12) : { armL: [-2.2, 0, -0.4], armR: [-2.2, 0, 0.4], legR: -0.3, kneeL: 0.8, kneeR: 0.6, jaw: 0.5, brow: 0.5, head: [-0.45, 0, 0] } },
  ];
  const kd = seg(τ, 26.98, 27.3, easeOut);
  const keeper: Char = { look: KEEPER, p: [-0.4 + kd * 1.0, Math.sin(kd * Math.PI) * 0.35, GZ + 0.9], ry: 0, rz: -kd * 1.1, pose: mixA(stance(τ, 7), { armL: [0, 0, -0.6], armR: [0, 0, 2.6], elbowL: 0, elbowR: 0, jaw: 0.5, brow: 0.8 }, kd) };
  const hit: Hit = τ > P2.inNet ? { x: P2.target[0], y: P2.target[1] + 0.3, dt: τ - P2.inNet, amp: 0.7 } : null;
  return { hp, hry, pose, ball, spin, defs, keeper, hit, τ };
};

/* ======================= PLAY 3 · HORA VEINTITRÉS ======================= */
const P3 = { recv: 40.9, TS: 45.9, target: [2.45, 1.55, GZ] as V3, arrive: 46.85 };
const p3Strike: V3 = [1.2, R, -8.2];
const p3Ry = yaw(p3Strike, [P3.target[0], 0, GZ]);
const tau3 = (T: number) => (T < 46.6 ? T : 46.6 + (T - 46.6) * 0.4);
const play3 = (T: number) => {
  const τ = tau3(T);
  const sp = 12.5;
  const start: V3 = [0.2, 0, 8.5];
  const rs = rootForStrike(p3Strike, p3Ry);
  let hp: V3, hry: number, pose: Pose, ball: V3;
  const u = τ - P3.TS;
  if (τ < P3.recv) {
    hp = start;
    hry = Math.PI + 0.5 * seg(τ, 39.8, 40.6);
    pose = mixP(idle(τ, -0.2), { ...FOCUS, spine: 0.1, body: [0, 0, 0], legL: [-0.15, 0, -0.08], legR: [0.15, 0, 0.08] }, 1);
    pose.body = [0.02 * Math.sin(τ * 3), 0, 0];
    ball = hop([12, R, 4.5], add(start, [0.35, R, -0.5]), 0.4, (τ - 39.9) / (P3.recv - 39.9));
    if (τ < 39.9) ball = [12, R, 4.5];
  } else {
    const k = clamp01((τ - P3.recv) / (P3.TS - P3.recv));
    const dodge = Math.sin(seg(τ, 43.4, 44.0) * Math.PI) * -1.2;
    hp = u < 0 ? [lerp(start[0], rs[0], k) + dodge, runBob(τ, 1, sp), lerp(start[2], rs[2], k)] : add(rs, scl(fwd(p3Ry), Math.min(u, 0.5) * 1.4));
    hry = Math.PI + dodge * 0.25;
    if (u > -0.5) hry = lerp(hry, p3Ry, seg(u, -0.5, -0.3));
    pose = mixP(runP(τ, 1 - seg(u, -0.35, -0.2), sp), FOCUS, 1);
    if (u > -0.5) pose = mixP(pose, kickPose(u), seg(u, -0.5, -0.3));
    const f = ((τ * sp) / (2 * Math.PI)) % 1;
    const dr = add(add([hp[0], 0, hp[2]], scl(fwd(hry), 0.42 + 0.3 * f)), [0, R, 0]);
    if (u < -0.4) ball = dr;
    else if (u < 0) ball = lerp3(dr, p3Strike, seg(u, -0.4, -0.1));
    else {
      const v = clamp01(u / (P3.arrive - P3.TS));
      ball = v < 1 ? hop(p3Strike, P3.target, 0.55, v) : [P3.target[0], Math.max(R, P3.target[1] - 4 * (τ - P3.arrive) ** 2), GZ - GOAL_D * 0.7];
      if (v < 1) ball[0] += Math.sin(v * Math.PI) * 0.4;
    }
  }
  const spin: V3 = [-τ * 20, τ * 5, 0];
  const chase = (x0: number, z0: number, lag: number, look: Look, s: number): Char => {
    const k = clamp01((τ - P3.recv - lag) / (P3.TS - P3.recv));
    return { look, p: [lerp(x0, rs[0] + x0 * 0.3, k * 0.85), runBob(τ, 1, 11), lerp(z0, rs[2] + 2.4, k * 0.92)], ry: Math.PI + (rs[0] - x0) * 0.02, pose: τ > P3.recv + lag ? runA(τ + s, 1, 11) : stance(τ, s) };
  };
  const sl = seg(τ, 42.0, 42.35, easeOut);
  const defs: Char[] = [
    chase(-2.2, 10.5, 0.1, DEFS[1], 0.3),
    chase(2.8, 11.5, 0.25, DEFS[2], 0.9),
    { look: DEFS[0], p: [lerp(-1.2, 0.2, sl), sl * 0.05, lerp(2.0, 3.2, sl)], ry: Math.PI * 0.75, rx: -sl * 1.15, pose: sl > 0 ? { legL: -1.3, kneeL: 0, legR: 0.2, kneeR: 1.4, armL: [-0.5, 0, -1.2], armR: [0.3, 0, 1.3], jaw: 0.5, brow: 0.6 } : stance(τ, 6) },
  ];
  // D7 from the front, dodged
  const d7 = seg(τ, 43.3, 43.8, easeOut);
  defs.push({ look: DEFS[0], p: [lerp(1.4, 0.4, d7), 0, -3.6], ry: Math.PI + 3.14, rz: seg(τ, 43.7, 44.2, easeIn) * 1.2, pose: d7 > 0 ? mixA(stance(τ, 8), lunge(1), d7) : stance(τ, 8) });
  const kd = seg(τ, 46.45, 46.85, easeOut);
  const keeper: Char = { look: KEEPER, p: [lerp(0, -0.6, seg(τ, 44, 45.8)) + kd * 2.2, Math.sin(kd * Math.PI) * 0.6, GZ + 0.9], ry: 0, rz: -kd * 1.2, pose: mixA(stance(τ, 9), { armL: [0, 0, -0.6], armR: [0, 0, 2.7], elbowL: 0, elbowR: 0, jaw: 0.6, brow: 0.9 }, kd) };
  const hit: Hit = τ > P3.arrive ? { x: P3.target[0], y: P3.target[1], dt: τ - P3.arrive } : null;
  return { hp, hry, pose, ball, spin, defs, keeper, hit, τ };
};

/* ================================ SHOTS ================================ */

/* 1 · hook: impossible strike under the lights */
const H_BALL: V3 = [0.9, R, -6.6];
const H_TS = 0.85;
const H_TARGET: V3 = [2.35, 1.85, GZ];
export const A01: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const ry = Math.PI - 0.15;
  const rs = rootForStrike(H_BALL, ry);
  const u = lt - H_TS;
  const st = add(rs, [0.2, 0, 2.4]);
  const k = clamp01(lt / H_TS);
  const hp: V3 = u < 0 ? [lerp(st[0], rs[0], k), runBob(lt, 1, 13), lerp(st[2], rs[2], k)] : add(rs, scl(fwd(ry), Math.min(u, 0.5) * 1.2));
  let pose = mixP(runP(lt, 1 - seg(u, -0.35, -0.2), 13), FOCUS, 1);
  pose = mixP(pose, kickPose(u), seg(u, -0.5, -0.3));
  if (u > 0.55) pose = mixP(pose, { ...JOY, armL: [-0.3, 0, -2.3], armR: [-0.3, 0, 2.3], elbowL: -0.3, elbowR: -0.3, spine: -0.2, head: [-0.3, 0, 0] }, seg(u, 0.55, 0.9, easeOut));
  const arrive = H_TS + 0.5;
  const v = clamp01(u / 0.5);
  let ball: V3 = u < 0 ? H_BALL : hop(H_BALL, H_TARGET, 0.7, v);
  if (u > 0 && v < 1) ball[0] -= Math.sin(v * Math.PI) * 1.2;
  if (lt > arrive) ball = [H_TARGET[0], Math.max(R, H_TARGET[1] - 6 * (lt - arrive) ** 2), GZ - 1.3];
  const whip = seg(lt, H_TS - 0.05, H_TS + 0.45, easeInOut);
  const cam = sh(
    camLerp({ p: [-1.6, 0.75, -1.4], t: [0.9, 0.95, -6.5], fov: 46 }, { p: [-1.2, 1.2, -1.0], t: [1.6, 1.3, -15], fov: 44 }, whip),
    t,
    u > 0.45 && u < 0.9 ? 0.05 : 0.008,
  );
  return (
    <Field cam={cam} t={t} cheer={lt > arrive ? 1 : 0.2} hit={lt > arrive ? { x: H_TARGET[0], y: H_TARGET[1], dt: lt - arrive } : null} grass={[0.5, 0, -7]}>
      <Hero pose={pose} p={hp} ry={ry} t={t} aura={0.85} />
      <Ball p={ball} spin={[-lt * 30, lt * 8, 0]} glow={0.2} />
      <Dirt t={lt} t0={H_TS} p={H_BALL} dir={[0, 0, -1]} />
      {u > 0 && u < 0.5 && <Glow position={ball} color="#ffd27a" size={1.2} opacity={0.6} />}
      <Athlete look={KEEPER} position={[lerp(0, 2.0, seg(lt, 1.0, 1.4, easeOut)), Math.sin(seg(lt, 1.0, 1.4) * Math.PI) * 0.6, GZ + 0.8]} rz={-seg(lt, 1.0, 1.4) * 1.2} pose={mixA(stance(lt), { armL: [0, 0, -0.6], armR: [0, 0, 2.7], elbowL: 0, elbowR: 0 }, seg(lt, 1.0, 1.4))} />
    </Field>
  );
};

/* 2 · CR7 appears: high five, golden energy */
export const A02: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const up = seg(lt, 0.25, 0.85, easeOut);
  const hit = 0.95;
  const after = seg(lt, hit, hit + 0.3, easeOut);
  const cr: AP = mixA(
    { armL: [0, 0, -0.12], armR: [0, 0, 0.12], smile: 0.6, blink: blink(t, 1), head: [0, -0.3, 0] },
    { armR: [-2.6, 0, 0.4], elbowR: -0.25, smile: 0.9, jaw: 0.3, head: [-0.1, -0.15, 0], brow: 0.4 },
    up * (1 - seg(lt, 1.6, 2.0)),
  );
  const crP = seg(lt, 1.6, 2.0, easeOut);
  const cr2: AP = crP > 0 ? mixA(cr, { armR: [-1.45, 0.3, -0.25], elbowR: -0.1, smile: 1, jaw: 0.25, brow: 0.5, head: [0, -0.4, 0] }, crP) : cr;
  const aura = seg(lt, hit, hit + 0.6, easeOut);
  let pose = mixP(idle(t, 0.4), { armL: [-2.6, 0, -0.4], elbowL: -0.3, ...WOW, jaw: 0.3 }, up * (1 - seg(lt, 1.5, 1.9)));
  pose = mixP(pose, { armL: [-1.3, 0, -0.3], armR: [-1.3, 0, 0.3], elbowL: -1.2, elbowR: -1.2, look: [0, -0.7], head: [0.4, 0, 0], ...WOW, jaw: 0.6 }, seg(lt, 1.6, 2.0, easeOut));
  const cam = camLerp({ p: [0.1, 1.2, 5.2], t: [0, 1.45, 0], fov: 42 }, { p: [0.25, 1.3, 4.2], t: [0.1, 1.5, 0], fov: 40 }, seg(lt, 0, 2.75, easeInOut));
  return (
    <Field cam={sh(cam, t, after * (1 - seg(lt, hit + 0.3, hit + 0.8)) * 0.05)} t={t} cheer={0.6} grass={[0, 0, 0.5]}>
      <Athlete look={CR_LOOK} pose={cr2} position={[-0.62, 0, 0]} ry={0.55} />
      <Hero pose={pose} p={[0.62, 0, 0]} ry={-0.55} t={t} aura={aura} />
      {lt > hit && <Glow position={[0, 2.25, 0.3]} color="#ffd27a" size={4 * (1 - seg(lt, hit, hit + 0.6))} opacity={0.9 * (1 - seg(lt, hit, hit + 0.6))} />}
      <Sparks t={t} n={160} box={[2.4, 2.6, 1.6]} center={[0, 1.4, 0.3]} color="#ffd27a" size={0.03} o={after * 0.8} seed="hf" speed={0.4} />
    </Field>
  );
};

/* 3 · wake up: alarm, golden energy, 24:00:00 */
export const A03: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const rise = seg(lt, 0.25, 0.9, easeOut);
  const aura = seg(lt, 1.0, 1.9, easeInOut);
  const pose: Pose = {
    sit: 1, kneeL: -1.5, kneeR: -1.5, spine: lerp(-1.35, 0.05, rise),
    armL: [lerp(-0.2, -0.6, rise), 0, -0.4], armR: [lerp(-0.2, -0.6, rise), 0, 0.4], elbowL: -0.6, elbowR: -0.6,
    lid: lerp(0.85, 0, seg(lt, 0.15, 0.45)) + blink(t) * 0.5 * rise, jaw: lerp(0.05, 0.6, aura), browL: lerp(-0.2, 1, rise), browR: lerp(-0.2, 1, rise),
    look: [0, lerp(0.3, -0.5, aura)], head: [lerp(0, 0.25, aura), 0, 0], pupil: lerp(1, 0.75, aura),
  };
  if (aura > 0) Object.assign(pose, mixP(pose, { armL: [-1.4, 0.1, -0.2], armR: [-1.4, -0.1, 0.2], elbowL: -1.0, elbowR: -1.0 }, aura));
  const cam = camLerp({ p: [-1.2, 2.3, 1.4], t: [-2.6, 1.75, -3.4], fov: 44 }, { p: [-1.6, 2.05, 0.3], t: [-2.6, 1.8, -3.4], fov: 42 }, seg(lt, 0, 2.7, easeInOut));
  return (
    <Room cam={sh(cam, t, aura * (1 - seg(lt, 1.9, 2.4)) * 0.03)} t={t} alarm={1 - seg(lt, 0.9, 1.2)}>
      <Hero pose={pose} p={[-2.6, 0.79, -3.25]} t={t} kit={false} aura={aura} shadow={false} />
      <mesh position={[-2.6, 1.3, -1.4]}>
        <boxGeometry args={[2.6, 0.18, 2.6]} />
        <meshStandardMaterial color="#5b6ad8" roughness={0.9} />
      </mesh>
      {aura > 0 && aura < 1 && <Glow position={[-2.6, 1.2 + aura * 1.4, -3.6]} color="#ffd27a" size={2.2} opacity={0.7} />}
    </Room>
  );
};

/* 4 · hora 1: the ball rolls in, first touch */
const A04_TOUCH = 1.35;
export const A04: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const p = ROOM_P;
  const ft = touchPoint(p, 0, 1);
  const tk = Math.exp(-(((lt - A04_TOUCH) / 0.12) ** 2));
  const rest = seg(lt, 1.95, 2.2);
  let pose = mixP(idle(t, 0.2), { head: [0.45, 0, 0], look: [0, -0.8], browL: 0.6, browR: 0.6, jaw: 0.25 }, seg(lt, 0.4, 0.8));
  pose = mixP(pose, touchPose(1, tk), 1);
  pose = mixP(pose, { ...touchPose(1, 0.75), armL: [-0.3, 0, -0.9], armR: [-0.3, 0, 0.9], elbowL: -0.2, elbowR: -0.2, ...WOW, head: [0.35, 0, 0], look: [0, -0.7] }, rest);
  const foot0: V3 = [p[0] + 0.1, R, p[2] + 0.35];
  const balanced = add(fk(p, 0, TOUCH_A * 0.75, TOUCH_B * 0.75, 1, [0, -0.8, 0.12]), [0, R, 0]);
  let ball: V3;
  if (lt < 1.0) ball = lerp3([-2.6, R, 0.2], foot0, seg(lt, 0, 1.0, easeOut));
  else if (lt < A04_TOUCH) ball = lerp3(foot0, ft, seg(lt, 1.0, A04_TOUCH));
  else if (lt < 2.05) ball = hop(ft, balanced, 0.75, (lt - A04_TOUCH) / (2.05 - A04_TOUCH));
  else ball = balanced;
  const cam = camLerp({ p: [0.4, 0.55, 1.8], t: [0.9, 0.55, -1.2], fov: 46 }, { p: [0.0, 0.95, 1.4], t: [1.0, 0.95, -1.2], fov: 44 }, seg(lt, 1.3, 2.7, easeInOut));
  return (
    <Room cam={cam} t={t}>
      <Hero pose={pose} p={p} t={t} kit={false} aura={0.35} sparks={0.25} />
      <Ball p={ball} spin={[0, 0, lt < 1 ? lt * 14 : 14 - (lt - 1) * 10]} />
    </Room>
  );
};

/* 5 · keepy-ups */
const KEEPY: [number, 1 | -1 | 0][] = [[0.15, -1], [0.55, 1], [0.95, -1], [1.35, 1], [1.85, 0], [2.4, 1], [2.78, -1]];
export const A05: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const p = ROOM_P;
  const pts: V3[] = KEEPY.map(([, s]) => (s === 0 ? headTop(p) : touchPoint(p, 0, s)));
  const start = add(fk(p, 0, TOUCH_A * 0.75, TOUCH_B * 0.75, 1, [0, -0.8, 0.12]), [0, R, 0]);
  let ball: V3 = start;
  const keys: [number, V3][] = [[0, start], ...KEEPY.map(([tt], i) => [tt, pts[i]] as [number, V3])];
  for (let i = 0; i < keys.length - 1; i++) {
    const [a, pa] = keys[i], [b, pb] = keys[i + 1];
    if (lt >= a && lt < b) ball = hop(pa, pb, pb[1] > 1 || pa[1] > 1 ? 0.45 : 0.55, (lt - a) / (b - a));
  }
  const last = keys[keys.length - 1];
  if (lt >= last[0]) ball = hop(last[1], [p[0] + 0.1, 1.05, p[2] + 0.6], 0.7, (lt - last[0]) / 0.45);
  let pose = mixP(idle(t, 0.5), { ...WOW, armL: [-0.2, 0, -0.75], armR: [-0.2, 0, 0.75], elbowL: -0.3, elbowR: -0.3, head: [0.3, 0, 0], look: [0, -0.5] }, 1);
  KEEPY.forEach(([tt, s]) => {
    const k = Math.exp(-(((lt - tt) / 0.11) ** 2));
    if (s !== 0) pose = mixP(pose, touchPose(s, k), 1);
    else pose = mixP(pose, { head: [-0.45, 0, 0], look: [0, 0.7], spine: -0.1 }, Math.exp(-(((lt - tt) / 0.2) ** 2)));
  });
  const end = seg(lt, 2.85, 3.1, easeOut);
  pose = mixP(pose, { ...JOY, head: [0, 0.2, 0], look: [0.2, 0], armR: [-1.2, 0, 0.5], elbowR: -1.6 }, end);
  const ang = lerp(0.5, -0.8, seg(lt, 0, 3.1, easeInOut));
  const cam: Cam = { p: [p[0] + Math.sin(ang) * 2.5, 1.05 + 0.15 * Math.sin(lt), p[2] + Math.cos(ang) * 2.5], t: [p[0], 1.0, p[2]], fov: 46 };
  return (
    <Room cam={cam} t={t}>
      <Hero pose={pose} p={p} t={t} kit={false} aura={0.4} sparks={0.3} />
      <Ball p={ball} spin={[-lt * 12, 0, 0]} />
    </Room>
  );
};

/* 6 · hora 5: sprint with the ball */
export const A06: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const st = play1(t);
  const h = st.hp;
  const cam = sh({ p: [h[0] + 1.5 - lt * 0.2, 0.85, h[2] - 4.2 + lt * 0.3], t: [h[0], 0.85, h[2] - 0.3], fov: 44 }, t, 0.012);
  return (
    <Field cam={cam} t={t} night={false} cheer={0.15} grass={[h[0], 0, h[2] - 1.5]}>
      <PlayRender st={st} t={t} trail={1} />
    </Field>
  );
};
/* 7 · the cut */
export const A07: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const st = play1(t);
  const h = st.hp;
  const cam = { p: [5.2, 1.0, h[2] - 0.8 - lt * 0.2] as V3, t: [h[0] - 0.3, 0.8, h[2] - 0.6] as V3, fov: 38 };
  return (
    <Field cam={sh(cam, t, 0.01)} t={t} night={false} cheer={0.3} grass={[0, 0, 4.5]}>
      <PlayRender st={st} t={t} trail={1} />
      <Dirt t={t} t0={17.05} p={[h[0], 0.05, h[2]]} dir={[1, 0, 0]} seed="cut" />
      <Dirt t={t} t0={17.5} p={[1.05, 0.05, 4.6]} dir={[1, 0, 0]} seed="fall" n={34} />
    </Field>
  );
};
/* 8 · past two defenders, tight-angle shot */
export const A08: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const st = play1(t);
  const h = st.hp;
  const back = seg(t, P1.TS - 0.2, P1.TS + 0.4, easeInOut);
  const cam = camLerp(
    { p: [h[0] - 1.4, 1.9, h[2] + 4.2], t: [h[0] - 0.4, 1.0, h[2] - 1.2], fov: 48 },
    { p: [h[0] + 1.6, 1.6, h[2] + 2.2], t: [-1.5, 1.2, GZ], fov: 42 },
    back,
  );
  return (
    <Field cam={sh(cam, t, 0.01 + back * 0.02)} t={t} night={false} cheer={0.4} grass={[h[0], 0, h[2] - 1]}>
      <PlayRender st={st} t={t} trail={1 - back} />
      <Dirt t={t} t0={P1.TS} p={p1Strike} dir={[-1, 0, -0.3]} seed="s1" />
      {lt > 0 && <Glow position={st.ball} color="#ffd27a" size={0.8} opacity={0.5 * back} />}
    </Field>
  );
};
/* 9 · goal from behind the net + slow replay */
export const A09: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const replay = lt > 1.1;
  const T = replay ? 20.85 + (lt - 1.1) * 0.38 : t;
  const st = play1(T);
  const cam: Cam = replay
    ? camLerp({ p: [-5.8, 0.9, GZ + 5.5], t: [-1.5, 1.4, GZ], fov: 36 }, { p: [-5.0, 1.1, GZ + 4.5], t: [-2.2, 1.6, GZ - 0.3], fov: 30 }, seg(lt, 1.1, 2.25))
    : { p: [-2.0, 1.4, GZ - 3.3], t: [-1.3, 1.25, GZ + 6], fov: 52 };
  return (
    <Field cam={sh(cam, t, !replay && T > P1.arrive ? 0.03 : 0.004)} t={t} night={false} cheer={T > P1.arrive ? 1 : 0.3} hit={st.hit} filter={replay ? "saturate(0.55) contrast(1.15) sepia(0.15)" : undefined}>
      <PlayRender st={st} t={T} aura={0.6} />
    </Field>
  );
};

/* 10 · hora 10: the cross */
export const A10: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const st = play2(t);
  const h = st.hp;
  const cam = camLerp({ p: [h[0] + 7.5, 3.4, h[2] + 4.5], t: [h[0] - 1.5, 0.9, h[2] - 2.5], fov: 42 }, { p: [h[0] + 6.0, 2.6, h[2] + 3.0], t: [h[0] - 3, 1.6, h[2] - 1.5], fov: 44 }, seg(lt, 1.6, 2.65, easeInOut));
  return (
    <Field cam={sh(cam, t, 0.008)} t={t} night={false} cheer={0.3} grass={[h[0], 0, h[2]]}>
      <PlayRender st={st} t={st.τ} aura={0.75} />
    </Field>
  );
};
/* 11 · the jump (slow motion) */
export const A11: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const st = play2(t);
  const h = P2.jumpAt;
  const cam = camLerp({ p: [h[0] + 3.8, 0.45, h[2] + 4.4], t: [h[0], 1.9, h[2] - 0.5], fov: 50 }, { p: [h[0] + 3.3, 0.6, h[2] + 3.6], t: [h[0], 2.4, h[2] - 0.6], fov: 48 }, seg(lt, 0.3, 2.4, easeInOut));
  return (
    <Field cam={cam} t={t} night={false} cheer={0.3} grass={[h[0], 0, h[2]]} filter="contrast(1.08) saturate(1.1)">
      <PlayRender st={st} t={st.τ} aura={0.9} />
      {st.τ > P2.contact - 0.01 && st.τ < P2.contact + 0.08 && <Glow position={st.ball} color="#fff2c0" size={2.5} opacity={0.8} />}
    </Field>
  );
};
/* 12 · header into the net */
export const A12: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const st = play2(t);
  const cam: Cam = camLerp({ p: [5.6, 1.5, -9.0], t: [0.3, 1.0, -14.5], fov: 50 }, { p: [5.2, 1.6, -8.4], t: [0.3, 1.0, -14.5], fov: 48 }, seg(lt, 0, 2.1));
  return (
    <Field cam={sh(cam, t, st.hit && st.hit.dt < 0.4 ? 0.03 : 0.006)} t={t} night={false} cheer={st.hit ? 1 : 0.4} hit={st.hit}>
      <PlayRender st={st} t={st.τ} aura={0.7} />
    </Field>
  );
};

/* 13 · exhaustion */
const tired = (t: number, k: number): Pose => {
  const br = Math.sin(t * 9);
  return {
    spine: 0.75 * k + br * 0.05 * k, head: [-0.45 * k + br * 0.06, 0, 0], jaw: 0.35 + 0.25 * (0.5 + 0.5 * br), lid: 0.45 * k + blink(t) * 0.4, lower: 0.4 * k, browL: 0.4, browR: 0.4,
    armL: [-0.55 * k, 0, -0.35], armR: [-0.55 * k, 0, 0.35], elbowL: -0.25, elbowR: -0.25,
    legL: [-0.12 * k + 0.03 * Math.sin(t * 31), 0, -0.1], legR: [-0.12 * k + 0.03 * Math.sin(t * 29 + 1), 0, 0.1], kneeL: 0.35 * k + 0.05 * Math.sin(t * 33), kneeR: 0.35 * k + 0.05 * Math.sin(t * 27),
    look: [0, -0.4], bags: 0.4 * k, red: 0.3 * k,
  };
};
const TP: V3 = [0.6, 0, -9.5];
export const A13: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const k = seg(lt, 0, 1.0, easeOut);
  const pose = mixP(mixP(runP(t, 0.6 * (1 - k), 8), JOY, 1 - k), tired(t, 1), k);
  const p: V3 = [TP[0], -0.04 * k * Math.abs(Math.sin(t * 9)), TP[2]];
  const cam = camLerp({ p: [TP[0] + 2.7, 1.4, TP[2] + 3.9], t: [TP[0], 1.0, TP[2]], fov: 44 }, { p: [TP[0] + 2.1, 1.25, TP[2] + 3.1], t: [TP[0], 0.95, TP[2]], fov: 42 }, seg(lt, 0, 2.6, easeInOut));
  return (
    <Field cam={cam} t={t} night={false} cheer={0.15} grass={[TP[0], 0, TP[2]]}>
      <Hero pose={pose} p={p} ry={-0.35} t={t} aura={0.7 * (1 - seg(lt, 0.5, 2.4))} />
      <Ball p={[TP[0] - 1.2, R, TP[2] + 0.8]} spin={[0, 0.3, 0]} />
      {Array.from({ length: 6 }).map((_, i) => {
        const ph = (lt * 1.4 + i / 6) % 1;
        return (
          <mesh key={i} position={[TP[0] + (random(`sw${i}`) - 0.5) * 0.5, 1.75 - ph * 1.1, TP[2] + 0.25]} scale={[0.025, 0.04, 0.025]}>
            <sphereGeometry args={[1, 10, 8]} />
            <meshPhysicalMaterial color="#cfefff" transmission={0.6} roughness={0.05} transparent opacity={0.85 * (1 - ph) * k} />
          </mesh>
        );
      })}
    </Field>
  );
};
/* 14 · anatomy view: overloaded muscles + heartbeat */
export const A14: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const bpm = 150 + lt * 10;
  const ph = (t * bpm) / 60;
  const pulse = Math.max(0, Math.sin(ph * Math.PI * 2)) ** 6;
  const heat = seg(lt, 0.3, 3.0);
  const pose = tired(t, 1);
  const shk = seg(lt, 1.5, 3.5);
  pose.legL = [-0.12 + 0.07 * shk * Math.sin(t * 40), 0, -0.1];
  pose.legR = [-0.12 + 0.07 * shk * Math.sin(t * 37), 0, 0.1];
  pose.xray = 0.35;
  const cam = camLerp({ p: [TP[0] + 1.3, 1.5, TP[2] + 3.6], t: [TP[0], 1.05, TP[2]], fov: 44 }, { p: [TP[0] + 0.9, 1.35, TP[2] + 2.8], t: [TP[0], 1.0, TP[2]], fov: 42 }, seg(lt, 0, 3.8, easeInOut));
  return (
    <Field cam={sh(cam, t, pulse * 0.012)} t={t} night={false} cheer={0.1} grass={[TP[0], 0, TP[2]]} filter={`saturate(${0.6 + pulse * 0.3}) brightness(${0.75 + pulse * 0.12})`}>
      <Hero pose={pose} p={TP} ry={-0.35} t={t} kit={false} muscles={{ heat, pulse }} />
      <group position={[TP[0] + 0.02, 0.98, TP[2] + 0.22]} rotation={[0, -0.35, 0]}>
        <Heart t={t} scale={0.09} bpm={bpm} glow={1.5} />
      </group>
    </Field>
  );
};

/* 15 · hora 23: the stadium */
export const A15: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const st = play3(t);
  const h = st.hp;
  const k = seg(lt, 0, 3.4, easeInOut);
  const cam = camLerp({ p: [8, 24, 34], t: [0, 2, 2], fov: 48 }, { p: [h[0] + 1.2, 1.25, h[2] - 2.6], t: [h[0], 1.15, h[2]], fov: 42 }, k);
  return (
    <Field cam={cam} t={t} cheer={0.55} flashes={0.4} grass={[h[0], 0, h[2]]}>
      <PlayRender st={st} t={t} aura={0.35} />
    </Field>
  );
};
/* 16 · receives the ball, starts the run */
export const A16: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const st = play3(t);
  const h = st.hp;
  const cam = sh({ p: [h[0] + 6.0, 1.3, h[2] - 0.6 - lt * 0.2], t: [h[0] - 0.2, 0.95, h[2] - 0.8], fov: 40 }, t, 0.01);
  return (
    <Field cam={cam} t={t} cheer={0.65} grass={[h[0], 0, h[2]]}>
      <PlayRender st={st} t={t} aura={0.35} trail={seg(lt, 0.5, 1.0)} />
      <Dirt t={t} t0={42.2} p={[0.2, 0.05, 3.0]} dir={[0, 0, -1]} seed="sl" n={40} />
    </Field>
  );
};
/* 17 · close-ups: boots → eyes → behind */
export const A17: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const st = play3(t);
  const h = st.hp;
  const f = fwd(st.hry);
  let cam: Cam;
  let filter: string | undefined;
  if (lt < 0.8) cam = { p: [h[0] + 0.9, 0.22, h[2] - 1.0], t: [h[0], 0.12, h[2] - 0.15], fov: 44 };
  else if (lt < 1.6) {
    cam = { p: add(add(h, scl(f, 2.5)), [0.2, 1.85, 0]), t: add(add(h, scl(f, 0.3)), [0, 1.65, 0]), fov: 30 };
    filter = "contrast(1.1)";
  } else cam = { p: [h[0] + 0.4, 1.35, h[2] + 2.6], t: [h[0], 0.9, h[2] - 6], fov: 48 };
  const pose = lt >= 0.8 && lt < 1.6 ? { ...st.pose, browL: -0.8, browR: -0.8, lid: 0.25, irisColor: "#ffc23a", pupil: 0.7 } : st.pose;
  return (
    <Field cam={sh(cam, t, lt < 0.8 ? 0.02 : 0.008)} t={t} cheer={0.7} grass={[h[0], 0, h[2] - 1]} filter={filter}>
      <PlayRender st={{ ...st, pose }} t={t} aura={0.45} />
    </Field>
  );
};
/* 18 · the strike, seen from inside the goal */
export const A18: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const st = play3(t);
  const cam: Cam = camLerp({ p: [1.5, 0.75, GZ - 1.2], t: [1.0, 0.9, -8], fov: 40 }, { p: [1.8, 0.8, GZ - 1.0], t: [1.4, 1.0, -9], fov: 34 }, seg(lt, 0, 1.5));
  return (
    <Field cam={sh(cam, t, t > P3.TS && t < P3.TS + 0.4 ? 0.03 : 0.006)} t={t} cheer={0.8}>
      <PlayRender st={st} t={t} aura={0.8} />
      <Dirt t={t} t0={P3.TS} p={p3Strike} seed="s3" />
      {t > P3.TS && <Glow position={st.ball} color="#ffd27a" size={0.9} opacity={0.6} />}
    </Field>
  );
};
/* 19 · GOAL in slow motion */
export const A19: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const st = play3(t);
  const scored = st.τ > P3.arrive;
  const cam: Cam = camLerp({ p: [7.5, 1.4, GZ + 3.0], t: [2.0, 1.4, GZ], fov: 36 }, { p: [6.4, 1.6, GZ + 4.5], t: [1.5, 1.4, GZ], fov: 44 }, seg(lt, 0.5, 1.25, easeOut));
  return (
    <Field cam={sh(cam, t, scored ? 0.04 * (1 - seg(st.τ, P3.arrive, P3.arrive + 0.5)) : 0.004)} t={t} cheer={scored ? 1 : 0.8} flashes={scored ? 0.8 : 0.4} hit={st.hit}>
      <PlayRender st={st} t={st.τ} aura={0.8} />
      <Confetti t={t} t0={47.2} center={[2, 0, GZ + 2]} n={200} box={[10, 6, 6]} />
    </Field>
  );
};
/* 20 · SIUUU */
const SIU_P: V3 = [5, 0, -6.2];
const siuPose = (k: number, t: number): Pose => ({
  legL: [0, 0, -0.38 * k], legR: [0, 0, 0.38 * k], kneeL: 0.25 * k, kneeR: 0.25 * k,
  armL: [0.25 * k, 0, -0.6 * k], armR: [0.25 * k, 0, 0.6 * k], elbowL: -0.05, elbowR: -0.05, spine: -0.28 * k, head: [-0.3 * k, 0, 0],
  jaw: 0.85 * k, browL: 0.8, browR: 0.8, lid: blink(t) * 0.5,
});
const siuA = (k: number): AP => ({ legL: 0, legR: 0, spreadL: 0.3 * k, spreadR: 0.3 * k, kneeL: 0.2 * k, kneeR: 0.2 * k, armL: [0.25 * k, 0, -0.65 * k], armR: [0.25 * k, 0, 0.65 * k], elbowL: -0.05, elbowR: -0.05, spine: -0.25 * k, head: [-0.3 * k, 0, 0], jaw: 0.7 * k, smile: 0.6, brow: 0.6 });
const siuJump = (lt: number, t0: number) => {
  const u = clamp01((lt - t0) / 0.6);
  return { y: 4 * 0.75 * u * (1 - u), spin: seg(lt, t0, t0 + 0.6, easeInOut) * Math.PI, landed: lt > t0 + 0.6 };
};
export const A20: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const J0 = 0.95;
  const run = clamp01(lt / J0);
  const j = siuJump(lt, J0);
  const hp: V3 = [SIU_P[0], runBob(lt, 1 - run * 0.0, 12) * (lt < J0 ? 1 : 0) + j.y, SIU_P[2] - run * 4.2];
  let pose = lt < J0 ? mixP(runP(lt, 1, 12), JOY, 1) : mixP({ legL: [-0.4, 0, -0.1], legR: [-0.4, 0, 0.1], kneeL: 1.2, kneeR: 1.2, armL: [-0.4, 0, -1.4], armR: [-0.4, 0, 1.4], jaw: 0.6 }, siuPose(1, t), seg(lt, J0 + 0.45, J0 + 0.7, easeOut));
  if (j.landed) pose = mixP(pose, { kneeL: 0.25, kneeR: 0.25 }, 1 - seg(lt, J0 + 0.6, J0 + 0.75));
  const ry = Math.PI + j.spin;
  // CR celebrates alongside (fictional simulation)
  const j2 = siuJump(lt, J0 + 0.1);
  const crIn = seg(lt, 0.2, 1.05);
  const crP: V3 = [SIU_P[0] + 1.6, j2.y, SIU_P[2] - 0.6 - crIn * 4.2];
  const crPose: AP = lt < J0 + 0.1 ? { ...runA(lt + 0.2, 1, 11), smile: 1, jaw: 0.4 } : mixA({ legL: -0.4, legR: -0.4, kneeL: 1.1, kneeR: 1.1, armL: [-0.4, 0, -1.3], armR: [-0.4, 0, 1.3], smile: 1 }, siuA(1), seg(lt, J0 + 0.55, J0 + 0.8, easeOut));
  const cam = camLerp({ p: [SIU_P[0] + 0.6, 1.25, SIU_P[2] + 2.8], t: [SIU_P[0] + 0.4, 1.1, SIU_P[2] - 4], fov: 44 }, { p: [SIU_P[0] + 0.5, 1.05, SIU_P[2] + 0.2], t: [SIU_P[0] + 0.75, 1.3, SIU_P[2] - 4.6], fov: 50 }, seg(lt, 0.3, 1.6, easeInOut));
  const boom = lt > J0 + 0.6;
  return (
    <Field cam={sh(cam, t, boom ? 0.025 * (1 - seg(lt, J0 + 0.6, J0 + 1.2)) : 0.008)} t={t} cheer={1} flashes={0.9}>
      <Hero pose={pose} p={hp} ry={ry} t={t} aura={0.9} />
      <Athlete look={CR_LOOK} pose={crPose} position={crP} ry={Math.PI + j2.spin} />
      <Ball p={[2.5, R, GZ - 1.1]} />
      <Confetti t={t} t0={from + J0 + 0.55} center={[SIU_P[0], 0, SIU_P[2] - 4]} n={300} box={[8, 6, 7]} />
      {boom && <Glow position={[hp[0], 1.0, hp[2]]} color="#ffd27a" size={6 * (1 - seg(lt, J0 + 0.6, J0 + 1.3))} opacity={0.6} />}
    </Field>
  );
};
/* 21 · time slows: the last seconds */
const FINAL_P: V3 = [SIU_P[0], 0, SIU_P[2] - 4.2];
export const A21: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const slow = 50.2 + lt * 0.12;
  const pose = siuPose(1, slow);
  const cam = camLerp({ p: [FINAL_P[0] + 0.5, 1.3, FINAL_P[2] + 3.4], t: [FINAL_P[0] + 0.2, 1.65, FINAL_P[2]], fov: 44 }, { p: [FINAL_P[0] + 0.25, 1.5, FINAL_P[2] + 2.3], t: [FINAL_P[0], 1.8, FINAL_P[2]], fov: 42 }, seg(lt, 0, 1.7, easeInOut));
  return (
    <Field cam={cam} t={slow} cheer={0.9} flashes={0.6} filter={`saturate(${1 - seg(lt, 0, 1.0) * 0.6}) contrast(1.1)`}>
      <Hero pose={pose} p={FINAL_P} ry={0} t={slow} aura={0.9 + 0.1 * Math.sin(t * 30)} />
      <Athlete look={CR_LOOK} pose={siuA(1)} position={[FINAL_P[0] + 1.6, 0, FINAL_P[2] - 0.6]} ry={0} />
      <Confetti t={slow} t0={48.2} center={[SIU_P[0], 0, SIU_P[2] - 4]} n={300} box={[8, 6, 7]} />
    </Field>
  );
};
/* 22 · 00:00:00 — the power drains away */
const ZERO = 52.77;
export const A22: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const z = t - ZERO;
  const drain = seg(z, 0, 0.9, easeIn);
  const look = seg(z, 0.6, 1.1, easeOut);
  let pose = mixP(siuPose(1, t), { ...idle(t, 0.5), jaw: 0.3 }, seg(z, 0.15, 0.6));
  pose = mixP(pose, { armL: [-1.2, 0.3, -0.2], armR: [-1.2, -0.3, 0.2], elbowL: -1.4, elbowR: -1.4, head: [0.45, 0, 0], look: [0, -0.8], browL: 1, browR: 1, jaw: 0.4, pupil: 0.7 }, look);
  const crFade = seg(z, 0.1, 1.2);
  const cam = camLerp({ p: [FINAL_P[0] + 0.3, 1.45, FINAL_P[2] + 2.5], t: [FINAL_P[0], 1.8, FINAL_P[2]], fov: 42 }, { p: [FINAL_P[0] + 0.9, 1.35, FINAL_P[2] + 3.2], t: [FINAL_P[0] + 0.3, 1.55, FINAL_P[2]], fov: 44 }, seg(lt, 0.8, 2.3, easeInOut));
  return (
    <Field cam={sh(cam, t, z > 0 && z < 0.4 ? 0.02 : 0.003)} t={t} cheer={0.9 * (1 - seg(z, 0, 0.5)) + 0.1} flashes={0.3} filter={z > 0 ? `saturate(${0.4 + seg(z, 0.3, 1.4) * 0.6})` : "saturate(0.4) contrast(1.1)"}>
      <Hero pose={pose} p={FINAL_P} ry={0} t={t} aura={1 - drain} sparks={z > 0 ? 0 : 1} />
      {z > 0 && <Sparks t={z * 6} n={220} box={[1.2, 3, 1.2]} center={[FINAL_P[0], 1.5 + z * 1.5, FINAL_P[2]]} color="#ffc23a" size={0.05} o={1 - seg(z, 0.6, 1.4)} seed="drain" speed={0.6} />}
      {crFade < 1 && <Athlete look={CR_LOOK} pose={siuA(1 - crFade)} position={[FINAL_P[0] + 1.6, 0, FINAL_P[2] - 0.6]} ry={-crFade * 0.6} scale={1 - crFade * 0.999} />}
      {z > 0 && crFade < 1 && <Sparks t={z * 4} n={180} box={[1, 2.2, 1]} center={[FINAL_P[0] + 1.6, 1.0 + z, FINAL_P[2] - 0.6]} color="#ffd27a" size={0.05} o={1 - crFade} seed="crf" speed={0.5} />}
    </Field>
  );
};
/* 23 · back to normal: trip & fall */
export const A23: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const P: V3 = [FINAL_P[0], 0, FINAL_P[2]];
  const swing = seg(lt, 0.45, 0.65, easeIn);
  const fall = seg(lt, 0.6, 1.0, easeIn);
  let pose = mixP(idle(t, 0.6), { look: [0.6, -0.6], head: [0.3, 0.3, 0] }, seg(lt, 0, 0.3));
  pose = mixP(pose, { legR: [-1.6, 0, 0], kneeR: 0, armL: [-1.2, 0, -1.0], armR: [-0.8, 0, 1.2], spine: -0.3, jaw: 0.4, ...WOW }, swing);
  pose = mixP(pose, { legL: [-0.6, 0, 0], legR: [-1.5, 0, 0], kneeL: 0.2, armL: [-2.6, 0, -0.6], armR: [-2.6, 0, 0.6], ...PANIC }, fall);
  const ball: V3 = lt < 0.62 ? lerp3([P[0] + 2.2, R, P[2] + 0.6], [P[0] + 0.12, R, P[2] + 0.35], seg(lt, 0, 0.62)) : [P[0] + 0.12 - (lt - 0.62) * 1.6, R, P[2] + 0.35 + (lt - 0.62) * 0.4];
  const cam = { p: [P[0] + 2.4, 0.9, P[2] + 2.4] as V3, t: [P[0] + 0.2, 0.6, P[2]] as V3, fov: 42 };
  return (
    <Field cam={sh(cam, t, fall > 0.95 && lt < 1.15 ? 0.03 : 0.004)} t={t} cheer={0.15} flashes={0.1}>
      <Hero pose={pose} p={[P[0], 0.02 * fall, P[2]]} ry={0.6} rx={-1.35 * fall} t={t} />
      <Ball p={ball} spin={[0, 0, -lt * 12]} />
      {fall >= 1 && <Stars t={t} position={[P[0] + 0.6, 0.55, P[2] - 1.2]} o={seg(lt, 1.0, 1.2)} />}
      <Dirt t={lt} t0={1.0} p={[P[0], 0.05, P[2] - 0.8]} seed="fl" n={30} />
    </Field>
  );
};
/* 24 · the million-dollar contract */
const contractTex = () =>
  canvasTex("contract", 512, 700, (g) => {
    g.fillStyle = "#fbf7ec";
    g.fillRect(0, 0, 512, 700);
    g.strokeStyle = "#c9a14a";
    g.lineWidth = 10;
    g.strokeRect(14, 14, 484, 672);
    g.fillStyle = "#1b2236";
    g.textAlign = "center";
    g.font = "bold 46px sans-serif";
    g.fillText("CONTRATO", 256, 100);
    g.font = "bold 30px sans-serif";
    g.fillText("PROFESIONAL", 256, 145);
    g.fillStyle = "#c9a14a";
    g.font = "bold 26px sans-serif";
    g.fillText("FC GALAXIA 404", 256, 195);
    g.fillStyle = "#9aa0ad";
    for (let i = 0; i < 9; i++) g.fillRect(60, 245 + i * 34, 392 - (i % 3) * 60, 10);
    g.fillStyle = "#1b8a3a";
    g.font = "bold 64px sans-serif";
    g.fillText("$$$$$$", 256, 590);
    g.fillStyle = "#1b2236";
    g.fillRect(70, 640, 220, 4);
    g.font = "22px sans-serif";
    g.textAlign = "left";
    g.fillText("FIRMA", 70, 670);
    g.beginPath();
    g.fillStyle = "#c9a14a";
    g.arc(410, 640, 36, 0, Math.PI * 2);
    g.fill();
  });
const Contract: React.FC<{ s?: number; glow?: number }> = ({ s = 1, glow = 0 }) => (
  <group scale={s}>
    <mesh>
      <planeGeometry args={[0.3, 0.41]} />
      <meshStandardMaterial map={contractTex()} side={2} roughness={0.7} emissive="#ffffff" emissiveMap={contractTex()} emissiveIntensity={0.25 + glow} />
    </mesh>
  </group>
);
const SIT_P: V3 = [FINAL_P[0], 0, FINAL_P[2]];
const sitGround = (t: number): Pose => ({ sit: 1, legL: [0, 0, -0.15], legR: [0, 0, 0.15], kneeL: -1.25, kneeR: -1.25, armL: [0.5, 0, -0.5], armR: [0.5, 0, 0.5], elbowL: -0.2, elbowR: -0.2, lid: blink(t) * 0.9 });
const SIT_Y = -0.2;
export const A24: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const walk = clamp01(lt / 1.2);
  const agP: V3 = [SIT_P[0] + lerp(3.4, 0.95, walk), 0, SIT_P[2] + lerp(1.2, 0.55, walk)];
  const offer = seg(lt, 1.2, 1.7, easeOut);
  const take = seg(lt, 1.75, 2.15, easeOut);
  const agPose: AP = walk < 1 ? { ...runA(lt, 0.35, 7), smile: 0.8, blink: blink(t, 2) } : mixA({ smile: 0.8, blink: blink(t, 2) }, { armR: [-1.15, 0.5, 0.2], elbowR: -0.4, spine: 0.4, smile: 1, jaw: 0.2, head: [0.15, 0, 0] }, offer * (1 - take * 0.6));
  let pose = mixP(sitGround(t), { look: [0.6, 0.2], head: [0, 0.4, 0], browL: 0.6, browR: 0.6, jaw: 0.2 }, seg(lt, 0.2, 0.8));
  pose = mixP(pose, { armR: [-1.1, 0.35, 0.5], elbowR: -1.2, look: [0.3, -0.4], head: [0.3, 0.2, 0], ...WOW }, take);
  const cam = camLerp({ p: [SIT_P[0] + 1.3, 1.5, SIT_P[2] + 4.8], t: [SIT_P[0] + 0.7, 1.05, SIT_P[2]], fov: 46 }, { p: [SIT_P[0] + 0.9, 1.4, SIT_P[2] + 3.8], t: [SIT_P[0] + 0.5, 1.2, SIT_P[2]], fov: 44 }, seg(lt, 1.8, 3.9, easeInOut));
  return (
    <Field cam={cam} t={t} cheer={0.2} flashes={0.15}>
      <Hero pose={pose} p={[SIT_P[0], SIT_Y, SIT_P[2]]} ry={0.25} t={t} holdR={take > 0.5 ? <group position={[0, -0.45, 0.25]} rotation={[-0.4, 0, 0]}><Contract s={2.6} /></group> : null} />
      <Athlete look={AGENT} pose={agPose} position={agP} ry={-1.75} hold={take <= 0.5 ? <group position={[0, -0.05, 0.08]} rotation={[-1.2, 0, 0]}><Contract s={0.9} /></group> : null} />
      <Ball p={[SIT_P[0] - 1.5, R, SIT_P[2] + 0.9]} />
    </Field>
  );
};
/* 25 · contract → ball → camera: panic */
export const A25: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const atContract = seg(lt, 0, 0.4);
  const atBall = seg(lt, 1.0, 1.3, easeOut) * (1 - seg(lt, 1.9, 2.15));
  const atCam = seg(lt, 1.95, 2.25, easeOut);
  let pose = mixP(sitGround(t), { armR: [-1.1, 0.35, 0.5], elbowR: -1.2, look: [0.3, -0.5], head: [0.35, 0.2, 0], browL: 0.4, browR: 0.6, jaw: 0.15 }, atContract);
  pose = mixP(pose, { look: [-0.9, -0.3], head: [0.15, -0.6, 0], browL: 0.9, browR: 0.3, jaw: 0.3 }, atBall);
  pose = mixP(pose, { ...PANIC, look: [0, 0], head: [-0.05, 0, 0.08 * Math.sin(t * 30) * atCam], armR: [-1.0, 0.35, 0.5], armL: [-0.6, 0, -0.9] }, atCam);
  pose.lid = atCam > 0.5 ? 0 : (pose.lid ?? 0);
  const cam = camLerp({ p: [SIT_P[0] + 0.6, 1.1, SIT_P[2] + 2.8], t: [SIT_P[0] + 0.1, 0.95, SIT_P[2]], fov: 42 }, { p: [SIT_P[0] + 0.1, 1.15, SIT_P[2] + 1.9], t: [SIT_P[0] + 0.02, 1.05, SIT_P[2]], fov: 40 }, seg(lt, 1.9, 2.5, easeOut));
  return (
    <Field cam={sh(cam, t, atCam * 0.006)} t={t} cheer={0.15} flashes={0.1}>
      <Hero pose={pose} p={[SIT_P[0], SIT_Y, SIT_P[2]]} ry={0.25 * (1 - atCam)} t={t} holdR={<group position={[0, -0.45, 0.25]} rotation={[-0.4, 0, 0]}><Contract s={2.6} /></group>} />
      <Ball p={[SIT_P[0] - 1.5, R, SIT_P[2] + 0.9]} />
      {atCam > 0 &&
        [-1, 1].map((s) => (
          <mesh key={s} position={[SIT_P[0] + s * 0.42, 1.55 - ((lt * 0.9) % 0.5), SIT_P[2] + 0.35]} scale={[0.04, 0.065, 0.04]}>
            <sphereGeometry args={[1, 12, 10]} />
            <meshPhysicalMaterial color="#cfefff" transmission={0.6} roughness={0.05} transparent opacity={0.9 * atCam} />
          </mesh>
        ))}
    </Field>
  );
};

export const SHOT_COMPONENTS = [A01, A02, A03, A04, A05, A06, A07, A08, A09, A10, A11, A12, A13, A14, A15, A16, A17, A18, A19, A20, A21, A22, A23, A24, A25];

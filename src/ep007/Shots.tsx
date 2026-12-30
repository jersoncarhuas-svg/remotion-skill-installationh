import React from "react";

import * as THREE from "three";
import { Cam, V3, camLerp, clamp01, easeIn, easeInOut, easeOut, lerp, lerp3, seg } from "../lib/util";
import { Pose } from "../three/Skeleton";
import { Glow } from "../three/Props";
import { Converge, Heart } from "../three/Organs";
import { Sparks } from "../c001/world/Props";
import { AP, Athlete, BALL_R, Ball, CR_LOOK, Confetti, Dirt, GOAL_D, Look, canvasTex, hop, runA } from "../ep005/world/Football";
import {
  Char, FOCUS, Field, JOY, PANIC, People, WOW, add, blink, fk, forehead, fwd, idle, kf, kickPose, mixA, mixP, rootForStrike, runBob, runP, scl, sh, stance, useT, yaw,
} from "../ep006/base";
import { Cone, GapRing, Holo, SubButton } from "../ep006/world/Props6";
import { MESSI } from "../ep006/Shots";
import { Hero7 } from "./hero";
import { G1, G2, G3 } from "./time";

export type ShotProps = { from: number; dur: number };
const R = BALL_R;
const GZ = -18;

/* ---------------- cast ---------------- */
const MATE = (n: string, skin: string, hair: string, hs: Look["hairStyle"]): Look => ({ shirt: "#1b2a5a", shorts: "#f4f4f4", socks: "#1b2a5a", boots: "#111", skin, hair, hairStyle: hs, num: null, numLabel: n, numColor: "#ffd23a" });
const MATES = [MATE("8", "#c98d67", "#1a120c", "buzz"), MATE("5", "#7a4e33", "#0d0a08", "curly"), MATE("11", "#f0c8a0", "#6a4a2a", "buzz"), MATE("4", "#e2b08c", "#2a1a10", "bald")];
const RIV = (skin: string, hair: string, hs: Look["hairStyle"], beard = false): Look => ({ shirt: "#7a1f2b", shorts: "#f4f4f4", socks: "#7a1f2b", boots: "#111", skin, hair, hairStyle: hs, num: null, beard });
const RIVALS = [RIV("#e8b48f", "#3b2414", "buzz"), RIV("#7a4e33", "#0d0a08", "curly"), RIV("#f0c8a0", "#b88a4a", "buzz", true), RIV("#c98d67", "#1a120c", "bald"), RIV("#5e3b28", "#0d0a08", "buzz", true)];
const KEEPER: Look = { shirt: "#ff8a1e", shorts: "#111318", socks: "#ff8a1e", boots: "#111", skin: "#d9a27b", hair: "#2a1a10", hairStyle: "buzz", num: null };
const SHADOW_LOOK: Look = { shirt: "#05060a", shorts: "#05060a", socks: "#05060a", boots: "#05060a", skin: "#0a0b10", hair: "#05060a", hairStyle: "buzz", num: null };

/* ---------------- mechanics (left = Messi foot, right = CR foot) ---------------- */
const STRIKE_A = -0.9, STRIKE_B = 0.3, TOUCH_A = -0.85, TOUCH_B = 0.55;
const rootForStrikeL = (ball: V3, ry: number): V3 => {
  const f = fk([0, 0, 0], ry, STRIKE_A, STRIKE_B, -1, [0, -0.84, 0.22]);
  const d = fwd(ry);
  return [ball[0] - f[0] - d[0] * R, 0, ball[2] - f[2] - d[2] * R];
};
const kickL = (u: number): Pose => ({
  legL: [kf(u, [[-0.5, 0], [-0.22, 0.95], [0, STRIKE_A], [0.25, -1.5], [0.75, -0.1]]), 0, 0],
  kneeL: kf(u, [[-0.5, 0.3], [-0.22, 1.6], [0, STRIKE_B], [0.25, 0.1], [0.75, 0.3]]),
  legR: [0.12, 0, 0.05], kneeR: 0.25, armR: [-0.7, 0, 1.0], armL: [0.7, 0, -0.85], elbowL: -0.6, elbowR: -0.5, spine: 0.15, body: [0, 0, 0],
});
const touch = (s: 1 | -1, k: number): Pose => (s === -1 ? { legL: [TOUCH_A * k, 0, 0], kneeL: TOUCH_B * k } : { legR: [TOUCH_A * k, 0, 0], kneeR: TOUCH_B * k });
const touchPt = (p: V3, ry: number, s: 1 | -1): V3 => add(fk(p, ry, TOUCH_A, TOUCH_B, s, [0, -0.8, 0.12]), [0, R, 0]);
const dribble = (p: V3, ry: number, t: number, sp: number, s: 1 | -1 = -1): V3 => {
  const f = ((t * sp) / (2 * Math.PI)) % 1;
  const side: V3 = [Math.cos(ry), 0, -Math.sin(ry)];
  return add(add(add(p, scl(fwd(ry), 0.4 + 0.28 * f)), scl(side, 0.07 * -s)), [0, R, 0]);
};
const along = (T: number, keys: [number, number, number][]): { p: V3; ry: number } => {
  const pos = (tt: number): V3 => {
    if (tt <= keys[0][0]) return [keys[0][1], 0, keys[0][2]];
    for (let i = 1; i < keys.length; i++)
      if (tt < keys[i][0]) {
        const [a, x0, z0] = keys[i - 1], [b, x1, z1] = keys[i];
        const u = (tt - a) / (b - a);
        const s = u * u * (3 - 2 * u) * 0.5 + u * 0.5;
        return [lerp(x0, x1, s), 0, lerp(z0, z1, u)];
      }
    const l = keys[keys.length - 1];
    return [l[1], 0, l[2]];
  };
  const p = pos(T), q = pos(T + 0.05);
  const ry = Math.hypot(q[0] - p[0], q[2] - p[2]) > 1e-4 ? yaw(p, q) : Math.PI;
  return { p, ry };
};
const rootForStrikeS = (ball: V3, ry: number, s: 1 | -1) => (s === -1 ? rootForStrikeL(ball, ry) : rootForStrike(ball, ry));
const kickS = (u: number, s: 1 | -1) => (s === -1 ? kickL(u) : kickPose(u));

/* five defender reactions */
const react = (T: number, d: { x: number; z: number; tp: number; kind: number; ry?: number }, look: Look, i: number): Char => {
  const { tp } = d;
  const l = seg(T, tp - 0.45, tp - 0.15, easeOut), f = seg(T, tp - 0.1, tp + 0.4, easeIn);
  const base: Char = { look, p: [d.x, 0, d.z], ry: d.ry ?? 0, pose: stance(T, i) };
  if (T < tp - 0.45) return base;
  switch (d.kind) {
    case 0:
      return { ...base, p: [d.x - l * 0.6, 0, d.z], rx: f * 1.35, pose: mixA(stance(T), { legL: -1.1, kneeL: 0.1, legR: 0.6, spine: 0.6, armL: [-1.5, 0, -0.5], armR: [-1.5, 0, 0.5], jaw: 0.6, brow: 0.7 }, l) };
    case 1:
      return { ...base, ry: (d.ry ?? 0) + l * 2 * Math.PI * 0.9, p: [d.x, -f * 0.45, d.z], pose: mixA(stance(T, 1), { legL: -1.3, legR: -1.3, kneeL: 1.2, kneeR: 1.2, spine: -0.2, armL: [0.3, 0, -0.8], armR: [0.3, 0, 0.8], jaw: 0.6, brow: 0.9 }, f) };
    case 2:
      return { ...base, p: [d.x - l * 0.9, l * 0.05, d.z + l * 0.6], ry: -0.8, rx: -l * 1.15, pose: { legL: -1.3, kneeL: 0, legR: 0.2, kneeR: 1.4, armL: [-0.5, 0, -1.2], armR: [0.3, 0, 1.3], jaw: 0.5, brow: 0.6 } };
    case 3:
      return { ...base, p: [d.x + l * 0.5, 0, d.z], rz: -f * 1.3, ry: 0.5 * l, pose: mixA(stance(T, 3), { legL: 0.4, legR: -0.6, spreadL: 0.4, armL: [-0.8, 0, -1.6], armR: [-0.8, 0, 1.6], jaw: 0.7, brow: 1 }, l) };
    default:
      return { ...base, p: [d.x - l * 0.7, Math.sin(l * Math.PI) * 0.35, d.z], rx: -f * 1.3, pose: mixA(stance(T, 4), { legL: -0.5, legR: 0.4, kneeL: 0.8, kneeR: 0.8, armL: [-2.6, 0, -0.5], armR: [-2.6, 0, 0.5], jaw: 0.7, brow: 1 }, l) };
  }
};

/* ---------------- generic play: pass → dribble → strike ---------------- */
type Play = {
  keys: [number, number, number][];
  sp?: number;
  strike: { t: number; ball: V3; s: 1 | -1; target: V3; flight: number; h: number; curve: number };
  defs: { x: number; z: number; tp: number; kind: number; ry?: number }[];
  pass?: { from: V3; t0: number; passer?: Look };
  keeper?: { dive: number; t: number };
  feint?: number[];
  tau?: (T: number) => number;
};
const runPlay = (Tin: number, P: Play) => {
  const T = P.tau ? P.tau(Tin) : Tin;
  const sp = P.sp ?? 13;
  const S = P.strike;
  const ryS = yaw(S.ball, [S.target[0], 0, GZ]);
  const rs = rootForStrikeS(S.ball, ryS, S.s);
  const keys = [...P.keys, [S.t, rs[0], rs[2]] as [number, number, number]];
  const u = T - S.t;
  let hp: V3, hry: number;
  if (u < 0) {
    const a = along(T, keys);
    const moving = T >= keys[0][0];
    hp = [a.p[0], moving ? runBob(T, 1, sp) : 0, a.p[2]];
    hry = moving ? a.ry : yaw(keys[0] ? [keys[0][1], 0, keys[0][2]] : a.p, [keys[1][1], 0, keys[1][2]]);
    if (u > -0.45) hry = lerp(hry, ryS, seg(u, -0.45, -0.25));
  } else {
    hp = add(rs, scl(fwd(ryS), Math.min(u, 0.5) * 1.2));
    hry = ryS;
  }
  const moving = T >= keys[0][0];
  let pose: Pose = moving ? mixP(runP(T, 1 - seg(u, -0.35, -0.2), sp), { ...FOCUS, lid: 0.15 }, 1) : mixP(idle(T, -0.3), { ...FOCUS, spine: 0.25, look: [0, -0.2] }, 1);
  (P.feint ?? P.defs.map((d) => d.tp)).forEach((tf, i) => {
    const k = Math.exp(-(((T - tf + 0.3) / 0.12) ** 2));
    pose = mixP(pose, { body: [0, 0, (i % 2 ? 1 : -1) * 0.3], spine: 0.35, head: [0, (i % 2 ? -1 : 1) * 0.3, 0] }, k);
  });
  if (u > -0.5) pose = mixP(pose, kickS(u, S.s), seg(u, -0.5, -0.3));
  let ball: V3;
  if (P.pass && T < keys[0][0]) {
    const tgt = dribble([keys[0][1], 0, keys[0][2]], yaw([keys[0][1], 0, keys[0][2]], [keys[1][1], 0, keys[1][2]]), keys[0][0], sp, S.s);
    ball = T < P.pass.t0 ? P.pass.from : lerp3(P.pass.from, tgt, seg(T, P.pass.t0, keys[0][0]));
    if (T > keys[0][0] - 0.12) pose = mixP(pose, touch(-1, 1), Math.exp(-(((T - keys[0][0] + 0.03) / 0.08) ** 2)));
  } else if (u < -0.4) ball = dribble([hp[0], 0, hp[2]], hry, T, sp, S.s);
  else if (u < 0) ball = lerp3(dribble([hp[0], 0, hp[2]], hry, S.t - 0.4, sp, S.s), S.ball, seg(u, -0.4, -0.1));
  else {
    const v = clamp01(u / S.flight);
    ball = v < 1 ? hop(S.ball, S.target, S.h, v) : [S.target[0], Math.max(R, S.target[1] - 3 * (u - S.flight)), GZ - GOAL_D * 0.7];
    if (v < 1) ball[0] += Math.sin(v * Math.PI) * S.curve;
  }
  const ppl: Char[] = P.defs.map((d, i) => react(T, d, RIVALS[i % 5], i));
  const kd = P.keeper ? seg(T, P.keeper.t, P.keeper.t + 0.4, easeOut) : 0;
  const kdir = P.keeper ? Math.sign(P.keeper.dive) : 1;
  ppl.push({ look: KEEPER, p: [0.2 + kd * (P.keeper?.dive ?? 0), Math.sin(kd * Math.PI) * 0.45, GZ + 0.8], ry: 0, rz: -kd * 1.2 * kdir, pose: kd > 0 ? mixA(stance(T, 9), { armL: [0, 0, -0.6 * kdir], armR: [0, 0, 2.7 * kdir], elbowL: 0, elbowR: 0, jaw: 0.6, brow: 0.9 }, kd) : { ...stance(T, 9), armL: [-0.2, 0, -1.1], armR: [-0.2, 0, 1.1] } });
  if (P.pass) {
    const k = seg(T, P.pass.t0 - 0.4, P.pass.t0 + 0.25);
    const pp: V3 = [P.pass.from[0] - 0.35, 0, P.pass.from[2] + 0.45];
    ppl.push({ look: P.pass.passer ?? MATES[0], p: pp, ry: yaw(pp, [keys[0][1], 0, keys[0][2]]), pose: T < P.pass.t0 + 0.4 ? { legR: kf(k, [[0, 0], [0.5, 0.9], [0.8, -1.2], [1, -0.3]]), kneeR: 0.4, armL: [-0.5, 0, -0.8], armR: [0.5, 0, 0.8], spine: 0.2 } : { ...runA(T, 0.6, 9), smile: 0.6 } });
  }
  const hit = u > S.flight ? { x: S.target[0], y: S.target[1], dt: u - S.flight } : null;
  return { hp, hry, pose, ball, spin: [-T * 20, T * 5, 0] as V3, ppl, hit, T, u };
};
type St = ReturnType<typeof runPlay>;
const PlayView: React.FC<{ st: St; t: number; aura?: number; glow?: number; trail?: string }> = ({ st, t, aura = 0.6, glow = 0, trail }) => (
  <>
    <Hero7 pose={{ ...st.pose, lid: (st.pose.lid ?? 0) + blink(t) * 0.8 }} p={st.hp} ry={st.hry} t={t} aura={aura} glow={glow} />
    <Ball p={st.ball} spin={st.spin} glow={trail ? 0.3 : 0} />
    {trail && st.u > 0 && st.u < 0.9 && <Glow position={st.ball} color={trail} size={1.2} opacity={0.65} />}
    <People list={st.ppl} />
  </>
);

/* ================= 1 · the impossible fusion ================= */
const HC: V3 = [0, 0, 0.3];
const MP: V3 = [-1.45, 0, -0.5], CP: V3 = [1.45, 0, -0.5];
const FUSE = 2.0;
const messiMoves = (t: number): AP => {
  const ph = t * 7;
  return { legL: 0.35 * Math.sin(ph), legR: -0.35 * Math.sin(ph), kneeL: 0.4 + 0.2 * Math.max(0, Math.sin(ph)), kneeR: 0.4 + 0.2 * Math.max(0, -Math.sin(ph)), spine: 0.3, body: [0, 0, 0.18 * Math.sin(ph)] as V3, armL: [-0.3, 0, -0.7], armR: [-0.3, 0, 0.7], head: [-0.2, 0, 0], smile: 0.4, brow: -0.2, blink: blink(t, 1) } as AP;
};
const crMoves = (t: number, k: number): AP =>
  mixA({ legL: -0.2, legR: 0.3, kneeL: 0.3, kneeR: 0.3, spine: 0.25, armL: [-0.4, 0, -0.7], armR: [0.4, 0, 0.7], brow: -0.4, blink: blink(t, 2) }, { legR: -1.4, kneeR: 0.1, legL: 0.25, spine: -0.15, armL: [-1.2, 0, -1.0], armR: [0.8, 0, 1.0], jaw: 0.5, brow: 0.6 }, k);
export const A01: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const beam = seg(t, 0.35, 1.2);
  const charge = seg(t, 0.8, FUSE, easeIn);
  const after = t >= FUSE;
  const kick = Math.sin(seg(t, 0.25, 0.9) * Math.PI);
  let pose = mixP(idle(t, 0.4), { ...WOW, armL: [-0.4, 0, -0.9], armR: [-0.4, 0, 0.9], elbowL: -0.2, elbowR: -0.2 }, 1);
  pose = mixP(pose, { spine: -0.3, head: [-0.25, 0, 0], jaw: 0.7, armL: [0.3, 0, -1.2], armR: [0.3, 0, 1.2], legL: [0, 0, -0.25], legR: [0, 0, 0.25], lid: 0, pupil: 0.6 }, charge);
  if (after) pose = mixP(pose, { ...JOY, armL: [-2.5, 0, -0.5], armR: [-2.5, 0, 0.5], elbowL: -0.2, elbowR: -0.2, spine: -0.1, head: [-0.1, 0, 0] }, seg(t, FUSE, FUSE + 0.4, easeOut));
  const ballM: V3 = [MP[0] + 0.35 * Math.sin(t * 7), R, MP[2] + 0.45];
  const cam = camLerp({ p: [0, 1.6, 7.6], t: [0, 1.25, -0.2], fov: 46 }, { p: [0.2, 1.75, 4.2], t: [0, 1.45, 0], fov: 44 }, seg(lt, 0, 3.2, easeInOut));
  const hand = (p: V3, s: number): V3 => [p[0] + s * 0.35, 1.25, p[2] + 0.3];
  return (
    <Field cam={sh(cam, t, after ? 0.02 * (1 - seg(t, FUSE, FUSE + 0.8)) : charge * 0.01)} t={t} cheer={0.8} flashes={0.6} grass={[0, 0, 0.5]}>
      <Hero7 pose={pose} p={HC} t={t} aura={0.2 + charge * 0.8} kit10={!after} glow={after ? 1 - seg(t, FUSE, FUSE + 1.2) : 0} sparks={0.3 + charge * 0.7} />
      <Athlete look={MESSI} position={MP} ry={0.45} pose={messiMoves(t)} scale={0.94} />
      <Ball p={ballM} spin={[0, t * 8, 0]} />
      <Athlete look={CR_LOOK} position={CP} ry={-0.45} pose={crMoves(t, kick)} />
      <Holo pts={[hand(MP, 1), [-0.8, 1.9, 0.1], [-0.3, 1.25, HC[2]]]} color="#59c3ff" r={0.045} k={beam} o={0.9 * (1 - seg(t, FUSE, FUSE + 0.3))} />
      <Holo pts={[hand(CP, -1), [0.8, 1.9, 0.1], [0.3, 1.25, HC[2]]]} color="#ffb627" r={0.045} k={beam} o={0.9 * (1 - seg(t, FUSE, FUSE + 0.3))} />
      <Converge t={t} k={charge} target={[HC[0] - 0.1, 1.2, HC[2]]} color="#7fd3ff" n={60} radius={2.2} />
      <Converge t={t + 0.5} k={charge} target={[HC[0] + 0.1, 1.2, HC[2]]} color="#ffc23a" n={60} radius={2.2} />
      <Glow position={[MP[0], 1.1, MP[2] - 0.3]} color="#59c3ff" size={3} opacity={0.35} />
      <Glow position={[CP[0], 1.1, CP[2] - 0.3]} color="#ff9a2a" size={3} opacity={0.35} />
      {after && <Sparks t={(t - FUSE) * 4} n={200} box={[2.4, 3, 2.4]} center={[0, 1.3, HC[2]]} color="#ffffff" size={0.04} o={1 - seg(t, FUSE, FUSE + 1)} seed="fuse" speed={1} />}
    </Field>
  );
};
/* 2 · eyes → the new kit */
export const A02: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const eye = lt < 1.35;
  const turn = seg(lt, 1.55, 2.5, easeInOut);
  const pose = mixP(idle(t, 0.6), { ...FOCUS, browL: -0.7, browR: -0.7, lid: 0.15, jaw: 0.1, pupil: 0.6, irisColor: Math.sin(t * 9) > 0 ? "#9fe0ff" : "#ffd27a", armL: [0.1, 0, -0.5], armR: [0.1, 0, 0.5] }, 1);
  const head: V3 = [HC[0], 1.75, HC[2]];
  const cam: Cam = eye
    ? camLerp({ p: [head[0] + 0.1, head[1] + 0.15, head[2] + 3.4], t: [head[0], head[1], head[2]], fov: 30 }, { p: [head[0] + 0.05, head[1] + 0.05, head[2] + 1.9], t: [head[0], head[1] - 0.02, head[2]], fov: 26 }, seg(lt, 0, 1.35, easeIn))
    : { p: [0.6, 1.5, 3.6 - lt * 0.15], t: [0, 1.0, 0.3], fov: 44 };
  return (
    <Field cam={sh(cam, t, 0.004)} t={t} cheer={0.8} flashes={0.6} grass={[0, 0, 0.5]}>
      <Hero7 pose={eye ? pose : mixP(pose, { ...JOY, armL: [0.2, 0, -0.75], armR: [0.2, 0, 0.75], irisColor: undefined }, seg(lt, 1.4, 1.7))} p={HC} ry={turn * Math.PI} t={t} aura={0.8} glow={0.4} />
      <Athlete look={MESSI} position={MP} ry={0.45} pose={{ smile: 0.8, armL: [-0.2, 0, -0.4], armR: [-0.2, 0, 0.4], blink: blink(t, 1) }} scale={0.94} />
      <Athlete look={CR_LOOK} position={CP} ry={-0.45} pose={{ smile: 0.6, armL: [-0.2, 0, -0.4], armR: [-0.2, 0, 0.4], blink: blink(t, 2) }} />
    </Field>
  );
};

/* ================= 3 · football machine: both feet ================= */
const KP: V3 = [0, 0, 1];
const KT = Array.from({ length: 8 }).map((_, i) => 6.15 + i * 0.33);
export const A03: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const ry = 0.1;
  const L = touchPt(KP, ry, -1), Rr = touchPt(KP, ry, 1);
  const pt = (i: number) => (i % 2 ? Rr : L);
  const HEAD: V3 = add(forehead(KP, ry), [0, 0.12, -0.12]);
  const FLICK = KT[KT.length - 1], HD = 8.95, CATCH = 9.3;
  let ball: V3;
  if (t < KT[0]) ball = hop([KP[0] + 0.3, R, KP[2] + 0.8], L, 0.3, seg(t, 5.9, KT[0]));
  else if (t < FLICK) {
    const i = KT.findIndex((k, j) => t >= k && t < KT[j + 1]);
    ball = hop(pt(i), pt(i + 1), 0.42, (t - KT[i]) / (KT[i + 1] - KT[i]));
  } else if (t < HD) ball = hop(pt(KT.length - 1), HEAD, 1.4, (t - FLICK) / (HD - FLICK));
  else ball = hop(HEAD, L, 0.6, Math.min(1, (t - HD) / (CATCH - HD)));
  let pose = mixP(idle(t, 0.6), { ...FOCUS, armL: [-0.2, 0, -0.8], armR: [-0.2, 0, 0.8], elbowL: -0.3, elbowR: -0.3, head: [0.35, 0, 0], look: [0, -0.6] }, 1);
  KT.forEach((k, i) => (pose = mixP(pose, touch(i % 2 ? 1 : -1, 1), Math.exp(-(((t - k) / 0.1) ** 2)))));
  pose = mixP(pose, { head: [-0.45, 0, 0], look: [0, 0.6], spine: -0.15, jaw: 0.4 }, seg(t, FLICK + 0.1, HD - 0.15) * (1 - seg(t, HD + 0.1, HD + 0.35)));
  pose = mixP(pose, { legL: [-0.4, 0, 0], kneeL: 0.6 }, Math.exp(-(((t - CATCH) / 0.1) ** 2)));
  const ang = lerp(-0.7, 0.6, seg(lt, 0, 3.4, easeInOut));
  const cam: Cam = { p: [KP[0] + Math.sin(ang) * 3.0, 1.2, KP[2] + Math.cos(ang) * 3.0], t: [KP[0], 1.05, KP[2]], fov: 46 };
  const left = Math.sin(((t - 6.15) / 0.33) * Math.PI) > 0;
  return (
    <Field cam={cam} t={t} cheer={0.5} flashes={0.4} grass={[KP[0], 0, KP[2]]}>
      <Hero7 pose={pose} p={KP} ry={ry} t={t} aura={0.5} />
      <Ball p={ball} spin={[-t * 10, t * 4, 0]} glow={0.1} />
      <Glow position={ball} color={left ? "#59c3ff" : "#ffb627"} size={0.7} opacity={0.45} />
    </Field>
  );
};

/* ================= 4-5 · split screen: Messi side / CR side ================= */
const LP: Play = {
  keys: [[9.5, 0, 7], [10.1, 0.6, 5.4], [10.6, -0.6, 3.6], [11.0, 0.5, 2.0]],
  sp: 13,
  strike: { t: 11.45, ball: [0.1, R, 0.6], s: -1, target: [2.55, 2.05, GZ], flight: 0.6, h: 1.0, curve: -0.9 },
  defs: [{ x: -0.15, z: 5.0, tp: 10.15, kind: 1 }, { x: 0.25, z: 3.3, tp: 10.65, kind: 3 }],
  keeper: { dive: -2.0, t: 11.6 },
};
const RP: Play = {
  keys: [[13.3, -0.3, 9], [14.0, -0.2, 5], [14.45, 0, 3.2]],
  sp: 15,
  strike: { t: 14.75, ball: [0.2, R, 2.3], s: 1, target: [-2.0, 1.4, GZ], flight: 0.42, h: 0.35, curve: 0 },
  defs: [],
  keeper: { dive: -1.6, t: 15.0 },
};
const Panel: React.FC<{ x: number; dim: number; children: React.ReactNode }> = ({ x, dim, children }) => (
  <div style={{ position: "absolute", left: x, top: 0, width: 540, height: 1920, overflow: "hidden" }}>
    <div style={{ position: "absolute", left: -270, top: 0, width: 1080, height: 1920, filter: `brightness(${1 - dim * 0.55}) saturate(${1 - dim * 0.6})` }}>{children}</div>
  </div>
);
const MessiSide: React.FC<{ t: number }> = ({ t }) => {
  const st = runPlay(t, LP);
  const h = st.hp;
  const late = t > 11.4;
  const cam: Cam = late ? camLerp({ p: [h[0] - 1.6, 1.3, h[2] + 2.6], t: [h[0] + 0.6, 1.0, h[2] - 4], fov: 48 }, { p: [h[0] - 1.6, 1.6, h[2] + 3.4], t: [1.6, 1.6, GZ + 2], fov: 50 }, seg(t, 11.5, 12.2, easeInOut)) : { p: [h[0] + 1.3, 1.7, h[2] - 4.8], t: [h[0], 0.75, h[2] - 0.2], fov: 50 };
  return (
    <Field cam={sh(cam, t, 0.01)} t={t} cheer={0.5} flashes={0.3} grass={[h[0], 0, h[2] - 1]} hit={st.hit} filter="hue-rotate(-8deg) saturate(1.1)">
      <PlayView st={st} t={t} aura={0.5} trail="#59c3ff" />
      {[[-0.6, 6.2], [0.7, 4.4], [-0.7, 2.7]].map(([x, z], i) => <Cone key={i} p={[x, 0, z]} />)}
      {t > 10.8 && t < 12.3 && <GapRing p={[2.5, 0, GZ + 0.3]} t={t} color="#7fd3ff" o={0.9} />}
    </Field>
  );
};
const crJump = (t: number) => seg(t, 15.55, 16.35);
const CrSide: React.FC<{ t: number }> = ({ t }) => {
  if (t < 15.4) {
    const st = runPlay(t, RP);
    const h = st.hp;
    const accel = seg(t, 13.3, 14.3);
    const cam: Cam = t < 14.6 ? { p: [h[0] + 2.2, 1.5, h[2] - 4.2 - accel * 0.6], t: [h[0], 0.8, h[2]], fov: 50 } : camLerp({ p: [1.8, 1.2, 0.2], t: [0, 1.0, 3.0], fov: 46 }, { p: [1.8, 1.3, -1.0], t: [-1.6, 1.2, GZ], fov: 48 }, seg(t, 14.75, 15.1));
    return (
      <Field cam={sh(cam, t, t > 14.75 && t < 15.1 ? 0.03 : 0.012)} t={t} cheer={0.5} flashes={0.3} grass={[h[0], 0, h[2] - 1]} hit={st.hit} filter="hue-rotate(10deg) saturate(1.1)">
        <PlayView st={st} t={t} aura={0.5} trail="#ffb627" />
        {accel > 0 && accel < 1 && <Sparks t={t * 3} n={120} box={[0.6, 1.6, 4]} center={[h[0], 1.0, h[2] + 2.2]} color="#ffd27a" size={0.025} o={0.8} seed="spd" speed={2} />}
        {t > 14.7 && <Dirt t={t} t0={14.75} p={RP.strike.ball} seed="crp" />}
      </Field>
    );
  }
  // the leap: towering header
  const J: V3 = [0, 0, -9];
  const k = crJump(t);
  const y = 4 * 1.05 * k * (1 - k);
  const fh = forehead([J[0], y, J[2]], Math.PI);
  const CT = 15.95;
  const ball: V3 = t < CT ? hop([4.5, 2.0, -11], add(fh, [0, 0.15, 0]), 0.9, seg(t, 15.4, CT)) : hop(add(fh, [0, 0.15, 0]), [1.6, 0.9, GZ], 0.1, Math.min(1, (t - CT) / 0.45));
  const pose: Pose = mixP({ ...FOCUS, legL: [-0.4, 0, 0], legR: [0.5, 0, 0], kneeL: 1.4, kneeR: 0.9, armL: [-2.0, 0, -0.6], armR: [-1.6, 0, 0.7], elbowL: -0.3, elbowR: -0.3, spine: -0.2, head: [-0.3, 0, 0] }, { head: [0.45, 0, 0], spine: 0.3, jaw: 0.4 }, Math.exp(-(((t - CT) / 0.1) ** 2)));
  const cam: Cam = { p: [J[0] + 3.6, 1.3, J[2] + 3.4], t: [J[0], 1.5 + y * 0.6, J[2] - 0.5], fov: 50 };
  const hit = t > CT + 0.45 ? { x: 1.6, y: 0.9, dt: t - CT - 0.45 } : null;
  return (
    <Field cam={sh(cam, t, 0.008)} t={t} cheer={0.6} flashes={0.4} grass={[J[0], 0, J[2]]} hit={hit} filter="hue-rotate(10deg) saturate(1.1)">
      <Hero7 pose={pose} p={[J[0], y, J[2]]} ry={Math.PI + 0.25} t={t} aura={0.6} />
      <Ball p={ball} spin={[-t * 15, 0, 0]} />
      <Athlete look={RIVALS[2]} position={[0.5, y * 0.45, -9.5]} ry={0.2} pose={{ armL: [-2.6, 0, -0.4], armR: [-2.6, 0, 0.4], kneeL: 0.6, kneeR: 0.6, jaw: 0.5, brow: 0.8 }} />
      <Athlete look={KEEPER} position={[0.2, 0, GZ + 0.8]} ry={0} pose={stance(t, 9)} />
    </Field>
  );
};
const SplitShot: React.FC<{ from: number; focus: -1 | 1 }> = ({ from, focus }) => {
  const { t } = useT(from);
  return (
    <>
      <Panel x={0} dim={focus === -1 ? 0 : 1}>
        <MessiSide t={focus === -1 ? t : Math.min(t, 13.1)} />
      </Panel>
      <Panel x={540} dim={focus === 1 ? 0 : 1}>
        <CrSide t={focus === 1 ? t : 13.2} />
      </Panel>
      <div style={{ position: "absolute", left: 536, top: 0, width: 8, height: 1920, background: "linear-gradient(#7FD3FF, #FFC23A)", boxShadow: "0 0 24px #fff" }} />
    </>
  );
};
export const A04: React.FC<ShotProps> = ({ from }) => <SplitShot from={from} focus={-1} />;
export const A05: React.FC<ShotProps> = ({ from }) => <SplitShot from={from} focus={1} />;

/* ================= 6 · anticipation ================= */
const C6: V3 = [0, 0, 0];
const RING = [0.4, 1.9, 3.5, 5.0];
export const A06: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const draw = seg(lt, 0.15, 1.1);
  const go = seg(lt, 1.6, 2.6, easeInOut);
  const gapA = (RING[0] + RING[1]) / 2;
  const exit: V3 = [Math.sin(gapA) * 4.5, 0, Math.cos(gapA) * 4.5];
  const hp: V3 = go > 0 ? [lerp(C6[0], exit[0], go), runBob(t, go < 1 ? 1 : 0, 13), lerp(C6[2], exit[2], go)] : C6;
  const hry = go > 0 ? yaw(C6, exit) : gapA * 0.4;
  const pose = go > 0 ? mixP(runP(t, 1, 13), FOCUS, 1) : mixP(idle(t, -0.2), { ...FOCUS, head: [0, Math.sin(lt * 3) * 0.4, 0], look: [Math.sin(lt * 3) * 0.7, 0] }, 1);
  const ball: V3 = go > 0 ? lerp3([0.1, R, 0.45], [exit[0] * 1.05, R, exit[2] * 1.05], seg(lt, 1.5, 2.3, easeOut)) : [0.1, R, 0.45];
  const lunge = seg(lt, 1.55, 1.9, easeOut);
  const ppl: Char[] = RING.map((a, i) => {
    const rr = 2.4 - lunge * 0.9;
    return { look: RIVALS[i], p: [Math.sin(a) * rr, 0, Math.cos(a) * rr], ry: a + Math.PI, pose: lunge > 0 ? mixA(stance(t, i), { legL: -1.0, legR: 0.5, kneeL: 0.2, spine: 0.55, armL: [-1.3, 0, -0.7], armR: [-1.3, 0, 0.7], jaw: 0.4, brow: 0.6 }, lunge) : { ...runA(t + i, 0.35, 6), spine: 0.3, brow: -0.6 } };
  });
  const cam = camLerp({ p: [-3.0, 7.2, 6.2], t: [0.3, 0, -0.3], fov: 44 }, { p: [-2.4, 4.6, 7.0], t: [exit[0] * 0.6, 0.5, exit[2] * 0.6], fov: 46 }, seg(lt, 1.3, 2.65, easeInOut));
  return (
    <Field cam={cam} t={t} cheer={0.4} flashes={0.3} filter={`saturate(${0.55 + go * 0.45}) brightness(${0.75 + go * 0.25})`}>
      <Hero7 pose={{ ...pose, irisColor: "#9fe0ff", lid: (pose.lid ?? 0) + blink(t) * 0.8 }} p={hp} ry={hry} t={t} aura={0.6} />
      <Ball p={ball} spin={[-t * 20, 0, 0]} />
      <People list={ppl} />
      {RING.map((a, i) => {
        const p0: V3 = [Math.sin(a) * 2.4, 0.06, Math.cos(a) * 2.4], p1: V3 = [Math.sin(a) * 1.3, 0.06, Math.cos(a) * 1.3];
        return <Holo key={i} pts={[p0, lerp3(p0, p1, 0.5), p1]} color="#ff5a6a" r={0.03} k={draw} o={0.85 * (1 - go)} />;
      })}
      <GapRing p={[Math.sin(gapA) * 2.7, 0, Math.cos(gapA) * 2.7]} t={t} color="#5dffb0" o={draw * (1 - go)} />
      <Holo pts={[[0.1, 0.15, 0.45], [Math.sin(gapA) * 1.4, 0.5, Math.cos(gapA) * 1.4], [exit[0], 0.1, exit[2]]]} color="#ffe14d" r={0.035} k={seg(lt, 0.6, 1.4)} o={0.95 * (1 - go)} />
    </Field>
  );
};

/* ================= 7 · beat them and leap over ================= */
const tau7 = (T: number) => (T < 21.35 ? T : T < 22.15 ? 21.35 + (T - 21.35) * 0.35 : 21.63 + (T - 22.15));
const J7 = { t0: 21.4, t1: 21.85 };
const play7 = (Tin: number) => {
  const T = tau7(Tin);
  const sp = 13;
  const keys: [number, number, number][] = [[20.1, 0.3, 9], [20.6, -0.6, 7.0], [21.0, 0.6, 5.4], [21.85, 0.2, 2.4], [22.7, 0.1, -0.6], [23.3, 0.1, -1.6]];
  const a = along(T, keys);
  const j = seg(T, J7.t0, J7.t1);
  const y = 4 * 0.75 * j * (1 - j);
  const slow = T > 22.75 ? seg(T, 22.75, 23.25) : 0;
  const hp: V3 = [a.p[0], y + (j > 0 && j < 1 ? 0 : runBob(T, 1 - slow, sp)), a.p[2]];
  let pose: Pose = mixP(runP(T, 1 - slow * 0.8, sp), FOCUS, 1);
  pose = mixP(pose, { legL: [-0.9, 0, 0], legR: [0.4, 0, 0], kneeL: 1.6, kneeR: 1.3, armL: [-1.6, 0, -1.0], armR: [-1.0, 0, 1.1], elbowL: -0.2, elbowR: -0.2, spine: 0.3, ...WOW, jaw: 0.4 }, Math.sin(j * Math.PI) * 1.4);
  [20.6, 21.0].forEach((tf, i) => {
    const k = Math.exp(-(((T - tf + 0.3) / 0.12) ** 2));
    pose = mixP(pose, { body: [0, 0, (i % 2 ? 1 : -1) * 0.3], spine: 0.35 }, k);
  });
  let ball: V3;
  if (T < J7.t0 - 0.1) ball = dribble([hp[0], 0, hp[2]], a.ry, T, sp, -1);
  else if (T < J7.t1 + 0.15) {
    const b0 = dribble([along(J7.t0 - 0.1, keys).p[0], 0, along(J7.t0 - 0.1, keys).p[2]], a.ry, J7.t0 - 0.1, sp, -1);
    const b1 = dribble([along(J7.t1 + 0.15, keys).p[0], 0, along(J7.t1 + 0.15, keys).p[2]], a.ry, J7.t1 + 0.15, sp, -1);
    ball = hop(b0, b1, 1.1, seg(T, J7.t0 - 0.1, J7.t1 + 0.15));
  } else ball = slow < 1 ? dribble([hp[0], 0, hp[2]], a.ry, T, sp * (1 - slow * 0.7), -1) : add([hp[0], 0, hp[2]], [0.05, R, -0.45]);
  const ppl: Char[] = [react(T, { x: -0.2, z: 6.8, tp: 20.6, kind: 0 }, RIVALS[0], 0), react(T, { x: 1.0, z: 5.2, tp: 21.0, kind: 3 }, RIVALS[1], 1)];
  const sl = seg(T, 21.05, 21.6, easeOut);
  ppl.push({ look: RIVALS[2], p: [0.2 + 0.9 - sl * 1.4, 0.05 * sl, 3.4], ry: -1.57, rx: 0, rz: 0, pose: sl > 0 ? { legL: -1.4, kneeL: 0, legR: 0.1, kneeR: 1.5, armL: [-0.4, 0, -1.3], armR: [0.4, 0, 1.3], spine: -0.6, jaw: 0.6, brow: 0.8 } : stance(T, 2) });
  return { hp, hry: a.ry, pose, ball, ppl, T, j, slow };
};
export const A07: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const st = play7(t);
  const h = st.hp;
  const side = lt > 1.15 && lt < 2.6;
  const cam: Cam = side ? { p: [h[0] + 3.2, 1.0 + st.j * 0.2, h[2] - 0.2], t: [h[0], 1.1, h[2]], fov: 46 } : { p: [h[0] + 3.4, 1.8, h[2] - 1.5], t: [h[0] * 0.5, 0.9, h[2] - 0.6], fov: 46 };
  const slowmo = t > 21.35 && t < 22.15;
  return (
    <Field cam={sh(cam, t, 0.01)} t={t} cheer={0.5} flashes={0.3} grass={[h[0], 0, h[2] - 1]} filter={slowmo ? "contrast(1.1) saturate(1.2)" : undefined}>
      <Hero7 pose={{ ...st.pose, lid: (st.pose.lid ?? 0) + blink(t) * 0.8 }} p={h} ry={st.hry} t={t} aura={0.7} />
      <Ball p={st.ball} spin={[-st.T * 20, 0, 0]} />
      <People list={st.ppl} />
      <Dirt t={st.T} t0={20.65} p={[-0.2, 0.05, 6.8]} seed="j1" />
      <Dirt t={st.T} t0={21.2} p={[0.6, 0.05, 3.4]} dir={[-1, 0, 0]} seed="j2" n={40} />
      {slowmo && <Sparks t={t} n={80} box={[1.2, 1.6, 1.2]} center={[h[0], h[1] + 1.0, h[2]]} color="#ffd27a" size={0.03} o={0.8} seed="j7" speed={0.4} />}
    </Field>
  );
};

/* ================= 8 · "but there is a problem" ================= */
const TP: V3 = [0.1, 0, -1.6];
const tired = (t: number, k: number): Pose => {
  const br = Math.sin(t * 9);
  return {
    spine: 0.75 * k + br * 0.05 * k, head: [-0.45 * k + br * 0.06, 0, 0], jaw: 0.35 + 0.25 * (0.5 + 0.5 * br), lid: 0.45 * k + blink(t) * 0.4, lower: 0.4 * k, browL: 0.4, browR: 0.4,
    armL: [-0.55 * k, 0, -0.35], armR: [-0.55 * k, 0, 0.35], elbowL: -0.25, elbowR: -0.25,
    legL: [-0.12 * k + 0.03 * Math.sin(t * 31), 0, -0.1], legR: [-0.12 * k + 0.03 * Math.sin(t * 29 + 1), 0, 0.1], kneeL: 0.35 * k + 0.05 * Math.sin(t * 33), kneeR: 0.35 * k + 0.05 * Math.sin(t * 27),
    look: [0, -0.4],
  };
};
export const A08: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const k = seg(lt, 0, 0.6, easeOut);
  const pose = mixP(mixP(runP(t, 0.2, 8), FOCUS, 1), { ...tired(t, 1), armL: [-1.4, 0.3, -0.1], elbowL: -1.9, head: [-0.2, 0, 0], ...PANIC, jaw: 0.5 }, k);
  const cam = camLerp({ p: [TP[0] + 1.7, 1.7, TP[2] - 4.6], t: [TP[0], 1.15, TP[2]], fov: 44 }, { p: [TP[0] + 1.1, 1.7, TP[2] - 3.6], t: [TP[0], 1.2, TP[2]], fov: 42 }, seg(lt, 0, 1.95, easeInOut));
  const hb = Math.max(0, Math.sin(t * 2.6 * Math.PI)) ** 8;
  return (
    <Field cam={sh(cam, t, hb * 0.008)} t={t} cheer={0.15} flashes={0.1} grass={[TP[0], 0, TP[2]]} filter={`saturate(${0.5 - hb * 0.1}) contrast(1.1)`}>
      <Hero7 pose={pose} p={TP} ry={Math.PI} t={t} aura={0.3 * (1 - k)} />
      <Ball p={add(TP, [0.05, R, -0.5])} />
    </Field>
  );
};
/* 9 · the brain overloads */
export const A09: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const pose: Pose = { ...tired(t, 0.4), skull: lerp(0.35, 0.18, seg(lt, 0, 0.5)), brain: 1, brainActivity: 1.2 + seg(lt, 0.4, 1.6) * 0.8, brainError: seg(lt, 0.9, 1.6) * 0.5, brainT: t, look: [Math.sin(t * 5) * 0.6, 0], lid: 0.15 } as Pose;
  const ang = lerp(0.6, -0.5, seg(lt, 0, 1.65, easeInOut));
  const cam: Cam = { p: [TP[0] + Math.sin(ang) * 2.6, 2.25, TP[2] + Math.cos(ang) * 2.6], t: [TP[0], 1.95, TP[2]], fov: 40 };
  return (
    <Field cam={sh(cam, t, 0.004)} t={t} cheer={0.1} flashes={0} filter="saturate(0.7) brightness(0.75)">
      <Hero7 pose={pose} p={TP} t={t} aura={0.2} sparks={0} />
      <Sparks t={t} n={140} box={[1.2, 1.0, 1.2]} center={[TP[0], 1.85, TP[2]]} color="#7fd3ff" size={0.02} o={0.9} seed="syn7" speed={0.8} />
      <Sparks t={t} n={80} box={[1.2, 1.0, 1.2]} center={[TP[0], 1.85, TP[2]]} color="#ffb627" size={0.02} o={0.9} seed="syn8" speed={0.9} />
    </Field>
  );
};
/* 10 · anatomy: muscles, heart, exhaustion */
export const A10: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const bpm = 120 + seg(lt, 0, 4.0) * 70;
  const ph = (t * bpm) / 60;
  const pulse = Math.max(0, Math.sin(ph * Math.PI * 2)) ** 6;
  const heat = seg(lt, 0.3, 3.5);
  const kneel = seg(lt, 4.2, 4.8, easeInOut);
  let pose = tired(t, 0.6 + 0.4 * seg(lt, 0, 3));
  const shk = seg(lt, 2.0, 4.0);
  pose.legL = [-0.12 + 0.07 * shk * Math.sin(t * 40), 0, -0.1];
  pose.legR = [-0.12 + 0.07 * shk * Math.sin(t * 37), 0, 0.1];
  pose = mixP(pose, { legL: [-1.4, 0, -0.1], kneeL: 1.5, legR: [0.4, 0, 0.1], kneeR: 2.0, spine: 0.7, armR: [-0.6, 0, 0.2], elbowR: -1.2, armL: [-0.9, 0, -0.1], elbowL: -1.4 }, kneel);
  pose.xray = 0.35;
  const y = -kneel * 0.32;
  const cam = camLerp({ p: [TP[0] + 1.3, 1.5, TP[2] + 3.6], t: [TP[0], 1.05, TP[2]], fov: 44 }, { p: [TP[0] + 0.9, 1.25, TP[2] + 2.8], t: [TP[0], 0.85, TP[2]], fov: 42 }, seg(lt, 0, 5.3, easeInOut));
  return (
    <Field cam={sh(cam, t, pulse * 0.012)} t={t} cheer={0.1} flashes={0} grass={[TP[0], 0, TP[2]]} filter={`saturate(${0.6 + pulse * 0.3}) brightness(${0.75 + pulse * 0.12})`}>
      <Hero7 pose={pose} p={[TP[0], y, TP[2]]} ry={-0.35} t={t} xkit muscles={{ heat, pulse }} aura={0} sparks={0} />
      <group position={[TP[0] + 0.02, 0.98 + y, TP[2] + 0.22]} rotation={[0, -0.35, 0]}>
        <Heart t={t} scale={0.09} bpm={bpm} glow={1.5} />
      </group>
    </Field>
  );
};

/* ================= 11-12 · world cup final ================= */
const jumboTex = (s: number, clock: string) =>
  canvasTex(`jumbo${s}${clock}`, 512, 256, (g) => {
    g.fillStyle = "#05070f";
    g.fillRect(0, 0, 512, 256);
    g.strokeStyle = "#ffd23a";
    g.lineWidth = 8;
    g.strokeRect(6, 6, 500, 244);
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = "#7fd3ff";
    g.font = "bold 40px sans-serif";
    g.fillText("H404", 110, 70);
    g.fillStyle = "#ff6a6a";
    g.fillText("RIVAL", 402, 70);
    g.fillStyle = "#ffffff";
    g.font = "bold 120px sans-serif";
    g.fillText(`${s} - 2`, 256, 150);
    g.fillStyle = "#ffe14d";
    g.font = "bold 40px sans-serif";
    g.fillText(clock, 256, 226);
  });
const Jumbo: React.FC<{ s: number; clock: string }> = ({ s, clock }) => (
  <group position={[0, 13, GZ - 26]}>
    <mesh>
      <planeGeometry args={[16, 8]} />
      <meshBasicMaterial map={jumboTex(s, clock)} toneMapped={false} />
    </mesh>
    <mesh position={[0, -6, -0.2]}>
      <boxGeometry args={[0.6, 6, 0.6]} />
      <meshStandardMaterial color="#222" />
    </mesh>
  </group>
);
const nervous = (t: number, i: number): AP => ({ armL: [-2.6, 0, -0.5], armR: [-2.6, 0, 0.5], elbowL: -2.0, elbowR: -2.0, brow: 1, jaw: 0.3 + 0.2 * Math.sin(t * 3 + i), blink: blink(t, i), head: [0.1 * Math.sin(t + i), 0, 0] });
const CC: V3 = [1.6, 0, 3.0];
export const A11: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const k = seg(lt, 0, 2.7, easeInOut);
  const look = seg(lt, 1.6, 2.1);
  const pose = mixP(idle(t, 0.3), { head: [-0.35, 0, 0], look: [0, 0.6], browL: 0.6, browR: 0.6, jaw: 0.35 }, look);
  const cam = camLerp({ p: [16, 30, 36], t: [0, 2, -4], fov: 50 }, { p: [CC[0] + 1.0, 1.25, CC[2] + 2.6], t: [0, 6, GZ - 20], fov: 46 }, k);
  return (
    <Field cam={cam} t={t} cheer={0.35} flashes={0.9} grass={[CC[0], 0, CC[2]]}>
      <Jumbo s={0} clock="85:00" />
      <Hero7 pose={pose} p={CC} ry={Math.PI} t={t} aura={0.3} />
      <People list={MATES.slice(0, 3).map((L, i) => ({ look: L, p: [-3 + i * 1.6, 0, 1.0 + i * 0.4] as V3, ry: Math.PI + 0.2, pose: nervous(t, i) }))} />
      <People list={RIVALS.slice(0, 3).map((L, i) => ({ look: L, p: [-1.5 + i * 2.2, 0, -4.5 - i * 0.6] as V3, ry: 0.2 * i, pose: stance(t, i) }))} />
    </Field>
  );
};
/* 12 · 0-2, five minutes left → pass, run (continues into goal 1) */
const P1: Play = {
  keys: [[37.95, 1.6, 2.2], [38.9, 1.2, -1.0], [39.5, 0.6, -2.8], [40.05, -0.5, -5.2]],
  sp: 13,
  pass: { from: [-3.2, R, 4.2], t0: 37.4, passer: MATES[0] },
  strike: { t: 40.55, ball: [-0.9, R, -7.6], s: -1, target: [2.3, 0.85, GZ], flight: 0.45, h: 0.25, curve: -0.7 },
  defs: [{ x: 1.5, z: -3.1, tp: 39.5, kind: 0 }, { x: 0.2, z: -5.6, tp: 40.05, kind: 2 }],
  keeper: { dive: -1.8, t: 40.7 },
};
export const A12: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  if (lt < 2.0) {
    const hb = Math.max(0, Math.sin(t * 2.4 * Math.PI)) ** 8;
    const pose = mixP(idle(t, 0.2), { ...PANIC, jaw: 0.3, look: [0, 0.5], head: [-0.3, 0, 0], browL: 0.9, browR: 0.9 }, seg(lt, 0, 0.4));
    const cam = camLerp({ p: [CC[0] - 0.3, 1.9, CC[2] - 2.6], t: [CC[0], 1.75, CC[2]], fov: 34 }, { p: [CC[0] - 0.2, 1.85, CC[2] - 1.9], t: [CC[0], 1.8, CC[2]], fov: 32 }, seg(lt, 0, 2));
    return (
      <Field cam={sh(cam, t, hb * 0.006)} t={t} cheer={0.25} flashes={0.4} filter={`saturate(${0.8 - hb * 0.15})`}>
        <Hero7 pose={pose} p={CC} ry={Math.PI} t={t} aura={0.25} />
        <People list={MATES.slice(0, 3).map((L, i) => ({ look: L, p: [-1.8 + i * 1.6, 0, 7.5 + i * 0.4] as V3, ry: Math.PI, pose: nervous(t, i) }))} />
      </Field>
    );
  }
  const st = runPlay(t, P1);
  const h = st.hp;
  const cam = sh({ p: [h[0] + 2.6, 1.6, h[2] - 4.2], t: [h[0] - 0.6, 0.9, h[2] + 0.4], fov: 46 }, t, 0.01);
  return (
    <Field cam={cam} t={t} cheer={0.45} flashes={0.4} grass={[h[0], 0, h[2]]}>
      <PlayView st={st} t={t} aura={0.6} />
    </Field>
  );
};
export const A13: React.FC<ShotProps> = ({ from }) => {
  const { t } = useT(from);
  const st = runPlay(t, P1);
  const h = st.hp;
  const shot = t > 40.45;
  const cam: Cam = !shot
    ? { p: [h[0] - 4.0, 1.6, h[2] - 1.0], t: [h[0], 0.9, h[2] - 0.2], fov: 48 }
    : camLerp({ p: [-3.2, 1.3, -5.0], t: [0, 0.9, -8.5], fov: 46 }, { p: [-3.6, 1.5, -6.6], t: [1.8, 1.0, GZ], fov: 46 }, seg(t, 40.55, 40.95, easeInOut));
  const blue = seg(t, 39.9, 40.3) * (1 - seg(t, 41.0, 41.3));
  return (
    <Field cam={sh(cam, t, t > G1 ? 0.03 : 0.01)} t={t} cheer={t > G1 ? 1 : 0.55} flashes={t > G1 ? 0.9 : 0.4} grass={[h[0], 0, h[2] - 1]} hit={st.hit}>
      <PlayView st={st} t={t} aura={0.5 + blue * 0.5} trail="#59c3ff" />
      {blue > 0 && <Sparks t={t} n={120} box={[1.0, 2.2, 1.0]} center={[h[0], 1.0, h[2]]} color="#7fd3ff" size={0.04} o={blue} seed="g1b" speed={0.6} />}
      <Dirt t={t} t0={P1.strike.t} p={P1.strike.ball} dir={[0.3, 0, -1]} seed="g1" />
      {t > G1 && <Confetti t={t} t0={G1} center={[0, 0, GZ + 3]} n={120} box={[10, 6, 6]} />}
    </Field>
  );
};
/* 14 · goal 2: header from a cross (slow motion) */
const tau14 = (T: number) => (T < 42.3 ? T : T < 42.9 ? 42.3 + (T - 42.3) * 0.35 : 42.51 + (T - 42.9));
const J14: V3 = [0.2, 0, -11.4];
const play14 = (Tin: number) => {
  const T = tau14(Tin);
  const ry = yaw(J14, [-2.2, 0, GZ]);
  const CT = 42.6;
  const j = seg(T, 42.25, 42.95);
  const y = 4 * 0.78 * j * (1 - j);
  const runK = seg(T, 41.45, 42.25);
  const start: V3 = [-1.4, 0, -6.2];
  const hp: V3 = T < 42.25 ? [lerp(start[0], J14[0], runK), runBob(T, 1, 13), lerp(start[2], J14[2], runK)] : [J14[0], y, J14[2]];
  const hry = T < 42.25 ? yaw(start, J14) : ry;
  const fh = forehead([J14[0], 4 * 0.78 * 0.5 * 0.5, J14[2]], ry);
  const cross: V3 = [6.0, R, -12.5];
  let ball: V3;
  if (T < 41.6) ball = cross;
  else if (T < CT) ball = hop(cross, fh, 2.6, seg(T, 41.6, CT));
  else {
    const v = clamp01((T - CT) / 0.55);
    ball = v < 1 ? hop(fh, [-2.2, 0.5, GZ], 0.2, v) : [-2.2, R + 0.2, GZ - GOAL_D * 0.7];
  }
  let pose: Pose = T < 42.25 ? mixP(runP(T, 1, 13), FOCUS, 1) : { ...FOCUS, legL: [-0.3, 0, 0], legR: [0.6, 0, 0], kneeL: 1.3, kneeR: 1.1, armL: [-1.3, 0, -1.1], armR: [-1.3, 0, 1.1], elbowL: -0.4, elbowR: -0.4, spine: -0.35, head: [-0.4, 0, 0], jaw: 0.3 };
  pose = mixP(pose, { spine: 0.45, head: [0.55, 0, 0], jaw: 0.6 }, Math.exp(-(((T - CT) / 0.08) ** 2)));
  const dj = seg(T, 42.3, 42.95);
  const kd = seg(T, 42.7, 43.05, easeOut);
  const ppl: Char[] = [
    { look: RIVALS[3], p: [J14[0] + 0.7, 4 * 0.5 * dj * (1 - dj), J14[2] - 0.5], ry: 0.4, pose: { armL: [-2.6, 0, -0.4], armR: [-2.6, 0, 0.4], kneeL: 0.6, kneeR: 0.6, jaw: 0.5, brow: 0.8 } },
    { look: RIVALS[1], p: [-0.9, 0, -12.8], ry: 0.8, pose: stance(T, 1) },
    { look: KEEPER, p: [0.3 - kd * 1.7, Math.sin(kd * Math.PI) * 0.5, GZ + 0.8], ry: 0, rz: kd * 1.1, pose: kd > 0 ? { armL: [0, 0, -2.7], armR: [0, 0, 0.6], jaw: 0.6, brow: 0.9 } : stance(T, 9) },
    { look: MATES[2], p: [6.3, 0, -12.1], ry: -1.3, pose: T < 41.8 ? { legR: kf(seg(T, 41.2, 41.7), [[0, 0], [0.5, 0.9], [0.8, -1.3], [1, -0.4]]), kneeR: 0.4, armL: [-0.5, 0, -0.8], armR: [0.5, 0, 0.8], spine: 0.2 } : { armL: [-2.4, 0, -0.4], armR: [-2.4, 0, 0.4], smile: 0.8 } },
  ];
  const hit = T > CT + 0.55 ? { x: -2.2, y: 0.5, dt: T - CT - 0.55 } : null;
  return { hp, hry, pose, ball, ppl, hit, T, CT };
};
export const A14: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const st = play14(t);
  const air = t > 42.25 && t < 43.0;
  const cam: Cam = lt < 0.75
    ? { p: [-2.8, 1.6, -8.0], t: [3.0, 1.5, -12.0], fov: 50 }
    : air
      ? { p: [J14[0] - 3.6, 1.4, J14[2] + 2.6], t: [J14[0], 1.7, J14[2] - 0.4], fov: 50 }
      : camLerp({ p: [-3.4, 1.4, -9.0], t: [-1.0, 1.0, GZ], fov: 46 }, { p: [-3.2, 1.4, -11.0], t: [-1.8, 0.8, GZ], fov: 44 }, seg(t, 43.0, 43.6));
  const gold = seg(t, 42.4, 42.7) * (1 - seg(t, 43.5, 43.8));
  return (
    <Field cam={sh(cam, t, t > G2 ? 0.03 : 0.008)} t={t} cheer={t > G2 ? 1 : 0.6} flashes={t > G2 ? 0.9 : 0.5} grass={[J14[0], 0, J14[2]]} hit={st.hit} filter={air ? "contrast(1.1) saturate(1.2)" : undefined}>
      <Hero7 pose={{ ...st.pose, lid: (st.pose.lid ?? 0) + blink(t) * 0.8 }} p={st.hp} ry={st.hry} t={t} aura={0.5 + gold * 0.5} />
      <Ball p={st.ball} spin={[-st.T * 15, 0, 0]} />
      {st.T > st.CT && st.T < st.CT + 0.6 && <Glow position={st.ball} color="#ffb627" size={1.3} opacity={0.7} />}
      {gold > 0 && <Sparks t={t} n={120} box={[1.0, 2.2, 1.0]} center={[st.hp[0], st.hp[1] + 1.0, st.hp[2]]} color="#ffd27a" size={0.04} o={gold} seed="g2g" speed={0.6} />}
      <People list={st.ppl} />
      {t > G2 && <Confetti t={t} t0={G2} center={[0, 0, GZ + 3]} n={160} box={[10, 6, 6]} />}
    </Field>
  );
};
/* 15 · goal 3: pass, dribble, power shot from outside the box */
const P3: Play = {
  keys: [[44.45, 0.4, 5.6], [45.3, 1.2, 3.4], [46.1, 0.6, 1.6]],
  sp: 13,
  pass: { from: [-4.4, R, 7.2], t0: 43.95, passer: MATES[1] },
  strike: { t: 46.6, ball: [0.45, R, 0.6], s: 1, target: [-2.45, 2.0, GZ], flight: 0.65, h: 0.7, curve: 0.6 },
  defs: [{ x: 0.5, z: 3.1, tp: 45.3, kind: 1 }],
  feint: [45.3],
  keeper: { dive: -2.1, t: 46.95 },
};
export const A15: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const st = runPlay(t, P3);
  const h = st.hp;
  const u = t - P3.strike.t;
  const fuse = seg(t, 45.8, 46.5) * (1 - seg(t, 47.4, 47.45));
  let cam: Cam;
  if (u < -0.15) cam = lt < 0.6 ? { p: [h[0] - 1.5, 1.4, h[2] + 3.0], t: [h[0] - 1.2, 0.6, h[2] - 0.6], fov: 50 } : { p: [h[0] + 1.6, 1.1, h[2] - 3.4], t: [h[0], 0.9, h[2] - 0.3], fov: 48 };
  else if (u < 0.25) cam = { p: [P3.strike.ball[0] + 1.6, 0.45, P3.strike.ball[2] - 0.8], t: [P3.strike.ball[0], 0.5, P3.strike.ball[2] + 0.4], fov: 44 };
  else {
    const b = st.ball;
    cam = { p: [b[0] + 1.4, b[1] + 0.6, b[2] + 3.2], t: [b[0] - 0.4, b[1], b[2] - 3], fov: 50 };
    if (u > P3.strike.flight - 0.05) cam = { p: [-0.5, 1.6, GZ + 6.5], t: [-2.2, 1.4, GZ], fov: 44 };
  }
  return (
    <Field cam={sh(cam, t, u > 0 && u < 0.2 ? 0.04 : t > G3 ? 0.04 : 0.01)} t={t} cheer={t > G3 ? 1 : 0.65} flashes={t > G3 ? 1 : 0.5} grass={[h[0], 0, h[2] - 1]} hit={st.hit}>
      <PlayView st={st} t={t} aura={0.5 + fuse * 0.5} />
      {u > 0 && u < P3.strike.flight + 0.1 && (
        <>
          <Glow position={st.ball} color="#59c3ff" size={1.6} opacity={0.6} />
          <Glow position={st.ball} color="#ffb627" size={1.1} opacity={0.7} />
          <Sparks t={t * 2} n={60} box={[0.5, 0.5, 0.5]} center={st.ball} color={Math.sin(t * 30) > 0 ? "#bfe8ff" : "#ffd27a"} size={0.03} o={0.9} seed="fb" speed={1.5} />
        </>
      )}
      {fuse > 0 && u < 0 && (
        <>
          <Glow position={st.ball} color="#59c3ff" size={0.8} opacity={0.5 * fuse} />
          <Glow position={st.ball} color="#ffb627" size={0.6} opacity={0.5 * fuse} />
        </>
      )}
      <Dirt t={t} t0={P3.strike.t} p={P3.strike.ball} seed="g3" n={36} />
    </Field>
  );
};
/* 16 · celebration */
const CEL: V3 = [-1.0, 0, -7.0];
export const A16: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const slide = seg(lt, 0, 1.2, easeOut);
  const hp: V3 = [CEL[0], -0.3 * Math.sin(slide * Math.PI * 0.5) * (1 - seg(lt, 1.6, 2.0)), CEL[2] + 2.5 * slide];
  let pose: Pose = { ...JOY, jaw: 0.95, legL: [-1.0, 0, -0.1], kneeL: 2.0, legR: [-0.6, 0, 0.1], kneeR: 1.8, spine: -0.45, head: [-0.45, 0, 0], armL: [-0.3, 0, -1.4], armR: [-0.3, 0, 1.4], elbowL: -0.1, elbowR: -0.1, browL: 0.9, browR: 0.9 };
  pose = mixP(pose, { ...JOY, jaw: 0.9, legL: [0, 0, -0.1], kneeL: 0.1, legR: [0, 0, 0.1], kneeR: 0.1, spine: -0.1, head: [-0.15, 0, 0], armL: [-2.7, 0, -0.4], armR: [-2.7, 0, 0.4], elbowL: -0.1, elbowR: -0.1 }, seg(lt, 1.6, 2.1));
  const run = (i: number): Char => {
    const s0: V3 = [-5 + i * 3.2, 0, 1.0 - i * 0.6];
    const k = seg(lt, 0.3, 2.2, easeOut);
    const tgt: V3 = [hp[0] + Math.sin(i * 1.7) * 0.9, 0, hp[2] + 0.5 + Math.cos(i * 1.7) * 0.6];
    const p = lerp3(s0, tgt, k);
    return { look: MATES[i], p: [p[0], k < 1 ? Math.abs(Math.sin(t * 9)) * 0.05 : Math.max(0, Math.sin(t * 8 + i)) * 0.25, p[2]], ry: yaw(s0, tgt), pose: k < 1 ? { ...runA(t, 1, 10), smile: 1 } : { armL: [-2.7, 0, -0.4], armR: [-2.7, 0, 0.4], smile: 1, jaw: 0.8, brow: 0.8 } };
  };
  const cam = camLerp({ p: [CEL[0] + 0.5, 1.2, CEL[2] + 6.4], t: [CEL[0], 1.4, CEL[2] + 2], fov: 46 }, { p: [CEL[0] + 1.6, 1.6, CEL[2] + 7.2], t: [CEL[0], 1.8, CEL[2] + 2.5], fov: 48 }, seg(lt, 0, 2.7, easeInOut));
  return (
    <Field cam={sh(cam, t, 0.01)} t={t} cheer={1} flashes={1} grass={[hp[0], 0, hp[2]]}>
      <Hero7 pose={pose} p={hp} ry={0} t={t} aura={0.9} sparks={0.8} />
      <People list={[0, 1, 2, 3].map(run)} />
      <Confetti t={t} t0={G3} center={[CEL[0], 0, CEL[2] + 3]} n={260} box={[10, 7, 8]} />
      <Dirt t={t} t0={from + 0.05} p={[CEL[0], 0.05, CEL[2] + 0.5]} dir={[0, 0, 1]} seed="sl" n={40} />
    </Field>
  );
};
/* 17 · the team lifts him */
export const A17: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const lift = seg(lt, 0.6, 1.6, easeInOut);
  const bob = Math.sin(t * 5) * 0.06 * lift;
  const hp: V3 = [0, lift * 1.25 + bob, 0];
  const pose: Pose = mixP({ ...JOY, jaw: 0.8, armL: [-2.6, 0, -0.5], armR: [-2.6, 0, 0.5] }, { ...JOY, jaw: 0.9, legL: [-0.4, 0, -0.2], legR: [-0.4, 0, 0.2], kneeL: 0.5, kneeR: 0.5, armL: [-2.8, 0, -0.7], armR: [-2.8, 0, 0.7], elbowL: -0.1, elbowR: -0.1, head: [-0.2, 0.3 * Math.sin(t * 1.5), 0] }, lift);
  const ppl: Char[] = [0, 1, 2, 3].map((i) => {
    const a = (i / 4) * Math.PI * 2 + 0.6;
    const p: V3 = [Math.sin(a) * 0.62, 0, Math.cos(a) * 0.62];
    return { look: MATES[i], p, ry: a + Math.PI, pose: { armL: [-2.6 * lift - 0.4, 0, -0.3], armR: [-2.6 * lift - 0.4, 0, 0.3], elbowL: -0.3, elbowR: -0.3, smile: 1, jaw: 0.5 + 0.3 * Math.sin(t * 6 + i), brow: 0.6, blink: blink(t, i) } };
  });
  const ang = lerp(-0.5, 0.6, seg(lt, 0, 3.95, easeInOut));
  const cam: Cam = { p: [Math.sin(ang) * 6.2, 1.3, Math.cos(ang) * 6.2], t: [0, 2.0, 0], fov: 46 };
  return (
    <Field cam={cam} t={t} cheer={0.95} flashes={0.9} grass={[0, 0, 0]}>
      <Hero7 pose={pose} p={hp} t={t} aura={0.6} sparks={0.4} shadow={false} />
      <People list={ppl} />
      <People list={[4, 5].map((i) => ({ look: MATES[i - 4 + 2], p: [(i - 4.5) * 3.2, Math.max(0, Math.sin(t * 7 + i)) * 0.3, -1.8] as V3, ry: 0, pose: { armL: [-2.7, 0, -0.4], armR: [-2.7, 0, 0.4], smile: 1, jaw: 0.7 } }))} />
      <Confetti t={t} t0={G3} center={[0, 0, 0]} n={200} box={[9, 7, 7]} />
    </Field>
  );
};

/* ================= 18 · who do we combine next? ================= */
const qTex = () =>
  canvasTex("qmark", 128, 128, (g) => {
    g.font = "bold 110px sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = "#ffffff";
    g.shadowColor = "#7fd3ff";
    g.shadowBlur = 18;
    g.fillText("?", 64, 70);
  });
const Silhouette: React.FC<{ p: V3; t: number; seed: number }> = ({ p, t, seed }) => (
  <>
    <Athlete look={SHADOW_LOOK} position={p} ry={0} pose={{ armL: [0.05 * Math.sin(t + seed), 0, -0.2], armR: [0.05 * Math.sin(t + seed + 1), 0, 0.2] }} />
    <mesh position={[p[0], 2.35 + 0.08 * Math.sin(t * 3 + seed), p[2]]}>
      <planeGeometry args={[0.7, 0.7]} />
      <meshBasicMaterial map={qTex()} transparent depthWrite={false} toneMapped={false} side={THREE.DoubleSide} />
    </mesh>
    <Glow position={[p[0], 1.1, p[2] - 0.4]} color="#ffffff" size={2.4} opacity={0.18} />
  </>
);
export const A18: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const point = seg(t, 55.75, 56.05, easeOut);
  let pose = mixP(idle(t, 0.5), { ...WOW, jaw: 0.35, head: [0, 0.5 * Math.sin(t * 1.6), 0], look: [0.6 * Math.sin(t * 1.6), 0] }, 1);
  pose = mixP(pose, { armR: [-1.55, 0, 0.1], elbowR: -0.05, head: [0, 0, 0], look: [0, 0], ...JOY, jaw: 0.5 }, point);
  const cam = camLerp({ p: [0, 1.6, 7.4], t: [0, 1.25, -0.6], fov: 46 }, { p: [0, 1.5, 6.4], t: [0, 1.2, -0.6], fov: 46 }, seg(lt, 0, 2.55, easeInOut));
  return (
    <Field cam={sh(cam, t, point * 0.004)} t={t} cheer={0.6} flashes={0.6} grass={[0, 0, 0.5]}>
      <Athlete look={MESSI} position={[-0.95, 0, -0.6]} ry={0.3} pose={{ smile: 0.8, armL: [-0.2, 0, -0.3], armR: [-0.4, 0, 0.3], blink: blink(t, 1), head: [0, 0.3, 0] }} scale={0.94} />
      <Athlete look={CR_LOOK} position={[0.95, 0, -0.6]} ry={-0.3} pose={{ smile: 0.7, armL: [-0.4, 0, -0.3], armR: [-0.2, 0, 0.3], blink: blink(t, 2), head: [0, -0.3, 0] }} />
      <Silhouette p={[-1.9, 0, -2.2]} t={t} seed={0} />
      <Silhouette p={[1.9, 0, -2.2]} t={t} seed={2} />
      <Hero7 pose={pose} p={[0, 0, 0.8]} t={t} aura={0.35} sparks={0.2} />
    </Field>
  );
};
/* 19 · subscribe + final energy (keeps moving to the last frame) */
const PRESS = 57.05;
export const A19: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const reach = seg(t, PRESS - 0.45, PRESS, easeInOut);
  const back = seg(t, PRESS + 0.15, PRESS + 0.5, easeOut);
  const press = Math.exp(-(((t - PRESS) / 0.09) ** 2));
  const done = t > PRESS;
  const charge = seg(t, 58.6, 60.2, easeInOut);
  let pose = mixP(idle(t, 0.6), { ...JOY, jaw: 0.4, look: [0.5, -0.4], head: [0.25, 0.3, 0] }, 1);
  pose = mixP(pose, { armR: [-1.0, 0.45, 0.35], elbowR: -0.55, spine: 0.25, look: [0.5, -0.6], head: [0.35, 0.3, 0] }, reach * (1 - back));
  pose = mixP(pose, { ...JOY, jaw: 0.8, armR: [-2.5, 0, 0.5], elbowR: -0.4, armL: [-0.3, 0, -0.8], look: [0, 0], head: [0, 0, 0] }, back);
  pose = mixP(pose, { armL: [-2.8, 0, -0.6], armR: [-2.8, 0, 0.6], elbowL: -0.1, elbowR: -0.1, spine: -0.15, head: [-0.2, 0, 0], jaw: 0.7 }, charge);
  const ang = lerp(-0.25, 0.4, seg(lt, 0, 5.75, easeInOut));
  const dist = lerp(3.6, 4.6, charge);
  const cam: Cam = { p: [Math.sin(ang) * dist + 0.2, 1.7 + charge * 0.1, Math.cos(ang) * dist], t: [0.3, 1.15 + charge * 0.15, 0.2], fov: 44 };
  const pulse = 0.5 + 0.5 * Math.sin(t * 4);
  return (
    <Field cam={sh(cam, t, press * 0.02)} t={t} cheer={0.6} flashes={0.6} grass={[0, 0, 0.5]}>
      <Hero7 pose={pose} p={[0, 0, 0]} ry={0.25} t={t} aura={0.4 + charge * 0.6} glow={charge * 0.6} />
      <group position={[0, -charge * 1.4, 0]}>
        <SubButton position={[0.85, 0, 0.45]} press={press} done={done} ry={-0.25} />
      </group>
      {done && <Sparks t={t} n={120} box={[1.4, 1.2, 1.2]} center={[0.85, 1.3, 0.45]} color="#ff6a6a" size={0.03} o={1 - seg(t, PRESS + 0.5, PRESS + 1.5)} seed="sub7" speed={0.8} />}
      <Converge t={t} k={charge} target={[-0.1, 1.2, 0]} color="#7fd3ff" n={50} radius={2.6} />
      <Converge t={t + 0.5} k={charge} target={[0.1, 1.2, 0]} color="#ffc23a" n={50} radius={2.6} />
      <Glow position={[-0.4, 1.2, -0.3]} color="#59c3ff" size={3 + charge * 1.5} opacity={0.2 + charge * 0.2 * pulse} />
      <Glow position={[0.4, 1.2, -0.3]} color="#ffb627" size={3 + charge * 1.5} opacity={0.2 + charge * 0.2 * (1 - pulse)} />
    </Field>
  );
};

export const SHOT_COMPONENTS = [A01, A02, A03, A04, A05, A06, A07, A08, A09, A10, A11, A12, A13, A14, A15, A16, A17, A18, A19];


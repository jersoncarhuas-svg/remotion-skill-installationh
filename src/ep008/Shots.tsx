import React from "react";
import * as THREE from "three";
import { Cam, V3, camLerp, clamp01, easeIn, easeInOut, easeOut, lerp, lerp3, seg } from "../lib/util";
import { Pose } from "../three/Skeleton";
import { Glow } from "../three/Props";
import { Converge } from "../three/Organs";
import { Sparks } from "../c001/world/Props";
import { AP, Athlete, BALL_R, Ball, CR_LOOK, Confetti, Dirt, GOAL_D, Look, canvasTex, hop, runA } from "../ep005/world/Football";
import { Char, FOCUS, Field, JOY, PANIC, People, WOW, add, blink, fk, forehead, fwd, headTop, idle, kf, mixA, mixP, runBob, runP, scl, sh, stance, useT, yaw } from "../ep006/base";
import { Holo, SubButton } from "../ep006/world/Props6";
import { MESSI } from "../ep006/Shots";
import { Hero8 } from "./hero";
import { AMARELO, AZUL, VERDE } from "./world/KitBrasil";
import { Star } from "./world/Stars";
import { GR, GW } from "./time";

export type ShotProps = { from: number; dur: number };
const R = BALL_R;
const GZ = -18;
type Key = [number, number, number];

/* ---------------- cast ---------------- */
const MATE = (n: string, skin: string, hair: string, hs: Look["hairStyle"]): Look => ({ shirt: AMARELO, shorts: AZUL, socks: "#f4f4f4", boots: "#111", skin, hair, hairStyle: hs, num: null, numLabel: n, numColor: VERDE });
const MATES = [MATE("8", "#c98d67", "#1a120c", "buzz"), MATE("5", "#7a4e33", "#0d0a08", "curly"), MATE("9", "#f0c8a0", "#6a4a2a", "buzz"), MATE("4", "#e2b08c", "#2a1a10", "bald")];
const RIV = (skin: string, hair: string, hs: Look["hairStyle"], beard = false): Look => ({ shirt: "#7a1f2b", shorts: "#f4f4f4", socks: "#7a1f2b", boots: "#111", skin, hair, hairStyle: hs, num: null, beard });
const RIVALS = [RIV("#e8b48f", "#3b2414", "buzz"), RIV("#7a4e33", "#0d0a08", "curly"), RIV("#f0c8a0", "#b88a4a", "buzz", true), RIV("#c98d67", "#1a120c", "bald"), RIV("#5e3b28", "#0d0a08", "buzz", true)];
const KEEPER: Look = { shirt: "#ff8a1e", shorts: "#111318", socks: "#ff8a1e", boots: "#111", skin: "#d9a27b", hair: "#2a1a10", hairStyle: "buzz", num: null };
const OUR_KEEPER: Look = { shirt: "#2b2f3a", shorts: "#2b2f3a", socks: "#2b2f3a", boots: "#111", skin: "#c98d67", hair: "#1a120c", hairStyle: "buzz", num: null };

/* ---------------- mechanics ---------------- */
const TOUCH_A = -0.85, TOUCH_B = 0.55;
const touch = (s: 1 | -1, k: number): Pose => (s === -1 ? { legL: [TOUCH_A * k, 0, 0], kneeL: TOUCH_B * k } : { legR: [TOUCH_A * k, 0, 0], kneeR: TOUCH_B * k });
const touchPt = (p: V3, ry: number, s: 1 | -1): V3 => add(fk(p, ry, TOUCH_A, TOUCH_B, s, [0, -0.8, 0.12]), [0, R, 0]);
const dribble = (p: V3, ry: number, t: number, sp: number, s: 1 | -1 = -1): V3 => {
  const f = ((t * sp) / (2 * Math.PI)) % 1;
  const side: V3 = [Math.cos(ry), 0, -Math.sin(ry)];
  return add(add(add(p, scl(fwd(ry), 0.4 + 0.28 * f)), scl(side, 0.07 * -s)), [0, R, 0]);
};
const along = (T: number, keys: Key[]): { p: V3; ry: number; v: number } => {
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
  const v = Math.hypot(q[0] - p[0], q[2] - p[2]) / 0.05;
  const ry = v > 0.02 ? yaw(p, q) : Math.PI;
  return { p, ry, v };
};
/** defender reactions (beaten) */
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
const lid = (p: Pose, t: number): Pose => ({ ...p, lid: (p.lid ?? 0) + blink(t) * 0.8 });
const SMILE: Pose = { ...JOY, jaw: 0.45, browL: 0.35, browR: 0.35 };
/** run along keys with the ball at the feet */
const runner = (T: number, keys: Key[], sp = 13, feints: number[] = []) => {
  const a = along(T, keys);
  const moving = T >= keys[0][0] && T < keys[keys.length - 1][0];
  const k = clamp01(a.v / 5);
  const hp: V3 = [a.p[0], moving ? runBob(T, k, sp) : 0, a.p[2]];
  let pose: Pose = mixP(mixP(idle(T, 0.4), runP(T, 1, sp), k), FOCUS, 1);
  feints.forEach((tf, i) => {
    const e = Math.exp(-(((T - tf + 0.2) / 0.12) ** 2));
    pose = mixP(pose, { body: [0, 0, (i % 2 ? 1 : -1) * 0.32], spine: 0.35, head: [0, (i % 2 ? -1 : 1) * 0.3, 0] }, e);
  });
  return { hp, hry: a.ry, pose, ball: dribble([hp[0], 0, hp[2]], a.ry, T, sp), k };
};
/** label sprite (numbers / question marks) */
const labelTex = (s: string, c: string) =>
  canvasTex(`lab8${s}${c}`, 128, 128, (g) => {
    g.font = "bold 100px sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.lineWidth = 10;
    g.strokeStyle = "#05060a";
    g.strokeText(s, 64, 70);
    g.fillStyle = c;
    g.shadowColor = c;
    g.shadowBlur = 16;
    g.fillText(s, 64, 70);
  });
const Label: React.FC<{ p: V3; s: string; c: string; k?: number; size?: number }> = ({ p, s, c, k = 1, size = 0.6 }) =>
  k <= 0.01 ? null : (
    <mesh position={p} scale={k}>
      <planeGeometry args={[size, size]} />
      <meshBasicMaterial map={labelTex(s, c)} transparent depthWrite={false} toneMapped={false} side={THREE.DoubleSide} />
    </mesh>
  );
const Trail: React.FC<{ T: number; keys: Key[]; on: number }> = ({ T, keys, on }) =>
  on <= 0.01 ? null : (
    <>
      {[1, 2, 3, 4].map((i) => {
        const a = along(T - i * 0.07, keys);
        return <Glow key={i} position={[a.p[0], 1.0, a.p[2]]} color={i % 2 ? "#22d36a" : "#ffc61a"} size={1.5 - i * 0.18} opacity={on * (0.45 - i * 0.08)} />;
      })}
    </>
  );

/* ================= 1-2 · Neymar + Ronaldinho → fusion ================= */
const HC: V3 = [0, 0, 0.3];
const NP: V3 = [-1.15, 0, -0.5], RP: V3 = [1.15, 0, -0.5];
const FUSE = 4.55;
const neyMoves = (t: number): AP => {
  const k = 1 - Math.abs(Math.sin(t * 5));
  return { legR: -0.7 * k, kneeR: 0.6 * k, legL: 0.05, armL: [-0.2, 0, -0.6], armR: [-0.2, 0, 0.6], spine: 0.15, head: [0.25, 0, 0], smile: 0.6, blink: blink(t, 1) };
};
const ronMoves = (t: number): AP => {
  const s = Math.sin(t * 6.5);
  return { legL: 0.25 * s, legR: -0.25 * s, kneeL: 0.35, kneeR: 0.35, twist: 0.25 * s, armL: [-0.7 + 0.3 * s, 0, -0.7], armR: [-0.7 - 0.3 * s, 0, 0.7], elbowL: -1.3, elbowR: -1.3, head: [0, 0.15 * s, 0.1 * s], smile: 1, jaw: 0.35, brow: 0.4, blink: blink(t, 3) };
};
const IntroCast: React.FC<{ t: number; k?: number }> = ({ t, k = 0 }) => {
  const ballN: V3 = [NP[0] + 0.22, R + 0.55 * Math.abs(Math.sin(t * 5)), NP[2] + 0.42];
  return (
    <>
      <Star who="ney" position={NP} ry={0.45} pose={mixA(neyMoves(t), { armR: [-1.4, 0.3, 0.3], elbowR: -0.1, smile: 1, jaw: 0.3, legR: 0, kneeR: 0 }, k)} />
      {k < 0.5 && <Ball p={ballN} spin={[t * 9, 0, 0]} />}
      <Star who="ron" position={RP} ry={-0.45} pose={mixA(ronMoves(t), { armL: [-2.5, 0, -0.4], elbowL: -0.2, smile: 1, jaw: 0.45 }, k)} />
      <Glow position={[NP[0], 1.1, NP[2] - 0.3]} color="#22d36a" size={3} opacity={0.35} />
      <Glow position={[RP[0], 1.1, RP[2] - 0.3]} color="#ffc61a" size={3} opacity={0.35} />
    </>
  );
};
export const B01: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const pose = mixP(idle(t, 0.4), { ...WOW, armL: [-0.3, 0, -0.8], armR: [-0.3, 0, 0.8], head: [0, 0.5 * Math.sin(t * 1.4), 0], look: [0.6 * Math.sin(t * 1.4), 0] }, 1);
  const cam = camLerp({ p: [0, 1.55, 6.4], t: [0, 1.15, -0.3], fov: 46 }, { p: [0.15, 1.5, 5.2], t: [0, 1.15, -0.2], fov: 46 }, seg(lt, 0, 2.9, easeInOut));
  return (
    <Field cam={cam} t={t} cheer={0.8} flashes={0.6} grass={[0, 0, 0.5]}>
      <Hero8 pose={lid(pose, t)} p={HC} t={t} aura={0.15} kit10 />
      <IntroCast t={t} />
    </Field>
  );
};
export const B02: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const beam = seg(t, 3.0, 3.7);
  const charge = seg(t, 3.3, FUSE, easeIn);
  const after = t >= FUSE;
  let pose = mixP(idle(t, 0.4), { ...WOW, armL: [-0.4, 0, -0.9], armR: [-0.4, 0, 0.9] }, 1);
  pose = mixP(pose, { spine: -0.3, head: [-0.25, 0, 0], jaw: 0.7, armL: [0.3, 0, -1.2], armR: [0.3, 0, 1.2], legL: [0, 0, -0.25], legR: [0, 0, 0.25], lid: 0, pupil: 0.6 }, charge);
  if (after) pose = mixP(pose, { ...JOY, armL: [-2.5, 0, -0.5], armR: [-2.5, 0, 0.5], elbowL: -0.2, elbowR: -0.2, spine: -0.1, head: [-0.1, 0, 0] }, seg(t, FUSE, FUSE + 0.4, easeOut));
  const cam = camLerp({ p: [0.2, 1.6, 5.6], t: [0, 1.25, -0.2], fov: 46 }, { p: [0.1, 1.7, 3.9], t: [0, 1.4, 0.2], fov: 44 }, seg(lt, 0, 2.7, easeInOut));
  const hand = (p: V3, s: number): V3 => [p[0] + s * 0.35, 1.25, p[2] + 0.3];
  const off = 1 - seg(t, FUSE, FUSE + 0.3);
  return (
    <Field cam={sh(cam, t, after ? 0.02 * (1 - seg(t, FUSE, FUSE + 0.8)) : charge * 0.01)} t={t} cheer={after ? 1 : 0.8} flashes={after ? 1 : 0.6} grass={[0, 0, 0.5]}>
      <Hero8 pose={pose} p={HC} t={t} aura={0.2 + charge * 0.8} kit10={!after} glow={after ? 1 - seg(t, FUSE, FUSE + 1.2) : 0} sparks={0.3 + charge * 0.7} />
      <IntroCast t={t} k={seg(t, 2.95, 3.4)} />
      <Holo pts={[hand(NP, 1), [-0.8, 1.9, 0.1], [-0.3, 1.25, HC[2]]]} color="#22d36a" r={0.045} k={beam} o={0.9 * off} />
      <Holo pts={[hand(RP, -1), [0.8, 1.9, 0.1], [0.3, 1.25, HC[2]]]} color="#ffc61a" r={0.045} k={beam} o={0.9 * off} />
      <Converge t={t} k={charge} target={[HC[0] - 0.1, 1.2, HC[2]]} color="#5dff9a" n={60} radius={2.2} />
      <Converge t={t + 0.5} k={charge} target={[HC[0] + 0.1, 1.2, HC[2]]} color="#ffd23a" n={60} radius={2.2} />
      {after && <Sparks t={(t - FUSE) * 4} n={200} box={[2.4, 3, 2.4]} center={[0, 1.3, HC[2]]} color="#ffffff" size={0.04} o={1 - seg(t, FUSE, FUSE + 1)} seed="fuse8" speed={1} />}
    </Field>
  );
};

/* ================= 3 · freestyle: football becomes a show ================= */
const KP: V3 = [0, 0, 1];
const KT = Array.from({ length: 8 }).map((_, i) => 5.85 + i * 0.3);
export const B03: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const ry = 0.1;
  const L = touchPt(KP, ry, -1), Rr = touchPt(KP, ry, 1);
  const pt = (i: number) => (i % 2 ? Rr : L);
  const HEAD: V3 = add(forehead(KP, ry), [0, 0.12, -0.12]);
  const FLICK = KT[KT.length - 1], HD = 8.5, CATCH = 9.0;
  let ball: V3;
  if (t < KT[0]) ball = hop([KP[0] + 0.3, R, KP[2] + 0.8], L, 0.3, seg(t, 5.6, KT[0]));
  else if (t < FLICK) {
    const i = KT.findIndex((k, j) => t >= k && t < KT[j + 1]);
    ball = hop(pt(i), pt(i + 1), 0.42, (t - KT[i]) / (KT[i + 1] - KT[i]));
  } else if (t < HD) ball = hop(pt(KT.length - 1), HEAD, 1.4, (t - FLICK) / (HD - FLICK));
  else ball = hop(HEAD, L, 0.6, Math.min(1, (t - HD) / (CATCH - HD)));
  let pose = mixP(idle(t, 0.6), { ...SMILE, armL: [-0.2, 0, -0.8], armR: [-0.2, 0, 0.8], elbowL: -0.3, elbowR: -0.3, head: [0.35, 0, 0], look: [0, -0.6] }, 1);
  KT.forEach((k, i) => (pose = mixP(pose, touch(i % 2 ? 1 : -1, 1), Math.exp(-(((t - k) / 0.1) ** 2)))));
  pose = mixP(pose, { head: [-0.45, 0, 0], look: [0, 0.6], spine: -0.15, jaw: 0.5 }, seg(t, FLICK + 0.1, HD - 0.15) * (1 - seg(t, HD + 0.1, HD + 0.35)));
  pose = mixP(pose, { legL: [-0.4, 0, 0], kneeL: 0.6 }, Math.exp(-(((t - CATCH) / 0.1) ** 2)));
  const ang = lerp(-0.7, 0.6, seg(lt, 0, 3.65, easeInOut));
  const cam: Cam = { p: [KP[0] + Math.sin(ang) * 3.0, 1.2, KP[2] + Math.cos(ang) * 3.0], t: [KP[0], 1.05, KP[2]], fov: 46 };
  const g = Math.sin(((t - 5.85) / 0.3) * Math.PI) > 0;
  return (
    <Field cam={cam} t={t} cheer={0.7} flashes={0.6} grass={[KP[0], 0, KP[2]]}>
      <Hero8 pose={lid(pose, t)} p={KP} ry={ry} t={t} aura={0.5} />
      <Ball p={ball} spin={[-t * 10, t * 4, 0]} glow={0.1} />
      <Glow position={ball} color={g ? "#22d36a" : "#ffc61a"} size={0.7} opacity={0.45} />
    </Field>
  );
};
/* 4 · your personal show: ball balanced on the skull, spotlights */
export const B04: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const p: V3 = [0, 0, 0.6];
  const open = seg(lt, 0, 0.4, easeOut);
  const pose = mixP(mixP(idle(t, 0.7), { ...SMILE, head: [-0.12, 0, 0], look: [0, 0.2] }, 1), { armL: [-0.3, 0, -1.45], armR: [-0.3, 0, 1.45], elbowL: -0.1, elbowR: -0.1, spine: -0.1, jaw: 0.6 }, open);
  const ball = add(headTop(p), [0, 0.02 * Math.sin(t * 9), 0]);
  const cam = camLerp({ p: [0.9, 0.55, 3.6], t: [0, 1.55, 0.3], fov: 46 }, { p: [0.5, 0.6, 3.0], t: [0, 1.6, 0.4], fov: 46 }, seg(lt, 0, 1.35, easeInOut));
  return (
    <Field cam={cam} t={t} cheer={1} flashes={1} grass={[0, 0, 0.5]}>
      <Hero8 pose={lid(pose, t)} p={p} t={t} aura={0.7} glow={0.3} />
      <Ball p={ball} spin={[0, t * 14, 0]} glow={0.2} />
      <Glow position={[-1.2, 3.2, -0.6]} color="#22d36a" size={5} opacity={0.35} />
      <Glow position={[1.2, 3.2, -0.6]} color="#ffc61a" size={5} opacity={0.35} />
      <Sparks t={t} n={180} box={[5, 4, 2]} center={[0, 3.6, -2.5]} color="#ffe27a" size={0.04} o={0.9} seed="show" speed={0.8} />
      <Sparks t={t + 1} n={140} box={[5, 4, 2]} center={[0, 3.6, -2.5]} color="#8dffb5" size={0.04} o={0.9} seed="show2" speed={0.8} />
    </Field>
  );
};

/* ================= 5 · agility: change direction before they react ================= */
const K5: Key[] = [[10.6, 0, 9], [11.4, -1.1, 7.0], [12.1, 1.1, 5.2], [12.8, -1.1, 3.4], [13.5, 1.0, 1.6], [14.3, -0.5, -0.4], [15.65, 0.2, -3.6]];
const D5 = [{ x: -0.1, z: 6.1, tp: 11.75, kind: 2 }, { x: 0.25, z: 4.3, tp: 12.45, kind: 0 }, { x: -0.25, z: 2.5, tp: 13.15, kind: 3 }, { x: 0.3, z: 0.7, tp: 13.85, kind: 1 }];
export const B05: React.FC<ShotProps> = ({ from }) => {
  const { t } = useT(from);
  const st = runner(t, K5, 14, [11.4, 12.1, 12.8, 13.5]);
  const h = st.hp;
  const ppl = D5.map((d, i) => react(t, d, RIVALS[i], i));
  const cam: Cam = { p: [h[0] * 0.3 + 4.2, 2.6, h[2] - 2.2], t: [h[0] * 0.7, 0.8, h[2] - 0.3], fov: 50 };
  return (
    <Field cam={sh(cam, t, 0.01)} t={t} cheer={0.6} flashes={0.4} grass={[h[0], 0, h[2]]}>
      <Hero8 pose={lid(st.pose, t)} p={h} ry={st.hry} t={t} aura={0.6} />
      <Ball p={st.ball} spin={[-t * 20, 0, 0]} />
      <People list={ppl} />
      <Trail T={t} keys={K5} on={1} />
      {D5.map((d, i) => <Dirt key={i} t={t} t0={d.tp - 0.6} p={[K5[i + 1][1], 0.05, K5[i + 1][2]]} dir={[K5[i + 1][1] > 0 ? 1 : -1, 0, 0]} seed={`cut${i}`} n={24} />)}
    </Field>
  );
};

/* ================= 6 · creativity: the no-look pass ================= */
const K6: Key[] = [[15.6, 0, 4.6], [18.8, 0, 0.9]];
const PASS = 18.85;
const MATE6: V3 = [3.3, 0, -1.4];
export const B06: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const st = runner(Math.min(t, 18.79), K6, 9);
  const h = st.hp;
  const pk = Math.exp(-(((t - PASS) / 0.1) ** 2));
  const away = seg(t, 18.3, 18.7) * (1 - seg(t, 19.5, 19.9));
  let pose = mixP(st.pose, SMILE, 1);
  if (t > 18.75) pose = mixP(idle(t, 0.5), SMILE, 1);
  pose = mixP(pose, { head: [0, 1.0, 0], look: [0.9, 0], jaw: 0.6, browL: 0.6, browR: 0.6 }, away);
  pose = mixP(pose, { legL: [-0.35, 0, -0.75], kneeL: 0.2, body: [0, 0, 0.1] }, pk);
  const b0 = dribble([h[0], 0, h[2]], Math.PI, 18.79, 9);
  const tgt: V3 = add(MATE6, [-0.35, R, 0.3]);
  const ball: V3 = t < PASS ? (t < 18.79 ? st.ball : b0) : lerp3(b0, tgt, seg(t, PASS, PASS + 0.55, easeOut));
  const fooled = seg(t, 18.5, 19.0, easeOut);
  const def: Char = { look: RIVALS[3], p: [0.25 - fooled * 0.8, 0, h[2] - 2.1], ry: -fooled * 0.6, pose: mixA(stance(t, 3), { head: [0, -0.8, 0], legL: -0.9, kneeL: 0.3, spine: 0.5, armL: [-1.2, 0, -0.8], jaw: 0.4, brow: 0.6 }, fooled) };
  const recv = seg(t, PASS + 0.45, PASS + 0.7);
  const mate: Char = { look: MATES[2], p: MATE6, ry: -1.3, pose: recv > 0 ? { legR: -0.5 * (1 - recv), smile: 0.8, armL: [-2.4 * recv, 0, -0.4], armR: [-0.3, 0, 0.5], jaw: 0.6 } : { ...stance(t, 5), brow: 0.2 } };
  const wide = t > 18.6;
  const cam: Cam = wide
    ? camLerp({ p: [h[0] + 3.4, 2.0, h[2] + 0.2], t: [h[0] + 0.6, 0.9, h[2] - 1.0], fov: 54 }, { p: [h[0] + 3.2, 2.4, h[2] + 1.0], t: [h[0] + 0.9, 0.7, h[2] - 1.2], fov: 54 }, seg(t, 18.6, 19.9, easeInOut))
    : camLerp({ p: [h[0] + 3.2, 1.55, h[2] - 1.6], t: [h[0], 1.1, h[2] - 0.6], fov: 46 }, { p: [h[0] + 2.6, 1.6, h[2] - 1.4], t: [h[0], 1.2, h[2] - 0.4], fov: 46 }, seg(lt, 0, 3.0, easeInOut));
  return (
    <Field cam={sh(cam, t, 0.006)} t={t} cheer={0.6} flashes={0.5} grass={[h[0], 0, h[2]]}>
      <Hero8 pose={lid(pose, t)} p={h} ry={t > 18.75 ? Math.PI : st.hry} t={t} aura={0.45} />
      <Ball p={ball} spin={[-t * 12, t * 5, 0]} />
      {t > PASS && t < PASS + 0.7 && <Glow position={ball} color="#ffc61a" size={1.0} opacity={0.6} />}
      <People list={[def, mate]} />
    </Field>
  );
};

/* ================= 7 · the elástica (slow motion) + dribbles ================= */
const tau7 = (T: number) => (T < 20.15 ? T : T < 20.75 ? 20.15 + (T - 20.15) * 0.4 : 20.39 + (T - 20.75));
const K7: Key[] = [[19.95, 0, 2.2], [20.25, 0, -0.35], [20.45, -0.25, -0.7], [21.0, -0.9, -2.6], [21.5, -0.2, -4.2], [22.3, 0.4, -6.8]];
const E0 = 20.18, E1 = 20.42;
export const B07: React.FC<ShotProps> = ({ from }) => {
  const { t } = useT(from);
  const T = tau7(t);
  const st = runner(T, K7, 13, [21.5]);
  const h = st.hp;
  const u = seg(T, E0, E1);
  const inE = T > E0 - 0.05 && T < E1 + 0.05;
  let pose = st.pose;
  let ball = st.ball;
  if (inE) {
    const ex = kf(u, [[0, 0.05], [0.45, 0.42], [1, -0.5]]);
    ball = [h[0] + ex, R, h[2] - 0.5];
    pose = mixP(mixP(idle(T, 0.4), { ...FOCUS, spine: 0.35 }, 1), { legR: [-0.55, 0, kf(u, [[0, 0], [0.45, -0.45], [1, 0.35]])], kneeR: 0.35, body: [0, 0, kf(u, [[0, 0], [0.45, -0.18], [1, 0.25]])], armL: [-0.4, 0, -1.0], armR: [-0.4, 0, 1.0], head: [0.3, 0, 0], look: [0, -0.5] }, 1);
  }
  const bite = seg(T, E0 + 0.03, E0 + 0.15, easeOut), fall = seg(T, E1, E1 + 0.4, easeIn);
  const d1: Char = { look: RIVALS[0], p: [0.1 + bite * 0.6, 0, -1.5], ry: 0, rz: -fall * 1.25, pose: mixA(stance(T, 0), { legR: -0.9, kneeR: 0.2, spreadR: 0.3, spine: 0.45, armL: [-0.5, 0, -1.3], armR: [-0.9, 0, 1.2], jaw: 0.6, brow: 0.9 }, bite) };
  const d2 = react(T, { x: -0.55, z: -4.6, tp: 21.6, kind: 1 }, RIVALS[2], 2);
  const slow = t > 20.15 && t < 20.75;
  const cam: Cam = slow ? { p: [2.5, 1.1, -3.7], t: [0.0, 0.7, -0.9], fov: 46 } : { p: [h[0] + 2.4, 1.45, h[2] - 3.2], t: [h[0] - 0.2, 0.75, h[2] - 0.3], fov: 48 };
  return (
    <Field cam={sh(cam, t, 0.008)} t={t} cheer={0.6} flashes={0.4} grass={[h[0], 0, h[2]]} filter={slow ? "contrast(1.1) saturate(1.25)" : undefined}>
      <Hero8 pose={lid(pose, t)} p={h} ry={inE ? Math.PI : st.hry} t={t} aura={0.5 + (slow ? 0.4 : 0)} />
      <Ball p={ball} spin={[-T * 20, 0, 0]} />
      {inE && <Glow position={ball} color="#ffc61a" size={0.9} opacity={0.6} />}
      <People list={[d1, d2]} />
      <Dirt t={T} t0={E1} p={[0.4, 0.05, -1.5]} dir={[1, 0, 0]} seed="el" n={30} />
    </Field>
  );
};

/* ================= 8-12 · five defenders: túnel, bicicleta, sombrerito, the other two ================= */
const DEF: V3[] = [[0, 0, 6.6], [0.2, 0, 3.6], [-0.2, 0, 0.6], [-0.85, 0, -2.6], [0.85, 0, -2.8]];
const START: V3 = [0, 0, 9.6];
const TUN = 26.72, BIC0 = 27.95, BIC1 = 28.55, FL = 30.2, FL1 = 30.78, STOP = 32.5;
const K9: Key[] = [
  [25.85, 0, 9.6], [26.7, 0, 7.75], [27.0, 0.95, 6.6], [27.35, 0.15, 5.45], [27.95, 0.1, 4.55], [28.55, 0.1, 4.5], [28.95, -0.75, 3.3], [29.5, -0.4, 2.1], [30.15, -0.2, 1.6],
  [30.5, -1.0, 0.6], [30.85, -0.45, -0.75], [31.25, -0.1, -1.7], [31.75, 0, -3.4], [32.5, 0, -5.4],
];
const juggle = (T: number, p: V3, t0: number) => {
  const L = touchPt(p, Math.PI, -1), Rr = touchPt(p, Math.PI, 1);
  const n = Math.floor((T - t0) / 0.36);
  const u = ((T - t0) / 0.36) % 1;
  const a = n % 2 ? Rr : L, b = n % 2 ? L : Rr;
  const ball = hop(a, b, 0.55, u);
  const pose = mixP(touch(n % 2 ? 1 : -1, 1), touch(n % 2 ? -1 : 1, 1), u);
  const k = Math.exp(-((u / 0.15) ** 2)) + Math.exp(-(((u - 1) / 0.15) ** 2));
  return { ball, pose, k: Math.min(1, k) };
};
const five = (T: number) => {
  const a = along(T, K9);
  const stopped = T >= STOP;
  const k = stopped ? 0 : clamp01(a.v / 4);
  const bic = T > BIC0 - 0.1 && T < BIC1 + 0.05;
  const hp: V3 = [a.p[0], runBob(T, bic ? 0 : k, 13), a.p[2]];
  const hry = stopped ? Math.PI : bic ? Math.PI : a.ry;
  let pose: Pose = mixP(mixP(idle(T, 0.5), runP(T, 1, 13), k), { ...FOCUS, jaw: 0.25 }, 1);
  let ball: V3 = dribble([hp[0], 0, hp[2]], a.ry, T, 13);
  // túnel: poke through the legs, run around, collect
  if (T > TUN - 0.05 && T < 27.4) ball = T < TUN ? dribble([hp[0], 0, hp[2]], a.ry, TUN - 0.05, 13) : hop([0, R, 7.35], [0.1, R, 5.05], 0.05, seg(T, TUN, 27.4));
  if (T > TUN - 0.12 && T < TUN + 0.1) pose = mixP(pose, { legR: [-0.8, 0, 0.05], kneeR: 0.3 }, Math.exp(-(((T - TUN) / 0.06) ** 2)));
  // bicicleta: legs circle over the stopped ball
  if (bic) {
    const u = seg(T, BIC0, BIC1);
    const s = Math.sin(u * Math.PI * 4);
    ball = [0.1, R, 4.0];
    pose = mixP(mixP(idle(T, 0.5), { ...SMILE, spine: 0.3, armL: [-0.3, 0, -1.0], armR: [-0.3, 0, 1.0] }, 1), {
      legR: [-0.5 * Math.max(0, s), 0, s > 0 ? -0.45 * s : 0], kneeR: 0.5 * Math.max(0, s), legL: [-0.5 * Math.max(0, -s), 0, s < 0 ? 0.45 * s : 0], kneeL: 0.5 * Math.max(0, -s), body: [0, 0, 0.2 * s],
    }, 1);
  }
  // sombrerito: flick over the third defender's head
  if (T > FL - 0.05 && T < FL1 + 0.05) ball = T < FL ? dribble([hp[0], 0, hp[2]], a.ry, FL - 0.05, 13) : hop([-0.22, R, 1.15], [-0.45, R, -0.85], 1.25, seg(T, FL, FL1));
  if (T > FL - 0.15 && T < FL + 0.15) pose = mixP(pose, { legR: [-0.9, 0, 0], kneeR: 1.2, spine: -0.1 }, Math.exp(-(((T - FL) / 0.07) ** 2)));
  // stop + juggle behind the last two
  if (stopped) {
    const j = juggle(T, hp, STOP + 0.05);
    ball = T < STOP + 0.05 ? touchPt(hp, Math.PI, -1) : j.ball;
    pose = mixP(mixP(idle(T, 0.6), { ...SMILE, jaw: 0.55, armL: [-0.2, 0, -0.8], armR: [-0.2, 0, 0.8], elbowL: -0.3, elbowR: -0.3, head: [0.3, 0, 0], look: [0, -0.6] }, 1), j.pose, j.k);
  }
  // defenders
  const lost = (i: number, t0: number): AP => {
    const w = Math.sin((T - t0) * 3 + i);
    return { armL: [-0.5, 0, -0.9], armR: [-0.5, 0, 0.9], elbowL: -1.4, elbowR: -1.4, head: [0, 0.8 * w, 0], brow: 1, jaw: 0.35, blink: blink(T, i), spine: 0.1 };
  };
  const spread = seg(T, TUN - 0.5, TUN - 0.15) * (1 - seg(T, 27.3, 27.6));
  const turn1 = seg(T, 27.15, 27.8, easeInOut);
  const d1: Char = { look: RIVALS[0], p: DEF[0], ry: turn1 * Math.PI, pose: mixA(mixA(stance(T, 0), { spreadL: 0.42, spreadR: 0.42, kneeL: 0.3, kneeR: 0.3, legL: -0.1, legR: -0.1, spine: 0.5, head: [0.4, 0, 0], jaw: 0.4, brow: 0.8 }, spread), { armL: [-2.6, 0, -0.5], armR: [-2.6, 0, 0.5], elbowL: -2.0, elbowR: -2.0, brow: 1, jaw: 0.6, spine: 0 }, turn1) };
  const d2 = react(T, { x: DEF[1][0], z: DEF[1][2], tp: BIC1 + 0.1, kind: 3 }, RIVALS[1], 1);
  const up = seg(T, FL, FL + 0.3) * (1 - seg(T, FL1, FL1 + 0.4));
  const turn3 = seg(T, FL1, FL1 + 0.6, easeInOut);
  const d3: Char = { look: RIVALS[2], p: DEF[2], ry: turn3 * -Math.PI, pose: mixA(stance(T, 2), { head: [-0.9 + seg(T, FL, FL1) * 0.3, 0, 0], jaw: 0.7, brow: 1, armL: [-0.6, 0, -0.9], armR: [-0.6, 0, 0.9], spine: -0.1 }, Math.max(up, turn3 * 0.6)) };
  const conf = seg(T, 31.55, 31.9);
  const d45: Char[] = [3, 4].map((i) => ({ look: RIVALS[i], p: DEF[i], ry: conf * Math.sin((T - 31.6) * 1.3 + i) * 1.6, pose: mixA(stance(T, i), lost(i, 31.6), conf) }));
  return { hp, hry, pose, ball, ppl: [d1, d2, d3, ...d45], conf };
};
const FiveView: React.FC<{ t: number; aura?: number }> = ({ t, aura = 0.5 }) => {
  const st = five(t);
  return (
    <>
      <Hero8 pose={lid(st.pose, t)} p={st.hp} ry={st.hry} t={t} aura={aura} />
      <Ball p={st.ball} spin={[-t * 14, t * 3, 0]} />
      <People list={st.ppl} />
      {[3, 4].map((i) => <Label key={i} p={[DEF[i][0], 2.25 + 0.06 * Math.sin(t * 4 + i), DEF[i][2]]} s="?" c="#ffffff" k={st.conf} size={0.55} />)}
    </>
  );
};
export const B08: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const roll = Math.sin(t * 3);
  const pose = mixP(idle(t, 0.6), { ...SMILE, legR: [-0.45 + 0.1 * roll, 0, 0], kneeR: 0.35, armL: [-0.2, 0, -0.7], armR: [-0.2, 0, 0.7], head: [0.1, 0, 0] }, 1);
  const ball: V3 = [START[0] - 0.12, R, START[2] - 0.5 - 0.06 * roll];
  const cnt = (i: number) => seg(t, 24.69 + i * 0.13, 24.69 + i * 0.13 + 0.2, easeOut);
  const cam = camLerp({ p: [1.0, 3.6, 13.6], t: [-0.4, 0.4, 3.0], fov: 48 }, { p: [0.9, 2.2, 12.6], t: [-0.4, 0.6, 4.0], fov: 48 }, seg(lt, 0, 3.15, easeInOut));
  return (
    <Field cam={cam} t={t} cheer={0.6} flashes={0.5} grass={[0, 0, 4]}>
      <Hero8 pose={lid(pose, t)} p={START} ry={Math.PI} t={t} aura={0.45} />
      <Ball p={ball} spin={[roll * 0.5, 0, 0]} />
      <People list={DEF.map((p, i) => ({ look: RIVALS[i], p, ry: 0, pose: stance(t, i) }))} />
      {DEF.map((p, i) => <Label key={i} p={[p[0], 2.3, p[2]]} s={String(i + 1)} c="#ff5a6a" k={cnt(i)} size={0.7} />)}
    </Field>
  );
};
export const B09: React.FC<ShotProps> = ({ from }) => {
  const { t } = useT(from);
  const slow = t > 26.6 && t < 27.2;
  const cam: Cam = camLerp({ p: [1.5, 0.75, 3.0], t: [0.1, 0.6, 7.3], fov: 48 }, { p: [1.7, 0.85, 2.6], t: [0.2, 0.55, 6.2], fov: 48 }, seg(t, 26.9, 27.45, easeInOut));
  return (
    <Field cam={sh(cam, t, 0.006)} t={t} cheer={0.7} flashes={0.5} grass={[0, 0, 6]} filter={slow ? "contrast(1.08) saturate(1.2)" : undefined}>
      <FiveView t={t} />
      {t > TUN && t < 27.4 && <Glow position={five(t).ball} color="#22d36a" size={0.9} opacity={0.6} />}
    </Field>
  );
};
export const B10: React.FC<ShotProps> = ({ from }) => {
  const { t } = useT(from);
  const cam: Cam = camLerp({ p: [-3.6, 1.4, 5.0], t: [0, 0.75, 4.1], fov: 48 }, { p: [-3.4, 1.5, 4.6], t: [-0.4, 0.75, 3.2], fov: 48 }, seg(t, 28.6, 29.3, easeInOut));
  return (
    <Field cam={sh(cam, t, 0.006)} t={t} cheer={0.75} flashes={0.5} grass={[0, 0, 4]}>
      <FiveView t={t} />
    </Field>
  );
};
export const B11: React.FC<ShotProps> = ({ from }) => {
  const { t } = useT(from);
  const cam: Cam = { p: [3.9, 1.45, 0.5], t: [-0.3, 1.2, 0.5], fov: 52 };
  const st = five(t);
  return (
    <Field cam={sh(cam, t, 0.006)} t={t} cheer={0.8} flashes={0.5} grass={[0, 0, 1]}>
      <FiveView t={t} />
      {t > FL && t < FL1 && <Glow position={st.ball} color="#ffc61a" size={0.9} opacity={0.6} />}
      {t > FL && t < FL1 && <Sparks t={t} n={40} box={[0.4, 0.4, 0.4]} center={st.ball} color="#ffe27a" size={0.03} o={0.9} seed="hat" speed={1} />}
    </Field>
  );
};
export const B12: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const cam = camLerp({ p: [0.9, 1.8, 1.9], t: [0, 1.0, -3.8], fov: 50 }, { p: [0.6, 1.6, 0.9], t: [0, 1.15, -4.4], fov: 46 }, seg(lt, 0, 3.25, easeInOut));
  return (
    <Field cam={sh(cam, t, 0.004)} t={t} cheer={0.85} flashes={0.6} grass={[0, 0, -3]}>
      <FiveView t={t} aura={0.55} />
    </Field>
  );
};

/* ================= 13 · "your worst enemy": showing off, not passing ================= */
const SP: V3 = [0, 0, -5.4];
const MATE13: V3 = [-3.4, 0, -3.4];
export const B13: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const ph = seg(t, 34.45, 38.65);
  let pose: Pose, ball: V3;
  if (t < 36.3) {
    const s = Math.sin(t * 5);
    pose = mixP(idle(t, 0.6), { ...SMILE, jaw: 0.6, legR: [-0.4 - 0.15 * s, 0, 0], kneeR: 0.3, armL: [-0.3, 0, -1.2], armR: [-0.3, 0, 1.2], head: [0.1, 0, 0] }, 1);
    ball = [SP[0] - 0.12, R, SP[2] - 0.5 - 0.1 * s];
  } else {
    const j = juggle(t, SP, 36.3);
    pose = mixP(mixP(idle(t, 0.6), { ...SMILE, jaw: 0.6, head: [0.3, 0, 0], look: [0, -0.6], armL: [-0.2, 0, -0.8], armR: [-0.2, 0, 0.8] }, 1), j.pose, j.k);
    ball = j.ball;
    if (t > 37.6) pose = mixP(pose, { armR: [-1.6, 0.4, 0.9], elbowR: -2.2, head: [0, -0.5, 0], jaw: 0.8 }, seg(t, 37.6, 37.9));
  }
  const wave = Math.sin(t * 9);
  const mate: Char = { look: MATES[0], p: MATE13, ry: 2.4, pose: { armL: [-2.6 + 0.2 * wave, 0, -0.4], armR: [-2.6 - 0.2 * wave, 0, 0.4], elbowL: -0.3, elbowR: -0.3, jaw: 0.6 + 0.3 * wave, brow: 0.9, spine: -0.1 } };
  const creep = seg(t, 36.0, 38.65);
  const riv: Char = { look: RIVALS[3], p: [lerp(2.4, 1.2, creep), 0, lerp(-2.4, -4.0, creep)], ry: -2.4, pose: { ...runA(t, 0.35, 6), spine: 0.4, brow: -0.8 } };
  const cam = camLerp({ p: [-0.8, 1.7, -10.2], t: [-0.2, 1.0, -5.0], fov: 50 }, { p: [-0.6, 1.55, -9.2], t: [-0.2, 1.05, -5.2], fov: 48 }, seg(lt, 0, 4.2, easeInOut));
  return (
    <Field cam={sh(cam, t, 0.004)} t={t} cheer={0.5} flashes={0.4} grass={[0, 0, -5]} filter={`saturate(${1 - ph * 0.45}) contrast(${1 + ph * 0.1})`}>
      <Hero8 pose={lid(pose, t)} p={SP} ry={Math.PI + 0.35} t={t} aura={0.45 * (1 - ph)} />
      <Ball p={ball} spin={[-t * 10, 0, 0]} />
      <People list={[mate, riv]} />
      <Label p={[MATE13[0], 2.35 + 0.05 * Math.sin(t * 6), MATE13[2]]} s="!" c="#ffe14d" k={seg(t, 34.8, 35.1)} size={0.6} />
    </Field>
  );
};

/* ================= 14 · trying to humiliate → losing the ball ================= */
const HP14: V3 = [0, 0, -5.6];
const STEAL = 41.05;
export const B14: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const s = Math.sin((t - 38.65) * Math.PI * 3.2);
  const show = seg(t, 40.45, 40.75);
  const shock = seg(t, STEAL + 0.1, STEAL + 0.3, easeOut);
  let pose: Pose = mixP(mixP(idle(t, 0.5), { ...SMILE, jaw: 0.75, spine: 0.3, armL: [-0.3, 0, -1.0], armR: [-0.3, 0, 1.0] }, 1), {
    legR: [-0.5 * Math.max(0, s), 0, s > 0 ? -0.45 * s : 0], kneeR: 0.5 * Math.max(0, s), legL: [-0.5 * Math.max(0, -s), 0, s < 0 ? 0.45 * s : 0], kneeL: 0.5 * Math.max(0, -s), body: [0, 0, 0.2 * s],
  }, 1 - show);
  pose = mixP(pose, { ...JOY, jaw: 0.9, armL: [-2.6, 0, -0.5], armR: [-2.6, 0, 0.5], elbowL: -0.2, elbowR: -0.2, head: [-0.2, 0.9, 0], spine: -0.15, legL: [0, 0, 0], legR: [0, 0, 0], kneeL: 0.1, kneeR: 0.1, body: [0, 0, 0] }, show);
  pose = mixP(pose, { ...PANIC, armL: [-0.9, 0, -0.9], armR: [-0.9, 0, 0.9], elbowL: -1.0, elbowR: -1.0, head: [0.2, -0.5, 0], spine: 0.2 }, shock);
  const slide = seg(t, STEAL - 0.3, STEAL + 0.1, easeOut);
  const b0: V3 = [HP14[0] + 0.1, R, HP14[2] - 0.45];
  const ball: V3 = t < STEAL ? b0 : hop(b0, [-3.4, R, -3.6], 0.35, seg(t, STEAL, STEAL + 0.6, easeOut));
  const angry = seg(t, 39.6, 40.2);
  const def: Char = slide > 0
    ? { look: RIVALS[3], p: [lerp(-1.0, 0.25, slide), 0.05 * slide, HP14[2] - 1.0], ry: 1.2, pose: { legL: -1.4, kneeL: 0, legR: 0.1, kneeR: 1.5, armL: [-0.4, 0, -1.3], armR: [0.4, 0, 1.3], spine: -0.6, jaw: 0.4, brow: -0.8 } }
    : { look: RIVALS[3], p: [-1.0, 0, HP14[2] - 1.4], ry: 0.6, pose: mixA(stance(t, 3), { brow: -1, jaw: 0.1, spine: 0.5, head: [0, 0, 0.2] }, angry) };
  const cam: Cam = t < STEAL - 0.2
    ? camLerp({ p: [1.6, 1.35, HP14[2] - 2.6], t: [0, 1.05, HP14[2]], fov: 44 }, { p: [1.2, 1.4, HP14[2] - 2.2], t: [0, 1.2, HP14[2]], fov: 44 }, seg(lt, 0, 2.2, easeInOut))
    : { p: [2.2, 1.5, HP14[2] - 3.0], t: [-0.6, 0.8, HP14[2] - 0.6], fov: 50 };
  return (
    <Field cam={sh(cam, t, t > STEAL && t < STEAL + 0.3 ? 0.03 : 0.004)} t={t} cheer={0.5} flashes={0.3} grass={[0, 0, -5]} filter={`saturate(${0.6 - shock * 0.2}) contrast(1.1)`}>
      <Hero8 pose={lid(pose, t)} p={HP14} ry={Math.PI} t={t} aura={0.2 * (1 - shock)} />
      <Ball p={ball} spin={[-t * 14, 0, 0]} />
      <People list={[def]} />
      <Dirt t={t} t0={STEAL} p={[0.1, 0.05, HP14[2] - 0.6]} dir={[-1, 0, 1]} seed="steal" n={36} />
      {t > STEAL && <Label p={[HP14[0], 2.3, HP14[2]]} s="!" c="#ff3b4e" k={seg(t, STEAL + 0.1, STEAL + 0.25, easeOut)} size={0.5} />}
    </Field>
  );
};

/* ================= 15 · rival counter-attack → goal against ================= */
const K15: Key[] = [[41.5, -1.6, -9.0], [42.45, -0.9, -13.6]];
const ST15 = 42.62, FL15 = 0.5;
const S15: V3 = [-0.75, R, -14.15];
export const B15: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const a = along(Math.min(t, 42.44), K15);
  const u = t - ST15;
  const sp: V3 = t < 42.45 ? a.p : [lerp(K15[1][1], -1.0, seg(t, 42.45, ST15)), 0, lerp(K15[1][2], -13.75, seg(t, 42.45, ST15))];
  const kick: AP = { legR: kf(seg(t, ST15 - 0.25, ST15 + 0.25), [[0, 0.3], [0.4, 1.0], [0.55, -1.2], [1, -0.6]]), kneeR: 0.4, armL: [-0.5, 0, -0.9], armR: [0.5, 0, 0.9], spine: 0.25 };
  const striker: Char = { look: RIVALS[1], p: sp, ry: t < 42.45 ? a.ry : yaw(sp, [1.9, 0, GZ]), pose: t > 43.15 ? { armL: [-2.7, 0, -0.4], armR: [-2.7, 0, 0.4], jaw: 0.9, brow: 0.7, smile: 1 } : t > ST15 - 0.3 ? kick : { ...runA(t, 1, 12), brow: -0.5 } };
  const target: V3 = [1.9, 0.7, GZ];
  let ball: V3;
  if (t < 42.3) ball = add(sp, add(scl(fwd(a.ry), 0.45), [0, R, 0]));
  else if (u < 0) ball = lerp3(add(sp, add(scl(fwd(a.ry), 0.45), [0, R, 0])), S15, seg(t, 42.3, ST15));
  else ball = u < FL15 ? hop(S15, target, 0.35, u / FL15) : [target[0], Math.max(R, target[1] - 3 * (u - FL15)), GZ - GOAL_D * 0.7];
  const kd = seg(t, ST15 + 0.1, ST15 + 0.45, easeOut);
  const keeper: Char = { look: OUR_KEEPER, p: [0.2 - kd * 1.6, Math.sin(kd * Math.PI) * 0.45, GZ + 0.8], ry: 0, rz: kd * 1.2, pose: kd > 0 ? { armL: [0, 0, -2.7], armR: [0, 0, 0.6], jaw: 0.6, brow: 0.9 } : stance(t, 9) };
  const chase: V3 = [lerp(1.5, 0.6, seg(t, 41.5, 43.7)), 0, lerp(-7.5, -11.5, seg(t, 41.5, 43.3))];
  const stopC = seg(t, 43.1, 43.5);
  const hpose = mixP(mixP(runP(t, 1 - stopC, 12), PANIC, 1), { armL: [-2.6, 0, -0.5], armR: [-2.6, 0, 0.5], elbowL: -2.1, elbowR: -2.1, head: [0.2, 0, 0], jaw: 0.6 }, stopC);
  const hit = u > FL15 ? { x: target[0], y: target[1], dt: u - FL15 } : null;
  const cam: Cam = u < 0.05 ? { p: [sp[0] - 2.2, 1.6, sp[2] + 3.6], t: [0.6, 0.9, GZ + 1], fov: 48 } : camLerp({ p: [-2.6, 1.5, -12.0], t: [1.4, 0.9, GZ], fov: 46 }, { p: [-2.0, 1.4, -13.2], t: [1.8, 0.8, GZ], fov: 42 }, seg(t, ST15, ST15 + 0.6, easeInOut));
  void lt;
  return (
    <Field cam={sh(cam, t, t > GR ? 0.02 : 0.008)} t={t} cheer={0.6} flashes={0.4} grass={[0, 0, -13]} hit={hit} filter="saturate(0.75)">
      <Hero8 pose={lid(hpose, t)} p={[chase[0], runBob(t, 1 - stopC, 12), chase[2]]} ry={Math.PI} t={t} aura={0} sparks={0} />
      <Ball p={ball} spin={[-t * 18, 0, 0]} />
      <People list={[striker, keeper]} />
      {u > 0 && u < FL15 && <Glow position={ball} color="#ff3b4e" size={1.1} opacity={0.55} />}
    </Field>
  );
};

/* ================= 16 · the lesson: you don't need twenty dribbles ================= */
const LP: V3 = [0, 0, 2.2];
const zig: V3[] = Array.from({ length: 13 }).map((_, i) => [i === 0 ? 0 : (i % 2 ? 1.5 : -1.5) * (1 - i / 16), 0.08, LP[2] - 0.8 - i * 1.4]);
export const B16: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const think = seg(t, 43.9, 44.3) * (1 - seg(t, 46.9, 47.3));
  const decide = seg(t, 47.15, 47.5, easeOut);
  let pose = mixP(idle(t, 0.1), { browL: 0.3, browR: 0.3, jaw: 0.1, head: [0.25, 0, 0], look: [0, -0.4], spine: 0.15 }, 1);
  pose = mixP(pose, { armR: [-1.7, 0.2, 0.3], elbowR: -2.3, armL: [-0.4, 0, -0.5], elbowL: -1.4, head: [-0.1, 0.15, 0.1], look: [0.4, 0.4], browL: -0.2, browR: 0.5 }, think);
  pose = mixP(pose, { ...FOCUS, browL: -0.7, browR: -0.7, head: [0.1, 0, 0], armL: [-0.2, 0, -0.6], armR: [-0.2, 0, 0.6], jaw: 0.1 }, decide);
  const red = seg(t, 45.3, 46.3) ;
  const redO = 0.9 * (1 - seg(t, 46.8, 47.2));
  const green = seg(t, 47.15, 47.9, easeOut);
  const cam: Cam = lt < 1.5
    ? camLerp({ p: [LP[0] + 0.6, 1.8, LP[2] - 3.4], t: [LP[0], 1.45, LP[2]], fov: 42 }, { p: [LP[0] + 0.5, 1.8, LP[2] - 2.9], t: [LP[0], 1.5, LP[2]], fov: 42 }, seg(lt, 0, 1.5))
    : camLerp({ p: [1.4, 3.2, LP[2] + 3.6], t: [0, 0.6, LP[2] - 6], fov: 50 }, { p: [1.0, 4.6, LP[2] + 4.4], t: [0, 0.2, LP[2] - 8], fov: 52 }, seg(lt, 1.5, 4.8, easeInOut));
  return (
    <Field cam={cam} t={t} cheer={0.3} flashes={0.2} grass={[0, 0, 0]} filter={`saturate(${0.65 + decide * 0.35})`}>
      <Hero8 pose={lid(pose, t)} p={LP} ry={Math.PI} t={t} aura={decide * 0.6} sparks={decide * 0.5} />
      <Ball p={[LP[0] + 0.1, R, LP[2] - 0.5]} />
      <Holo pts={zig} color="#ff3b4e" r={0.05} k={red} o={redO} />
      <Label p={[0.8, 1.2, LP[2] - 6]} s="20" c="#ff3b4e" k={red * (1 - seg(t, 46.8, 47.2))} size={1.4} />
      <Holo pts={[[0, 0.08, LP[2] - 0.8], [0, 0.4, LP[2] - 9], [0, 0.15, GZ + 0.5]]} color="#5dff9a" r={0.06} k={green} o={0.95} />
      {green > 0.95 && <GoalRing t={t} />}
    </Field>
  );
};
const GoalRing: React.FC<{ t: number }> = ({ t }) => <Glow position={[0, 1.0, GZ + 0.5]} color="#5dff9a" size={4 + Math.sin(t * 6) * 0.5} opacity={0.5} />;

/* ================= 17-19 · last play: round the keeper, rabona ================= */
const K17: Key[] = [[48.85, 0.4, 1.6], [49.45, 0.6, -4.2], [50.45, 0.3, -12.0], [50.85, -0.9, -13.3], [51.15, -1.25, -14.05]];
const PASS17 = { from: [-3.2, R, 3.6] as V3, t0: 48.35 };
const last = (t: number) => {
  const st = runner(Math.min(t, 51.14), K17, 15, [49.5]);
  let ball = st.ball;
  if (t < 48.85) ball = t < PASS17.t0 ? PASS17.from : lerp3(PASS17.from, dribble([K17[0][1], 0, K17[0][2]], yaw([K17[0][1], 0, K17[0][2]], [K17[1][1], 0, K17[1][2]]), 48.85, 15), seg(t, PASS17.t0, 48.85));
  // keeper rush + dive, touch past him
  const rush = seg(t, 49.9, 50.45, easeOut), kd = seg(t, 50.45, 50.8, easeOut);
  if (t > 50.4 && t < 50.95) ball = hop(dribble([K17[2][1], 0, K17[2][2]], Math.PI, 50.4, 15), [-1.15, R, -13.9], 0.1, seg(t, 50.4, 50.95));
  if (t >= 50.95) ball = [-1.15 + 0.0, R, -13.9 - Math.min(0.35, (t - 50.95) * 1.5)];
  const keeper: Char = { look: KEEPER, p: [0.2 + kd * 0.9, Math.sin(kd * Math.PI) * 0.3, lerp(GZ + 0.8, -13.9, rush)], ry: 0, rz: -kd * 1.3, pose: kd > 0 ? { armL: [0, 0, -0.8], armR: [0, 0, 2.6], jaw: 0.6, brow: 0.9 } : rush > 0 && rush < 1 ? { ...runA(t, 0.8, 11), armL: [-0.6, 0, -0.9], armR: [-0.6, 0, 0.9] } : stance(t, 9) };
  const passer: Char = { look: MATES[1], p: [-3.55, 0, 4.05], ry: yaw([-3.55, 0, 4.05], [0.4, 0, 1.6]), pose: t < PASS17.t0 + 0.4 ? { legR: kf(seg(t, PASS17.t0 - 0.4, PASS17.t0 + 0.25), [[0, 0], [0.5, 0.9], [0.8, -1.2], [1, -0.3]]), kneeR: 0.4, armL: [-0.5, 0, -0.8], armR: [0.5, 0, 0.8], spine: 0.2 } : { ...runA(t, 0.6, 9), smile: 0.6 } };
  const d = react(t, { x: 0.95, z: -4.9, tp: 49.55, kind: 0 }, RIVALS[4], 4);
  if (t > 50.35 && t < 50.6) st.pose = mixP(st.pose, { legL: [-0.5, 0, -0.5], kneeL: 0.3 }, Math.exp(-(((t - 50.42) / 0.07) ** 2)));
  return { ...st, ball, ppl: [keeper, passer, d] };
};
export const B17: React.FC<ShotProps> = ({ from }) => {
  const { t } = useT(from);
  const st = last(t);
  const h = st.hp;
  const cam: Cam = { p: [h[0] + 1.6, 1.7, h[2] - 4.6], t: [h[0], 0.9, h[2] + 0.2], fov: 48 };
  return (
    <Field cam={sh(cam, t, 0.012)} t={t} cheer={0.75} flashes={0.6} grass={[h[0], 0, h[2]]}>
      <Hero8 pose={lid(st.pose, t)} p={h} ry={st.hry} t={t} aura={0.7} />
      <Ball p={st.ball} spin={[-t * 20, 0, 0]} />
      <People list={st.ppl} />
      <Trail T={t} keys={K17} on={seg(t, 48.9, 49.2)} />
    </Field>
  );
};
export const B18: React.FC<ShotProps> = ({ from }) => {
  const { t } = useT(from);
  const st = last(t);
  const h = st.hp;
  const cam: Cam = camLerp({ p: [h[0] + 2.6, 1.3, h[2] - 2.6], t: [h[0] - 0.4, 0.8, h[2] - 1.2], fov: 50 }, { p: [1.6, 1.2, -16.0], t: [-0.6, 0.7, -13.2], fov: 50 }, seg(t, 50.3, 50.9, easeInOut));
  return (
    <Field cam={sh(cam, t, 0.01)} t={t} cheer={0.8} flashes={0.6} grass={[h[0], 0, h[2]]}>
      <Hero8 pose={lid(st.pose, t)} p={h} ry={st.hry} t={t} aura={0.7} />
      <Ball p={st.ball} spin={[-t * 20, 0, 0]} />
      <People list={st.ppl} />
      <Dirt t={t} t0={50.85} p={[0.9, 0.05, -13.9]} dir={[1, 0, 0]} seed="kd" n={30} />
    </Field>
  );
};
/* rabona: kicking (right) leg crosses behind the standing leg */
const tau19 = (T: number) => (T < 51.7 ? T : T < 52.3 ? 51.7 + (T - 51.7) * 0.4 : 51.94 + (T - 52.3));
const RS = 51.86, RFL = 0.38;
const RB: V3 = [-1.15, R, -14.25];
const RT: V3 = [0.95, 0.75, GZ];
const ryR = yaw(RB, [RT[0], 0, RT[2]]);
const RROOT: V3 = add([RB[0], 0, RB[2]], add(scl(fwd(ryR), -0.45), scl([Math.cos(ryR), 0, -Math.sin(ryR)], -0.18)));
export const B19: React.FC<ShotProps> = ({ from }) => {
  const { t } = useT(from);
  const T = tau19(t);
  const u = T - RS;
  const k = seg(T, 51.15, 51.55);
  const hp: V3 = [lerp(-1.25, RROOT[0], k), 0, lerp(-14.05, RROOT[2], k)];
  const w = seg(u, -0.35, 0.3);
  let pose: Pose = mixP(idle(T, 0.4), { ...FOCUS, armL: [-0.5, 0, -1.2], armR: [-0.3, 0, 1.0], spine: 0.25, head: [0.35, 0, 0], look: [0, -0.5] }, 1);
  pose = mixP(pose, {
    legR: [kf(w, [[0, 0.5], [0.45, 0.2], [0.55, -0.55], [1, -1.0]]), 0, kf(w, [[0, 0.1], [0.4, -0.55], [0.6, -0.6], [1, -0.35]])], kneeR: kf(w, [[0, 1.4], [0.45, 1.0], [0.55, 0.2], [1, 0.2]]),
    legL: [0.05, 0, 0.05], kneeL: 0.25, body: [0, 0.25 * Math.sin(w * Math.PI), 0.12], spine: 0.3,
  }, seg(u, -0.5, -0.3) * (1 - seg(u, 0.5, 0.8)));
  if (u > 0.4) pose = mixP(pose, { ...JOY, armL: [-2.6, 0, -0.5], armR: [-2.6, 0, 0.5], elbowL: -0.2, elbowR: -0.2, jaw: 0.9 }, seg(u, 0.5, 0.8));
  let ball: V3;
  if (T < 51.4) ball = lerp3([-1.15, R, -14.25], RB, seg(T, 51.15, 51.4));
  else if (u < 0) ball = RB;
  else {
    const v = clamp01(u / RFL);
    ball = v < 1 ? hop(RB, RT, 0.25, v) : [RT[0], Math.max(R, RT[1] - 3 * (u - RFL)), GZ - GOAL_D * 0.7];
  }
  const back = seg(T, 51.15, 52.2);
  const lineD: Char = { look: RIVALS[0], p: [lerp(2.6, 1.2, back), 0, lerp(-13.4, GZ + 0.7, back)], ry: yaw([2.6, 0, -13.4], [1.2, 0, GZ]), rz: -seg(T, 52.15, 52.45) * 1.1, pose: T < 52.1 ? { ...runA(T, 1, 12), jaw: 0.5, brow: 0.9 } : { armL: [-0.3, 0, -1.6], armR: [-0.3, 0, 1.6], legL: -0.8, jaw: 0.7, brow: 1 } };
  const keeper: Char = { look: KEEPER, p: [1.1, 0.05, -13.9], ry: 0.3, rz: -1.45, pose: { armL: [0, 0, -0.8], armR: [0, 0, 2.6], head: [0, -0.6, 0], jaw: 0.6, brow: 0.9 } };
  const hit = u > RFL ? { x: RT[0], y: RT[1], dt: u - RFL } : null;
  const slow = t > 51.7 && t < 52.3;
  const cam: Cam = u < 0.12
    ? camLerp({ p: [hp[0] - 3.6, 1.2, hp[2] - 1.0], t: [hp[0] + 0.2, 0.85, hp[2] - 0.4], fov: 48 }, { p: [hp[0] - 3.0, 1.0, hp[2] - 1.2], t: [hp[0] + 0.2, 0.8, hp[2] - 0.45], fov: 48 }, seg(t, 51.15, 52.0, easeInOut))
    : camLerp({ p: [-2.6, 1.2, -13.0], t: [0.6, 0.8, GZ], fov: 46 }, { p: [-2.2, 1.3, -14.6], t: [0.9, 0.8, GZ], fov: 40 }, seg(T, RS + 0.1, RS + 0.5, easeInOut));
  return (
    <Field cam={sh(cam, t, t > GW ? 0.035 : 0.006)} t={t} cheer={t > GW ? 1 : 0.8} flashes={t > GW ? 1 : 0.6} grass={[hp[0], 0, hp[2]]} hit={hit} filter={slow ? "contrast(1.12) saturate(1.25)" : undefined}>
      <Hero8 pose={lid(pose, t)} p={hp} ry={ryR} t={t} aura={0.6 + (slow ? 0.4 : 0)} glow={slow ? 0.3 : 0} />
      <Ball p={ball} spin={[-T * 18, T * 4, 0]} />
      {u > 0 && u < RFL + 0.1 && (
        <>
          <Glow position={ball} color="#22d36a" size={1.4} opacity={0.6} />
          <Glow position={ball} color="#ffc61a" size={1.0} opacity={0.7} />
        </>
      )}
      <People list={[lineD, keeper]} />
      {t > GW && <Confetti t={t} t0={GW} center={[0, 0, GZ + 3]} n={200} box={[10, 6, 6]} />}
    </Field>
  );
};

/* ================= 20 · the stadium goes crazy ================= */
const samba = (t: number, i: number): AP => {
  const s = Math.sin(t * 8 + i), c = Math.cos(t * 8 + i);
  return { legL: 0.3 * s, legR: -0.3 * s, kneeL: 0.4 + 0.2 * s, kneeR: 0.4 - 0.2 * s, twist: 0.3 * s, armL: [-1.6 + 0.6 * c, 0, -0.8], armR: [-1.6 - 0.6 * c, 0, 0.8], elbowL: -1.0, elbowR: -1.0, smile: 1, jaw: 0.6, brow: 0.6 };
};
const CP20: V3 = [0, 0, -11.5];
export const B20: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const s = Math.sin(t * 8), c = Math.cos(t * 8);
  const pose: Pose = { ...JOY, jaw: 0.95, legL: [0.3 * s, 0, -0.1], legR: [-0.3 * s, 0, 0.1], kneeL: 0.4 + 0.2 * s, kneeR: 0.4 - 0.2 * s, body: [0, 0.25 * s, 0.12 * s], armL: [-2.2 + 0.5 * c, 0, -0.7], armR: [-2.2 - 0.5 * c, 0, 0.7], elbowL: -0.6, elbowR: -0.6, head: [-0.15, 0.2 * s, 0] };
  const ppl: Char[] = [0, 1, 2, 3].map((i) => {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    return { look: MATES[i], p: [CP20[0] + Math.sin(a) * 1.5, Math.max(0, Math.sin(t * 7 + i)) * 0.15, CP20[2] + Math.cos(a) * 1.5] as V3, ry: a + Math.PI, pose: samba(t, i) };
  });
  const cam = camLerp({ p: [9, 9, 2], t: [0, 2.5, CP20[2] - 3], fov: 52 }, { p: [2.2, 1.7, CP20[2] + 4.6], t: [0, 1.4, CP20[2]], fov: 48 }, seg(lt, 0, 1.65, easeInOut));
  return (
    <Field cam={sh(cam, t, 0.015)} t={t} cheer={1} flashes={1} grass={[CP20[0], 0, CP20[2]]}>
      <Hero8 pose={lid(pose, t)} p={[CP20[0], Math.max(0, Math.sin(t * 8)) * 0.08, CP20[2]]} ry={0.15} t={t} aura={0.9} sparks={0.8} glow={0.2} />
      <People list={ppl} />
      <Confetti t={t} t0={GW} center={[CP20[0], 0, CP20[2]]} n={320} box={[12, 9, 10]} />
      {[0, 1, 2, 3, 4].map((i) => (
        <Sparks key={i} t={t * 1.5 + i} n={120} box={[4, 4, 4]} center={[(i - 2) * 7, 16 + (i % 2) * 4, CP20[2] - 22]} color={i % 2 ? "#5dff9a" : "#ffd23a"} size={0.12} o={0.9} seed={`fw${i}`} speed={1.2} />
      ))}
    </Field>
  );
};

/* ================= 21 · which combination is better? ================= */
export const B21: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const L = seg(t, 57.05, 57.3) * (1 - seg(t, 58.0, 58.15));
  const Rr = seg(t, 58.05, 58.3) * (1 - seg(t, 59.65, 59.85));
  const chin = seg(t, 55.5, 55.9) * (1 - seg(t, 57.0, 57.2));
  let pose = mixP(idle(t, 0.5), { ...WOW, jaw: 0.35 }, 1);
  pose = mixP(pose, { armR: [-1.7, 0.2, 0.3], elbowR: -2.3, head: [-0.1, 0, 0.12], look: [0.4, 0.4], browL: -0.2, browR: 0.6, jaw: 0.1 }, chin);
  pose = mixP(pose, { head: [0, -0.7, 0], look: [-0.8, 0], armR: [-1.5, -0.2, 0.2], elbowR: -0.1, ...SMILE }, L);
  pose = mixP(pose, { head: [0, 0.7, 0], look: [0.8, 0], armL: [-1.5, 0.2, -0.2], elbowL: -0.1, ...SMILE }, Rr);
  const cam = camLerp({ p: [0, 1.6, 7.7], t: [0, 1.2, -0.6], fov: 46 }, { p: [0, 1.55, 7.1], t: [0, 1.2, -0.6], fov: 46 }, seg(lt, 0, 5.35, easeInOut));
  const dimL = 0.35 + 0.65 * Math.max(L, 1 - Rr) , dimR = 0.35 + 0.65 * Math.max(Rr, 1 - L);
  return (
    <Field cam={sh(cam, t, 0.003)} t={t} cheer={0.6} flashes={0.5} grass={[0, 0, 0.5]}>
      <Athlete look={MESSI} position={[-1.75, 0, -1.2]} ry={0.35} scale={0.94} pose={{ smile: 0.6 + L * 0.4, armL: [-0.2, 0, -0.3], armR: [-0.4 - L * 2.1, 0, 0.3], blink: blink(t, 1), head: [0, 0.25, 0] }} />
      <Athlete look={CR_LOOK} position={[-0.95, 0, -1.65]} ry={0.2} pose={{ smile: 0.6 + L * 0.4, armL: [-0.4, 0, -0.3], armR: [-0.2, 0, 0.3 + L * 0.9], elbowR: -L * 1.6, blink: blink(t, 2), head: [0, 0.1, 0] }} />
      <Star who="ney" position={[0.95, 0, -1.65]} ry={-0.2} pose={{ smile: 0.6 + Rr * 0.4, armL: [-0.2 - Rr * 2.3, 0, -0.3], armR: [-0.2, 0, 0.3], blink: blink(t, 3), head: [0, -0.1, 0] }} />
      <Star who="ron" position={[1.75, 0, -1.2]} ry={-0.35} pose={{ ...ronMoves(t), smile: 1, armR: [-0.6 - Rr * 1.9, 0, 0.7] }} />
      <Glow position={[-1.35, 1.2, -1.9]} color="#59c3ff" size={3.6} opacity={0.12 + 0.35 * L} />
      <Glow position={[-1.0, 1.2, -2.0]} color="#ffb627" size={2.6} opacity={0.1 + 0.3 * L} />
      <Glow position={[1.0, 1.2, -2.0]} color="#22d36a" size={3.0} opacity={0.12 + 0.35 * Rr} />
      <Glow position={[1.35, 1.2, -1.9]} color="#ffc61a" size={3.6} opacity={0.1 + 0.3 * Rr} />
      <Hero8 pose={lid(pose, t)} p={[0, 0, 0.9]} t={t} aura={0.35} sparks={0.2} />
      <Label p={[0, 2.55 + 0.06 * Math.sin(t * 3), -1.0]} s="?" c="#ffffff" k={seg(t, 55.55, 55.8, easeOut) * (1 - seg(t, 57.0, 57.2)) * dimL * dimR} size={0.8} />
    </Field>
  );
};

/* ================= 22 · subscribe + final energy (moves until the last frame) ================= */
const PRESS = 60.25;
export const B22: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const reach = seg(t, PRESS - 0.4, PRESS, easeInOut);
  const back = seg(t, PRESS + 0.15, PRESS + 0.5, easeOut);
  const press = Math.exp(-(((t - PRESS) / 0.09) ** 2));
  const done = t > PRESS;
  const charge = seg(t, 62.0, 63.6, easeInOut);
  const dance = seg(t, 63.8, 64.3);
  let pose = mixP(idle(t, 0.6), { ...SMILE, look: [0.5, -0.4], head: [0.25, 0.3, 0] }, 1);
  pose = mixP(pose, { armR: [-1.0, 0.45, 0.35], elbowR: -0.55, spine: 0.25, look: [0.5, -0.6], head: [0.35, 0.3, 0] }, reach * (1 - back));
  pose = mixP(pose, { ...JOY, jaw: 0.8, armR: [-2.5, 0, 0.5], elbowR: -0.4, armL: [-0.3, 0, -0.8], look: [0, 0], head: [0, 0, 0] }, back);
  pose = mixP(pose, { armL: [-2.8, 0, -0.6], armR: [-2.8, 0, 0.6], elbowL: -0.1, elbowR: -0.1, spine: -0.15, head: [-0.2, 0, 0], jaw: 0.7 }, charge);
  const s = Math.sin(t * 8);
  pose = mixP(pose, { legL: [0.25 * s, 0, -0.1], legR: [-0.25 * s, 0, 0.1], kneeL: 0.35 + 0.15 * s, kneeR: 0.35 - 0.15 * s, body: [0, 0.2 * s, 0.1 * s] }, dance);
  const ang = lerp(-0.25, 0.4, seg(lt, 0, 5.75, easeInOut));
  const dist = lerp(3.6, 4.6, charge);
  const cam: Cam = { p: [Math.sin(ang) * dist + 0.2, 1.7 + charge * 0.1, Math.cos(ang) * dist], t: [0.3, 1.15 + charge * 0.15, 0.2], fov: 44 };
  const pulse = 0.5 + 0.5 * Math.sin(t * 4);
  return (
    <Field cam={sh(cam, t, press * 0.02)} t={t} cheer={0.6} flashes={0.6} grass={[0, 0, 0.5]}>
      <Hero8 pose={lid(pose, t)} p={[0, 0, 0]} ry={0.25} t={t} aura={0.4 + charge * 0.6} glow={charge * 0.6} />
      <group position={[0, -charge * 1.4, 0]}>
        <SubButton position={[0.85, 0, 0.45]} press={press} done={done} ry={-0.25} />
      </group>
      {done && <Sparks t={t} n={120} box={[1.4, 1.2, 1.2]} center={[0.85, 1.3, 0.45]} color="#ff6a6a" size={0.03} o={1 - seg(t, PRESS + 0.5, PRESS + 1.5)} seed="sub8" speed={0.8} />}
      <Converge t={t} k={charge} target={[-0.1, 1.2, 0]} color="#5dff9a" n={50} radius={2.6} />
      <Converge t={t + 0.5} k={charge} target={[0.1, 1.2, 0]} color="#ffd23a" n={50} radius={2.6} />
      <Glow position={[-0.4, 1.2, -0.3]} color="#22d36a" size={3 + charge * 1.5} opacity={0.2 + charge * 0.2 * pulse} />
      <Glow position={[0.4, 1.2, -0.3]} color="#ffc61a" size={3 + charge * 1.5} opacity={0.2 + charge * 0.2 * (1 - pulse)} />
    </Field>
  );
};

export const SHOT_COMPONENTS = [B01, B02, B03, B04, B05, B06, B07, B08, B09, B10, B11, B12, B13, B14, B15, B16, B17, B18, B19, B20, B21, B22];

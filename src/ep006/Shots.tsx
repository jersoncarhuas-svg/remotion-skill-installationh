import React from "react";
import { random } from "remotion";
import { Cam, V3, camLerp, clamp01, easeIn, easeInOut, easeOut, lerp, lerp3, seg } from "../lib/util";
import { Stage } from "../three/Stage";
import { Pose } from "../three/Skeleton";
import { Bedroom, Glow } from "../three/Props";
import { Converge, Stars } from "../three/Organs";
import { Shades, Sparks } from "../c001/world/Props";
import { AP, Athlete, BALL_R, Ball, CR_LOOK, Confetti, Dirt, GOAL_D, Look, hop, runA, runBob as runBobA } from "../ep005/world/Football";
import {
  Char, FOCUS, Field, Hero, JOY, PANIC, People, WOW, add, blink, fk, fwd, idle, kf, mixA, mixP, runBob, runP, scl, sh, stance, useT, yaw,
} from "./base";
import { CamProp, Cone, Contract6, GapRing, Holo, Mic, PressWall, SubButton } from "./world/Props6";
import { CELESTE } from "./world/Kit10";
import { ZERO } from "./time";

export type ShotProps = { from: number; dur: number };
const R = BALL_R;
const GZ = -18;
const SPOT: V3 = [0, R, GZ + 9.5];

/* ---------------- looks ---------------- */
export const MESSI: Look = { shirt: CELESTE, stripes: [CELESTE, "#f7f9fc"], shorts: "#1b2a5a", socks: "#f4f4f4", boots: "#e8c547", skin: "#e2b08c", hair: "#3d2716", hairStyle: "side", beard: true, num: null, numLabel: "10", numColor: "#1b2a5a" };
const MATE = (n: string, skin: string, hair: string, hs: Look["hairStyle"]): Look => ({ ...MESSI, boots: "#111", skin, hair, hairStyle: hs, beard: false, numLabel: n });
const MATES = [MATE("8", "#c98d67", "#1a120c", "buzz"), MATE("5", "#7a4e33", "#0d0a08", "curly"), MATE("11", "#f0c8a0", "#6a4a2a", "buzz")];
const RIV = (skin: string, hair: string, hs: Look["hairStyle"], beard = false): Look => ({ shirt: "#7a1f2b", shorts: "#f4f4f4", socks: "#7a1f2b", boots: "#111", skin, hair, hairStyle: hs, num: null, beard });
const RIVALS = [RIV("#e8b48f", "#3b2414", "buzz"), RIV("#7a4e33", "#0d0a08", "curly"), RIV("#f0c8a0", "#b88a4a", "buzz", true), RIV("#c98d67", "#1a120c", "bald"), RIV("#5e3b28", "#0d0a08", "buzz", true)];
const KEEPER: Look = { shirt: "#ff8a1e", shorts: "#111318", socks: "#ff8a1e", boots: "#111", skin: "#d9a27b", hair: "#2a1a10", hairStyle: "buzz", num: null };
const suit = (tie: string, skin: string, hair: string): Look => ({ shirt: "#1b2236", shorts: "#1b2236", socks: "#1b2236", boots: "#0b0b0d", skin, hair, hairStyle: "buzz", num: null, suit: true, beard: tie === "#2a7" });
const REPORTERS = [suit("#a22", "#e6b896", "#3a2a1a"), suit("#2a7", "#7a4e33", "#0d0a08"), suit("#33a", "#f0c8a0", "#c9a060"), suit("#a22", "#c98d67", "#111"), suit("#2a7", "#e2b08c", "#5a5a5e")];

/* ---------------- left-footed mechanics ---------------- */
const TOUCH_A = -0.85, TOUCH_B = 0.55;
const touchL = (k: number): Pose => ({ legL: [TOUCH_A * k, 0, 0], kneeL: TOUCH_B * k });
const touchPtL = (p: V3, ry: number): V3 => add(fk(p, ry, TOUCH_A, TOUCH_B, -1, [0, -0.8, 0.12]), [0, R, 0]);
const STRIKE_A = -0.9, STRIKE_B = 0.3;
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
/** dribbling ball glued to the left foot */
const dribbleL = (p: V3, ry: number, t: number, sp: number): V3 => {
  const f = ((t * sp) / (2 * Math.PI)) % 1;
  const side: V3 = [Math.cos(ry), 0, -Math.sin(ry)];
  return add(add(add(p, scl(fwd(ry), 0.4 + 0.28 * f)), scl(side, 0.07)), [0, R, 0]);
};
/** piecewise path through timed waypoints (smooth) → position + heading */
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
const MeP: React.FC<{ st: { hp: V3; hry: number; pose: Pose; ball: V3; spin?: V3 }; t: number; aura?: number; trail?: number; people?: Char[] }> = ({ st, t, aura = 0.7, people = [] }) => (
  <>
    <Hero pose={{ ...st.pose, lid: (st.pose.lid ?? 0) + blink(t) * 0.8 }} p={st.hp} ry={st.hry} t={t} aura={aura} />
    <Ball p={st.ball} spin={st.spin ?? [-t * 20, 0, 0]} />
    <People list={people} />
  </>
);
const messiRun = (t: number, k = 1): AP => ({ ...runA(t, k, 10), smile: 0.45, blink: blink(t, 1.3) });

/* ================= 1 · hook: dribbling beside Messi ================= */
const HOOK: [number, number, number][] = [[0, 0.2, 6.2], [0.75, -0.55, 3.6], [1.45, 0.65, 1.3], [2.2, 0.2, -1.2], [4.3, 0.1, -8.0]];
const hookState = (T: number) => {
  const { p, ry } = along(T, HOOK);
  const sp = 13;
  const hp: V3 = [p[0], runBob(T, 1, sp), p[2]];
  const pose = mixP(runP(T, 1, sp), { ...FOCUS, browL: -0.3, browR: -0.3, jaw: 0.25 }, 1);
  const ball = dribbleL([hp[0], 0, hp[2]], ry, T, sp);
  const l1 = seg(T, 0.45, 0.75, easeOut), f1 = seg(T, 0.7, 1.1, easeIn);
  const l2 = seg(T, 1.15, 1.45, easeOut);
  const people: Char[] = [
    { look: RIVALS[0], p: [0.4 - l1 * 0.9, 0, 3.4], ry: 0, rx: f1 * 1.3, pose: l1 > 0 ? mixA(stance(T), { legL: -1.1, kneeL: 0.1, legR: 0.5, spine: 0.6, armL: [-1.4, 0, -0.6], armR: [-1.4, 0, 0.6], jaw: 0.5, brow: 0.6 }, l1) : stance(T) },
    { look: RIVALS[1], p: [-0.3 + l2 * 0.6, 0, 1.0], ry: l2 * 2.4, rz: seg(T, 1.4, 1.8, easeIn) * 1.2, pose: l2 > 0 ? { ...stance(T, 2), spine: 0.1, armL: [-0.5, 0, -1.4], armR: [-0.5, 0, 1.4], jaw: 0.6, brow: 0.8 } : stance(T, 2) },
    { look: MESSI, p: [p[0] - 1.1, runBobA(T, 1, 10), p[2] + 0.35], ry: Math.PI, pose: messiRun(T) },
  ];
  return { hp, hry: ry, pose, ball, people };
};
export const A01: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const st = hookState(t);
  const h = st.hp;
  const cam = sh({ p: [h[0] + 1.9 - lt * 0.3, 1.7, h[2] - 4.4], t: [h[0] - 0.45, 1.0, h[2] - 0.2], fov: 48 }, t, 0.015);
  return (
    <Field cam={cam} t={t} cheer={0.8} flashes={0.5} grass={[h[0], 0, h[2] - 1.5]}>
      <MeP st={st} t={t} people={st.people} />
      <Dirt t={t} t0={0.95} p={[0.6, 0.05, 3.4]} dir={[1, 0, 0]} seed="h1" n={30} />
      <Dirt t={t} t0={1.75} p={[0.4, 0.05, 1.0]} dir={[1, 0, 0]} seed="h2" n={30} />
    </Field>
  );
};
/* 2 · boots close-up → Messi beside */
export const A02: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const st = hookState(t);
  const h = st.hp;
  const wide = lt > 1.05;
  const cam: Cam = !wide
    ? { p: [h[0] + 0.7, 0.2, h[2] - 0.9], t: [h[0], 0.12, h[2] - 0.2], fov: 46 }
    : camLerp({ p: [h[0] - 0.25, 1.4, h[2] - 4.9], t: [h[0] - 0.55, 1.15, h[2] + 0.2], fov: 44 }, { p: [h[0] - 0.35, 1.4, h[2] - 4.3], t: [h[0] - 0.55, 1.2, h[2] + 0.2], fov: 44 }, seg(lt, 1.05, 2.05));
  const people = st.people.map((c) => (c.look === MESSI && wide ? { ...c, pose: { ...c.pose, head: [0, 1.2 * seg(lt, 1.2, 1.5), 0] as V3, smile: 1, brow: 0.5 } } : c));
  return (
    <Field cam={sh(cam, t, wide ? 0.01 : 0.02)} t={t} cheer={0.8} flashes={0.5} grass={[h[0], 0, h[2] - 1]}>
      <MeP st={st} t={t} people={people} />
      {wide && <Sparks t={t} n={120} box={[2.6, 2, 1.2]} center={[h[0] - 0.55, 1.2, h[2] + 0.2]} color="#bfe8ff" size={0.03} o={0.8} seed="link" speed={0.4} />}
    </Field>
  );
};

/* ================= 3 · wake up ================= */
const Room: React.FC<{ cam: Cam; t: number; children: React.ReactNode }> = ({ cam, t, children }) => (
  <Stage cam={cam} bg="#1a2140">
    <ambientLight intensity={0.55} color="#e8eeff" />
    <directionalLight position={[4, 6, 3]} intensity={1.4} color="#eaf2ff" />
    <pointLight position={[3.6, 4.5, -4]} intensity={18} distance={12} color="#cfe6ff" />
    <Bedroom t={t} />
    {children}
  </Stage>
);
export const A03: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const rise = seg(lt, 0.1, 0.7, easeOut);
  const aura = seg(lt, 0.8, 1.7, easeInOut);
  let pose: Pose = {
    sit: 1, kneeL: -1.5, kneeR: -1.5, spine: lerp(-1.35, 0.05, rise),
    armL: [lerp(-0.2, -0.6, rise), 0, -0.4], armR: [lerp(-0.2, -0.6, rise), 0, 0.4], elbowL: -0.6, elbowR: -0.6,
    lid: lerp(0.85, 0, seg(lt, 0.05, 0.3)), jaw: lerp(0.05, 0.65, aura), browL: lerp(-0.2, 1, rise), browR: lerp(-0.2, 1, rise), look: [0, lerp(0.3, -0.4, aura)], head: [lerp(0, 0.2, aura), 0, 0],
  };
  pose = mixP(pose, { armL: [-1.4, 0.1, -0.2], armR: [-1.4, -0.1, 0.2], elbowL: -1.0, elbowR: -1.0, pupil: 0.75 }, aura);
  const cam = camLerp({ p: [-1.2, 2.3, 1.4], t: [-2.6, 1.75, -3.4], fov: 44 }, { p: [-1.6, 2.05, 0.3], t: [-2.6, 1.8, -3.4], fov: 42 }, seg(lt, 0, 2.7, easeInOut));
  return (
    <Room cam={sh(cam, t, aura * (1 - seg(lt, 1.7, 2.2)) * 0.03)} t={t}>
      <Hero pose={pose} p={[-2.6, 0.79, -3.25]} t={t} kit={false} aura={aura} shadow={false} />
      <mesh position={[-2.6, 1.3, -1.4]}>
        <boxGeometry args={[2.6, 0.18, 2.6]} />
        <meshStandardMaterial color="#5b6ad8" roughness={0.9} />
      </mesh>
      {aura > 0 && aura < 1 && <Glow position={[-2.6, 1.2 + aura * 1.4, -3.1]} color="#9fdcff" size={2.4} opacity={0.75} />}
      <Sparks t={t} n={160} box={[1.6, 2.2, 1.4]} center={[-2.6, 1.9, -3.1]} color="#ffffff" size={0.03} o={aura * 0.6} seed="wk" speed={0.6} />
    </Room>
  );
};

/* ================= 4 · hora 1: left-foot keepy-ups ================= */
const TP: V3 = [0, 0, 2];
const KEEPY = [0.35, 0.75, 1.15, 1.55, 1.95, 2.35];
export const A04: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const p = TP;
  const ry = 0.25;
  const c = touchPtL(p, ry);
  const ground: V3 = add(add(p, scl(fwd(ry), 0.75)), [0.25, R, 0]);
  let ball: V3;
  if (lt < KEEPY[0]) ball = hop(ground, c, 0.4, lt / KEEPY[0]);
  else if (lt < KEEPY[KEEPY.length - 1]) {
    const i = KEEPY.findIndex((k, j) => lt >= k && lt < KEEPY[j + 1]);
    ball = hop(c, c, 0.5 + (i % 2) * 0.15, (lt - KEEPY[i]) / (KEEPY[i + 1] - KEEPY[i]));
  } else {
    // final: ball cushioned down and rolled forward (control orientado)
    const u = lt - KEEPY[KEEPY.length - 1];
    ball = u < 0.4 ? hop(c, add(add(p, scl(fwd(ry), 0.55)), [-0.08, R, 0]), 0.6, u / 0.4) : add(add(p, scl(fwd(ry), 0.55 + (u - 0.4) * 0.9)), [-0.08 - (u - 0.4) * 0.5, R, 0]);
  }
  let pose = mixP(idle(t, 0.6), { ...WOW, armL: [-0.2, 0, -0.8], armR: [-0.2, 0, 0.8], elbowL: -0.3, elbowR: -0.3, head: [0.35, 0, 0], look: [0, -0.6] }, 1);
  KEEPY.forEach((k) => (pose = mixP(pose, touchL(Math.exp(-(((lt - k) / 0.11) ** 2))), 1)));
  pose = mixP(pose, { ...JOY, head: [0.1, 0, 0], look: [0.3, 0.1] }, seg(lt, 2.7, 3.0));
  const u = lt - 2.35;
  if (u > 0.3) pose = mixP(pose, { legL: [-0.5, 0, 0], kneeL: 0.3 }, Math.exp(-(((u - 0.45) / 0.1) ** 2)));
  const ang = lerp(-0.6, 0.5, seg(lt, 0, 2.5, easeInOut));
  const close = seg(lt, 2.55, 3.1, easeInOut);
  const cam = camLerp(
    { p: [p[0] + Math.sin(ang) * 2.6, 1.0, p[2] + Math.cos(ang) * 2.6], t: [p[0], 0.95, p[2]], fov: 46 },
    { p: [p[0] - 1.5, 0.55, p[2] + 2.2], t: [p[0] - 0.1, 0.35, p[2] + 0.35], fov: 40 },
    close,
  );
  return (
    <Field cam={cam} t={t} night={false} cheer={0.1} grass={[p[0], 0, p[2]]}>
      <Hero pose={pose} p={p} ry={ry} t={t} aura={0.6} />
      <Ball p={ball} spin={[-lt * 12, lt * 3, 0]} glow={0.05} />
      {[-1.6, 1.6].map((x, i) => (
        <Cone key={i} p={[p[0] + x, 0, p[2] - 2.5 - i]} />
      ))}
    </Field>
  );
};
/* 5 · slalom without looking down */
const CONES: V3[] = Array.from({ length: 7 }).map((_, i) => [(i % 2 ? 0.45 : -0.45), 0, 6 - i * 1.6] as V3);
const slalom = (T: number) => {
  const t0 = 10.65;
  const z = 7.5 - (T - t0) * 3.1;
  const x = -0.55 * Math.sin(((7.5 - z) / 1.6) * Math.PI + 0.3);
  const hp: V3 = [x, runBob(T, 1, 13), z];
  const q: [number, number] = [-0.55 * Math.sin(((7.5 - (z - 0.2)) / 1.6) * Math.PI + 0.3), z - 0.2];
  const ry = Math.atan2(q[0] - x, q[1] - z);
  return { hp, ry };
};
export const A05: React.FC<ShotProps> = ({ from }) => {
  const { t } = useT(from);
  const { hp, ry } = slalom(t);
  const pose = mixP(runP(t, 0.9, 13), { head: [-0.25, -0.5, 0], look: [-0.6, 0.1], browL: 0.6, browR: -0.2, jaw: 0.35, lid: 0.1 }, 1);
  const ball = dribbleL([hp[0], 0, hp[2]], ry, t, 13);
  const d1 = seg(t, 12.25, 12.55, easeOut), d2 = seg(t, 13.25, 13.55, easeOut);
  const people: Char[] = [
    { look: RIVALS[2], p: [0.9 - d1 * 0.9, 0, 0.6], ry: -0.4, rx: seg(t, 12.5, 12.9, easeIn) * 1.25, pose: d1 > 0 ? mixA(stance(t), { legL: -1.1, kneeL: 0.1, legR: 0.5, spine: 0.6, armL: [-1.4, 0, -0.6], armR: [-1.4, 0, 0.6], jaw: 0.5, brow: 0.6 }, d1) : stance(t) },
    { look: RIVALS[3], p: [-0.9 + d2 * 0.9, 0, -2.4], ry: 0.4, rz: -seg(t, 13.5, 13.9, easeIn) * 1.2, pose: d2 > 0 ? mixA(stance(t, 3), { legR: -1.1, kneeR: 0.1, legL: 0.5, spine: 0.6, armL: [-1.4, 0, -0.6], armR: [-1.4, 0, 0.6], jaw: 0.5, brow: 0.6 }, d2) : stance(t, 3) },
  ];
  const cam = sh({ p: [hp[0] + 3.6, 1.7, hp[2] - 2.2], t: [hp[0] * 0.5, 0.9, hp[2] - 0.6], fov: 46 }, t, 0.012);
  return (
    <Field cam={cam} t={t} night={false} cheer={0.15} grass={[0, 0, hp[2] - 1.5]}>
      <MeP st={{ hp, hry: ry, pose, ball }} t={t} people={people} />
      {CONES.map((c, i) => (
        <Cone key={i} p={c} />
      ))}
    </Field>
  );
};

/* ================= 6 · hora 5: surrounded → eyes ================= */
const RING = Array.from({ length: 5 }).map((_, i) => (i / 5) * Math.PI * 2 + 0.3);
const ringPeople = (T: number, r: number, lungeK = 0): Char[] =>
  RING.map((a, i) => {
    const rr = r - lungeK * 0.9;
    const p: V3 = [Math.sin(a) * rr, 0, -6 + Math.cos(a) * rr];
    return { look: RIVALS[i], p, ry: a + Math.PI, pose: lungeK > 0 ? mixA(stance(T, i), { legL: -1.0, legR: 0.5, kneeL: 0.2, spine: 0.55, armL: [-1.3, 0, -0.7], armR: [-1.3, 0, 0.7], jaw: 0.4, brow: 0.6 }, lungeK) : { ...runA(T + i, 0.35, 6), spine: 0.3, brow: -0.6 } };
  });
const C5: V3 = [0, 0, -6];
export const A06: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const r = lerp(3.6, 2.4, seg(lt, 0, 2.2));
  const pose = mixP(idle(t, -0.2), { ...FOCUS, head: [0.1, Math.sin(lt * 2.2) * 0.4, 0], look: [Math.sin(lt * 2.2) * 0.7, 0], spine: 0.1 }, 1);
  const eye = seg(lt, 1.6, 2.7, easeIn);
  const ang = lerp(0.9, -0.2, seg(lt, 0, 1.8, easeInOut));
  const head: V3 = [C5[0], 1.75, C5[2]];
  const cam = camLerp({ p: [C5[0] + Math.sin(ang) * 6.0, 2.4, C5[2] + Math.cos(ang) * 6.0], t: [C5[0], 0.9, C5[2]], fov: 46 }, { p: [head[0] + 0.15, head[1] + 0.12, head[2] + 2.3], t: [head[0], head[1] + 0.05, head[2]], fov: 26 }, eye);
  return (
    <Field cam={cam} t={t} night={false} cheer={0.3} grass={[C5[0], 0, C5[2]]}>
      <MeP st={{ hp: C5, hry: 0, pose: { ...pose, irisColor: "#9fe0ff", pupil: lerp(1, 0.55, eye) }, ball: [0.1, R, C5[2] + 0.45] }} t={t} people={ringPeople(t, r)} aura={0.5} />
    </Field>
  );
};
/* 7 · inside the head: the brain */
export const A07: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const pose: Pose = { ...FOCUS, skull: lerp(0.35, 0.18, seg(lt, 0, 0.5)), brain: 1, brainActivity: 1.4, brainT: t, look: [Math.sin(t * 3) * 0.6, 0], lid: 0.15 };
  const ang = lerp(0.6, -0.5, seg(lt, 0, 1.4, easeInOut));
  const cam: Cam = { p: [C5[0] + Math.sin(ang) * 2.6, 2.25, C5[2] + Math.cos(ang) * 2.6], t: [C5[0], 1.95, C5[2]], fov: 40 };
  return (
    <Field cam={cam} t={t} night={false} cheer={0.2} filter="saturate(0.7) brightness(0.75) hue-rotate(-10deg)">
      <Hero pose={pose} p={C5} t={t} aura={0.3} />
      <Sparks t={t} n={140} box={[1.2, 1.0, 1.2]} center={[C5[0], 1.85, C5[2]]} color="#7fd3ff" size={0.02} o={0.9} seed="syn" speed={0.8} />
      <Glow position={[C5[0], 1.9, C5[2]]} color="#5ec8ff" size={2.2} opacity={0.35 + 0.15 * Math.sin(t * 12)} />
    </Field>
  );
};
/* 8 · game vision: predicted runs, free spaces, ball paths */
export const A08: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const draw = seg(lt, 0.1, 1.1);
  const go = seg(lt, 1.5, 2.6, easeInOut);
  const lunge = seg(lt, 1.45, 1.8, easeOut);
  const gapA = (RING[0] + RING[1]) / 2;
  const gap: V3 = [Math.sin(gapA) * 2.4, 0, C5[2] + Math.cos(gapA) * 2.4];
  const exit: V3 = [Math.sin(gapA) * 4.5, 0, C5[2] + Math.cos(gapA) * 4.5];
  const hp: V3 = go > 0 ? [lerp(C5[0], exit[0], go), runBob(t, go > 0 && go < 1 ? 1 : 0, 13), lerp(C5[2], exit[2], go)] : C5;
  const hry = go > 0 ? yaw(C5, exit) : 0;
  const pose = go > 0 ? mixP(runP(t, 1, 13), FOCUS, 1) : mixP(idle(t, -0.2), { ...FOCUS, head: [0, gapA * 0.3, 0] }, 1);
  const bk = seg(lt, 1.35, 2.2, easeOut);
  const ball: V3 = bk > 0 ? lerp3([0.1, R, C5[2] + 0.45], [exit[0] * 1.05, R, exit[2] * 1.0 + C5[2] * 0.0], bk) : [0.1, R, C5[2] + 0.45];
  const cam = camLerp({ p: [C5[0] - 3.0, 7.5, C5[2] + 6.5], t: [C5[0] + 0.3, 0, C5[2] - 0.3], fov: 44 }, { p: [C5[0] - 2.4, 5.0, C5[2] + 7.5], t: [exit[0] * 0.6, 0.5, exit[2] * 0.6 + C5[2] * 0.4], fov: 46 }, seg(lt, 1.2, 2.9, easeInOut));
  const ppl = ringPeople(t, 2.4, lunge);
  return (
    <Field cam={cam} t={t} night={false} cheer={0.3} filter={`saturate(${0.55 + go * 0.45}) brightness(${0.72 + go * 0.28}) hue-rotate(${(1 - go) * -15}deg)`}>
      <MeP st={{ hp, hry, pose: { ...pose, irisColor: "#9fe0ff" }, ball }} t={t} people={ppl} aura={0.7} />
      {RING.map((a, i) => {
        const p0: V3 = [Math.sin(a) * 2.4, 0.06, C5[2] + Math.cos(a) * 2.4];
        const p1: V3 = [Math.sin(a) * 1.4, 0.06, C5[2] + Math.cos(a) * 1.4];
        return <Holo key={i} pts={[p0, lerp3(p0, p1, 0.5), p1]} color="#ff5a6a" r={0.03} k={draw} o={0.85 * (1 - go)} />;
      })}
      {RING.map((a, i) => {
        const b = (a + RING[(i + 1) % 5] + (i === 4 ? Math.PI * 2 : 0)) / 2;
        return <GapRing key={i} p={[Math.sin(b) * 2.7, 0, C5[2] + Math.cos(b) * 2.7]} t={t} color={i === 0 ? "#5dffb0" : "#7fd3ff"} o={draw * (i === 0 ? 1 : 0.4) * (1 - go)} />;
      })}
      <Holo pts={[[0.1, 0.15, C5[2] + 0.45], [gap[0] * 0.5, 0.5, gap[2] * 0.5 + C5[2] * 0.5], gap, exit]} color="#ffe14d" r={0.035} k={seg(lt, 0.6, 1.4)} o={0.95 * (1 - go)} />
      {[0.7, -0.6].map((bend, i) => (
        <Holo key={i} pts={[[0.1, 0.15, C5[2] + 0.45], [Math.sin(RING[2 + i] + 0.6) * 1.5, 0.9, C5[2] + Math.cos(RING[2 + i] + 0.6) * 1.5 + bend], [Math.sin(RING[2 + i] + 0.6) * 4, 0.1, C5[2] + Math.cos(RING[2 + i] + 0.6) * 4]]} color="#7fd3ff" r={0.02} k={seg(lt, 0.4 + i * 0.2, 1.2 + i * 0.2)} o={0.5 * (1 - go)} />
      ))}
    </Field>
  );
};

/* ================= 9-11 · hora 12: five defenders ================= */
const T12 = 21.25, V12 = 3.6;
const tAt = (z: number) => T12 + (12 - z) / V12;
const DEF5 = [
  { x: 0.45, z: 8 }, { x: -0.85, z: 4 }, { x: 0.9, z: 0 }, { x: -0.7, z: -4 }, { x: 0.55, z: -7.4 },
];
const HX = [0, -0.7, 0.65, -0.55, 0.6, -0.65];
const S12: V3 = [-0.45, R, -9.6];
const TS12 = tAt(-9.6 + 0.55);
const tau12 = (T: number) => (T < 26.9 ? T : T < 27.9 ? 26.9 + (T - 26.9) * 0.3 : 27.2 + (T - 27.9));
const P12 = { target: [-2.3, 1.2, GZ] as V3, flight: 0.55 };
const play12 = (Tin: number) => {
  const T = tau12(Tin);
  const sp = 13;
  const keys: [number, number, number][] = [[T12, 0, 12], ...DEF5.map((d, i) => [tAt(d.z), HX[i + 1], d.z] as [number, number, number])];
  const ryS = yaw(S12, [P12.target[0], 0, GZ]);
  const rs = rootForStrikeL(S12, ryS);
  keys.push([TS12, rs[0], rs[2]]);
  const u = T - TS12;
  let hp: V3, hry: number;
  if (u < 0) {
    const a = along(T, keys);
    hp = [a.p[0], runBob(T, 1, sp), a.p[2]];
    hry = a.ry;
    if (u > -0.45) hry = lerp(hry, ryS, seg(u, -0.45, -0.25));
  } else {
    hp = add(rs, scl(fwd(ryS), Math.min(u, 0.5) * 1.2));
    hry = ryS;
  }
  let pose = mixP(runP(T, 1 - seg(u, -0.35, -0.2), sp), { ...FOCUS, lid: 0.15 }, 1);
  // body feints before each defender
  DEF5.forEach((d, i) => {
    const k = Math.exp(-(((T - tAt(d.z) + 0.35) / 0.12) ** 2));
    pose = mixP(pose, { body: [0, 0, (i % 2 ? 1 : -1) * 0.3], spine: 0.35, head: [0, (i % 2 ? -1 : 1) * 0.3, 0] }, k);
  });
  if (u > -0.5) pose = mixP(pose, kickL(u), seg(u, -0.5, -0.3));
  let ball: V3;
  if (u < -0.4) ball = dribbleL([hp[0], 0, hp[2]], hry, T, sp);
  else if (u < 0) ball = lerp3(dribbleL([hp[0], 0, hp[2]], hry, TS12 - 0.4, sp), S12, seg(u, -0.4, -0.1));
  else {
    const v = clamp01(u / P12.flight);
    ball = v < 1 ? hop(S12, P12.target, 0.45, v) : [P12.target[0], Math.max(R, P12.target[1] - 3 * (u - P12.flight)), GZ - GOAL_D * 0.7];
    if (v < 1) ball[0] -= Math.sin(v * Math.PI) * 0.5;
  }
  // five different reactions
  const ppl: Char[] = DEF5.map((d, i) => {
    const tp = tAt(d.z);
    const l = seg(T, tp - 0.45, tp - 0.15, easeOut), f = seg(T, tp - 0.1, tp + 0.4, easeIn);
    const base: Char = { look: RIVALS[i], p: [d.x, 0, d.z - 0.4], ry: 0, pose: stance(T, i) };
    if (T < tp - 0.45) return base;
    switch (i) {
      case 0: // lunges and face-plants
        return { ...base, p: [d.x - l * 0.6, 0, d.z - 0.4], rx: f * 1.35, pose: mixA(stance(T), { legL: -1.1, kneeL: 0.1, legR: 0.6, spine: 0.6, armL: [-1.5, 0, -0.5], armR: [-1.5, 0, 0.5], jaw: 0.6, brow: 0.7 }, l) };
      case 1: // spins around and sits down
        return { ...base, ry: l * 2 * Math.PI * 0.9, p: [d.x, -f * 0.45, d.z - 0.4], pose: mixA(stance(T, 1), { legL: -1.3, legR: -1.3, kneeL: 1.2, kneeR: 1.2, spine: -0.2, armL: [0.3, 0, -0.8], armR: [0.3, 0, 0.8], jaw: 0.6, brow: 0.9 }, f) };
      case 2: // slide tackle into nothing
        return { ...base, p: [d.x - l * 0.9, l * 0.05, d.z - 0.4 + l * 0.6], ry: -0.8, rx: -l * 1.15, pose: { legL: -1.3, kneeL: 0, legR: 0.2, kneeR: 1.4, armL: [-0.5, 0, -1.2], armR: [0.3, 0, 1.3], jaw: 0.5, brow: 0.6 } };
      case 3: // ankles broken: stumbles sideways
        return { ...base, p: [d.x + l * 0.5, 0, d.z - 0.4], rz: -f * 1.3, ry: 0.5 * l, pose: mixA(stance(T, 3), { legL: 0.4, legR: -0.6, spreadL: 0.4, armL: [-0.8, 0, -1.6], armR: [-0.8, 0, 1.6], jaw: 0.7, brow: 1 }, l) };
      default: // jumps in the way and lands on his back
        return { ...base, p: [d.x - l * 0.7, Math.sin(l * Math.PI) * 0.35, d.z - 0.4], rx: -f * 1.3, pose: mixA(stance(T, 4), { legL: -0.5, legR: 0.4, kneeL: 0.8, kneeR: 0.8, armL: [-2.6, 0, -0.5], armR: [-2.6, 0, 0.5], jaw: 0.7, brow: 1 }, l) };
    }
  });
  const kd = seg(T, TS12 + 0.1, TS12 + 0.5, easeOut);
  ppl.push({ look: KEEPER, p: [0.4 + kd * 2.2, Math.sin(kd * Math.PI) * 0.45, GZ + 0.8], ry: 0, rz: -kd * 1.2, pose: mixA(stance(T, 9), { armL: [0, 0, -0.6], armR: [0, 0, 2.7], elbowL: 0, elbowR: 0, jaw: 0.6, brow: 0.9 }, kd) });
  const hit = u > P12.flight ? { x: P12.target[0], y: P12.target[1], dt: u - P12.flight } : null;
  return { hp, hry, pose, ball, spin: [-T * 20, T * 5, 0] as V3, ppl, hit, T };
};
const SILENCE: [number, number] = [27.5, 28.55];
export const A09: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const st = play12(t);
  const h = st.hp;
  const cam = sh({ p: [h[0] + 5.0, 1.7, h[2] - 0.6 - lt * 0.2], t: [h[0], 0.9, h[2] - 0.5], fov: 44 }, t, 0.012);
  return (
    <Field cam={cam} t={t} cheer={0.7} flashes={0.4} grass={[h[0], 0, h[2] - 1]}>
      <MeP st={st} t={t} people={st.ppl} aura={0.8} />
      {DEF5.slice(0, 2).map((d, i) => (
        <Dirt key={i} t={t} t0={tAt(d.z) + 0.05} p={[d.x, 0.05, d.z]} dir={[i ? 1 : -1, 0, 0]} seed={`d${i}`} />
      ))}
    </Field>
  );
};
export const A10: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const st = play12(t);
  const h = st.hp;
  const cut = lt > 1.05;
  const cam: Cam = !cut ? { p: [h[0] + 1.2, 0.9, h[2] - 3.8], t: [h[0], 0.9, h[2] - 0.4], fov: 46 } : { p: [h[0] - 0.9, 0.35, h[2] - 2.2], t: [h[0], 0.8, h[2]], fov: 50 };
  return (
    <Field cam={sh(cam, t, 0.014)} t={t} cheer={0.75} flashes={0.45} grass={[h[0], 0, h[2] - 1]}>
      <MeP st={st} t={t} people={st.ppl} aura={0.85} />
      {DEF5.slice(2, 4).map((d, i) => (
        <Dirt key={i} t={t} t0={tAt(d.z)} p={[d.x, 0.05, d.z]} dir={[i ? 1 : -1, 0, 0]} seed={`e${i}`} n={34} />
      ))}
    </Field>
  );
};
export const A11: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const st = play12(t);
  const h = st.hp;
  const quiet = t > SILENCE[0] && t < SILENCE[1];
  const boom = t >= SILENCE[1];
  const late = seg(lt, 1.65, 1.95, easeInOut);
  const cam = camLerp({ p: [h[0] + 3.0, 1.9, h[2] + 2.4], t: [h[0] - 1.0, 0.9, h[2] - 3.0], fov: 46 }, { p: [3.6, 1.4, GZ + 7.5], t: [-1.2, 1.0, GZ + 0.5], fov: 44 }, late);
  return (
    <Field cam={sh(cam, t, boom ? 0.03 : 0.006)} t={t} cheer={quiet ? 0 : boom ? 1 : 0.6} flashes={quiet ? 0 : boom ? 0.9 : 0.3} hit={st.hit} filter={quiet ? "saturate(0.35) brightness(0.85)" : undefined}>
      <MeP st={st} t={st.T} people={st.ppl} aura={0.9} />
      <Dirt t={st.T} t0={TS12} p={S12} dir={[-0.5, 0, -1]} seed="s12" />
      {boom && <Confetti t={t} t0={SILENCE[1]} center={[0, 0, GZ + 3]} n={220} box={[10, 6, 6]} />}
    </Field>
  );
};

/* ================= 12-14 · hora 20: fame ================= */
const PressSet: React.FC<{ cam: Cam; t: number; children: React.ReactNode; filter?: string }> = ({ cam, t, children, filter }) => {
  const slot = Math.floor(t * 9);
  return (
    <Stage cam={cam} bg="#070a14" filter={filter}>
      <ambientLight intensity={0.6} color="#dfe6ff" />
      <directionalLight position={[2, 5, 5]} intensity={1.6} color="#ffffff" />
      <spotLight position={[0, 5, 2]} angle={0.5} penumbra={0.6} intensity={30} distance={12} color="#fff4e0" />
      <PressWall />
      {[0, 1, 2].map((i) => {
        const on = random(`pf${i}_${slot}`) < 0.55;
        return on ? <pointLight key={i} position={[-1.5 + i * 1.5, 1.6, 1.8]} intensity={6} distance={5} color="#ffffff" /> : null;
      })}
      {children}
    </Stage>
  );
};
const reporterPose = (t: number, i: number, cam: boolean): AP => ({
  armR: cam ? [-1.5, 0, 0.1] : [-1.35, 0.2, 0.0], elbowR: cam ? -1.2 : -0.6, armL: cam ? [-1.5, 0, -0.1] : [-0.2, 0, -0.2], elbowL: cam ? -1.2 : -0.3,
  spine: 0.15 + 0.05 * Math.sin(t * 3 + i), head: [0, 0, 0], jaw: 0.25 + 0.2 * Math.abs(Math.sin(t * 8 + i * 2)), blink: blink(t, i),
});
export const A12: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const slot = Math.floor(t * 9);
  const wave = Math.sin(t * 7);
  const pose = mixP(idle(t, 0.7), { ...JOY, jaw: 0.6, armR: [-2.4, 0, 0.4 + 0.25 * wave], elbowR: -0.5, armL: [-0.3, 0, -0.25], head: [0, 0.15 * Math.sin(t * 1.5), 0] }, seg(lt, 0, 0.3));
  const cam = camLerp({ p: [0.9, 1.5, 4.8], t: [0, 1.25, -0.6], fov: 44 }, { p: [0.5, 1.45, 3.7], t: [0, 1.3, -0.6], fov: 42 }, seg(lt, 0, 2.85, easeInOut));
  return (
    <PressSet cam={cam} t={t}>
      <Hero pose={pose} p={[0, 0, -0.9]} t={t} aura={0.3} sparks={0.15} headWear={<Shades />} />
      {REPORTERS.map((L, i) => {
        const a = [-1.75, -1.3, -0.85, 0.85, 1.3][i];
        const isCam = i % 2 === 1;
        const fl = random(`rf${i}_${slot}`) < 0.35 ? 1 : 0;
        return (
          <Athlete key={i} look={L} position={[Math.sin(a) * 2.1, 0, -0.9 + Math.cos(a) * 2.1]} ry={a + Math.PI} pose={reporterPose(t, i, isCam)} hold={isCam ? <group position={[0, 0.05, 0.05]}><CamProp flash={fl} /></group> : <group position={[0, 0.02, 0.06]}><Mic color={["#e23a4c", "#2a7ad8", "#ffb020"][i % 3]} /></group>} />
        );
      })}
    </PressSet>
  );
};
const CLUBS: [string, string][] = [["FC GALAXIA 404", "#6b2bd9"], ["REAL COSMOS", "#d92b3a"], ["ATL. NEBULOSA", "#1f8a4a"]];
export const A13: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const offer = seg(lt, 0.15, 0.6, easeOut);
  const grab = seg(lt, 1.0, 1.4, easeOut);
  const pose = mixP(idle(t, 0.8), { ...JOY, jaw: 0.7, armR: [-1.3, 0.3, 0.45], elbowR: -0.9, armL: [-1.3, -0.3, -0.45], elbowL: -0.9, look: [0.4 * Math.sin(t * 3), 0] }, grab);
  const ang = lerp(0.6, -0.4, seg(lt, 0, 2.35, easeInOut));
  const cam: Cam = { p: [Math.sin(ang) * 3.6, 1.5, -0.6 + Math.cos(ang) * 3.6], t: [0, 1.2, -0.6], fov: 44 };
  return (
    <PressSet cam={cam} t={t}>
      <Hero pose={pose} p={[0, 0, -0.6]} t={t} aura={0.3} sparks={0.15} headWear={<Shades />}
        holdR={grab > 0.5 ? <group position={[0, -0.45, 0.2]} rotation={[-0.4, 0, 0]}><Contract6 club={CLUBS[0][0]} color={CLUBS[0][1]} s={2.8} /></group> : null}
        holdL={grab > 0.5 ? <group position={[0, -0.45, 0.2]} rotation={[-0.4, 0, 0]}><Contract6 club={CLUBS[1][0]} color={CLUBS[1][1]} s={2.8} /></group> : null} />
      {CLUBS.map(([club, col], i) => {
        const a = [-1.25, 1.25, -2.1][i];
        const given = grab > 0.5 && i < 2;
        return (
          <Athlete key={i} look={{ ...REPORTERS[i * 2 % 5], hair: ["#3a2a1a", "#111", "#5a5a5e"][i] }} position={[Math.sin(a) * 1.25, 0, -0.6 + Math.cos(a) * 1.25]} ry={a + Math.PI}
            pose={{ armR: [-1.4 * offer, 0.2, 0.1], elbowR: -0.3, spine: 0.15 * offer, smile: 1, jaw: 0.2 + 0.2 * Math.abs(Math.sin(t * 7 + i)), blink: blink(t, i) }}
            hold={given ? null : <group position={[0, -0.04, 0.08]} rotation={[-1.2, 0, 0]}><Contract6 club={club} color={col} s={0.9} /></group>} />
        );
      })}
    </PressSet>
  );
};
export const A14: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const look = seg(lt, 0.15, 0.45, easeOut);
  const worry = seg(lt, 0.85, 1.3, easeOut);
  let pose = mixP(idle(t, 0.8), { ...JOY, jaw: 0.55 }, 1 - look);
  pose = mixP(pose, { look: [0.4, 0.8], head: [-0.35, 0.25, 0], jaw: 0.2, browL: 0.4, browR: 0.4 }, look);
  pose = mixP(pose, { ...PANIC, jaw: 0.45, look: [0.35, 0.75], head: [-0.3, 0.25, 0.05 * Math.sin(t * 20)], armL: [-1.1, 0, -0.3], elbowL: -1.8 }, worry);
  const cam = camLerp({ p: [0.5, 1.55, 3.0], t: [0, 1.5, -0.6], fov: 42 }, { p: [0.25, 1.75, 1.6], t: [0, 1.75, -0.6], fov: 38 }, seg(lt, 0, 2.1, easeInOut));
  return (
    <PressSet cam={sh(cam, t, worry * 0.006)} t={t} filter={`saturate(${1 - worry * 0.45}) contrast(${1 + worry * 0.1})`}>
      <Hero pose={pose} p={[0, 0, -0.6]} t={t} aura={0.3 * (1 - worry)} sparks={0.1} headWear={<Shades slide={worry} />} />
    </PressSet>
  );
};

/* ================= 15-19 · hora 23: the penalty ================= */
const RUN0: V3 = [-1.35, 0, SPOT[2] + 3.4];
const ryP = yaw(SPOT, [1.8, 0, GZ]);
const RS = rootForStrikeL(SPOT, ryP);
const KICK = 47.45;
const penalty = (T: number) => {
  let hp: V3, hry = ryP, pose: Pose;
  const place = seg(T, 36.6, 37.6);
  if (T < 42.6) {
    // place the ball, then stand over it
    hp = [RS[0] - 0.2, 0, RS[2] + 0.3];
    pose = mixP(idle(T, -0.2), { ...FOCUS, spine: 0.9, head: [0.5, 0, 0], armL: [-0.9, 0, -0.2], armR: [-0.9, 0, 0.2], elbowL: -0.4, elbowR: -0.4, kneeL: 0.5, kneeR: 0.5, legL: [-0.4, 0, 0], legR: [-0.4, 0, 0] }, Math.sin(place * Math.PI));
    const br = Math.sin(T * 5);
    if (T > 37.8) pose = mixP(pose, { ...FOCUS, spine: 0.05 + br * 0.04, head: [0.05, 0, 0], body: [0, 0, 0] }, seg(T, 37.8, 38.3));
  } else if (T < 43.6) {
    // tomas distancia: backpedal
    const k = seg(T, 42.65, 43.55, easeInOut);
    hp = lerp3([RS[0] - 0.2, 0, RS[2] + 0.3], RUN0, k);
    hry = ryP;
    const ph = T * 8;
    pose = mixP({ ...FOCUS, legL: [0.35 * Math.sin(ph), 0, 0], legR: [-0.35 * Math.sin(ph), 0, 0], kneeL: 0.3, kneeR: 0.3 }, { ...FOCUS }, 1 - Math.sin(k * Math.PI));
  } else {
    const τ = T < ZERO ? T : ZERO + (T - ZERO) * (T < 46.8 ? 0.18 : 1) - (T > 46.8 ? (46.8 - ZERO) * (1 - 0.18) : 0);
    const k = clamp01((τ - 43.6) / (KICK - 43.6 - (46.8 - ZERO) * (1 - 0.18)));
    hp = [lerp(RUN0[0], RS[0], k), runBob(τ, 1, 11), lerp(RUN0[2], RS[2], k)];
    hry = yaw(RUN0, RS) * (1 - seg(k, 0.8, 1)) + ryP * seg(k, 0.8, 1);
    pose = mixP(runP(τ, 0.85, 11), FOCUS, 1);
  }
  return { hp, hry, pose };
};
const PenaltyPeople = (T: number, miss: number): Char[] => {
  const kp: AP = { ...stance(T, 9), armL: [-0.2, 0, -1.3 - 0.1 * Math.sin(T * 4)], armR: [-0.2, 0, 1.3 + 0.1 * Math.sin(T * 4)], elbowL: -0.1, elbowR: -0.1, kneeL: 0.6 + 0.1 * Math.abs(Math.sin(T * 4)), kneeR: 0.6 + 0.1 * Math.abs(Math.sin(T * 4)) };
  const keeperUp: AP = { armL: [0, 0, -0.3], armR: [0, 0, 0.3], head: [-0.6, 0, 0], jaw: 0.8, brow: 1 };
  const hands: AP = { armL: [-2.6, 0, -0.5], armR: [-2.6, 0, 0.5], elbowL: -2.0, elbowR: -2.0, jaw: 0.8, brow: 1, head: [-0.2, 0, 0] };
  const pray: AP = { armL: [-1.1, 0, 0.35], armR: [-1.1, 0, -0.35], elbowL: -1.4, elbowR: -1.4, head: [0.2, 0, 0], brow: 0.8, blink: blink(T, 3) };
  return [
    { look: KEEPER, p: [0.15 * Math.sin(T * 2), 0, GZ + 0.25], ry: 0, pose: miss > 0 ? mixA(kp, keeperUp, miss) : kp },
    ...MATES.map((L, i) => ({ look: L, p: [-4 + i * 1.4, 0, GZ + 16.8] as V3, ry: Math.PI, pose: miss > 0 ? mixA(pray, hands, miss) : pray })),
    ...[2, 4].map((ri, i) => ({ look: RIVALS[ri], p: [2.6 + i * 1.3, 0, GZ + 16.5] as V3, ry: Math.PI - 0.3, pose: { ...stance(T, ri), spine: 0.1, armL: [0.1, 0, -0.2] as V3, armR: [0.1, 0, 0.2] as V3 } })),
  ];
};
export const A15: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const st = penalty(t);
  const ballP: V3 = t < 36.9 ? add(st.hp, [0.2, 1.0, 0.5]) : SPOT;
  const k = seg(lt, 0, 2.6, easeInOut);
  const cam = camLerp({ p: [10, 20, 16], t: [0, 1, GZ + 6], fov: 48 }, { p: [RS[0] + 1.6, 1.3, RS[2] + 2.8], t: [0, 0.8, SPOT[2] - 2.5], fov: 44 }, k);
  return (
    <Field cam={cam} t={t} cheer={0.5} flashes={0.5} grass={[0, 0, SPOT[2] + 1]}>
      <Hero pose={st.pose} p={st.hp} ry={st.hry} t={t} aura={0.7} />
      <Ball p={ballP} spin={[0, 0.2, 0]} />
      <People list={PenaltyPeople(t, 0)} />
    </Field>
  );
};
export const A16: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const st = penalty(t);
  const f = fwd(st.hry);
  let cam: Cam;
  let pose = st.pose;
  if (lt < 1.1) {
    const head = add(st.hp, [0, 1.75, 0]);
    cam = { p: add(add(head, scl(f, 2.5 - lt * 0.3)), [0.15, 0.1, 0]), t: add(add(head, scl(f, 0.3)), [0, -0.3, 0]), fov: 30 };
    pose = { ...pose, irisColor: "#9fe0ff", browL: -0.8, browR: -0.8, lid: 0.25 };
  } else if (lt < 2.3) cam = { p: add(st.hp, [-0.55, 1.75, 1.3]), t: [0, 1.0, GZ], fov: 34 + (lt - 1.1) * -4 };
  else cam = { p: [-2.4, 1.45, GZ + 13.4], t: [-2.6, 1.1, GZ + 16.8], fov: 42 };
  return (
    <Field cam={sh(cam, t, 0.004)} t={t} cheer={0.25} flashes={0.2} grass={[0, 0, SPOT[2] + 1]}>
      <Hero pose={pose} p={st.hp} ry={st.hry} t={t} aura={0.7} />
      <Ball p={SPOT} />
      <People list={PenaltyPeople(t, 0)} />
    </Field>
  );
};
export const A17: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const st = penalty(t);
  const boots = lt > 1.0;
  const cam: Cam = boots
    ? { p: add(st.hp, [1.6, 0.18, -2.4]), t: add(st.hp, [0, 0.12, 0]), fov: 44 }
    : { p: [RS[0] + 2.2, 1.2, RS[2] + 3.6], t: [RS[0], 0.9, RS[2] - 0.5], fov: 44 };
  return (
    <Field cam={sh(cam, t, boots ? 0.015 : 0.006)} t={t} cheer={0.35} flashes={0.3} grass={[0, 0, SPOT[2] + 1]}>
      <Hero pose={st.pose} p={st.hp} ry={st.hry} t={t} aura={0.75} />
      <Ball p={SPOT} />
      <People list={PenaltyPeople(t, 0)} />
    </Field>
  );
};
/* 00:00:00: bullet time while the power drains */
export const A18: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const st = penalty(t);
  const z = t - ZERO;
  const drain = seg(z, 0.05, 1.1, easeIn);
  const pose = mixP(st.pose, { ...PANIC, look: [0, 0.2] }, seg(z, 0.5, 1.3));
  const ang = lerp(-0.9, 0.7, seg(lt, 0, 2.1, easeInOut));
  const c = add(st.hp, [0, 1.55, 0]);
  const cam: Cam = { p: [c[0] - Math.sin(ang) * 3.4, 1.9, c[2] - Math.cos(ang) * 3.4], t: c, fov: 44 };
  return (
    <Field cam={cam} t={t} cheer={0.1} flashes={0} grass={[0, 0, SPOT[2] + 1]} filter={`saturate(${0.35 + drain * 0.3}) contrast(1.1)`}>
      <Hero pose={pose} p={st.hp} ry={st.hry} t={t} aura={1 - drain} sparks={0} />
      {z > 0 && <Sparks t={z * 5} n={240} box={[1.2, 3, 1.2]} center={[st.hp[0], 1.4 + z * 1.4, st.hp[2]]} color="#bfe8ff" size={0.05} o={1 - seg(z, 0.8, 1.8)} seed="drain6" speed={0.6} />}
      <Ball p={SPOT} />
      <People list={PenaltyPeople(t, 0)} />
    </Field>
  );
};
/* the miss: straight into the stands */
const STAND: V3 = [5.5, 10.2, -33.5];
const missBall = (T: number): V3 => {
  const u = T - KICK;
  if (u < 0) return SPOT;
  const v = clamp01(u / 1.25);
  return hop(SPOT, STAND, 3.5, v);
};
const missPose = (u: number): Pose =>
  mixP(kickL(u * 0.8), { ...PANIC, legL: [-1.9, 0, 0.3], kneeL: 0.0, legR: [0.3, 0, 0], armL: [-2.4, 0, -1.0], armR: [-2.0, 0, 1.2], spine: -0.5, head: [-0.6, 0, 0] }, seg(u, 0.05, 0.35));
export const A19: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const u = t - KICK;
  const st = penalty(Math.min(t, KICK - 0.01));
  const fall = seg(u, 0.35, 0.8, easeIn);
  const pose = u < 0 ? mixP(st.pose, kickL(u), seg(u, -0.45, -0.25)) : missPose(u);
  const hp: V3 = u < 0 ? st.hp : RS;
  const miss = seg(u, 0.6, 1.0);
  const second = lt > 1.25;
  const cam: Cam = !second
    ? camLerp({ p: [RS[0] - 2.4, 0.9, RS[2] + 2.6], t: [0.5, 1.4, GZ], fov: 46 }, { p: [RS[0] - 2.2, 1.0, RS[2] + 3.0], t: [3.0, 5.0, -26], fov: 54 }, seg(u, 0.1, 0.9, easeInOut))
    : { p: [STAND[0] - 3, STAND[1] - 1.5, STAND[2] + 9], t: STAND, fov: 40 };
  return (
    <Field cam={sh(cam, t, second ? 0.03 : 0.008)} t={t} cheer={second ? 1 : 0.4} flashes={second ? 0.9 : 0.3} grass={[0, 0, SPOT[2] + 1]}>
      <Hero pose={pose} p={hp} ry={st.hry} rx={-1.35 * fall} t={t} aura={0} />
      <Ball p={missBall(t)} spin={[-t * 30, t * 12, 0]} />
      <People list={PenaltyPeople(t, miss)} />
      <Dirt t={t} t0={KICK} p={add(SPOT, [-0.1, 0, 0.25])} dir={[0, 0, 1]} seed="miss" n={40} />
      {second && <Stars t={t} position={add(STAND, [0, 0.6, 0])} o={seg(u, 1.25, 1.5)} />}
    </Field>
  );
};
/* replay + shame + memes */
export const A20: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  if (lt < 1.25) {
    const T = KICK - 0.35 + lt * 0.45;
    const u = T - KICK;
    const st = penalty(Math.min(T, KICK - 0.01));
    const pose = u < 0 ? mixP(st.pose, kickL(u), seg(u, -0.45, -0.25)) : missPose(u);
    const cam: Cam = camLerp({ p: [SPOT[0] + 4.0, 1.3, SPOT[2] + 1.6], t: [RS[0], 0.9, RS[2] - 0.2], fov: 44 }, { p: [SPOT[0] + 3.8, 1.4, SPOT[2] + 2.0], t: [RS[0], 1.0, RS[2] - 0.4], fov: 44 }, seg(lt, 0, 1.25));
    return (
      <Field cam={cam} t={T} cheer={0.2} flashes={0} filter="sepia(0.35) saturate(0.7) contrast(1.15)">
        <Hero pose={pose} p={u < 0 ? st.hp : RS} ry={st.hry} rx={-1.35 * seg(u, 0.35, 0.8, easeIn)} t={T} />
        <Ball p={missBall(T)} spin={[-T * 30, T * 12, 0]} />
        <People list={PenaltyPeople(T, 0)} />
      </Field>
    );
  }
  const k = seg(lt, 1.25, 1.6, easeOut);
  const peek = Math.max(0, Math.sin((lt - 2.2) * 2.2)) * seg(lt, 2.2, 2.4);
  const pose: Pose = {
    sit: 1, legL: [0, 0, -0.2], legR: [0, 0, 0.2], kneeL: -1.1, kneeR: -1.1, spine: 0.45,
    armL: [-1.7, 0.4, -0.15 + peek * 0.25], armR: [-1.7, -0.4, 0.15], elbowL: -2.1 + peek * 0.4, elbowR: -2.1, head: [0.35, 0, 0], browL: 1, browR: 1, jaw: 0.3, lid: 0.6 - peek * 0.6, look: [-0.3, -0.3],
  };
  const cam = camLerp({ p: [0.9, 1.5, 3.4], t: [0, 1.15, 0], fov: 44 }, { p: [0.5, 1.45, 2.8], t: [0, 1.15, 0], fov: 42 }, seg(lt, 1.25, 3.6));
  return (
    <Field cam={sh(cam, t, 0.004 * k)} t={t} cheer={0.6} flashes={0.6}>
      <Hero pose={pose} p={[0, -0.2, 0]} ry={0.15} t={t} />
      <Ball p={[1.3, R, -1.2]} />
      <Athlete look={MATES[0]} position={[-1.6, 0, -1.8]} ry={0.6} pose={{ armL: [-2.6, 0, -0.5], armR: [-2.6, 0, 0.5], elbowL: -2.0, elbowR: -2.0, jaw: 0.8, brow: 1 }} />
      <Athlete look={MATES[1]} position={[1.8, 0, -2.4]} ry={-0.5} pose={{ armR: [-1.7, 0, 0.2], elbowR: -2.4, spine: 0.2, smile: 0.4, jaw: 0.6, brow: 0.6 }} />
    </Field>
  );
};

/* ================= 21 · Messi vs CR7 ================= */
export const A21: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const tm = 56.18, tc = 57.1;
  const lookM = seg(t, tm - 0.3, tm, easeOut) * (1 - seg(t, tc - 0.3, tc));
  const lookC = seg(t, tc - 0.3, tc, easeOut) * (1 - seg(t, 57.9, 58.15));
  const point = seg(t, 57.9, 58.15, easeOut);
  let pose = mixP(idle(t, 0.5), { ...WOW, jaw: 0.35 }, 1);
  pose = mixP(pose, { head: [0, 0.6, 0], look: [-0.8, 0], jaw: 0.4, browL: 0.8, browR: 0.3 }, lookM);
  pose = mixP(pose, { head: [0, -0.6, 0], look: [0.8, 0], jaw: 0.4, browL: 0.3, browR: 0.8 }, lookC);
  pose = mixP(pose, { armR: [-1.55, 0, 0.1], elbowR: -0.05, head: [0, 0, 0], look: [0, 0], ...JOY, jaw: 0.5 }, point);
  const mUp = seg(t, tm - 0.1, tm + 0.3, easeOut);
  const mPose: AP = mixA({ armL: [0.05 * Math.sin(t * 1.5), 0, -0.15], armR: [0.05 * Math.sin(t * 1.4), 0, 0.15], smile: 0.6, blink: blink(t, 1), head: [0, 0.35, 0] }, { armL: [-2.9, 0, -0.25], armR: [-2.9, 0, 0.25], elbowL: -0.1, elbowR: -0.1, smile: 1, head: [-0.35, 0, 0], jaw: 0.2 }, mUp);
  const cUp = seg(t, tc - 0.05, tc + 0.35, easeOut);
  const cPose: AP = mixA({ armL: [0.05 * Math.sin(t * 1.3), 0, -0.15], armR: [0.05 * Math.sin(t * 1.2), 0, 0.15], smile: 0.5, blink: blink(t, 2), head: [0, -0.35, 0], brow: 0.3 }, { spreadL: 0.3, spreadR: 0.3, armL: [0.25, 0, -0.65], armR: [0.25, 0, 0.65], elbowL: -0.05, elbowR: -0.05, spine: -0.25, head: [-0.3, 0, 0], jaw: 0.7, smile: 0.6, brow: 0.6 }, cUp);
  const cam = camLerp({ p: [0, 1.5, 6.6], t: [0, 1.15, 0], fov: 46 }, { p: [0, 1.45, 6.0], t: [0, 1.2, 0], fov: 46 }, seg(lt, 0, 4.85, easeInOut));
  const pulse = 0.5 + 0.5 * Math.sin(t * 4);
  return (
    <Field cam={sh(cam, t, point * 0.004)} t={t} cheer={0.6} flashes={0.5} grass={[0, 0, 0.5]}>
      <Athlete look={MESSI} position={[-0.9, 0, -0.9]} ry={0.3} pose={mPose} scale={0.94} />
      <Athlete look={CR_LOOK} position={[0.9, 0, -0.9]} ry={-0.3} pose={cPose} />
      <Hero pose={pose} p={[0, 0, 0.7]} t={t} aura={0.25} sparks={0.1} />
      <Glow position={[-0.95, 1.1, -1.2]} color="#5ec8ff" size={3.2} opacity={0.35 + 0.15 * pulse + mUp * 0.2} />
      <Glow position={[0.95, 1.1, -1.2]} color="#ff5a2a" size={3.2} opacity={0.3 + 0.15 * (1 - pulse) + cUp * 0.2} />
      <Sparks t={t} n={130} box={[1.1, 2.2, 1.0]} center={[-0.9, 1.1, -0.9]} color="#bfe8ff" size={0.03} o={0.8} seed="mv" speed={0.5} />
      <Sparks t={t} n={130} box={[1.1, 2.2, 1.0]} center={[0.9, 1.1, -0.9]} color="#ffc23a" size={0.03} o={0.8} seed="cv" speed={0.5} />
    </Field>
  );
};
/* 22 · subscribe */
const PRESS = 58.95;
export const A22: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const reach = seg(t, PRESS - 0.45, PRESS, easeInOut);
  const back = seg(t, PRESS + 0.15, PRESS + 0.5, easeOut);
  const press = Math.exp(-(((t - PRESS) / 0.09) ** 2));
  const done = t > PRESS;
  let pose = mixP(idle(t, 0.6), { ...JOY, jaw: 0.4, look: [0.5, -0.4], head: [0.25, 0.3, 0] }, 1);
  pose = mixP(pose, { armR: [-1.0, 0.45, 0.35], elbowR: -0.55, spine: 0.25, look: [0.5, -0.6], head: [0.35, 0.3, 0] }, reach * (1 - back));
  pose = mixP(pose, { ...JOY, jaw: 0.8, armR: [-2.5, 0, 0.5], elbowR: -0.4, armL: [-0.3, 0, -0.8], look: [0, 0], head: [0, 0, 0] }, back);
  const cam = camLerp({ p: [-0.9, 1.7, 3.8], t: [0.35, 1.1, 0.2], fov: 44 }, { p: [-0.6, 1.6, 3.3], t: [0.35, 1.1, 0.2], fov: 44 }, seg(lt, 0, 2.55, easeInOut));
  return (
    <Field cam={sh(cam, t, press * 0.02)} t={t} cheer={0.5} flashes={0.4} grass={[0, 0, 0.5]}>
      <Hero pose={pose} p={[0, 0, 0]} ry={0.35} t={t} aura={0.3} sparks={0.15} />
      <SubButton position={[0.85, 0, 0.45]} press={press} done={done} ry={-0.25} />
      {done && <Sparks t={t} n={120} box={[1.4, 1.2, 1.2]} center={[0.85, 1.3, 0.45]} color="#ff6a6a" size={0.03} o={1 - seg(t, PRESS + 0.5, PRESS + 1.5)} seed="sub" speed={0.8} />}
    </Field>
  );
};
/* 23 · Messi + CR7 energy → next hypothesis */
export const A23: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const k = seg(lt, 0.2, 2.2, easeInOut);
  const charge = seg(lt, 1.5, 3.5, easeIn);
  const auraC = Math.sin(t * 6) > 0 ? "#59c3ff" : "#ffb627";
  let pose = mixP(idle(t, 0.5), { ...WOW, armL: [-0.4, 0, -0.9], armR: [-0.4, 0, 0.9], elbowL: -0.3, elbowR: -0.3, look: [0, 0.2] }, 1);
  pose = mixP(pose, { armL: [0.2, 0, -0.7], armR: [0.2, 0, 0.7], spine: -0.25, head: [-0.25, 0, 0], jaw: 0.6, browL: -0.4, browR: -0.4, legL: [0, 0, -0.3], legR: [0, 0, 0.3] }, charge);
  const ang = lerp(0.5, -0.5, seg(lt, 0, 4.6, easeInOut));
  const cam: Cam = { p: [Math.sin(ang) * lerp(4.6, 3.4, k), 1.3, Math.cos(ang) * lerp(4.6, 3.4, k)], t: [0, 1.25, 0], fov: 46 };
  const fade = 1 - seg(lt, 0.4, 1.8);
  return (
    <Field cam={sh(cam, t, charge * 0.01)} t={t} cheer={0.7} flashes={0.6} filter={`contrast(${1 + charge * 0.1})`}>
      <Hero pose={{ ...pose, auraColor: auraC, irisColor: auraC }} p={[0, 0, 0]} t={t} aura={0.4 + charge * 0.6} sparks={0} auraColor={auraC} />
      {fade > 0.02 && <Athlete look={MESSI} position={[-1.4, 0, -0.6]} ry={0.4} pose={{ smile: 0.8, armL: [-0.3, 0, -0.6], armR: [-0.3, 0, 0.6] }} scale={0.94 * fade + 0.001} />}
      {fade > 0.02 && <Athlete look={CR_LOOK} position={[1.4, 0, -0.6]} ry={-0.4} pose={{ smile: 0.8, armL: [-0.3, 0, -0.6], armR: [-0.3, 0, 0.6] }} scale={fade + 0.001} />}
      <Converge t={t} k={k} target={[0, 1.1, 0]} color="#7fd3ff" n={70} radius={2.6} />
      <Converge t={t + 0.5} k={k} target={[0, 1.1, 0]} color="#ffc23a" n={70} radius={2.6} />
      <Sparks t={t} n={110} box={[1.0, 2.2, 1.0]} center={[-0.25, 1.0, 0]} color="#bfe8ff" size={0.04} o={0.3 + charge * 0.7} seed="b1" speed={0.6} />
      <Sparks t={t} n={110} box={[1.0, 2.2, 1.0]} center={[0.25, 1.0, 0]} color="#ffc23a" size={0.04} o={0.3 + charge * 0.7} seed="g1" speed={0.6} />
      <Glow position={[-0.35, 1.2, -0.2]} color="#59c3ff" size={3 + charge * 2} opacity={0.3 + charge * 0.3} />
      <Glow position={[0.35, 1.2, -0.2]} color="#ffb627" size={3 + charge * 2} opacity={0.3 + charge * 0.3} />
    </Field>
  );
};

export const SHOT_COMPONENTS = [A01, A02, A03, A04, A05, A06, A07, A08, A09, A10, A11, A12, A13, A14, A15, A16, A17, A18, A19, A20, A21, A22, A23];

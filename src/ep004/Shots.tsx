import React from "react";
import * as THREE from "three";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { Cam, V3, camLerp, clamp01, easeIn, easeInOut, easeOut, lerp, noise1, seg, shake } from "../lib/util";
import { Stage } from "../three/Stage";
import { Pose, Skeleton } from "../three/Skeleton";
import { Clock, Dust, Glow } from "../three/Props";
import { Arrow3D, Ring, Streaks } from "../ep002/world/Fx";
import { SubButton } from "../ep003/world/Sea";
import { BlackHole, Funnel, Inflow, LightRays, ShareIcon, Space, Station } from "./world/Space";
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
  const ph = (t + seed) % 3.1;
  return ph < 0.12 ? Math.sin((ph / 0.12) * Math.PI) : 0;
};
/** decelerating local time that comes to rest at F seconds */
const slow = (lt: number, F: number) => (lt < F ? lt - (lt * lt) / (2 * F) : F / 2);
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mix3 = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];

/* ---------------- H404 ---------------- */
const MS = 0.34;
const CY = 2.6 * MS; // body centre height
/** Euler that points the feet (local -Y) along dir */
const aim = (dir: V3, twist = 0): V3 => {
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), new THREE.Vector3(...dir).normalize());
  q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), twist));
  const e = new THREE.Euler().setFromQuaternion(q);
  return [e.x, e.y, e.z];
};
const Hero: React.FC<{ pose: Pose; p: V3; rot?: V3; s?: number; size?: number; ghost?: number }> = ({ pose, p, rot, s = 1, size = 1, ghost = 0 }) => {
  const w = Math.max(0.3, 1 / Math.sqrt(s));
  return (
    <group position={p} rotation={rot}>
      <group scale={[w * size, s * size, w * size]}>
        <Skeleton pose={pose} position={[0, -CY, 0]} scale={MS} ghost={ghost} />
      </group>
    </group>
  );
};
const flail = (t: number, k = 1): Pose => ({
  armL: [0.5 * Math.sin(t * 7), 0, -2.3 - 0.4 * Math.sin(t * 6) * k],
  armR: [0.5 * Math.sin(t * 7 + 1), 0, 2.3 + 0.4 * Math.sin(t * 6 + 1.3) * k],
  elbowL: -0.4 - 0.3 * Math.sin(t * 8),
  elbowR: -0.4 - 0.3 * Math.sin(t * 8 + 2),
  lid: -0.15,
  pupil: 0.5,
  look: [0.15 * noise1(t * 6, 3), 0.1 * noise1(t * 5, 4)],
  browL: 1,
  browR: 1,
  jaw: 0.75 + 0.2 * Math.sin(t * 9),
  body: [0, 0, 0.15 * Math.sin(t * 3)],
});
const reach = (t: number): Pose => ({
  armL: [-1.4, 0, -0.5 + 0.15 * Math.sin(t * 6)],
  armR: [-1.4, 0, 0.5 + 0.15 * Math.sin(t * 6 + 1)],
  elbowL: -0.2,
  elbowR: -0.2,
  lid: -0.15,
  pupil: 0.55,
  browL: 1,
  browR: 1,
  jaw: 0.8,
  look: [0, 0.2],
});
const float = (t: number, k = 0): Pose => ({
  armL: [0.25 * Math.sin(t * 1.6), 0, -0.9 - 0.25 * Math.sin(t * 2)],
  armR: [0.25 * Math.sin(t * 1.6 + 1), 0, 0.9 + 0.25 * Math.sin(t * 2 + 1)],
  elbowL: -0.5,
  elbowR: -0.5,
  lid: 0.05 + blink(t) * 0.9,
  look: [0.3 * Math.sin(t * 0.9), 0.1],
  browL: 0.3 + k * 0.6,
  browR: 0.3 + k * 0.6,
  jaw: 0.1 + k * 0.4,
});
const tint = (c: string, i: number, p: V3 = [1, 1, 3]) => <pointLight position={p} intensity={i} distance={10} color={c} />;

/* ================= SHOTS ================= */

/** 1 · hook: already being dragged towards a colossal black hole */
export const B01: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const k = seg(lt, 0, 1.7, easeIn);
  const bh: V3 = [0, -6, -48];
  const pos = (x: number): V3 => [0.2 * Math.sin(x * 3), lerp(0, -1.3, x), lerp(0.4, -7.5, x)];
  const cam = sh(camLerp({ p: [0.6, 0.8, 4.8], t: [0, -0.6, -8], fov: 56 }, { p: [0.3, 0.4, 3.5], t: [0, -1.4, -12], fov: 60 }, seg(lt, 0, 1.7, easeInOut)), t, 0.06 + hit(lt, 0, 0.35, 0.6), 1);
  return (
    <Space cam={cam} bh={bh} R={10}>
      <BlackHole t={t} cam={cam} position={bh} R={10} tilt={[0.18, 0, 0.1]} bright={1.15} />
      <group rotation={[0, Math.PI / 2, 0]}>
        <Streaks t={t} n={180} box={[60, 14, 14]} center={[0, -1, 0]} speed={45} len={5} color="#ffd8a8" opacity={0.35} />
      </group>
      {[0.24, 0.16, 0.08].map((d, i) => (
        <Hero key={i} p={pos(seg(lt - d, 0, 1.7, easeIn))} rot={[0.6, 0, 0]} s={1 + 0.55 * seg(lt - d, 0, 1.7, easeIn)} pose={{ ...reach(t - d), head: [-0.5, 0, 0] }} ghost={0.85 - i * 0.12} />
      ))}
      <Hero p={pos(k)} rot={[0.6, 0, 0.1 * Math.sin(t * 4)]} s={1 + 0.55 * k} pose={{ ...reach(t), head: [-0.5, 0, 0] }} />
      {tint("#ff8a3a", 4, [0, -2, -3])}
      {tint("#7aa6ff", 2.5, [1.5, 1.5, 3])}
    </Space>
  );
};

/** 2 · wide: a tiny H404 spiralling into the hole */
export const B02: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const a = 1.25 - lt * 0.55, r = 13.5 - lt * 2.5;
  const p: V3 = [Math.cos(a) * r, 2.2 - lt * 0.6, Math.sin(a) * r];
  const cam = sh(camLerp({ p: [-2, 4, 36], t: [0, 0, 0], fov: 42 }, { p: [3, 2.6, 27], t: [1, 0.5, 2], fov: 44 }, seg(lt, 0, 1.2, easeInOut)), t, 0.04, 2);
  return (
    <Space cam={cam}>
      <BlackHole t={t} cam={cam} />
      <Inflow t={t} />
      {[0.9, 0.7, 0.5, 0.3].map((f, i) => (
        <Glow key={i} position={mix3(p, [0, 0, 0], -0.06 * (i + 1))} color="#9fd8ff" size={1.2 * f} opacity={0.35 * f} />
      ))}
      <Hero p={p} rot={aim([-p[0], -p[1], -p[2]])} s={1.4} size={2.2} pose={flail(t)} />
      {tint("#ffb070", 30, add(p, [0, -2, -2]))}
    </Space>
  );
};

/** 3 · stretched into a spaghetti */
export const B03: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const ke = at("espagueti") - from;
  const s = 1.3 + 1.9 * seg(lt, ke - 0.45, ke + 0.35, easeInOut) + 0.4 * seg(lt, ke + 0.35, 1.72);
  const cam = sh({ p: [lerp(2.6, 3.4, lt / 1.7), 0.2, lerp(4.4, 7.4, seg(lt, ke - 0.45, ke + 0.5, easeInOut))], t: [0, 0.1, 0], fov: 52, roll: 0.12 * Math.sin(t * 1.5) }, t, 0.04 + hit(lt, ke, 0.25), 3);
  return (
    <Space cam={cam} bh={[0, -34, -22]} R={11}>
      <BlackHole t={t} cam={cam} position={[0, -34, -22]} R={11} tilt={[0.3, 0, 0]} />
      <group rotation={[0, 0, -Math.PI / 2]}>
        <Streaks t={t} n={140} box={[40, 10, 10]} center={[0, 0, -2]} speed={30} len={4} color="#ffcf9f" opacity={0.3} />
      </group>
      <Hero p={[0, 0, 0]} rot={[0.12, t * 0.8, 0]} s={s} pose={flail(t)} />
      {tint("#ff7a2a", 8, [0, -3, 1])}
      {tint("#ffffff", 9, [2.5, 0.5, 3])}
    </Space>
  );
};

/** 4 · the huge pull-back: seen from far away */
export const B04: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const k = seg(lt, 0, 1.98, easeInOut);
  const cam = camLerp({ p: [2, 1.2, 13], t: [0.5, 0.3, 4], fov: 50 }, { p: [9.5, 3.2, 63], t: [0.5, 0.3, 0], fov: 34 }, k);
  return (
    <Space cam={cam}>
      <BlackHole t={t} cam={cam} />
      <Inflow t={t} />
      <Hero p={[1.6, 1.3, 6.6]} rot={aim([-1.6, -1.3, -6.6])} s={1.6} size={1.4} pose={flail(from + 0.3 * lt)} />
      <Station t={t} position={[6.8, 1.1, 53]} rotation={[0, -0.3, 0]} scale={1.3}>
        <Skeleton position={[0, -0.25, 0]} rotation={[0, Math.PI + 0.15, 0]} scale={0.26} pose={{ irisColor: "#ffb13f", look: [0, 0.1], armL: [0, 0, -0.3], armR: [0, 0, 0.3] }} />
      </Station>
      <pointLight position={[8, 4, 58]} intensity={8} distance={14} color="#bfe2ff" />
    </Space>
  );
};

/** 5 · time freezes for the outside world */
export const B05: React.FC<ShotProps> = ({ from }) => {
  const { lt } = useT(from);
  const F = at("detiene") - from + 0.3;
  const tw = from + slow(lt, F);
  const hp: V3 = [0, 1.6, 7.4];
  const a = lerp(0.55, -0.35, seg(lt, 0, 3.25, easeInOut));
  const cam: Cam = { p: add(hp, [Math.sin(a) * 6, 0.35, Math.cos(a) * 6]), t: add(hp, [0, -0.1, -1]), fov: 48 };
  const red = seg(lt, 0.4, F + 0.4);
  return (
    <Space cam={cam} filter={`saturate(${1 + red * 0.3})`}>
      <BlackHole t={tw} cam={cam} />
      <Inflow t={tw} />
      <Hero p={hp} rot={aim([0, -1, -0.35])} s={1.25} pose={flail(tw)} />
      <Clock hours={2 + slow(lt, F) * 2.5} position={add(hp, [0.95, 0.55, 0.4])} scale={0.32} glow={1.5} />
      {[0, 1, 2].map((i) => (
        <Ring key={i} k={seg(lt, F - 0.6 + i * 0.35, F + 0.6 + i * 0.35)} position={hp} rotation={[0, 0, 0]} r0={0.3} r1={3.2} color="#ffd060" width={0.03} />
      ))}
      {tint("#ff3020", 3 * red, add(hp, [0, -1, 1.5]))}
      {tint("#8fb0ff", 3, add(hp, [1.5, 1.5, 2]))}
    </Space>
  );
};

/** 6 · gravity as a funnel in spacetime */
export const B06: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const r = lerp(13, 8.5, seg(lt, 0, 1.65, easeIn));
  const ang = 1.3 + lt * 0.3;
  const y = (rr: number) => -11 * Math.pow(4.8 / Math.max(rr, 4.8), 1.4);
  const p: V3 = [Math.cos(ang) * r, y(r) + 1.4, Math.sin(ang) * r];
  const cam = sh(camLerp({ p: [2, 17, 29], t: [0, -4, 0], fov: 46 }, { p: [4, 12, 22], t: [2, -4, 3], fov: 46 }, seg(lt, 0, 1.65, easeInOut)), t, 0.03, 6);
  return (
    <Space cam={cam} bh={[0, -11, 0]} R={3} neb={0.6}>
      <Funnel R={4} depth={11} size={42} o={seg(lt, 0, 0.4)} />
      <BlackHole t={t} cam={cam} position={[0, -11, 0]} R={3} bright={0.8} />
      <Hero p={p} rot={aim([-p[0], -6, -p[2]])} s={1.15} size={2.4} pose={flail(t, 0.5)} />
      {tint("#3fe0ff", 30, add(p, [0, 3, 3]))}
    </Space>
  );
};

/* tidal-force arrows (pointing down = towards the hole) */
const TidalArrows: React.FC<{ s: number; feet: number; head: number; up?: number }> = ({ s, feet, head, up = 0 }) => {
  const footY = -CY * s, headY = (5.0 * MS - CY) * s;
  return (
    <>
      <Arrow3D position={[0, footY - 0.12 - 2.4 * feet, 0]} rotation={[0, 0, -Math.PI / 2]} scale={feet} color="#FF3B4E" />
      {up > 0 ? (
        <Arrow3D position={[0, headY + 0.12 + 2.4 * up, 0]} rotation={[0, 0, Math.PI / 2]} scale={up} color="#FFE14D" />
      ) : (
        <Arrow3D position={[0.85, headY - 2.4 * head, 0]} rotation={[0, 0, -Math.PI / 2]} scale={head} color="#FFE14D" />
      )}
    </>
  );
};

/** 7 · it pulls your feet */
export const B07: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const kp = at("pies") - from;
  const feet = 0.22 + 0.26 * seg(lt, kp - 0.25, kp + 0.25, easeOut) + 0.04 * Math.sin(t * 10) * seg(lt, kp, kp + 0.3);
  const cam = sh(camLerp({ p: [3.3, 0.4, 6.2], t: [0, -0.6, 0], fov: 50 }, { p: [2.4, -1.0, 5.0], t: [0, -1.2, 0], fov: 52 }, seg(lt, 0, 1.8, easeInOut)), t, 0.03 + hit(lt, kp, 0.15), 7);
  return (
    <Space cam={cam} bh={[0, -42, -12]} R={12}>
      <BlackHole t={t} cam={cam} position={[0, -42, -12]} R={12} tilt={[0.35, 0, 0]} />
      <Hero p={[0, 0, 0]} rot={[0, 0.35, 0]} s={1.15} pose={{ ...flail(t, 0.5), look: [0, -0.8], head: [0.4, 0, 0] }} />
      <group scale={1}>
        <TidalArrows s={1.15} feet={feet} head={0.16 * seg(lt, 0.2, 0.6)} />
      </group>
      {tint("#ff4a3a", 5, [0, -2.5, 1.5])}
      {tint("#8fb0ff", 3, [2, 2, 3])}
    </Space>
  );
};

/** 8 · much stronger on the feet than on the head */
export const B08: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const kf = at("fuerza") - from, kc = at("cabeza") - from;
  const feet = 0.48 + 0.1 * seg(lt, kf - 0.1, kf + 0.2, easeOut) * (1 + 0.3 * Math.sin(t * 14));
  const head = 0.16 + 0.04 * seg(lt, kc - 0.2, kc + 0.2);
  const cam = camLerp({ p: [4.6, -2.2, 6.2], t: [0, -1.6, 0], fov: 52 }, { p: [3.0, 1.2, 3.8], t: [0, 0.7, 0], fov: 50 }, seg(lt, 0.4, kc + 0.1, easeInOut));
  return (
    <Space cam={cam} bh={[0, -42, -12]} R={12}>
      <BlackHole t={t} cam={cam} position={[0, -42, -12]} R={12} tilt={[0.35, 0, 0]} />
      <group rotation={[0, 0, -Math.PI / 2]}>
        <Streaks t={t} n={90} box={[30, 8, 8]} center={[0, 0, -2]} speed={14} len={2.5} color="#ff9a7a" opacity={0.25} />
      </group>
      <Hero p={[0, 0, 0]} rot={[0, 0.35, 0]} s={1.18} pose={{ ...flail(t, 0.6), look: [0, lt > kc - 0.3 ? 0.5 : -0.8] }} />
      <TidalArrows s={1.18} feet={feet} head={head} />
      {tint("#ff4a3a", 5, [0, -2.5, 1.5])}
      {tint("#8fb0ff", 3, [2, 2, 3])}
    </Space>
  );
};

/** 9 · the body starts to stretch */
export const B09: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const ke = at("estirarse") - from;
  const s = 1.18 + 0.75 * seg(lt, ke - 0.7, ke + 0.25, easeInOut);
  const cam = sh({ p: [0.6, 0.1, lerp(5.4, 7.0, seg(lt, ke - 0.7, 1.7))], t: [0, 0, 0], fov: 50 }, t, 0.03 + 0.02 * seg(lt, ke - 0.5, ke), 9);
  return (
    <Space cam={cam} bh={[0, -42, -14]} R={12}>
      <BlackHole t={t} cam={cam} position={[0, -42, -14]} R={12} tilt={[0.35, 0, 0]} />
      <Hero p={[0, 0, 0]} rot={[0, 0.1, 0]} s={s} pose={flail(t)} />
      <TidalArrows s={s} feet={0.35 + 0.15 * seg(lt, ke - 0.6, ke)} head={0} up={0.3 + 0.15 * seg(lt, ke - 0.6, ke)} />
      {tint("#ff6a3a", 5, [0, -2.5, 1.5])}
      {tint("#8fb0ff", 3, [1, 1.5, 3])}
    </Space>
  );
};

/** 10 · stretched until it tears (non-graphic: dissolves into glowing particles) */
export const B10: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const kd = at("desgarrarse") - from;
  const s = 1.95 + 2.6 * seg(lt, 0, kd + 0.5, easeIn);
  const shed = seg(lt, kd - 0.1, kd + 0.6);
  const cam = sh({ p: [lerp(1.2, 2.6, lt / 1.6), 0, lerp(7, 12, seg(lt, 0, 1.6, easeOut))], t: [0, 0, 0], fov: 52, roll: lerp(0, 0.5, seg(lt, 0, 1.6, easeInOut)) }, t, 0.05 + hit(lt, kd, 0.4), 10);
  return (
    <Space cam={cam} bh={[0, -44, -14]} R={12}>
      <BlackHole t={t} cam={cam} position={[0, -44, -14]} R={12} tilt={[0.35, 0, 0]} />
      <Hero p={[0, 0, 0]} rot={[0, t * 1.2, 0]} s={s} pose={flail(t)} ghost={shed * 0.5} />
      <Dust t={t} n={260} box={[1.2 + shed * 3, 10, 1.2 + shed * 3]} center={[0, -1, 0]} color="#ffd7a8" size={0.06} speed={-0.9} opacity={shed} seed="tear" />
      <Glow position={[0, 0, 0]} color="#ffb070" size={4 + shed * 6} opacity={0.15 + 0.35 * shed} />
      {tint("#ff6a3a", 6, [0, -2.5, 2])}
    </Space>
  );
};

/** 11 · wide: a long glowing noodle winding into the disk */
export const B11: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const a = 0.95 - lt * 0.45, r = 12 - lt * 1.6;
  const p: V3 = [Math.cos(a) * r, 2.2 - lt * 0.3, Math.sin(a) * r];
  const cam = camLerp({ p: [-3, 7, 31], t: [0, 0, 2], fov: 44 }, { p: [3, 4.5, 25], t: [2, 1, 4], fov: 44 }, seg(lt, 0, 1.8, easeInOut));
  return (
    <Space cam={cam}>
      <BlackHole t={t} cam={cam} />
      <Inflow t={t} n={500} />
      <Hero p={p} rot={aim([-p[0], -p[1], -p[2]], t * 2)} s={5} size={1.7} pose={flail(t)} ghost={0.25} />
      <Glow position={p} color="#ffd0a0" size={8} opacity={0.35} />
      {tint("#ffb070", 40, add(p, [0, 2, 3]))}
    </Space>
  );
};

/** 12 · "espaguetificación" — the stretched face up close */
export const B12: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const ks = at("espaguetificación") - from;
  const s = 2.6;
  const hy = (4.45 * MS - CY) * s;
  const cam = sh({ p: [Math.sin(lt * 0.6) * 2.3, hy + 0.15, Math.cos(lt * 0.6) * 2.3 + 0.4], t: [0, hy - 0.5, 0], fov: 55, roll: -0.2 + lt * 0.15 }, t, 0.03 + hit(lt, ks, 0.3), 12);
  return (
    <Space cam={cam} bh={[0, -40, -14]} R={12}>
      <BlackHole t={t} cam={cam} position={[0, -40, -14]} R={12} tilt={[0.35, 0, 0]} />
      <group rotation={[0, 0, -Math.PI / 2]}>
        <Streaks t={t} n={160} box={[30, 8, 8]} center={[0, 0, -1.5]} speed={38} len={5} color="#ffd8a8" opacity={0.35} />
      </group>
      <Hero p={[0, 0, 0]} s={s} pose={{ ...flail(t), head: [0, 0, 0] }} />
      {tint("#ffb040", 5, [0, hy, 2])}
      {tint("#ff4a3a", 5, [0, -2.5, 1.5])}
    </Space>
  );
};

/** 13 · meanwhile, someone watches from far away */
export const B13: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const bh: V3 = [0, 3, -95];
  const cam = camLerp({ p: [5.2, 3.4, 9.5], t: [0, 0.4, -14], fov: 46 }, { p: [3.6, 2.6, 6.8], t: [0, 0.6, -14], fov: 46 }, seg(lt, 0, 2.15, easeInOut));
  return (
    <Space cam={cam} bh={bh} R={10}>
      <BlackHole t={t} cam={cam} position={bh} R={10} tilt={[0.12, 0, 0.1]} />
      <Station t={t} position={[2.8, 0.6, 0]} scale={1.3}>
        <Skeleton position={[0, -0.25, 0]} rotation={[0, Math.PI + 0.25 * Math.sin(t * 0.7), 0]} scale={0.3} pose={{ irisColor: "#ffb13f", look: [0, 0.2], armL: [-1.2, 0, -0.4], armR: [-1.2, 0, 0.4], elbowL: -1.6, elbowR: -1.6, head: [-0.1, 0, 0] }} />
      </Station>
      <pointLight position={[5, 4, 5]} intensity={45} distance={16} color="#cfe6ff" />
      <pointLight position={[2.8, 1.8, -2]} intensity={12} distance={6} color="#ffb070" />
    </Space>
  );
};

/** 14/15 · telescope view: slower and slower, redder, then gone */
const Telescope: React.FC<{ from: number; lt: number; t: number; speed: number; red: number; fade: number; zoom: number }> = ({ from, lt, t, speed, red, fade, zoom }) => {
  const hp: V3 = [1.7, 0.7, 5.2];
  const cam: Cam = { p: [3.4, 1.4, 15], t: [1.4, 0.6, 4.6], fov: lerp(40, 30, zoom) };
  return (
    <Space cam={cam} filter={`sepia(${red * 0.35}) hue-rotate(${-red * 18}deg) saturate(${1 + red * 0.6})`}>
      <BlackHole t={from + lt * 0.3} cam={cam} spin={0.6} />
      {fade < 1 && <Hero p={hp} rot={aim([-1.7, -0.7, -5.2])} s={1.2} size={1.0} pose={{ ...flail(speed), lid: 0 }} ghost={fade} />}
      <Glow position={hp} color="#ff2a10" size={3 + fade * 3} opacity={red * 0.5 * (1 - fade * fade)} />
      {tint("#ff2a10", 2 + red * 8, add(hp, [0.5, 0.5, 2]))}
    </Space>
  );
};
export const B14: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  return <Telescope from={from} lt={lt} t={t} speed={from + slow(lt, 4.2) * 1.0} red={seg(lt, 0, 2.7) * 0.5} fade={0} zoom={seg(lt, 0, 2.7, easeInOut) * 0.4} />;
};
export const B15: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const kd = at("desvaneciera") - from;
  const base = 23.9 + slow(2.7, 4.2);
  return <Telescope from={from} lt={lt} t={t} speed={base + slow(lt, 1.6) * 0.2} red={0.5 + 0.5 * seg(lt, 0, kd)} fade={seg(lt, kd - 0.3, kd + 0.7, easeIn)} zoom={0.4 + 0.6 * seg(lt, 0, 3.1, easeInOut)} />;
};

/** 16 · but for you, time runs normally */
export const B16: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const bh: V3 = [0, -8, -42];
  const cam = camLerp({ p: [2.3, 1.0, 4.4], t: [0.25, 0.35, 0], fov: 48 }, { p: [1.8, 0.9, 3.5], t: [0.35, 0.4, 0], fov: 48 }, seg(lt, 0, 1.75, easeInOut));
  return (
    <Space cam={cam} bh={bh} R={11}>
      <BlackHole t={t} cam={cam} position={bh} R={11} tilt={[0.2, 0, 0.1]} />
      <Hero p={[0, 0, 0]} rot={[0.15, -0.35, 0]} pose={{ ...float(t, 0.5), armR: [-1.1, -0.4, 0.5], elbowR: -1.4, look: [0.6, -0.3], head: [0.2, 0.3, 0] }} />
      <Clock hours={4 + (t - from) * 0.6} position={[0.75, 0.55, 0.5]} scale={0.26} glow={1.6} />
      <Glow position={[0.75, 0.55, 0.5]} color="#fff2c0" size={1.4} opacity={0.4} />
      {tint("#ffb070", 4, [0, -1, -2])}
      {tint("#cfe0ff", 4, [1.5, 1.5, 2.5])}
    </Space>
  );
};

/** 17 · the clock keeps ticking as you fall */
export const B17: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const bh: V3 = [0, -4, -46];
  const z = lerp(0, -10, seg(lt, 0, 1.95, easeIn));
  const hp: V3 = [0, -0.4 * (z / -10), z];
  const cam = sh({ p: add(hp, [2.4, 1.2, lerp(4.2, 3.4, lt / 1.95)]), t: add(hp, [0, -0.2, -3]), fov: 50 }, t, 0.03, 17);
  return (
    <Space cam={cam} bh={bh} R={12}>
      <BlackHole t={t} cam={cam} position={bh} R={12} tilt={[0.2, 0, 0.1]} />
      <group rotation={[0, Math.PI / 2, 0]}>
        <Streaks t={t} n={150} box={[50, 12, 12]} center={[0, 0, 0]} speed={25} len={4} color="#ffd8a8" opacity={0.3} />
      </group>
      <Hero p={hp} rot={[0.9, 0, 0]} s={1.1} pose={{ ...float(t, 0.7), head: [-0.6, 0, 0], look: [0.4, 0.2] }} />
      <Clock hours={5 + (t - from) * 0.6} position={add(hp, [0.85, 0.5, 0.3])} scale={0.28} glow={1.6} />
      {tint("#ffb070", 5, add(hp, [0, -1, -2]))}
      {tint("#cfe0ff", 3, add(hp, [1.5, 1.5, 2.5]))}
    </Space>
  );
};

/** 18 · crossing the event horizon */
export const B18: React.FC<ShotProps> = ({ from, dur }) => {
  const { lt, t } = useT(from);
  const R = 6;
  const k = seg(lt, 0, dur, easeIn);
  const hp: V3 = [0.4, 0.5, lerp(24, R + 0.6, k)];
  const cam = sh({ p: add(hp, [1.6, 0.8, 3.4]), t: mix3(hp, [0, 0, 0], 0.1), fov: 52 }, t, 0.03 + 0.06 * k, 18);
  return (
    <Space cam={cam} R={R}>
      <BlackHole t={t} cam={cam} R={R} tilt={[0.1, 0, 0.14]} bright={1.1} />
      <Inflow t={t} R={R} />
      <Hero p={hp} rot={[Math.PI / 2 - 0.3, 0.3, 0]} s={1 + 0.4 * k} pose={{ ...flail(t), head: [-0.8, 0.5, 0], look: [0.6, 0.4] }} />
      {tint("#ffb070", 6, add(hp, [0, 1, -2]))}
      {tint("#cfe0ff", 3, add(hp, [2, 2, 3]))}
    </Space>
  );
};

/** 19 · no way back: the outside universe shrinks into a circle above you */
export const B19: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const r = lerp(5.5, 2.2, seg(lt, 0, 1.3, easeOut));
  const cam = sh({ p: [2.4, -3.2, 4.2], t: [0, 1.6, 0], fov: 56 }, t, 0.03, 19);
  return (
    <Stage cam={cam} bg="#000000">
      <group position={[0, 11, -2]} rotation={[Math.PI / 2, 0, 0]}>
        <mesh>
          <circleGeometry args={[r, 96]} />
          <meshBasicMaterial color="#ffcf8a" toneMapped={false} />
        </mesh>
        <mesh position={[0, 0, 0.01]}>
          <ringGeometry args={[r, r * 1.08, 96]} />
          <meshBasicMaterial color="#ff7a2a" toneMapped={false} />
        </mesh>
      </group>
      <Glow position={[0, 11, -2]} color="#ffa050" size={r * 5} opacity={0.6} />
      <Hero p={[0, 0, 0]} rot={[0.15, 0.4, 0]} pose={{ ...reach(t), armL: [-2.6, 0, -0.3 + 0.2 * Math.sin(t * 5)], armR: [-2.6, 0, 0.3 + 0.2 * Math.sin(t * 5 + 1)], head: [-0.5, 0, 0], look: [0, 0.8] }} />
      <pointLight position={[0, 6, 0]} intensity={14} distance={14} color="#ffb070" />
      <ambientLight intensity={0.08} />
      <Dust t={t} n={120} box={[10, 12, 10]} center={[0, 2, 0]} color="#ffc890" size={0.04} speed={-0.4} opacity={0.5} seed="in19" />
    </Stage>
  );
};

/** 20 · not even light can escape */
const RAYS: { from: V3; dir: V3; color?: string }[] = [-10.5, -8, -6.4, -5.2, -3.6, -1.8, 1.8, 3.6, 5.2, 6.4, 8, 10.5].map((b) => ({
  from: [-34, b, 0],
  dir: [1, 0, 0],
  color: Math.abs(b) < 6 ? "#ffcf6a" : "#fff3c0",
}));
export const B20: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const kl = at("luz") - from;
  const k = seg(lt, kl - 0.5, kl + 1.4, (x) => x);
  const cam = camLerp({ p: [0, 2, 40], t: [0, 0, 0], fov: 42 }, { p: [3, 2.5, 34], t: [0, 0, 0], fov: 42 }, seg(lt, 0, 2.45, easeInOut));
  return (
    <Space cam={cam} stars={0.7}>
      <BlackHole t={t} cam={cam} disk={0.55} />
      <LightRays k={k} rays={RAYS} />
      {tint("#ffcf6a", 4, [0, 0, 8])}
    </Space>
  );
};

/** 21 · what's in the centre? falling into darkness */
export const B21: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const cam = camLerp({ p: [0.5, 9, 7], t: [0, 0, 0], fov: 50, roll: 0 }, { p: [0.2, 3.5, 2.2], t: [0, 0, 0], fov: 54, roll: 0.6 }, seg(lt, 0, 1.85, easeIn));
  return (
    <Stage cam={cam} bg="#000000">
      <Inflow t={t} R={1.2} n={700} color="#8a6bff" />
      <Inflow t={t + 3} R={1.2} n={300} color="#3fe0ff" seed="in2" o={0.6} />
      <Glow position={[0, 0, 0]} color="#b98cff" size={2.4 + Math.sin(t * 7) * 0.3} opacity={0.6} />
      <Hero p={[0, lerp(4.2, 1.6, seg(lt, 0, 1.85, easeIn)), 0.5]} rot={[Math.PI - 0.6, 0, 0]} size={0.5} pose={float(t, 1)} />
      <pointLight position={[0, 0.5, 0]} intensity={4} distance={8} color="#b98cff" />
      <pointLight position={[1, 5, 3]} intensity={5} distance={9} color="#cfd8ff" />
      <ambientLight intensity={0.15} color="#6a5aff" />
    </Stage>
  );
};

/** 22 · not even science has a definitive answer */
export const B22: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const a = lt * 0.35;
  const cam: Cam = { p: [Math.sin(a + 0.4) * 3.4, 0.9, Math.cos(a + 0.4) * 3.4], t: [0, 0.3, 0], fov: 48 };
  const flick = 0.5 + 0.5 * Math.abs(noise1(t * 4, 7));
  return (
    <Stage cam={cam} bg="#020008">
      <Dust t={t} n={260} box={[12, 8, 12]} center={[0, 0.5, 0]} color="#b98cff" size={0.035} speed={0.08} opacity={0.7} seed="q22" />
      <Glow position={[0, 2.2, -3]} color="#b98cff" size={2.2 * flick} opacity={0.8} />
      <Glow position={[0, 2.2, -3]} color="#ffffff" size={0.5} opacity={flick} />
      <Hero p={[0, 0.1, 0]} rot={[0, -0.3 + 0.2 * Math.sin(t * 0.5), 0.05 * Math.sin(t)]} pose={{ ...float(t, 0.8), look: [0.3 * Math.sin(t * 0.8), 0.6], head: [-0.25, 0, 0.1 * Math.sin(t * 0.7)] }} />
      <pointLight position={[0, 2.2, -2.5]} intensity={6} distance={8} color="#b98cff" />
      <pointLight position={[2, 1, 3]} intensity={3} distance={8} color="#3fe0ff" />
      <ambientLight intensity={0.1} />
    </Stage>
  );
};

/** 23 · share it with whoever would dare to come with you */
export const B23: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const kc = at("comparte") - from;
  const hp: V3 = [0, 1.6, 16];
  const fly = seg(lt, kc + 0.25, kc + 1.3, easeIn);
  const wave = Math.sin(t * 9) * 0.35;
  const cam = camLerp({ p: [0.9, 2.3, 20.2], t: [0, 1.7, 16], fov: 46 }, { p: [0.5, 2.0, 19.0], t: [0, 1.8, 16], fov: 46 }, seg(lt, 0, 3.15, easeInOut));
  const beckon = lt > kc + 1.6;
  return (
    <Space cam={cam}>
      <BlackHole t={t} cam={cam} />
      <Inflow t={t} />
      <Hero
        p={add(hp, [0, 0.05 * Math.sin(t * 1.6), 0])}
        rot={[0, 0.15, 0]}
        pose={{
          ...float(t, 0.2),
          armR: beckon ? [-1.3, 0, 0.3] : [0, 0, 2.6 + wave],
          elbowR: beckon ? -1.2 - 0.6 * Math.abs(Math.sin(t * 6)) : -0.4,
          jaw: 0.35,
          browL: 0.6,
          browR: 0.6,
          look: [0, 0.05],
        }}
      />
      {lt > kc - 0.1 && (
        <ShareIcon
          position={mix3(add(hp, [0.75, 0.9, 0.3]), [1.6, 2.5, 19.5], fly)}
          rotation={[0, t * 3, 0]}
          scale={lerp(0.25, 0.7, seg(lt, kc - 0.1, kc + 0.3, easeOut))}
        />
      )}
      {tint("#ffb070", 5, add(hp, [0, -1, -3]))}
      {tint("#cfe0ff", 5, add(hp, [1.5, 1.5, 3]))}
    </Space>
  );
};

/** 24 · subscribe — then the hole flares and drags you back in (loops to the hook) */
export const B24: React.FC<ShotProps> = ({ from, dur }) => {
  const { lt, t } = useT(from);
  const ks = SUB - from, ka = at("aterradora") - from;
  const press = seg(lt, ks + 0.05, ks + 0.45);
  const yank = seg(lt, ka - 0.1, dur - 0.1, easeIn);
  const hp: V3 = add([0, 1.6, 16], [0, -yank * 3.5, -yank * 15]);
  const cam = sh(
    camLerp({ p: [0.6, 2.1, 19.4], t: [0, 1.4, 16], fov: 46 }, { p: [2.5, 4.5, 31], t: [0, 0.5, 6], fov: 46 }, seg(lt, ka - 0.4, dur, easeInOut)),
    t,
    0.02 + hit(lt, ks + 0.3, 0.12) + 0.12 * yank,
    24,
  );
  const hot = seg(lt, ka - 0.15, ka + 0.3);
  return (
    <Space cam={cam}>
      <BlackHole t={t} cam={cam} hot={hot} bright={1 + hot * 0.6} spin={1 + hot * 2} />
      <Inflow t={t} color={hot > 0.5 ? "#ff5a3a" : "#ffb070"} />
      <SubButton position={add([0.15, 0.9, 16.6], [0, -yank * 4, -yank * 6])} rotation={[0, 0, 0.04 * Math.sin(t * 2)]} scale={0.2} pressed={press} t={t} />
      {press > 0 && press < 1 && <Ring k={press} position={[0.55, 0.9, 16.65]} rotation={[0, 0, 0]} r0={0.1} r1={1.6} color="#FFE14D" width={0.08} />}
      <Hero
        p={hp}
        rot={[yank * 0.8, 0.1, 0]}
        s={1 + yank * 1.2}
        pose={
          yank > 0.05
            ? { ...reach(t), head: [-0.4, 0, 0] }
            : { ...float(t, 0.4), armR: [-1.0 + 0.5 * press, 0, 0.35], elbowR: -0.6 + 0.4 * Math.sin(clamp01(press) * Math.PI), look: [0.2, -0.5 + press * 0.5], jaw: 0.2 + press * 0.3 }
        }
      />
      {tint(hot > 0.5 ? "#ff3a2a" : "#ffb070", 5 + hot * 10, add(hp, [0, -1, -3]))}
      {tint("#cfe0ff", 5, [1.5, 3, 19])}
    </Space>
  );
};

export const SHOT_COMPONENTS: React.FC<ShotProps>[] = [B01, B02, B03, B04, B05, B06, B07, B08, B09, B10, B11, B12, B13, B14, B15, B16, B17, B18, B19, B20, B21, B22, B23, B24];

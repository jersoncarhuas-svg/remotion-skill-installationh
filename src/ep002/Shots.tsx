import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { Cam, V3, camLerp, clamp01, easeIn, easeInOut, easeOut, lerp, noise1, seg, shake } from "../lib/util";
import { Stage } from "../three/Stage";
import { Pose, Skeleton } from "../three/Skeleton";
import { Clock, Dust, Glow } from "../three/Props";
import { Stars } from "../three/Organs";
import { Earth, Moon, Starfield, faceLon } from "./world/Earth";
import { Building, DebrisField, Lamp, SkyDome, Street, makeBuildings, makeDebris } from "./world/City";
import { Ocean, Spray } from "./world/Ocean";
import { Arrow3D, Flag, IceField, MachCone, Pillar, Ring, Streaks } from "./world/Fx";
import { HIT2, RESTART, STOP, at } from "./time";

export type ShotProps = { from: number; dur: number };

/** absolute + local time inside a shot */
const useT = (from: number) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const lt = frame / fps;
  return { lt, t: from + lt };
};
const addShake = (c: Cam, t: number, amp: number, seed = 1): Cam => {
  const s = shake(t, amp, seed);
  return { ...c, p: [c.p[0] + s[0], c.p[1] + s[1], c.p[2] + s[2]] };
};
/** decaying impact shake */
const hit = (t: number, at0: number, amp: number, len = 0.8) => (t < at0 ? 0 : amp * Math.max(0, 1 - (t - at0) / len) ** 2);

/* ---------- the mascot at city scale (≈1.85 m) ---------- */
const MS = 0.34;
const Bones: React.FC<{ pose: Pose; position: V3; rotation?: V3; scale?: number }> = ({ pose, position, rotation, scale = MS }) => (
  <Skeleton pose={pose} position={position} rotation={rotation} scale={scale} />
);
const blink = (t: number, seed = 0) => {
  const ph = (t + seed) % 2.7;
  return ph < 0.12 ? Math.sin((ph / 0.12) * Math.PI) : 0;
};
const relaxed = (t: number): Pose => ({
  lid: 0.08 + blink(t) * 0.9,
  look: [0.2 * Math.sin(t * 0.9), 0.05],
  browL: 0.15,
  browR: 0.15,
  jaw: 0.08,
  head: [0.02, 0.18 * Math.sin(t * 0.8), 0.04 * Math.sin(t * 1.1)],
  armL: [0, 0, -0.16],
  armR: [0, 0, 0.16],
});
const scared = (t: number, k = 1): Pose => ({
  lid: -0.15 * k,
  pupil: 1 - 0.45 * k,
  look: [0.15 * noise1(t * 6, 3), 0.1 * noise1(t * 5, 4)],
  browL: 1,
  browR: 1,
  jaw: 0.25 + 0.35 * k,
  head: [0, 0, 0],
});

/* ---------- shared city ---------- */
const NORTH = makeBuildings("n", -260, 260, -14, -40, 14, 70);
const SOUTH = makeBuildings("s", -260, 260, 14, 40, 10, 45);
const DEB = makeDebris("a", -50, 30);
const DEB2 = makeDebris("b", -80, 60);

const SKY = {
  calm: { top: "#2a64c9", mid: "#a8d4f7", bot: "#b9dcf5", fog: "#b8d8f2", sun: [0.5, 0.32, -1] as V3, sunK: 1, hemi: 1.1, sunI: 2.6 },
  storm: { top: "#262a36", mid: "#a08c74", bot: "#8b7a66", fog: "#8e7d6a", sun: [0.6, 0.15, -1] as V3, sunK: 0.35, hemi: 0.75, sunI: 1.5 },
  restart: { top: "#2b1830", mid: "#c0714f", bot: "#7d5345", fog: "#8a5a4a", sun: [-0.6, 0.12, -1] as V3, sunK: 0.6, hemi: 0.7, sunI: 1.6 },
};
type SkyK = keyof typeof SKY;

const CityWorld: React.FC<{
  t: number;
  sky: SkyK;
  fog?: [number, number];
  push?: number;
  debris?: typeof DEB;
  brkN?: (i: number) => number;
  sway?: number;
  south?: boolean;
  wind?: number; // streak intensity, sign = direction
  lamps?: boolean;
  dustO?: number;
  children?: React.ReactNode;
  cam: Cam;
}> = ({ t, sky, fog = [70, 420], push = 0, debris = DEB, brkN, sway = 0, south = true, wind = 0, dustO = 0, children, cam, lamps = true }) => {
  const S = SKY[sky];
  return (
    <Stage cam={cam} bg={S.fog} fog={fog} fogColor={S.fog}>
      <SkyDome top={S.top} mid={S.mid} bot={S.bot} sun={S.sun} sunK={S.sunK} />
      <hemisphereLight args={[S.mid, "#5d5447", S.hemi]} />
      <directionalLight position={[S.sun[0] * 100, S.sun[1] * 100 + 40, S.sun[2] * 100]} intensity={S.sunI} color="#fff1d6" />
      <directionalLight position={[-40, 30, 60]} intensity={0.6} color="#9fc2ff" />
      <Street />
      {NORTH.map((b, i) => (
        <Building key={`n${i}`} b={b} brk={brkN ? brkN(i) : 0} sway={sway * Math.sin(t * 7 + i)} night={sky === "calm" ? 0 : 0.3} />
      ))}
      {south && SOUTH.map((b, i) => <Building key={`s${i}`} b={b} sway={sway * Math.sin(t * 6 + i * 2)} night={sky === "calm" ? 0 : 0.3} />)}
      {lamps && [-40, -10, 20, 50].map((x) => (
        <Lamp key={x} position={[x, 0.2, 5.6]} on={sky === "calm" ? 0 : 1} bend={Math.min(0.5, Math.abs(wind) * 0.004) * Math.sign(wind)} />
      ))}
      <DebrisField items={debris} push={push} t={t} />
      {wind !== 0 && <Streaks t={t} speed={wind} n={Math.min(320, 60 + Math.abs(wind) * 2)} box={[120, 26, 40]} center={[cam.t[0], 9, 0]} len={4 + Math.abs(wind) * 0.06} opacity={Math.min(0.75, 0.25 + Math.abs(wind) * 0.004)} color={sky === "calm" ? "#ffffff" : "#ffe7c9"} />}
      {dustO > 0 && <Dust t={t} n={260} box={[90, 30, 50]} center={[cam.t[0], 12, 0]} color="#d9c2a2" size={0.35} speed={0.25} opacity={dustO} seed="dst" />}
      {children}
    </Stage>
  );
};

/* ================= SHOTS ================= */

/** 1 · Earth spinning in space, fast push-in */
export const S01: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const k = seg(lt, 0, 2.1, easeOut);
  const cam = camLerp({ p: [-6, 7, 64], t: [0, 0, 0], fov: 34, roll: 0.05 }, { p: [3, 2.5, 29], t: [0, 1, 0], fov: 36, roll: -0.04 }, k);
  return (
    <Stage cam={cam} bg="#02030a">
      <Starfield />
      <ambientLight intensity={0.08} />
      <directionalLight position={[-40, 12, 25]} intensity={3.2} color="#fff4e0" />
      <Glow position={[-120, 40, -150]} color="#fff2cc" size={60} opacity={0.9} />
      <Earth radius={10} spin={faceLon(-75) + (t - 1.2) * 1.1} cloudSpin={faceLon(-75) + (t - 1.2) * 1.15} tilt={0.35} lights={0.5} />
    </Stage>
  );
};

/** 2 · The mascot rides on top of the planet; the planet stops, he does not */
export const S02: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const ts = at("cinco", 0) - from; // stop moment
  const w = 1.25;
  const spin = lt < ts ? lt * w : ts * w + (w * 0.12) * (1 - Math.exp(-(lt - ts) / 0.08));
  const fly = Math.max(0, lt - ts);
  const pos: V3 = [-fly * 7.5, 6 + fly * 3.2 - fly * fly * 1.2, 0.3 + fly * 1.5];
  const rot: V3 = [0, 0.3 * fly, fly * 2.8];
  const cam0: Cam = { p: [0.5, 6.2, 19], t: [0, 5.2, 0], fov: 38 };
  const cam1: Cam = { p: [-3, 6.8, 21], t: [-3, 6, 0], fov: 40 };
  let cam = camLerp(cam0, cam1, seg(lt, ts, ts + 1.1, easeOut));
  cam = addShake(cam, t, 0.03 + hit(lt, ts, 0.6), 2);
  const k = fly > 0 ? 1 : 0;
  return (
    <Stage cam={cam} bg="#02030a">
      <Starfield seed="s2" />
      <ambientLight intensity={0.22} />
      <directionalLight position={[-20, 25, 25]} intensity={3} color="#fff4e0" />
      <pointLight position={[0, 9, 6]} intensity={30} distance={20} color="#9fd0ff" />
      <group rotation={[Math.PI / 2 - 0.25, 0, 0]}>
        <Earth radius={6} spin={spin} cloudSpin={lt * w * 1.05} tilt={0} lights={0.4} />
      </group>
      <Ring k={seg(lt, ts, ts + 0.9)} position={[0, 0, 0]} rotation={[0, 0, 0]} r0={6.2} r1={16} color="#9fe3ff" width={0.05} />
      <Skeleton
        position={pos}
        rotation={rot}
        scale={0.62}
        pose={
          k
            ? { ...scared(t), armL: [-2.6, 0, -0.6], armR: [-2.6, 0, 0.6], elbowL: -0.3, elbowR: -0.3 }
            : { ...relaxed(t), armL: [0, 0, -0.5], armR: [0, 0, 0.5], head: [0, 0.3 * Math.sin(t * 2), 0] }
        }
      />
    </Stage>
  );
};

/** 3 · Equator glows; a pin on Ecuador shows the speed */
export const S03: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const k = seg(lt, 0, 2.86, easeInOut);
  const cam = camLerp({ p: [-16, 9, 22], t: [0, 0, 0], fov: 40 }, { p: [6, 1.5, 21], t: [0, 0.5, 0], fov: 36 }, k);
  const spin = faceLon(-78) + 0.55 + lt * 0.12 - 0.6 * k * 0;
  const eq = seg(lt, 0.2, 0.9);
  const trail = seg(lt, 0.8, 2.6, easeOut);
  return (
    <Stage cam={cam} bg="#02030a">
      <Starfield seed="s3" />
      <ambientLight intensity={0.1} />
      <directionalLight position={[-30, 15, 30]} intensity={3} color="#fff4e0" />
      <Earth radius={10} spin={spin} tilt={0.18} equator={eq} lights={0.5}>
        {/* pin on Ecuador (lon -78, lat 0) */}
        <group position={[Math.cos((-78 * Math.PI) / 180) * 1.0, 0, -Math.sin((-78 * Math.PI) / 180) * 1.0]}>
          <mesh>
            <sphereGeometry args={[0.022, 16, 12]} />
            <meshBasicMaterial color="#FFE14D" toneMapped={false} />
          </mesh>
          <Glow color="#FFE14D" size={0.22 + 0.05 * Math.sin(t * 8)} opacity={0.9} />
        </group>
        {/* light trail along the equator behind the pin (westwards) */}
        <mesh rotation={[Math.PI / 2, 0, (-78 * Math.PI) / 180]}>
          <torusGeometry args={[1.02, 0.008, 8, 120, Math.max(0.001, trail * 1.6)]} />
          <meshBasicMaterial color="#FFB43D" transparent opacity={0.95} toneMapped={false} />
        </mesh>
      </Earth>
    </Stage>
  );
};

/** 4 · Calm city at the equator: everything moves with you */
export const S04: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const k = seg(lt, 0, 2.6, easeInOut);
  const cam = camLerp({ p: [-7, 1.6, 14], t: [1, 2.4, 2], fov: 42 }, { p: [5, 2.4, 13], t: [-1, 2.6, 3], fov: 38 }, k);
  return (
    <CityWorld t={t} sky="calm" cam={cam}>
      <Bones position={[0, 0.2, 6.2]} rotation={[0, 0.25 - k * 0.4, 0]} pose={{ ...relaxed(t), armL: [0, 0, -0.2], armR: [-0.4 + 0.2 * Math.sin(t * 2), 0, 0.5], elbowR: -1.2 }} />
    </CityWorld>
  );
};

/** 5 · Close-up: you don't feel it (constant speed) */
export const S05: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const cam = camLerp({ p: [0.6, 1.62, 9.6], t: [0, 1.45, 6.2], fov: 30 }, { p: [0.25, 1.6, 8.7], t: [0, 1.5, 6.2], fov: 30 }, seg(lt, 0, 1.25, easeOut));
  const shrug = seg(lt, 0.25, 0.6, easeOut);
  return (
    <CityWorld t={t} sky="calm" cam={cam} fog={[40, 300]}>
      <Bones
        position={[0, 0.2, 6.2]}
        pose={{
          ...relaxed(t),
          lid: 0.25 + blink(t, 1) * 0.7,
          browL: 0.6 * shrug,
          browR: 0.6 * shrug,
          head: [0.05, 0.1, 0.12 * shrug],
          armL: [0, 0, -0.2 - 0.9 * shrug],
          armR: [0, 0, 0.2 + 0.9 * shrug],
          elbowL: -1.3 * shrug,
          elbowR: -1.3 * shrug,
          jaw: 0.12,
        }}
      />
    </CityWorld>
  );
};

/** 6 · The planet slams to a stop. The ground stops; you don't. */
export const S06: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const d = Math.max(0, t - STOP);
  const push = 9 * d ** 1.5;
  const lean = clamp01(d / 1.4);
  const slide = d > 0.6 ? 2.2 * (d - 0.6) ** 2 : 0;
  let cam = camLerp({ p: [-1.5, 2.6, 15], t: [0, 2.2, 6.2], fov: 46 }, { p: [-0.8, 2.0, 12], t: [0, 1.5, 6.2], fov: 42 }, seg(lt, 0, 1.6, easeOut));
  cam = camLerp(cam, { p: [2.5 + slide, 1.4, 10.5], t: [0.6 + slide, 1.2, 6.2], fov: 40, roll: -0.08 }, seg(t, STOP + 0.3, STOP + 1.6, easeOut));
  cam = addShake(cam, t, 0.02 + hit(t, STOP, 0.55, 1.2), 4);
  const fear = seg(t, STOP, STOP + 0.25, easeOut);
  return (
    <CityWorld t={t} sky={d > 0.2 ? "storm" : "calm"} cam={cam} push={push} wind={d > 0 ? 40 + d * 40 : 0} dustO={clamp01(d * 0.6)}>
      <Bones
        position={[slide, 0.2, 6.2]}
        rotation={[0, 0, -1.1 * lean ** 1.3]}
        pose={{
          ...(fear > 0 ? scared(t, fear) : relaxed(t)),
          armL: [-1.8 * fear, 0, -0.5 * fear - 0.16],
          armR: [-1.8 * fear, 0, 0.5 * fear + 0.16],
          elbowL: -0.4 * fear,
          elbowR: -0.4 * fear,
        }}
      />
    </CityWorld>
  );
};

/** 7 · Shot sideways to the east, the city rushing past */
export const S07: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const x = 34 * lt;
  const y = 3.2 + 0.4 * Math.sin(lt * 3);
  let cam: Cam = { p: [x - 5 + lt * 1.5, 3.6, 10.5 - lt * 1.2], t: [x + 1.5, 3, 4], fov: 44, roll: -0.06 };
  cam = addShake(cam, t, 0.06, 7);
  return (
    <CityWorld t={t} sky="storm" cam={cam} push={60 + 34 * lt} debris={DEB2} wind={-160} dustO={0.5}>
      <Bones
        position={[x, y, 5]}
        rotation={[0.2 * Math.sin(t * 5), 0, -1.35 + 0.1 * Math.sin(t * 4)]}
        pose={{ ...scared(t), jaw: 0.75, armL: [-2.9 + 0.3 * Math.sin(t * 11), 0, -0.4], armR: [-2.9 + 0.3 * Math.sin(t * 13), 0, 0.4], elbowL: -0.2, elbowR: -0.2 }}
      />
    </CityWorld>
  );
};

/** 8 · Faster than sound: mach cone + sonic boom */
export const S08: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const boom = at("sonido") - from;
  const x = 40 * lt;
  let cam: Cam = camLerp({ p: [x + 6, 3.4, 7.5], t: [x, 3.1, 5], fov: 42 }, { p: [x + 4.5, 2.6, 9], t: [x - 0.5, 3.1, 5], fov: 48 }, seg(lt, 0, 1.86, easeOut));
  cam = addShake(cam, t, 0.05 + hit(lt, boom, 0.4), 9);
  return (
    <CityWorld t={t} sky="storm" cam={cam} push={80 + 40 * lt} debris={DEB2} wind={-200} dustO={0.4}>
      <group position={[x, 3.1, 5]}>
        <MachCone k={1} t={t} position={[0.65, 0, 0]} len={5} />
        <Ring k={seg(lt, boom, boom + 0.7)} rotation={[0, Math.PI / 2, 0]} r0={0.6} r1={9} color="#ffffff" width={0.12} />
        <Ring k={seg(lt, boom + 0.1, boom + 0.9)} rotation={[0, Math.PI / 2, 0]} r0={0.4} r1={6} color="#9fe3ff" width={0.1} />
      </group>
      <Bones
        position={[x, 3.1, 5]}
        rotation={[0.1 * Math.sin(t * 6), 0, -1.45]}
        pose={{ ...scared(t), jaw: 0.6 + 0.2 * Math.sin(t * 20), armL: [-3.0, 0, -0.25], armR: [-3.0, 0, 0.25] }}
      />
    </CityWorld>
  );
};

/** 9 · Street level: people, cars and trees dragged east */
export const S09: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const cam = addShake(camLerp({ p: [-34, 1.4, 13], t: [0, 2.5, 0], fov: 40 }, { p: [-26, 2.4, 16], t: [8, 2.5, 0], fov: 44 }, seg(lt, 0, 2.5, easeOut)), t, 0.06, 11);
  return <CityWorld t={t} sky="storm" cam={cam} push={-12 + 16 * lt} wind={120} dustO={0.6} />;
};

/** 10 · Aerial: the whole street flows east */
export const S10: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const whip = at("arrastrado") - from;
  let cam = camLerp({ p: [-70, 48, 70], t: [0, 0, 0], fov: 38 }, { p: [-30, 30, 55], t: [20, 2, 0], fov: 40 }, seg(lt, 0, whip, easeInOut));
  cam = camLerp(cam, { p: [20, 18, 45], t: [70, 4, 0], fov: 50, roll: -0.15 }, seg(lt, whip - 0.05, whip + 0.4, easeIn));
  cam = addShake(cam, t, 0.12, 12);
  return (
    <CityWorld t={t} sky="storm" cam={cam} fog={[50, 330]} south={false} debris={DEB2} push={-30 + 22 * lt + Math.max(0, lt - whip) * 40} wind={160} dustO={0.8}>
      <DebrisField items={DEB} push={-20 + 25 * lt} t={t} />
    </CityWorld>
  );
};

/** 11 · From space: the ground stopped, the atmosphere did not */
export const S11: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const cam = camLerp({ p: [-4, 13.5, 14], t: [2, 7, 0], fov: 45, roll: 0.2 }, { p: [3, 12.5, 13], t: [4, 7.5, 0], fov: 42, roll: 0.12 }, seg(lt, 0, 2.2, easeInOut));
  return (
    <Stage cam={addShake(cam, t, 0.03, 13)} bg="#02030a">
      <Starfield seed="s11" />
      <ambientLight intensity={0.12} />
      <directionalLight position={[-30, 30, 20]} intensity={3} color="#fff4e0" />
      <Earth radius={10} spin={faceLon(-70)} cloudSpin={faceLon(-70) + 0.2 + lt * 0.55} tilt={0.1} atmo="#ffb36b" atmoK={1.4} lights={0.3} />
      <group rotation={[0, 0, 0.1]}>
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const a = ((lt * 0.9 + i / 6) % 1) * Math.PI * 1.2 - 0.5;
          return <Arrow3D key={i} position={[Math.sin(a) * 10.9, 6.2 + i * 0.3, Math.cos(a) * 10.9]} rotation={[0, a + Math.PI / 2 - Math.PI, 0]} scale={0.32} color="#FFE14D" o={0.8} />;
        })}
      </group>
    </Stage>
  );
};

/** 12 · Street: the mascot clings to a lamp post in a supersonic wind */
export const S12: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const cam = addShake(camLerp({ p: [-1.5, 2.6, 12.5], t: [1, 4.0, 5], fov: 52 }, { p: [2.5, 3.6, 10.5], t: [1.2, 4.3, 5], fov: 48 }, seg(lt, 0, 2.5, easeOut)), t, 0.07, 14);
  const flap = Math.sin(t * 22) * 0.1;
  return (
    <CityWorld t={t} sky="storm" cam={cam} push={70} wind={260} dustO={0.9} lamps={false}>
      <Lamp position={[0, 0.2, 5]} bend={0.06} on={1} />
      <Bones
        position={[2.05, 4.5 + flap * 0.5, 5]}
        rotation={[flap, 0, Math.PI / 2 + 0.06 + flap * 0.6]}
        pose={{ ...scared(t), lid: 0.3, browL: -0.6, browR: -0.6, jaw: 0.5 + 0.2 * Math.sin(t * 15), armL: [-3.1, 0, -0.12], armR: [-3.1, 0, 0.12], elbowL: -0.1, elbowR: -0.1, head: [0, 0, 0.2 * Math.sin(t * 18)] }}
      />
    </CityWorld>
  );
};

/** 13 · Record gust (408 km/h) vs 1.670 km/h */
export const S13: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const H = 17;
  const a = seg(lt, 0.1, 0.6, easeOut) * (H * 408) / 1670;
  const b = seg(t, at("peor") - 0.1, at("peor") + 0.9, easeOut) * H;
  const cam = camLerp({ p: [0, 11, 50], t: [0, 10, 0], fov: 38 }, { p: [3, 13, 44], t: [0, 11, 0], fov: 38 }, seg(lt, 0, 2, easeInOut));
  return (
    <Stage cam={cam} bg="#07091a" fog={[60, 140]}>
      <ambientLight intensity={0.5} />
      <directionalLight position={[10, 30, 20]} intensity={2} />
      <gridHelper args={[200, 80, "#1f3b7a", "#13244d"]} />
      <Pillar x={-6.5} h={a} color="#3FE0FF" w={5} />
      <Pillar x={6.5} h={b} color="#FF3B4E" w={5} />
      <Glow position={[6.5, b, 2]} color="#FF3B4E" size={12} opacity={0.5 * clamp01(b / H)} />
      <Streaks t={t} speed={90} n={120} box={[80, 30, 30]} center={[0, 12, -10]} opacity={0.35} />
      <Bones position={[0, 0, 4]} scale={0.7} rotation={[0, 0.5, 0]} pose={{ ...scared(t, 0.6), look: [0.6, 0.8], head: [-0.4, 0.4, 0] }} />
    </Stage>
  );
};

/** 14 · Skyscrapers are anchored: they shake */
export const S14: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const cam = addShake(camLerp({ p: [-8, 1.6, 12], t: [0, 30, -30], fov: 55, roll: 0.06 }, { p: [4, 2, 10], t: [6, 36, -30], fov: 52, roll: -0.04 }, seg(lt, 0, 1.8, easeInOut)), t, 0.08, 15);
  return <CityWorld t={t} sky="storm" cam={cam} sway={1 + lt} wind={220} dustO={0.7} push={300} />;
};

/** 15 · ...and they snap */
export const S15: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const snap = at("partirían");
  let cam = camLerp({ p: [-6, 6, 40], t: [4, 30, -28], fov: 52 }, { p: [-3, 4, 36], t: [8, 26, -28], fov: 54 }, seg(lt, 0, 1.5, easeOut));
  cam = addShake(cam, t, 0.06 + hit(t, snap, 0.7, 1.0), 16);
  const brk = (i: number) => seg(t, snap - 0.35 + (i % 5) * 0.08, snap + 0.75 + (i % 3) * 0.15) * (NORTH[i].h > 24 ? 1 : 0);
  return <CityWorld t={t} sky="storm" cam={cam} brkN={brk} sway={2} wind={220} dustO={0.8} push={300} south={false} />;
};

/** 16 · The ocean keeps moving: a wall of water rises */
export const S16: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const k = seg(lt, 0, 1.45, easeIn);
  const front = lerp(-170, -60, k);
  const amp = lerp(8, 38, seg(lt, 0, 1.45, easeOut));
  const cam = addShake(camLerp({ p: [0, 5, 30], t: [0, 10, -60], fov: 50 }, { p: [0, 3.5, 22], t: [0, 18, -60], fov: 54 }, k), t, 0.08, 17);
  const S = SKY.storm;
  return (
    <Stage cam={cam} bg={S.fog} fog={[40, 380]} fogColor="#6d6f78">
      <SkyDome top="#1d2230" mid="#7b7f8c" bot="#3c4a5a" sun={[0.4, 0.2, -1]} sunK={0.3} />
      <hemisphereLight args={["#9aa7b8", "#203040", 0.9]} />
      <directionalLight position={[30, 60, -80]} intensity={2.2} color="#e8f0ff" />
      <directionalLight position={[0, 20, 60]} intensity={0.9} color="#a8c8ff" />
      <Ocean t={t} front={front} amp={amp} center={[0, 0, -60]} size={[420, 300]} curl={k * 0.4} />
      <Spray t={t} z={front + 4} y={amp * 0.75} o={k} />
      <mesh position={[0, 0.6, 18]}>
        <boxGeometry args={[400, 1.2, 20]} />
        <meshStandardMaterial color="#cdb990" roughness={1} />
      </mesh>
    </Stage>
  );
};

/** 17 · The wave sweeps over the coastal city */
export const S17: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const front = lerp(-40, 70, seg(lt, 0, 1.35, easeInOut));
  const cam = addShake(camLerp({ p: [-150, 55, 120], t: [0, 8, 10], fov: 36 }, { p: [-120, 45, 105], t: [10, 8, 20], fov: 38 }, seg(lt, 0, 1.35)), t, 0.1, 18);
  return (
    <Stage cam={cam} bg="#7b7f8c" fog={[80, 520]} fogColor="#6d6f78">
      <SkyDome top="#1d2230" mid="#7b7f8c" bot="#3c4a5a" sun={[0.4, 0.2, -1]} sunK={0.3} />
      <hemisphereLight args={["#9aa7b8", "#203040", 0.9]} />
      <directionalLight position={[30, 80, -40]} intensity={2.2} color="#e8f0ff" />
      <directionalLight position={[-60, 30, 60]} intensity={0.9} color="#a8c8ff" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.3, 80]}>
        <planeGeometry args={[500, 160]} />
        <meshStandardMaterial color="#8d8a80" roughness={1} />
      </mesh>
      <group position={[0, 0, 40]} rotation={[0, Math.PI / 2, 0]}>
        {SOUTH.slice(4, 22).map((b, i) => (
          <Building key={i} b={{ ...b, x: b.x * 0.9, z: b.z * 2.2 - 20 }} night={0.5} />
        ))}
      </group>
      <Ocean t={t} front={front} amp={26} center={[0, 0, -40]} size={[420, 330]} curl={0.5} />
      <Spray t={t} z={front + 3} y={18} o={0.45} n={300} />
    </Stage>
  );
};

/** 18 · Speed shrinks with latitude: the poles barely move */
export const S18: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const k = seg(lt, 0.3, 2.25, easeInOut);
  const cam = camLerp({ p: [0, 3, 32], t: [0, 1, 0], fov: 38 }, { p: [0, 27, 14], t: [0, 7, 0], fov: 40 }, k);
  return (
    <Stage cam={cam} bg="#02030a">
      <Starfield seed="s18" />
      <ambientLight intensity={0.12} />
      <directionalLight position={[-25, 25, 30]} intensity={3} color="#fff4e0" />
      <Earth radius={10} spin={faceLon(-60) + lt * 0.1} tilt={0} equator={1} latRings={seg(lt, 0.1, 1.2)} lights={0.4} />
      <group position={[0, 10.25, 0]}>
        <Glow color="#7fe6ff" size={3 + 0.4 * Math.sin(t * 6)} opacity={0.9 * seg(t, at("polos") - 0.3, at("polos"))} />
      </group>
    </Stage>
  );
};

/** 19 · North Pole: calm, barely moving */
export const S19: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const cam = camLerp({ p: [-4, 1.9, 8], t: [0, 1.2, 0], fov: 40 }, { p: [2.5, 1.5, 6.5], t: [0, 1.25, 0], fov: 36 }, seg(lt, 0, 1.8, easeInOut));
  return (
    <Stage cam={cam} bg="#132042" fog={[30, 260]} fogColor="#5b6f9a">
      <SkyDome top="#081235" mid="#5b6f9a" bot="#5b6f9a" sun={[0.9, 0.05, -1]} sunColor="#ffc9a0" sunK={0.9} />
      <hemisphereLight args={["#9cb6ff", "#c7d8f2", 1.0]} />
      <directionalLight position={[60, 12, -50]} intensity={1.6} color="#ffd2b0" />
      <directionalLight position={[-20, 20, 30]} intensity={0.8} color="#a8c6ff" />
      {[0, 1, 2].map((i) => (
        <Glow key={i} position={[-30 + i * 30, 40 + 6 * Math.sin(t + i), -120]} color={i === 1 ? "#5dffb0" : "#4fd6ff"} size={70} opacity={0.35 + 0.1 * Math.sin(t * 1.5 + i)} />
      ))}
      <IceField />
      <Flag position={[1.4, 0, -0.6]} t={t} color="#FFE14D" wind={0.25} />
      <Dust t={t} n={300} box={[30, 14, 20]} center={[0, 6, -4]} color="#ffffff" size={0.05} speed={-0.08} opacity={0.9} seed="snow" />
      <Bones
        position={[0, 0.02, 0]}
        rotation={[0, -0.3 + 0.25 * Math.sin(t * 0.6), 0]}
        pose={{ ...relaxed(t), lid: 0.35 + blink(t, 0.5) * 0.6, browL: 0.3, browR: 0.3, armL: [0.1, 0, -0.3], armR: [-1.2, 0, 1.2], elbowR: -1.6, jaw: 0.1 }}
      />
    </Stage>
  );
};

/** 20 · The fifth second is coming */
export const S20: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const five = at("cinco", 1);
  const cam = addShake(camLerp({ p: [0.5, 4.7, 11], t: [0, 4.6, 0], fov: 38 }, { p: [0, 4.8, 6.8], t: [0, 4.75, 0], fov: 34 }, seg(lt, 0, 2.64, easeIn)), t, 0.015 + hit(t, five, 0.25, 0.6), 20);
  const red = seg(t, five, five + 0.2);
  return (
    <Stage cam={cam} bg="#12030a" fog={[12, 40]}>
      <ambientLight intensity={0.35} color="#ff8f9a" />
      <pointLight position={[0, 7, 6]} intensity={40 + 60 * red} distance={20} color="#ff3b4e" />
      <spotLight position={[2, 10, 8]} angle={0.5} penumbra={0.8} intensity={120} distance={30} decay={1.5} color="#ffe6e6" />
      <Clock hours={t * 6} position={[0, 7.4, -4]} scale={2.2 + red * 0.3} glow={1 + red * 2} />
      <Glow position={[0, 7.4, -3.6]} color="#ff3b4e" size={9} opacity={0.35 + 0.4 * red} />
      <Skeleton
        pose={{ ...scared(t, 0.5 + 0.5 * red), look: red ? [0, 0.4] : [0.5 * Math.sin(t * 4), 0.3], lid: 0.05, armL: [-0.4, 0, -0.5], armR: [-0.4, 0, 0.5], elbowL: -1.4, elbowR: -1.4, head: [-0.1, 0, 0] }}
      />
      <Dust t={t} n={140} box={[14, 10, 8]} center={[0, 5, 0]} color="#ff9aa5" size={0.05} />
    </Stage>
  );
};

/** 21 · The Earth starts spinning again */
export const S21: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const go = at("vuelve");
  const ang = Math.max(0, t - go);
  const spin = faceLon(-70) + 0.9 * ang * ang;
  const cam = addShake(camLerp({ p: [10, 4, 30], t: [0, 0, 0], fov: 40 }, { p: [-6, 2, 24], t: [0, 0, 0], fov: 40 }, seg(lt, 0, 1.84, easeInOut)), t, 0.02 + hit(t, RESTART, 0.5), 21);
  return (
    <Stage cam={cam} bg="#02030a">
      <Starfield seed="s21" />
      <ambientLight intensity={0.1} />
      <directionalLight position={[-30, 15, 30]} intensity={3} color="#fff4e0" />
      <Earth radius={10} spin={spin} cloudSpin={spin * 0.98} tilt={0.3} atmo={ang > 0 ? "#ff8a5c" : "#6fb7ff"} atmoK={1 + seg(t, RESTART - 0.1, RESTART + 0.2) * 1.2 * (1 - seg(t, RESTART + 0.3, RESTART + 1))} equator={seg(t, go, go + 0.4)} equatorColor="#FF3B4E" />
      <Ring k={seg(t, RESTART, RESTART + 0.9)} rotation={[Math.PI / 2, 0, 0.3]} r0={10.2} r1={24} color="#FF7A5C" width={0.04} />
    </Stage>
  );
};

/** 22 · Everything that had come to rest gets hit again — westwards */
export const S22: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const d = Math.max(0, t - HIT2);
  const push = 4 - 14 * d ** 1.5;
  const fly = d;
  let cam = camLerp({ p: [6, 1.4, 15], t: [0, 1.2, 5], fov: 40 }, { p: [3, 1.6, 13.5], t: [-1, 1.3, 5], fov: 38 }, seg(lt, 0, 2.4, easeOut));
  cam = camLerp(cam, { p: [-4 - fly * 8, 2.4, 14], t: [-8 - fly * 14, 2.0, 5], fov: 44 }, seg(t, HIT2 + 0.1, HIT2 + 0.6, easeOut));
  cam = addShake(cam, t, 0.02 + hit(t, HIT2, 0.6, 1), 22);
  const dazed = 1 - seg(t, HIT2, HIT2 + 0.1);
  return (
    <CityWorld t={t} sky="restart" cam={cam} push={push} wind={d > 0 ? -220 : 0} dustO={0.5}>
      <group position={[-fly * 16, fly * 2.5, 5]}>
        <Bones
          position={[0, 0.2, 0]}
          rotation={[0, 0.3, dazed ? 0 : 1.2 + fly * 3]}
          pose={
            dazed
              ? { lid: 0.45, look: [0.3 * Math.sin(t * 5), 0.3 * Math.cos(t * 5)], browL: -0.3, browR: 0.5, jaw: 0.15, sit: 1, legs: true, armL: [0, 0, -0.5], armR: [0, 0, 0.5], head: [0, 0, 0.25 * Math.sin(t * 2.5)] }
              : { ...scared(t), jaw: 0.7, armL: [-2.8, 0, -0.6], armR: [-2.8, 0, 0.6] }
          }
        />
        {dazed > 0 && <Stars t={t} position={[0, 2.1, 0]} o={0.35} />}
      </group>
    </CityWorld>
  );
};

/** 23 · ...in the opposite direction */
export const S23: React.FC<ShotProps> = ({ from }) => {
  const { lt, t } = useT(from);
  const x = -30 * lt;
  const cam = addShake({ p: [x + 4, 3.8, 11], t: [x - 0.3, 3.4, 5], fov: 46, roll: 0.07 }, t, 0.06, 23);
  return (
    <CityWorld t={t} sky="restart" cam={cam} push={-40 - 30 * lt} debris={DEB2} wind={220} dustO={0.6}>
      <Bones position={[x, 3.2 + 0.3 * Math.sin(lt * 4), 5]} rotation={[0.3 * Math.sin(t * 3), 0, 1.35 + lt * 4]} pose={{ ...scared(t), lid: 0.3, look: [0.4 * Math.sin(t * 7), 0.4 * Math.cos(t * 7)], jaw: 0.5, armL: [-2.6, 0, -0.7], armR: [-2.6, 0, 0.7] }} />
      <Stars t={t} position={[x, 5.3, 5]} o={0.5} />
      <Arrow3D position={[x - 6, 7.5, 1]} rotation={[0, Math.PI, 0]} scale={1.1 + 0.08 * Math.sin(t * 10)} color="#FF3B4E" o={0.9} />
    </CityWorld>
  );
};

/** 24 · Relax: the planet keeps spinning. The mascot waves from the Moon */
export const S24: React.FC<ShotProps> = ({ from, dur }) => {
  const { lt, t } = useT(from);
  const k = seg(lt, 0, dur, easeOut);
  const cam = camLerp({ p: [1.5, 3.4, 11], t: [0, 2.2, 0], fov: 40 }, { p: [3.5, 5, 19], t: [0, 3.2, -4], fov: 40 }, k);
  return (
    <Stage cam={cam} bg="#02030a">
      <Starfield seed="s24" />
      <ambientLight intensity={0.18} />
      <directionalLight position={[-20, 20, 20]} intensity={2.8} color="#fff4e0" />
      <Earth position={[-9, 9, -28]} radius={9} spin={faceLon(-75) + t * 0.15} cloudSpin={faceLon(-75) + t * 0.16} tilt={0.35} lights={0.5} />
      <Moon position={[0, -5.2, 0]} radius={5.2} spin={t * 0.03} />
      <Skeleton
        position={[0, -0.12, 0.4]}
        scale={0.5}
        rotation={[0, -0.25, 0]}
        pose={{ ...relaxed(t), sit: 1, legs: true, lid: 0.3 + blink(t, 0.3) * 0.6, browL: 0.4, browR: 0.4, look: [-0.4, 0.3], head: [-0.1, -0.35, 0.05], armL: [0, 0, -0.3], armR: [0, 0, 2.6 + 0.35 * Math.sin(t * 7)], elbowR: -0.5 * Math.sin(t * 7) }}
      />
    </Stage>
  );
};

export const SHOT_COMPONENTS = [S01, S02, S03, S04, S05, S06, S07, S08, S09, S10, S11, S12, S13, S14, S15, S16, S17, S18, S19, S20, S21, S22, S23, S24];

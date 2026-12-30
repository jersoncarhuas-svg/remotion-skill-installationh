import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { Dust, Glow } from "../three/Props";
import { XrayVoid } from "../three/Sets";
import { Converge, Heart, ImmuneCells, Thermometer } from "../three/Organs";
import { Skeleton, Pose } from "../three/Skeleton";
import { Stage } from "../three/Stage";
import { Cam, camLerp, easeInOut, easeOut, seg, shake, shotOf } from "../lib/util";

const BRAIN: [number, number, number] = [0, 4.93, -0.08];
const HEART: [number, number, number] = [0.15, 2.95, 0.02];

/** Journey through the body: brain, heart, systems → sleep pressure */
export const Scene5: React.FC<{ cuts: number[] }> = ({ cuts }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const shot = shotOf(t, cuts);
  const lt = t - cuts[shot];
  const dur = (cuts[shot + 1] ?? cuts[shot] + 2.4) - cuts[shot];

  let cam: Cam;
  const pose: Pose = {
    xray: 1,
    skull: 0.18,
    brain: 1,
    brainT: t,
    brainActivity: 0.8,
    brainError: 0.6,
    red: 0.8,
    bags: 0.9,
    lid: 0.4,
    lower: 0.4,
    look: [0, 0],
    head: [0.05, 0.1 * Math.sin(t), 0],
    armL: [0, 0, -0.3],
    armR: [0, 0, 0.3],
    elbowL: -0.3,
    elbowR: -0.3,
  };
  let thermo = 0.5;
  let health = 0.5;
  let pressure = 0;

  if (shot === 0) {
    const k = seg(lt, 0, dur, easeInOut);
    cam = camLerp({ p: [0.5, 5.3, 8], t: [0, 4.9, 0], fov: 34 }, { p: [0.05, 6.2, 2.9], t: BRAIN, fov: 36 }, k);
  } else if (shot === 1) {
    const k = seg(lt, 0, dur, easeOut);
    cam = camLerp({ p: [2.2, 3.7, 4.2], t: HEART, fov: 30 }, { p: [1.2, 3.3, 2.7], t: HEART, fov: 30 }, k);
  } else if (shot === 2) {
    const k = seg(lt, 0, dur, easeInOut);
    const a = -0.6 + k * 1.2;
    cam = { p: [Math.sin(a) * 9.5, 3.8, Math.cos(a) * 9.5], t: [0, 3.4, 0], fov: 38 };
    thermo = 0.45 + 0.35 * Math.sin(t * 5);
    health = 0.6 - 0.45 * k;
  } else {
    // whip-pan back up to the brain: sleep pressure builds
    const k = seg(lt, 0, 0.45, easeOut);
    const k2 = seg(lt, 0.45, dur, (x) => x);
    cam = camLerp(
      camLerp({ p: [0.4, 2.8, 4.5], t: HEART, fov: 40, roll: 0.3 }, { p: [0.1, 6.0, 3.8], t: BRAIN, fov: 34 }, k),
      { p: [0, 6.0, 3.1], t: BRAIN, fov: 34 },
      k2,
    );
    pressure = seg(lt, 0.3, dur);
    pose.brainPressure = pressure;
    pose.brainError = 0.2;
    pose.lid = 0.4 + 0.4 * pressure;
  }
  const sh = shake(t, shot === 3 && lt < 0.5 ? 0.09 : 0.015, 11);
  cam.p = [cam.p[0] + sh[0], cam.p[1] + sh[1], cam.p[2] + sh[2]];

  return (
    <Stage cam={cam} bg="#03121c" fog={[10, 34]}>
      <ambientLight intensity={0.5} color="#7fdcff" />
      <directionalLight position={[3, 8, 6]} intensity={1.2} color="#bff3ff" />
      <pointLight position={HEART} intensity={6} distance={4} color="#ff2a4a" />
      <pointLight position={[0, 6, 2]} intensity={8} distance={8} color={pressure > 0 ? "#b05cff" : "#ff5fa0"} />
      <XrayVoid t={t} />
      <Skeleton pose={pose} />
      <Heart t={t} position={HEART} scale={0.55} bpm={shot === 1 ? 118 : 100} irregular={1} />
      <Thermometer level={thermo} position={[1.9, 3.7, 0.6]} scale={0.9} />
      <Glow position={[1.9, 2.85, 0.75]} color="#ff3048" size={1.2} opacity={0.6} />
      <ImmuneCells t={t} health={health} center={[0, 2.8, 0]} />
      {/* blood sugar / hormones */}
      <Dust t={t} n={140} box={[3, 5, 2]} center={[0, 2.6, 0]} color="#ffd84a" size={0.06} speed={0.5} seed="g" />
      {shot === 3 && <Converge t={t} k={pressure} target={BRAIN} color="#c78bff" n={80} radius={3.5} />}
      {shot === 3 && <Glow position={BRAIN} color="#a85cff" size={3.5 * pressure} opacity={0.6 * pressure} />}
      <Dust t={t} n={220} box={[16, 12, 14]} center={[0, 5, 0]} color="#7fe9ff" size={0.04} speed={0.25} />
    </Stage>
  );
};

import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { Bedroom, Clock, Dust, Glow } from "../three/Props";
import { Skeleton } from "../three/Skeleton";
import { Stage } from "../three/Stage";
import { Cam, camLerp, easeOut, noise1, seg, shake, shotOf } from "../lib/util";

/** 0–3s: fighting to keep the eyes open while a clock spins. Push-in to the face. */
export const Scene1: React.FC<{ cuts: number[] }> = ({ cuts }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const shot = shotOf(t, cuts);
  const lt = t - cuts[shot];

  let cam: Cam;
  if (shot === 0) {
    const k = seg(lt, 0, 1.45, easeOut);
    cam = camLerp({ p: [3.4, 2.6, 14], t: [-0.6, 3.6, 0], fov: 40 }, { p: [2.0, 3.6, 10.5], t: [-0.4, 4.2, 0], fov: 36 }, k);
  } else {
    const k = seg(lt, 0, 1.4, easeOut);
    cam = camLerp({ p: [0.5, 4.6, 7.5], t: [0, 4.6, 0], fov: 34, roll: 0.06 }, { p: [0.05, 4.7, 4.4], t: [0, 4.65, 0], fov: 30 }, k);
  }
  const sh = shake(t, shot === 1 ? 0.025 : 0.012);
  cam.p = [cam.p[0] + sh[0], cam.p[1] + sh[1], cam.p[2] + sh[2]];

  // eyelids: heavy, twitching, then forced wide open on the push-in
  const droop = 0.42 + 0.18 * noise1(t * 3, 2);
  const blinkFight = shot === 0 ? Math.max(0, Math.sin(t * 5.5)) * 0.35 : 0;
  const wide = shot === 1 ? seg(lt, 0.05, 0.3, easeOut) : 0;
  const lid = Math.max(0, (droop + blinkFight) * (1 - wide) - wide * 0.15);

  return (
    <Stage cam={cam} bg="#0a0c1c" fog={[16, 40]}>
      <ambientLight intensity={0.35} color="#8d9cff" />
      <directionalLight position={[6, 9, -4]} intensity={2.2} color="#9fb8ff" />
      <pointLight position={[0.4, 2.2, -3.8]} intensity={18} distance={12} color="#ffae5c" />
      <pointLight position={[-3, 6, 3]} intensity={6} distance={14} color="#ff4fd8" />
      <spotLight position={[1, 9, 8]} angle={0.45} penumbra={0.8} intensity={140} distance={30} decay={1.5} color="#fff4e6" />
      <Bedroom t={t} />
      <Clock hours={t * 9 + 3} position={[-1.2, 7.2, -5.8]} scale={1.6} />
      <Glow position={[-1.2, 7.2, -5.5]} color="#ffe2a8" size={5} opacity={0.35} />
      <Skeleton
        pose={{
          lid,
          lower: 0.2,
          red: 0.35,
          bags: 0.4,
          look: [0.25 * Math.sin(t * 2), 0.15],
          pupil: shot === 1 ? 0.75 : 1,
          browL: shot === 1 ? 1 : 0.4 + 0.3 * Math.sin(t * 6),
          browR: shot === 1 ? 1 : -0.2,
          jaw: shot === 1 ? 0.15 + wide * 0.2 : 0.05,
          head: [0.05 + (shot === 0 ? 0.1 * Math.max(0, Math.sin(t * 5.5)) : 0), 0.15 * Math.sin(t * 1.5), 0.05],
          armL: [0, 0, -0.18],
          armR: [0, 0, 0.18],
          xray: 0,
        }}
      />
      <Dust t={t} n={160} box={[12, 9, 8]} center={[0, 4.5, 0]} color="#c9d6ff" size={0.04} />
    </Stage>
  );
};

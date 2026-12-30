import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { Bedroom, Clock, Dust, Glow } from "../three/Props";
import { Skeleton, Pose } from "../three/Skeleton";
import { Stage } from "../three/Stage";
import { Cam, camLerp, easeInOut, easeOut, lerp, seg, shake, shotOf } from "../lib/util";

const SEAT: [number, number, number] = [-2.4, 0, -0.9];

/** The brain wins: eyes close, slow waves, conclusion */
export const Scene6: React.FC<{ cuts: number[] }> = ({ cuts }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const shot = shotOf(t, cuts);
  const lt = t - cuts[shot];
  const dur = (cuts[shot + 1] ?? cuts[shot] + 4.2) - cuts[shot];

  let cam: Cam;
  let pose: Pose = {
    sit: 1,
    red: 0.9,
    bags: 1,
    lower: 0.3,
    brainT: t,
  };
  let position: [number, number, number] = SEAT;
  let rotation: [number, number, number] = [0, 0.25, 0];
  let blanket = false;
  let dim = 0;
  let extra: React.ReactNode = null;
  const headY = 4.18;

  if (shot === 0) {
    // holding the eyelids open with the fingers
    const k = seg(lt, 0, dur, easeOut);
    const hx = SEAT[0] + 0.3;
    cam = camLerp({ p: [hx + 3.2, headY + 0.6, 6.8], t: [hx - 0.3, headY - 0.3, -0.9], fov: 34 }, { p: [hx + 2.2, headY + 0.3, 5.2], t: [hx - 0.3, headY - 0.1, -0.9], fov: 32 }, k);
    const tremble = Math.sin(t * 30) * 0.03;
    pose = {
      ...pose,
      lid: 0.05 + 0.1 * Math.max(0, Math.sin(t * 4)),
      lower: 0.1,
      pupil: 0.8,
      armL: [-2.16 + tremble, 0, 0.22],
      armR: [-2.16 - tremble, 0, -0.22],
      elbowL: -0.78,
      elbowR: -0.78,
      handL: [-0.4, 0, 0],
      handR: [-0.4, 0, 0],
      browL: 0.9,
      browR: 0.9,
      jaw: 0.25,
      xray: 0.35,
      skull: 0.55,
      brain: 1,
      brainPressure: 0.9,
      brainActivity: 0.6,
    };
  } else if (shot === 1) {
    // fighting... and losing
    const k = seg(lt, 0, dur, (x) => x);
    cam = camLerp({ p: [SEAT[0] + 1.8, headY + 0.1, 5.0], t: [SEAT[0] + 0.1, headY, -0.9], fov: 30 }, { p: [SEAT[0] + 1.3, headY + 0.05, 4.1], t: [SEAT[0] + 0.1, headY - 0.05, -0.9], fov: 30 }, k);
    const fight1 = Math.sin(seg(lt, 0.0, 0.8, (x) => x) * Math.PI);
    const fight2 = Math.sin(seg(lt, 0.8, 1.5, (x) => x) * Math.PI);
    const final = seg(lt, 1.5, 2.05, easeInOut);
    const lid = Math.max(0.15 + 0.75 * fight1, 0.3 + 0.65 * fight2, final);
    const yawn = Math.sin(seg(lt, 0.15, 1.1, (x) => x) * Math.PI);
    pose = {
      ...pose,
      lid,
      lower: 0.3 + 0.3 * final,
      jaw: 0.9 * yawn,
      head: [0.05 + 0.35 * final + 0.12 * fight2, 0.15 * Math.sin(lt * 6) * (1 - final) * fight2, 0.2 * final],
      browL: lerp(0.5, -0.1, final),
      browR: lerp(0.5, -0.1, final),
      armL: [-0.3, 0, -0.2],
      armR: [-0.3, 0, 0.2],
      elbowL: -0.6,
      elbowR: -0.6,
      spine: 0.15 * final,
    };
    dim = 0.4 * final;
  } else if (shot === 2) {
    // inside: calm slow waves
    const a = seg(lt, 0, dur, (x) => x) * 0.9 - 0.45;
    const c = [SEAT[0] + 0.1, headY + 0.25, -0.95] as [number, number, number];
    cam = { p: [c[0] + Math.sin(a) * 3.6, c[1] + 0.6, c[2] + Math.cos(a) * 3.6], t: c, fov: 34 };
    pose = {
      ...pose,
      lid: 1,
      lower: 0.5,
      head: [0.4, 0, 0.2],
      spine: 0.15,
      armL: [-0.3, 0, -0.2],
      armR: [-0.3, 0, 0.2],
      elbowL: -0.6,
      elbowR: -0.6,
      xray: 1,
      skull: 0.15,
      brain: 1,
      brainSleep: 1,
      brainActivity: 0.25,
    };
    dim = 0.5;
  } else {
    // asleep in bed, the camera cranes up
    const k = seg(lt, 0, dur, easeInOut);
    cam = camLerp({ p: [1.2, 3.2, 1.8], t: [-2.6, 1.8, -3.2], fov: 34 }, { p: [2.8, 8.5, 5.5], t: [-2.4, 1.2, -2.2], fov: 40 }, k);
    position = [-2.6, 1.95, 0.3];
    rotation = [-Math.PI / 2, 0, 0];
    pose = {
      lid: 1,
      lower: 0.5,
      bags: 0.3 * (1 - k),
      red: 0,
      jaw: 0.12 + 0.06 * Math.sin(t * 2.2),
      head: [-0.15, 0.25, 0],
      armL: [0, 0, -0.1],
      armR: [-1.0, 0, 0.6],
      elbowR: -1.6,
      spine: 0.04 * Math.sin(t * 2.2),
    };
    blanket = true;
    dim = 0.55;
  }
  const sh = shake(t, 0.01, 13);
  cam.p = [cam.p[0] + sh[0], cam.p[1] + sh[1], cam.p[2] + sh[2]];

  return (
    <Stage cam={cam} bg="#070a1a" fog={[12, 36]}>
      <ambientLight intensity={lerp(0.4, 0.28, dim)} color="#8d9cff" />
      <directionalLight position={[6, 9, -4]} intensity={2.4} color="#9fb8ff" />
      <pointLight position={[0.4, 2.2, -3.8]} intensity={lerp(16, 4, dim)} distance={12} color="#ffae5c" />
      <spotLight position={[1, 9, 7]} angle={0.5} penumbra={0.8} intensity={lerp(120, 40, dim)} distance={30} decay={1.5} color="#e6eeff" />
      <pointLight position={[-4, 6, 2]} intensity={8} distance={14} color={shot === 0 ? "#b05cff" : "#5f7bff"} />
      {shot === 0 && <Glow position={[SEAT[0] + 0.05, headY + 0.4, -0.95]} color="#a85cff" size={2.6} opacity={0.45 + 0.2 * Math.sin(t * 6)} />}
      {shot === 2 && <Glow position={[SEAT[0] + 0.1, headY + 0.3, -0.95]} color="#3f8dff" size={3} opacity={0.35 + 0.25 * Math.sin(t * Math.PI * 1.8)} />}
      <Bedroom t={t} lamp={1 - dim * 0.8} />
      <Clock hours={3 + t * 0.05} position={[-1.2, 7.2, -5.8]} scale={1.6} glow={0.5} />
      <Skeleton pose={pose} position={position} rotation={rotation} />
      {blanket && (
        <mesh position={[-2.6, 1.85, -1.4]} scale={[1.5, 0.5, 2.0]}>
          <sphereGeometry args={[1, 40, 24]} />
          <meshStandardMaterial color="#5a68e0" roughness={0.95} />
        </mesh>
      )}
      {extra}
      <Dust t={t} n={160} box={[12, 9, 8]} center={[-1, 4, -1]} color="#c9d6ff" size={0.04} speed={0.08} />
    </Stage>
  );
};

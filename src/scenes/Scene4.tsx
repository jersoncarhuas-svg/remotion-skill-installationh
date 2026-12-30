import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { Bedroom, Clock, Dust, Glow, ShadowFigure } from "../three/Props";
import { Memory } from "../three/Organs";
import { Skeleton, Pose } from "../three/Skeleton";
import { Stage } from "../three/Stage";
import { Cam, camLerp, easeIn, easeOut, lerp, noise1, seg, shake, shotOf } from "../lib/util";

/** 72 hours: the world distorts, shadows and hallucinations, memory fails */
export const Scene4: React.FC<{ cuts: number[] }> = ({ cuts }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const shot = shotOf(t, cuts);
  const lt = t - cuts[shot];
  const dur = (cuts[shot + 1] ?? cuts[shot] + 2.6) - cuts[shot];
  const warp = 0.25 + 0.35 * seg(t, 0, cuts[3] ?? 7);

  let pose: Pose = {
    red: 0.85,
    bags: 0.95,
    lid: 0.25,
    lower: 0.4,
    pupil: 0.7,
    look: [Math.sin(t * 2.6), 0.1],
    head: [0, 0.6 * Math.sin(t * 2.1), 0.05 * Math.sin(t * 3)],
    armL: [0, 0, -0.35],
    armR: [0, 0, 0.35],
    elbowL: -0.6,
    elbowR: -0.6,
  };
  let cam: Cam;
  let extra: React.ReactNode = null;
  let hue = 0;

  if (shot === 0) {
    const k = seg(lt, 0, dur, (x) => x);
    cam = camLerp({ p: [0, 3.2, 11], t: [0, 3.9, 0], fov: 38, roll: -0.08 }, { p: [1.2, 3.8, 8.4], t: [0, 4.2, 0], fov: 36, roll: 0.1 }, k);
    hue = 20 * Math.sin(t);
  } else if (shot === 1) {
    // shadow figures
    const k = seg(lt, 0, dur, easeOut);
    cam = camLerp({ p: [0.6, 3.6, 12.5], t: [0, 4.4, -2], fov: 38 }, { p: [0.2, 4.2, 9.5], t: [0, 4.5, -2], fov: 38 }, k);
    const appear = (d: number) => seg(lt, d, d + 0.35) * (0.75 + 0.25 * Math.sin(t * 23 + d * 10));
    const scare = seg(lt, 0.7, 0.9, easeOut);
    pose = {
      ...pose,
      lid: 0,
      pupil: 0.45,
      jaw: 0.75 * scare,
      browL: scare,
      browR: scare,
      head: [-0.1, -0.35 * scare + 0.2 * Math.sin(t * 9) * (1 - scare), 0],
      look: [-0.4, 0.2],
      armL: [-1.9 * scare, 0, -0.6],
      armR: [-1.9 * scare, 0, 0.6],
      elbowL: -1.3 * scare,
      elbowR: -1.3 * scare,
      body: [0, 0, 0],
    };
    extra = (
      <>
        <Glow position={[0, 4.5, -5.5]} color="#ff1a3a" size={14} opacity={0.55 * scare + 0.25} />
        <ShadowFigure position={[-2.0, 0, -2.4]} t={t} opacity={appear(0.1)} scale={1.05} seed={1} />
        <ShadowFigure position={[2.1, 0, -3.0]} t={t} opacity={appear(0.45)} scale={1.2} seed={2} />
        <ShadowFigure position={[0.9, 0, -4.6]} t={t} opacity={appear(0.8)} scale={1.45} seed={3} />
        <pointLight position={[0, 3, -3]} intensity={12 * scare} distance={10} color="#ff1a3a" />
      </>
    );
    hue = -25;
  } else if (shot === 2) {
    // memories cracking apart
    const k = seg(lt, 0, dur, easeOut);
    cam = camLerp({ p: [0.8, 5.0, 9.2], t: [0, 5.0, 0], fov: 36 }, { p: [0.3, 5.0, 8.0], t: [0, 5.0, 0], fov: 36 }, k);
    pose = {
      ...pose,
      lid: 0.2,
      browL: 0.9,
      browR: -0.5,
      look: [0.4 * Math.sin(t * 1.4), 0.45],
      head: [-0.12, 0.2 * Math.sin(t * 1.4), 0.12],
      armR: [-2.75, 0, 0.35],
      elbowR: -1.5 + 0.15 * Math.sin(t * 16),
      handR: [0.5, 0, 0],
      jaw: 0.15,
    };
    const mem = (i: number, x: number, y: number, z: number, rz: number) => (
      <Memory
        key={i}
        seed={i}
        hue={[200, 330, 40, 140][i]}
        t={t}
        crack={seg(lt, 0.5 + i * 0.35, 1.3 + i * 0.35, easeIn)}
        position={[x + 0.1 * Math.sin(t + i), y + 0.12 * Math.sin(t * 1.3 + i), z]}
        rotation={[0, -x * 0.25, rz]}
      />
    );
    extra = (
      <>
        {mem(0, -1.6, 5.9, 0.6, 0.15)}
        {mem(1, 1.6, 6.0, 0.4, -0.12)}
        {mem(2, -1.8, 4.2, 0.9, -0.1)}
        {mem(3, 1.8, 4.1, 0.9, 0.12)}
      </>
    );
    hue = 35;
  } else {
    // reality: ghost copies, the room tilts
    const k = seg(lt, 0, dur, (x) => x);
    cam = camLerp({ p: [3, 6, 9.5], t: [0, 3.9, 0], fov: 38, roll: 0.15 }, { p: [-2.5, 4.4, 8.5], t: [0, 4.1, 0], fov: 36, roll: -0.25 }, k);
    pose = {
      ...pose,
      lid: 0.35,
      lower: 0.5,
      armL: [-2.6, 0.3, -0.25],
      armR: [-2.6, -0.3, 0.25],
      elbowL: -2.0 + 0.2 * Math.sin(t * 12),
      elbowR: -2.0 + 0.2 * Math.sin(t * 12 + 1),
      head: [0.15, 0.1 * Math.sin(t * 3), 0],
    };
    const g = seg(lt, 0.2, 0.8);
    extra = (
      <>
        {[-1, 1, 2].map((s, i) => (
          <Skeleton
            key={s}
            ghost={1}
            position={[s * 1.3 * g + noise1(t * 4, i) * 0.2, 0, -0.4 * Math.abs(s)]}
            rotation={[0, 0.3 * s * g, 0]}
            pose={{ ...pose, lid: 0, pupil: 0.5, jaw: 0.4, head: [0, -0.3 * s, 0.2 * s], armL: [0, 0, -0.2], armR: [0, 0, 0.2] }}
          />
        ))}
      </>
    );
    hue = 60 * Math.sin(t * 2);
  }
  const sh = shake(t, 0.035, 9);
  cam.p = [cam.p[0] + sh[0], cam.p[1] + sh[1], cam.p[2] + sh[2]];

  return (
    <Stage
      cam={cam}
      bg="#140a24"
      fog={[12, 34]}
      filter={`hue-rotate(${hue.toFixed(1)}deg) saturate(1.35) contrast(1.08)`}
    >
      <ambientLight intensity={0.35} color="#b38cff" />
      <directionalLight position={[6, 9, -4]} intensity={1.8} color="#7cf2c8" />
      <spotLight position={[0, 10, 7]} angle={0.5} penumbra={0.9} intensity={110} distance={30} decay={1.5} color="#ffe6ff" />
      <pointLight position={[-4, 5, 2]} intensity={14} distance={14} color="#ff3fd0" />
      <pointLight position={[4, 2, 2]} intensity={12} distance={12} color="#3fffd0" />
      <Bedroom t={t} warp={warp} lamp={0.6 + 0.4 * Math.sin(t * 17) * Math.sin(t * 5)} />
      <Clock hours={3 + t * 0.4} position={[-1.2, 7.4, -5.6]} scale={1.5} melt={0.3 + 0.3 * Math.sin(t)} />
      {/* floating eyes in the dark */}
      {[0, 1, 2, 3, 4].map((i) => {
        const o = seg(t, 0.5 + i * 0.4, 1.0 + i * 0.4) * (0.6 + 0.4 * Math.sin(t * 3 + i));
        return (
          <Glow
            key={i}
            position={[[-5, 5.5, -3.5, 4.2, 0][i], [7.5, 6.5, 2.5, 3.2, 9][i], -4.8]}
            color={i % 2 ? "#ff2d55" : "#ffe14d"}
            size={lerp(0.4, 0.8, i / 4)}
            opacity={o}
          />
        );
      })}
      <Skeleton pose={pose} />
      {extra}
      <Dust t={t} n={200} box={[14, 10, 10]} center={[0, 4.5, 0]} color="#d59bff" size={0.05} speed={0.4} />
    </Stage>
  );
};

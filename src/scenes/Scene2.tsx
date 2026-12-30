import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { Dust, Glow } from "../three/Props";
import { Desk, Office } from "../three/Sets";
import { Stars } from "../three/Organs";
import { Skeleton } from "../three/Skeleton";
import { Stage } from "../three/Stage";
import { Cam, camLerp, easeIn, easeOut, noise1, seg, shake, shotOf, lerp } from "../lib/util";

/** 24 hours awake: office, brain errors, slow reactions, no focus */
export const Scene2: React.FC<{ cuts: number[] }> = ({ cuts }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const shot = shotOf(t, cuts);
  const lt = t - cuts[shot];
  const dur = (cuts[shot + 1] ?? cuts[shot] + 2.4) - cuts[shot];

  let cam: Cam;
  let filter: string | undefined;
  const typing = Math.sin(t * 22) * 0.06;
  let pose: Parameters<typeof Skeleton>[0]["pose"] = {
    sit: 1,
    legs: false,
    red: 0.45,
    bags: 0.5,
    lid: 0.3 + 0.1 * noise1(t * 2),
    lower: 0.25,
    armL: [-1.05 + typing, 0.1, -0.12],
    armR: [-1.05 - typing, -0.1, 0.12],
    elbowL: -0.55,
    elbowR: -0.55,
    head: [0.15, 0, 0],
    look: [0, -0.4],
    brainT: t,
  };
  let extra: React.ReactNode = null;
  let set: React.ReactNode = (
    <>
      <Office t={t} dayNight={seg(t, 0, cuts[1] ?? 2.3, (x) => x) * 1 + 0.15} />
      <Desk t={t} cups={shot === 0 ? Math.min(7, Math.floor(seg(t, 0, 2.2, (x) => x) * 7)) : 7} />
    </>
  );

  if (shot === 0) {
    const k = seg(lt, 0, dur, easeOut);
    cam = camLerp({ p: [-5.5, 5.2, 9], t: [0, 3.6, 0], fov: 36 }, { p: [-3, 4.6, 7.4], t: [0, 3.9, 0], fov: 34 }, k);
  } else if (shot === 1) {
    // X-ray push into the skull: brain makes errors
    const k = seg(lt, 0, dur, easeOut);
    cam = camLerp({ p: [0.6, 4.6, 7.5], t: [0, 4.2, 0], fov: 32 }, { p: [0.15, 4.6, 4.3], t: [0, 4.35, 0], fov: 32 }, k);
    const x = seg(lt, 0.2, 0.9);
    pose = {
      ...pose,
      xray: x,
      skull: lerp(1, 0.12, x),
      brain: x,
      brainError: seg(lt, 0.9, 2.0),
      brainActivity: 1,
      head: [0.05, 0, 0],
      look: [0.3 * Math.sin(t * 3), 0],
    };
  } else if (shot === 2) {
    // reaction time: a paper ball hits him before he reacts
    const k = seg(lt, 0, dur, easeOut);
    cam = camLerp({ p: [6.5, 4.5, 5.6], t: [-0.4, 4.1, 0.4], fov: 34 }, { p: [5.6, 4.4, 4.8], t: [-0.4, 4.1, 0.4], fov: 32 }, k);
    const hit = 0.85;
    const fly = seg(lt, 0.15, hit, (x) => x);
    const after = lt > hit ? lt - hit : 0;
    const jolt = after > 0 ? Math.exp(-after * 5) : 0;
    const late = seg(lt, hit + 0.55, hit + 0.9, easeOut);
    const bx = lt < hit ? lerp(-7, -0.6, fly) : lerp(-0.6, -2.5, seg(after, 0, 0.6));
    const by = lt < hit ? 4.7 + Math.sin(fly * Math.PI) * 0.8 : 4.7 + after * 2 - after * after * 9;
    pose = {
      ...pose,
      head: [0.1, 0.5 * jolt, -0.45 * jolt],
      lid: after > 0 ? 0.6 * jolt + 0.15 : 0.35,
      jaw: late * 0.6,
      browL: late,
      browR: late,
      look: after > 0 ? [Math.sin(t * 14) * 0.6, Math.cos(t * 14) * 0.4] : [0, -0.4],
      armL: [lerp(-1.05, -2.6, late), 0, lerp(-0.12, -0.5, late)],
      elbowL: lerp(-0.55, -1.2, late),
    };
    extra = (
      <>
        <mesh position={[bx, by, 0.6]} rotation={[t * 8, t * 6, 0]}>
          <icosahedronGeometry args={[0.22, 1]} />
          <meshStandardMaterial color="#f5f3ea" flatShading roughness={0.9} />
        </mesh>
        {after > 0.1 && <Stars t={t} position={[0, 5.55, -0.1]} o={Math.min(1, after * 4)} />}
        {after > 0 && after < 0.25 && <Glow position={[-0.6, 4.7, 0.6]} color="#fff" size={2.5} opacity={1 - after * 4} />}
      </>
    );
  } else {
    // can't focus: eyes drift apart, focus pulses
    const k = seg(lt, 0, dur, easeIn);
    cam = camLerp({ p: [0, 4.15, 5.6], t: [0, 4.1, 0], fov: 30, roll: -0.04 }, { p: [0, 4.15, 4.5], t: [0, 4.1, 0], fov: 30, roll: 0.08 }, k);
    const drift = seg(lt, 0.2, 1.4);
    pose = {
      ...pose,
      head: [0.05 + 0.08 * Math.sin(t * 2), 0.15 * Math.sin(t * 1.3), 0.12 * Math.sin(t * 1.7)],
      lookL: [-0.7 * drift + 0.2 * Math.sin(t * 3), 0.3 * drift * Math.sin(t * 2)],
      lookR: [0.6 * drift + 0.2 * Math.sin(t * 2.4), -0.3 * drift],
      lid: 0.35 + 0.15 * drift,
      lower: 0.35,
      jaw: 0.1,
      browL: 0.6,
      browR: -0.4,
    };
    const blur = 3 + 7 * Math.max(0, Math.sin(lt * 4.2)) * drift;
    filter = `blur(${blur.toFixed(2)}px) saturate(1.1)`;
  }
  const sh = shake(t, shot === 2 && lt > 0.85 && lt < 1.2 ? 0.12 : 0.012, 4);
  cam.p = [cam.p[0] + sh[0], cam.p[1] + sh[1], cam.p[2] + sh[2]];

  return (
    <Stage cam={cam} bg="#0d1128" fog={[14, 40]} filter={filter}>
      <ambientLight intensity={0.45} color="#9fb0ff" />
      <directionalLight position={[-6, 8, 6]} intensity={1.6} color="#fff1dd" />
      <spotLight position={[2, 10, 8]} angle={0.45} penumbra={0.8} intensity={shot === 0 || shot === 2 ? 120 : 55} distance={30} decay={1.5} color="#fff4e6" />
      <pointLight position={[3, 5, -2]} intensity={14} distance={10} color="#4fd2ff" />
      <pointLight position={[-3, 6, -2]} intensity={10} distance={10} color="#ff4fa8" />
      {shot === 1 && <Glow position={[0, 4.45, -0.6]} color="#ff5fa0" size={1.8} opacity={0.18} />}
      {set}
      <Skeleton pose={pose} />
      {extra}
      <Dust t={t} n={120} box={[12, 9, 8]} center={[0, 4.5, 0]} color="#ffe9c9" size={0.035} />
    </Stage>
  );
};


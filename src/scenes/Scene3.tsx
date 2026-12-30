import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { Dust, Glow, Mug } from "../three/Props";
import { Counter, Kitchen } from "../three/Sets";
import { CoffeePot, Phone } from "../three/Organs";
import { Skeleton, Pose } from "../three/Skeleton";
import { Stage } from "../three/Stage";
import { Cam, camLerp, easeOut, lerp, noise1, seg, shake, shotOf } from "../lib/util";

/** microsleep windows (relative seconds) – the overlay blacks out during these */
export const microsleeps = (cuts: number[]) => [
  [cuts[1] + 0.25, cuts[1] + 0.75],
  [cuts[1] + 1.35, cuts[1] + 1.7],
  [cuts[3] + 1.0, cuts[3] + 1.6],
];

/** 48 hours: everyday tasks interrupted by microsleeps */
export const Scene3: React.FC<{ cuts: number[] }> = ({ cuts }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const shot = shotOf(t, cuts);
  const lt = t - cuts[shot];
  const dur = (cuts[shot + 1] ?? cuts[shot] + 2.5) - cuts[shot];

  const nod = Math.max(0, Math.sin(t * 2.2)) ** 3;
  let pose: Pose = {
    red: 0.6,
    bags: 0.75,
    lid: 0.45 + 0.35 * nod,
    lower: 0.35,
    head: [0.15 + 0.35 * nod, 0, 0.05],
    look: [0.1, -0.5],
    armR: [-1.25, -0.2, 0.25],
    elbowR: -0.7,
    armL: [-0.9, 0.3, -0.3],
    elbowL: -0.9,
    brainT: t,
  };
  let cam: Cam;
  let extra: React.ReactNode = null;
  let set: React.ReactNode = (
    <>
      <Kitchen t={t} />
      <Counter puddle={shot >= 1 ? seg(t, cuts[1] + 0.6, cuts[2], easeOut) : 0} />
    </>
  );
  const pot = (
    <CoffeePot position={[0.35, 3.15, 1.25]} rotation={[0, 0, 1.15 + 0.05 * Math.sin(t * 3)]} />
  );
  const stream = (len: number) => (
    <mesh position={[0.55, 2.95 - len / 2, 1.3]}>
      <cylinderGeometry args={[0.03, 0.035, len, 10]} />
      <meshStandardMaterial color="#4a2614" roughness={0.1} />
    </mesh>
  );

  if (shot === 0) {
    const k = seg(lt, 0, dur, easeOut);
    cam = camLerp({ p: [4.5, 4.4, 9.5], t: [0, 3.6, 0.8], fov: 36 }, { p: [2.6, 4.2, 7.6], t: [0, 3.7, 0.8], fov: 34 }, k);
    extra = (
      <>
        {pot}
        {stream(0.25)}
        <Mug position={[0.55, 2.5, 1.3]} fill={0.3 + 0.5 * seg(lt, 0, dur)} />
      </>
    );
  } else if (shot === 1) {
    // close-up of the mug overflowing between blackouts
    const k = seg(lt, 0, dur, (x) => x);
    cam = camLerp({ p: [1.6, 3.4, 3.6], t: [0.45, 2.7, 1.3], fov: 30 }, { p: [1.3, 3.1, 3.0], t: [0.5, 2.65, 1.3], fov: 28 }, k);
    pose = { ...pose, lid: 1, head: [0.5, 0, 0.1] };
    extra = (
      <>
        {pot}
        {stream(0.35)}
        <Mug position={[0.55, 2.5, 1.3]} fill={1.02} />
        {/* overflow drips */}
        {[0, 1, 2, 3].map((i) => {
          const ph = (t * 1.4 + i * 0.25) % 1;
          return (
            <mesh key={i} position={[0.55 + Math.cos(i * 1.7) * 0.16, 2.88 - ph * 0.36, 1.3 + Math.sin(i * 1.7) * 0.16]} scale={[0.03, 0.05, 0.03]}>
              <sphereGeometry args={[1, 10, 8]} />
              <meshStandardMaterial color="#4a2614" roughness={0.1} />
            </mesh>
          );
        })}
      </>
    );
  } else if (shot === 2) {
    // brain regions switching off
    const k = seg(lt, 0, dur, easeOut);
    cam = camLerp({ p: [-3.0, 5.6, 5.6], t: [0, 4.85, 0], fov: 30 }, { p: [-1.8, 5.4, 4.4], t: [0, 4.85, 0], fov: 30 }, k);
    const off = Math.max(0, Math.sin(seg(lt, 0.2, dur - 0.2, (x) => x) * Math.PI)) ** 0.6;
    pose = {
      ...pose,
      xray: 0.9,
      skull: 0.12,
      brain: 1,
      brainOff: off,
      brainActivity: 0.7,
      lid: lerp(0.5, 0.95, off),
      head: [0.1 + off * 0.25, 0, 0],
      armR: [0, 0, 0.15],
      armL: [0, 0, -0.15],
      elbowR: -0.2,
      elbowL: -0.2,
    };
    set = <Kitchen t={t} />;
  } else {
    // phone: head drops, microsleep, startled awake
    const k = seg(lt, 0, dur, (x) => x);
    cam = camLerp({ p: [-2.6, 4.5, 6.8], t: [0.2, 4.2, 0], fov: 32 }, { p: [-1.9, 4.6, 5.6], t: [0.2, 4.3, 0], fov: 30 }, k);
    const drop = seg(lt, 0.2, 1.0);
    const wake = seg(lt, 1.6, 1.75, easeOut);
    const after = Math.max(0, lt - 1.6);
    pose = {
      ...pose,
      armR: [-1.35, -0.45, 0.3],
      elbowR: -1.3,
      armL: lt > 1.6 ? [-2.4 * wake, 0, -0.6 * wake] : [0, 0, -0.15],
      elbowL: -0.6 * wake,
      handR: [0.4, 0, 0],
      head: [lerp(0.25, 0.75, drop) * (1 - wake) - wake * 0.15 + noise1(after * 30) * 0.05 * Math.exp(-after * 3), 0, 0],
      lid: lt < 1.6 ? lerp(0.4, 1, drop) : Math.max(0, 1 - wake * 1.3),
      lower: 0.2,
      jaw: wake * 0.85 * Math.exp(-after * 1.5),
      browL: wake,
      browR: wake,
      pupil: lt > 1.6 ? 0.55 : 1,
      look: lt > 1.6 ? [0.15 * Math.sin(after * 20), 0.2] : [0, -0.5],
    };
    extra = <Phone position={[0.62, 3.6, 1.05]} rotation={[-0.4, -0.4, 0]} glow={lt < 1.6 ? 1 : 0.6} />;
    set = <Kitchen t={t} />;
  }
  const sh = shake(t, shot === 3 && lt > 1.6 && lt < 2.0 ? 0.08 : 0.014, 6);
  cam.p = [cam.p[0] + sh[0], cam.p[1] + sh[1], cam.p[2] + sh[2]];

  return (
    <Stage cam={cam} bg="#121a2a" fog={[14, 40]}>
      <ambientLight intensity={0.5} color="#b0c4ff" />
      <directionalLight position={[5, 9, 6]} intensity={1.6} color="#fff3e0" />
      <spotLight position={[1.4, 9, 2]} angle={0.6} penumbra={0.7} intensity={110} distance={20} decay={1.5} color="#ffd9a0" />
      <pointLight position={[-4, 5, 3]} intensity={10} distance={14} color="#4fd2ff" />
      {shot === 2 && <Glow position={[0, 4.85, 0]} color="#7a5cff" size={3} opacity={0.3} />}
      {set}
      <Skeleton pose={pose} />
      {extra}
      <Dust t={t} n={100} box={[12, 9, 8]} center={[0, 4.5, 0]} color="#fff0d0" size={0.03} />
    </Stage>
  );
};

import React, { useMemo } from "react";
import * as THREE from "three";
import { V3, lerp } from "../lib/util";
import { Brain } from "./Brain";

/**
 * "Huesitos": the Hipótesis 404 mascot. A chibi 3D skeleton with big,
 * expressive eyes. Everything is driven by the `pose` prop (frame-driven).
 */
export type Pose = {
  lid?: number; // 0 open .. 1 closed (both)
  lidL?: number;
  lidR?: number;
  lower?: number; // lower lid raise 0..1 (squint / tired)
  look?: [number, number]; // pupils x,y (-1..1)
  lookL?: [number, number];
  lookR?: [number, number];
  pupil?: number; // pupil scale
  red?: number; // bloodshot 0..1
  bags?: number; // dark circles 0..1
  jaw?: number; // 0..1 mouth open
  browL?: number; // -1 angry .. 1 raised
  browR?: number;
  head?: V3; // head rotation
  body?: V3; // whole body rotation
  spine?: number; // forward slump
  armL?: V3;
  armR?: V3;
  elbowL?: number;
  elbowR?: number;
  handL?: V3;
  handR?: V3;
  legs?: boolean;
  sit?: number; // 0 standing .. 1 sitting (hips bent)
  xray?: number; // 0..1 x-ray look
  skull?: number; // skull opacity (to reveal brain)
  brain?: number; // brain visibility 0..1
  brainActivity?: number;
  brainError?: number;
  brainOff?: number;
  brainSleep?: number;
  brainPressure?: number;
  brainT?: number; // time for brain animation
  irisColor?: string;
  legL?: V3; // extra hip rotation (walk)
  legR?: V3;
  kneeL?: number; // extra knee bend (walk)
  kneeR?: number;
  aura?: number; // 0..1 emissive glow on the bones (e.g. golden energy)
  auraColor?: string;
};

const BONE = "#efe5cf";
const DARK = "#1a1020";

const Ball: React.FC<{
  m: THREE.Material;
  p?: V3;
  s?: V3 | number;
  r?: V3;
  seg?: number;
}> = ({ m, p = [0, 0, 0], s = 1, r = [0, 0, 0], seg = 32 }) => (
  <mesh material={m} position={p} rotation={r} scale={s}>
    <sphereGeometry args={[1, seg, Math.round(seg * 0.7)]} />
  </mesh>
);

/** a bone between origin and -len along y, with knobs at ends */
const LongBone: React.FC<{ m: THREE.Material; len: number; r: number }> = ({
  m,
  len,
  r,
}) => (
  <group>
    <mesh material={m} position={[0, -len / 2, 0]}>
      <cylinderGeometry args={[r * 0.8, r * 0.7, len, 14]} />
    </mesh>
    <Ball m={m} p={[0, -0.04, 0]} s={[r * 1.5, r * 1.3, r * 1.4]} seg={14} />
    <Ball m={m} p={[0, -len + 0.03, 0]} s={[r * 1.4, r * 1.2, r * 1.3]} seg={14} />
  </group>
);

const Hand: React.FC<{ m: THREE.Material; side: 1 | -1; rot?: V3 }> = ({
  m,
  side,
  rot = [0, 0, 0],
}) => (
  <group rotation={rot}>
    <Ball m={m} p={[0, -0.1, 0]} s={[0.13, 0.13, 0.06]} seg={14} />
    {[-0.075, -0.025, 0.025, 0.075].map((x, i) => (
      <mesh key={i} material={m} position={[x, -0.29, 0.01]} rotation={[0.15, 0, 0]}>
        <capsuleGeometry args={[0.024, 0.16 - Math.abs(x) * 0.4, 4, 8]} />
      </mesh>
    ))}
    <mesh material={m} position={[side * -0.12, -0.14, 0.04]} rotation={[0, 0, side * 0.8]}>
      <capsuleGeometry args={[0.026, 0.1, 4, 8]} />
    </mesh>
  </group>
);

const Rib: React.FC<{ m: THREE.Material; y: number; R: number; tilt: number }> = ({
  m,
  y,
  R,
  tilt,
}) => {
  const arc = Math.PI * 2 * 0.8;
  const gapCenter = (arc + Math.PI * 2) / 2;
  return (
    <group position={[0, y, -0.05]} rotation={[Math.PI / 2 + tilt, 0, 0]}>
      <mesh material={m} rotation={[0, 0, Math.PI / 2 - gapCenter]} scale={[1, 0.72, 1]}>
        <torusGeometry args={[R, 0.045, 8, 40, arc]} />
      </mesh>
    </group>
  );
};

export const Skeleton: React.FC<{
  pose?: Pose;
  position?: V3;
  rotation?: V3;
  scale?: number;
  ghost?: number; // 0..1 — render as a translucent ghost copy
  holdL?: React.ReactNode; // objects attached to the hands / head / torso
  holdR?: React.ReactNode;
  headWear?: React.ReactNode;
  torsoWear?: React.ReactNode;
  hipWear?: React.ReactNode; // optional outfit slots (pelvis / each thigh / each shin / each upper arm)
  thighWear?: React.ReactNode;
  shinWear?: React.ReactNode;
  armWear?: React.ReactNode;
}> = ({ pose = {}, position = [0, 0, 0], rotation = [0, 0, 0], scale = 1, ghost = 0, holdL, holdR, headWear, torsoWear, hipWear, thighWear, shinWear, armWear }) => {
  const xray = pose.xray ?? 0;
  const bone = useMemo(
    () => new THREE.MeshStandardMaterial({ color: BONE, roughness: 0.55, metalness: 0.02 }),
    [],
  );
  const skullM = useMemo(
    () => new THREE.MeshStandardMaterial({ color: BONE, roughness: 0.5, metalness: 0.02 }),
    [],
  );
  const dark = useMemo(
    () => new THREE.MeshStandardMaterial({ color: DARK, roughness: 0.9 }),
    [],
  );
  const sclera = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.15 }),
    [],
  );
  const iris = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#2fd4ff", roughness: 0.2 }),
    [],
  );
  const pupilM = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#05050a", roughness: 0.1 }),
    [],
  );
  const shine = useMemo(() => new THREE.MeshBasicMaterial({ color: "#ffffff" }), []);
  const bagM = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#3d1f4f",
        transparent: true,
        roughness: 0.9,
        depthWrite: false,
      }),
    [],
  );
  const lidM = useMemo(
    () => new THREE.MeshStandardMaterial({ color: BONE, roughness: 0.5, side: THREE.DoubleSide }),
    [],
  );

  // --- frame-driven material updates
  const g = ghost;
  const aura = pose.aura ?? 0;
  const emis = new THREE.Color(aura > 0 ? (pose.auraColor ?? "#ffb627") : "#39d9ff");
  const boneOpacity = lerp(1, 0.32, xray) * (1 - g * 0.65);
  for (const mm of [bone, lidM]) {
    mm.transparent = boneOpacity < 0.999;
    mm.opacity = boneOpacity;
    mm.depthWrite = boneOpacity > 0.9;
    mm.emissive = emis;
    mm.emissiveIntensity = xray * 0.9 + g * 0.4 + aura * 0.7;
  }
  const so = Math.min(boneOpacity, pose.skull ?? 1);
  skullM.transparent = so < 0.999;
  skullM.opacity = so;
  skullM.depthWrite = so > 0.9;
  skullM.emissive = emis;
  skullM.emissiveIntensity = xray * 0.9 + g * 0.4 + aura * 0.7;
  const red = pose.red ?? 0;
  sclera.color = new THREE.Color("#ffffff").lerp(new THREE.Color("#ff9a9a"), red * 0.75);
  sclera.emissive = new THREE.Color("#ff2020");
  sclera.emissiveIntensity = red * 0.12;
  iris.color = new THREE.Color(pose.irisColor ?? "#2fd4ff");
  iris.emissive = new THREE.Color(pose.irisColor ?? "#2fd4ff");
  iris.emissiveIntensity = 0.35;
  bagM.opacity = (pose.bags ?? 0) * 0.85;
  for (const mm of [sclera, iris, pupilM, dark]) {
    mm.transparent = g > 0;
    mm.opacity = 1 - g * 0.65;
  }

  const lidBase = pose.lid ?? 0;
  const lidL = pose.lidL ?? lidBase;
  const lidR = pose.lidR ?? lidBase;
  const lower = pose.lower ?? 0;
  const pupil = pose.pupil ?? 1;
  const jaw = pose.jaw ?? 0;
  const sit = pose.sit ?? 0;

  const Eye = (side: 1 | -1) => {
    const lid = side === -1 ? lidL : lidR;
    const lk = (side === -1 ? pose.lookL : pose.lookR) ?? pose.look ?? [0, 0];
    const brow = side === -1 ? (pose.browL ?? 0) : (pose.browR ?? 0);
    return (
      <group position={[side * 0.37, -0.02, 0.66]}>
        {/* socket shadow */}
        <Ball m={dark} p={[0, 0, -0.06]} s={[0.43, 0.43, 0.2]} />
        {/* eyeball */}
        <Ball m={sclera} s={0.355} seg={40} />
        <group rotation={[-lk[1] * 0.45, lk[0] * 0.5, 0]}>
          <Ball m={iris} p={[0, 0, 0.305]} s={[0.19, 0.19, 0.06]} />
          <Ball m={pupilM} p={[0, 0, 0.335]} s={[0.1 * pupil, 0.1 * pupil, 0.04]} />
          <Ball m={shine} p={[0.07, 0.08, 0.36]} s={0.04} seg={12} />
          <Ball m={shine} p={[-0.05, -0.06, 0.36]} s={0.018} seg={10} />
        </group>
        {/* upper lid */}
        <mesh material={lidM} rotation={[lerp(-0.62, 1.62, lid), 0, 0]}>
          <sphereGeometry args={[0.372, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2]} />
        </mesh>
        {/* lower lid */}
        <mesh material={lidM} rotation={[lerp(0.7, -0.35, lower), 0, 0]}>
          <sphereGeometry args={[0.37, 40, 20, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
        </mesh>
        {/* dark circles */}
        <Ball m={bagM} p={[0, -0.27, 0.12]} s={[0.3, 0.1, 0.22]} />
        {/* brow ridge */}
        <mesh
          material={skullM}
          position={[side * 0.02, 0.42 + brow * 0.06, 0.12]}
          rotation={[0.25, 0, Math.PI / 2 + side * brow * 0.35]}
        >
          <capsuleGeometry args={[0.065, 0.36, 6, 12]} />
        </mesh>
      </group>
    );
  };

  const teeth = (y: number, z: number, n: number, w: number, up: boolean) =>
    Array.from({ length: n }).map((_, i) => {
      const a = ((i - (n - 1) / 2) / n) * 1.6;
      return (
        <mesh
          key={i}
          material={bone}
          position={[Math.sin(a) * w, y, z * Math.cos(a) - 0.02]}
          rotation={[0, a, 0]}
        >
          <boxGeometry args={[0.085, up ? 0.13 : 0.11, 0.07]} />
        </mesh>
      );
    });

  const legs = pose.legs ?? true;
  const ribs = [0, 1, 2, 3, 4, 5].map((i) => (
    <Rib key={i} m={bone} y={3.35 - i * 0.17} R={0.42 + Math.sin((i / 5) * Math.PI) * 0.12} tilt={0.25} />
  ));

  return (
    <group position={position} rotation={rotation} scale={scale}>
      <group rotation={pose.body ?? [0, 0, 0]}>
        {/* pelvis */}
        <group position={[0, 1.75 - sit * 0.55, 0]}>
          <mesh material={bone} rotation={[Math.PI / 2 - 0.3, 0, 0]} scale={[1.15, 0.8, 1]}>
            <torusGeometry args={[0.32, 0.1, 10, 28]} />
          </mesh>
          {hipWear}
          {legs &&
            ([-1, 1] as const).map((s) => (
              <group key={s} position={[s * 0.27, -0.05, 0]} rotation={[-sit * 1.5 + ((s === -1 ? pose.legL : pose.legR)?.[0] ?? 0), (s === -1 ? pose.legL : pose.legR)?.[1] ?? 0, s * 0.04 + ((s === -1 ? pose.legL : pose.legR)?.[2] ?? 0)]}>
                <Ball m={bone} s={0.11} seg={14} />
                <LongBone m={bone} len={0.85} r={0.075} />
                {thighWear}
                <group position={[0, -0.85, 0]} rotation={[sit * 1.5 + ((s === -1 ? pose.kneeL : pose.kneeR) ?? 0), 0, 0]}>
                  <LongBone m={bone} len={0.8} r={0.065} />
                  {shinWear}
                  <mesh material={bone} position={[0, -0.84, 0.1]}>
                    <boxGeometry args={[0.18, 0.08, 0.36]} />
                  </mesh>
                </group>
              </group>
            ))}
        </group>
        {/* upper body pivots at the lumbar spine */}
        <group position={[0, 1.85 - sit * 0.55, 0]} rotation={[pose.spine ?? 0, 0, 0]}>
          <group position={[0, -1.85, 0]}>
            {/* spine */}
            {Array.from({ length: 9 }).map((_, i) => (
              <mesh key={i} material={bone} position={[0, 1.9 + i * 0.2, -0.32 + Math.sin(i / 3) * 0.04]}>
                <cylinderGeometry args={[0.09, 0.1, 0.14, 12]} />
              </mesh>
            ))}
            {ribs}
            {torsoWear}
            <mesh material={bone} position={[0, 2.98, 0.4]} rotation={[-0.2, 0, 0]}>
              <boxGeometry args={[0.13, 0.75, 0.06]} />
            </mesh>
            {/* clavicles */}
            {([-1, 1] as const).map((s) => (
              <mesh
                key={s}
                material={bone}
                position={[s * 0.38, 3.5, 0.12]}
                rotation={[0, s * 0.3, Math.PI / 2 + s * -0.12]}
              >
                <capsuleGeometry args={[0.045, 0.6, 4, 10]} />
              </mesh>
            ))}
            {/* arms */}
            {([-1, 1] as const).map((s) => {
              const arm = (s === -1 ? pose.armL : pose.armR) ?? [0, 0, s * 0.12];
              const elbow = (s === -1 ? pose.elbowL : pose.elbowR) ?? -0.15;
              const hand = (s === -1 ? pose.handL : pose.handR) ?? [0, 0, 0];
              return (
                <group key={s} position={[s * 0.75, 3.45, 0]} rotation={arm}>
                  <Ball m={bone} s={0.12} seg={14} />
                  <LongBone m={bone} len={0.92} r={0.07} />
                  {armWear}
                  <group position={[0, -0.92, 0]} rotation={[elbow, 0, 0]}>
                    <Ball m={bone} s={0.085} seg={14} />
                    <group position={[0.03, 0, 0]}>
                      <LongBone m={bone} len={0.82} r={0.045} />
                    </group>
                    <group position={[-0.03, 0, 0]}>
                      <LongBone m={bone} len={0.82} r={0.04} />
                    </group>
                    <group position={[0, -0.84, 0]}>
                      <Hand m={bone} side={s} rot={hand} />
                      {s === -1 ? holdL : holdR}
                    </group>
                  </group>
                </group>
              );
            })}
            {/* neck */}
            {[0, 1, 2].map((i) => (
              <mesh key={i} material={bone} position={[0, 3.62 + i * 0.13, -0.15]}>
                <cylinderGeometry args={[0.1, 0.11, 0.09, 12]} />
              </mesh>
            ))}
            {/* head */}
            <group position={[0, 3.95, -0.1]} rotation={pose.head ?? [0, 0, 0]}>
              <group position={[0, 0.78, 0.1]}>
                {/* brain lives inside the skull */}
                {(pose.brain ?? 0) > 0.001 && (
                  <group position={[0, 0.2, -0.08]} scale={0.78}>
                    <Brain
                      t={pose.brainT ?? 0}
                      visible={pose.brain ?? 0}
                      activity={pose.brainActivity ?? 1}
                      error={pose.brainError ?? 0}
                      off={pose.brainOff ?? 0}
                      sleep={pose.brainSleep ?? 0}
                      pressure={pose.brainPressure ?? 0}
                    />
                  </group>
                )}
                {/* cranium */}
                <Ball m={skullM} p={[0, 0.18, -0.06]} s={[1, 0.95, 1]} seg={56} />
                {/* face */}
                <Ball m={skullM} p={[0, -0.28, 0.2]} s={[0.8, 0.55, 0.7]} seg={48} />
                {/* cheekbones */}
                {([-1, 1] as const).map((s) => (
                  <Ball key={s} m={skullM} p={[s * 0.62, -0.33, 0.42]} s={[0.24, 0.15, 0.2]} />
                ))}
                {Eye(-1)}
                {Eye(1)}
                {headWear}
                {/* nose */}
                {([-1, 1] as const).map((s) => (
                  <Ball
                    key={s}
                    m={dark}
                    p={[s * 0.065, -0.42, 0.9]}
                    s={[0.06, 0.11, 0.04]}
                    r={[0, 0, s * -0.35]}
                  />
                ))}
                {/* mouth cavity */}
                <Ball m={dark} p={[0, -0.79 - jaw * 0.12, 0.55]} s={[0.36, 0.07 + jaw * 0.22, 0.25]} />
                {teeth(-0.72, 0.78, 8, 0.42, true)}
                {/* jaw */}
                <group position={[0, -0.5, -0.15]} rotation={[jaw * 0.55, 0, 0]}>
                  <Ball m={skullM} p={[0, -0.37, 0.52]} s={[0.5, 0.15, 0.44]} />
                  {teeth(-0.27, 0.93, 8, 0.42, false)}
                </group>
              </group>
            </group>
          </group>
        </group>
      </group>
    </group>
  );
};

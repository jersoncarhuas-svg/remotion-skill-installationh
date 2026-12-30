import React, { useMemo } from "react";
import * as THREE from "three";
import { random } from "remotion";
import { V3, clamp01 } from "../../lib/util";

/** horizontal wind / speed streaks moving along dir (+1 = +x) */
export const Streaks: React.FC<{ t: number; n?: number; box?: V3; center?: V3; speed?: number; len?: number; color?: string; opacity?: number; seed?: string }> = ({
  t, n = 160, box = [80, 30, 40], center = [0, 10, 0], speed = 60, len = 6, color = "#e8f4ff", opacity = 0.6, seed = "k",
}) => {
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 6), 3));
    return g;
  }, [n]);
  const p = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < n; i++) {
    const rx = random(`${seed}x${i}`), ry = random(`${seed}y${i}`), rz = random(`${seed}z${i}`), rs = random(`${seed}s${i}`);
    const L = box[0];
    const x = ((((rx * L + t * speed * (0.6 + rs * 0.8)) % L) + L) % L) - L / 2;
    const y = center[1] + (ry - 0.5) * box[1];
    const z = center[2] + (rz - 0.5) * box[2];
    const l = len * (0.5 + rs) * Math.sign(speed);
    p.setXYZ(i * 2, center[0] + x, y, z);
    p.setXYZ(i * 2 + 1, center[0] + x - l, y, z);
  }
  p.needsUpdate = true;
  return (
    <lineSegments geometry={geo}>
      <lineBasicMaterial color={color} transparent opacity={opacity} depthWrite={false} blending={THREE.AdditiveBlending} />
    </lineSegments>
  );
};

/** expanding shockwave ring */
export const Ring: React.FC<{ k: number; position?: V3; rotation?: V3; r0?: number; r1?: number; color?: string; width?: number }> = ({
  k, position = [0, 0, 0], rotation = [-Math.PI / 2, 0, 0], r0 = 0.2, r1 = 10, color = "#ffffff", width = 0.08,
}) => {
  if (k <= 0 || k >= 1) return null;
  const r = r0 + (r1 - r0) * (1 - Math.pow(1 - k, 2.2));
  return (
    <mesh position={position} rotation={rotation}>
      <ringGeometry args={[r * (1 - width), r, 128]} />
      <meshBasicMaterial color={color} transparent opacity={(1 - k) * 0.9} side={THREE.DoubleSide} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
    </mesh>
  );
};

/** Mach cone pointing along +x, apex at origin */
export const MachCone: React.FC<{ k: number; t: number; position?: V3; len?: number }> = ({ k, t, position = [0, 0, 0], len = 6 }) => {
  if (k <= 0.01) return null;
  return (
    <group position={position}>
      {[0, 1, 2].map((i) => {
        const ph = (t * 2.2 + i / 3) % 1;
        const L = len * (0.6 + ph * 0.6);
        return (
          <mesh key={i} position={[-L / 2 + 0.6, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <coneGeometry args={[L * 0.55, L, 48, 1, true]} />
            <meshBasicMaterial color="#cfefff" transparent opacity={k * 0.22 * (1 - ph)} side={THREE.DoubleSide} depthWrite={false} blending={THREE.AdditiveBlending} />
          </mesh>
        );
      })}
    </group>
  );
};

/** big glowing 3D arrow pointing +x (use rotation to aim) */
export const Arrow3D: React.FC<{ position?: V3; rotation?: V3; scale?: number; color?: string; o?: number }> = ({ position, rotation, scale = 1, color = "#FF3B4E", o = 1 }) => (
  <group position={position} rotation={rotation} scale={scale}>
    <mesh position={[-1.1, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
      <boxGeometry args={[0.7, 2.6, 0.3]} />
      <meshBasicMaterial color={color} transparent opacity={o} toneMapped={false} />
    </mesh>
    <mesh position={[0.9, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
      <coneGeometry args={[1.1, 1.6, 3]} />
      <meshBasicMaterial color={color} transparent opacity={o} toneMapped={false} />
    </mesh>
  </group>
);

/** speed bar pillar with glowing cap */
export const Pillar: React.FC<{ x: number; h: number; color: string; w?: number }> = ({ x, h, color, w = 3 }) => (
  <group position={[x, 0, 0]}>
    <mesh position={[0, Math.max(0.01, h) / 2, 0]}>
      <boxGeometry args={[w, Math.max(0.01, h), w]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.55} roughness={0.35} metalness={0.2} />
    </mesh>
    <mesh position={[0, h + 0.06, 0]}>
      <boxGeometry args={[w * 1.08, 0.12, w * 1.08]} />
      <meshBasicMaterial color="#ffffff" toneMapped={false} />
    </mesh>
  </group>
);

/** ice ground + chunks for the pole */
export const IceField: React.FC<{ seed?: string }> = ({ seed = "ice" }) => {
  const chunks = useMemo(
    () =>
      Array.from({ length: 40 }).map((_, i) => {
        const a = random(`${seed}a${i}`) * Math.PI * 2, r = 12 + random(`${seed}r${i}`) * 90;
        return { p: [Math.cos(a) * r, 0, Math.sin(a) * r - 20] as V3, s: 1 + random(`${seed}s${i}`) * 6, rot: random(`${seed}o${i}`) * 6 };
      }),
    [seed],
  );
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[400, 64]} />
        <meshStandardMaterial color="#e6f2ff" roughness={0.55} metalness={0.05} />
      </mesh>
      {chunks.map((c, i) => (
        <mesh key={i} position={[c.p[0], c.s * 0.25, c.p[2]]} rotation={[0.3, c.rot, 0.2]} scale={[c.s, c.s * 0.6, c.s * 0.9]}>
          <icosahedronGeometry args={[1, 0]} />
          <meshStandardMaterial color={i % 3 ? "#d8ecff" : "#bfe3ff"} roughness={0.3} metalness={0.05} flatShading />
        </mesh>
      ))}
    </group>
  );
};

/** waving flag on a pole */
export const Flag: React.FC<{ position: V3; t: number; color?: string; wind?: number }> = ({ position, t, color = "#FFE14D", wind = 0.3 }) => {
  const geo = useMemo(() => new THREE.PlaneGeometry(1.6, 1, 16, 4), []);
  const base = useMemo(() => Float32Array.from(geo.attributes.position.array as Float32Array), [geo]);
  const p = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = base[i * 3] + 0.8;
    p.setZ(i, Math.sin(x * 4 - t * 6) * 0.12 * x * wind * 2);
  }
  p.needsUpdate = true;
  geo.computeVertexNormals();
  return (
    <group position={position}>
      <mesh position={[0, 1.5, 0]}>
        <cylinderGeometry args={[0.04, 0.04, 3, 8]} />
        <meshStandardMaterial color="#cfd3d8" metalness={0.7} roughness={0.3} />
      </mesh>
      <mesh geometry={geo} position={[0.8, 2.5, 0]}>
        <meshStandardMaterial color={color} side={THREE.DoubleSide} roughness={0.7} />
      </mesh>
    </group>
  );
};

export const fade = (t: number, a: number, b: number, f = 0.25) => clamp01((t - a) / f) * clamp01((b - t) / f);

import React, { useMemo } from "react";
import * as THREE from "three";
import { random } from "remotion";
import { V3 } from "../lib/util";

export const Std: React.FC<{
  c: string;
  r?: number;
  m?: number;
  e?: string;
  ei?: number;
  o?: number;
}> = ({ c, r = 0.7, m = 0, e, ei = 0, o = 1 }) => (
  <meshStandardMaterial
    color={c}
    roughness={r}
    metalness={m}
    emissive={e ?? "#000000"}
    emissiveIntensity={ei}
    transparent={o < 1}
    opacity={o}
  />
);

/** Wall clock. `hours` drives the hands (can spin fast). */
export const Clock: React.FC<{ hours: number; position?: V3; scale?: number; glow?: number; melt?: number }> = ({
  hours,
  position = [0, 0, 0],
  scale = 1,
  glow = 1,
  melt = 0,
}) => {
  const hAng = -(hours / 12) * Math.PI * 2;
  const mAng = -(hours % 1) * Math.PI * 2;
  return (
    <group position={position} scale={[scale, scale * (1 + melt * 0.5), scale]}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[1, 1, 0.12, 64]} />
        <Std c="#f4ecd8" r={0.4} e="#fff3c4" ei={0.25 * glow} />
      </mesh>
      <mesh position={[0, 0, -0.02]}>
        <torusGeometry args={[1.02, 0.08, 16, 64]} />
        <Std c="#1b1b2b" r={0.3} m={0.6} />
      </mesh>
      {Array.from({ length: 12 }).map((_, i) => {
        const a = (i / 12) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.sin(a) * 0.82, Math.cos(a) * 0.82, 0.07]} rotation={[0, 0, -a]}>
            <boxGeometry args={[0.05, i % 3 === 0 ? 0.2 : 0.1, 0.02]} />
            <Std c="#20202c" />
          </mesh>
        );
      })}
      <group rotation={[0, 0, hAng]} position={[0, 0, 0.09]}>
        <mesh position={[0, 0.25, 0]}>
          <boxGeometry args={[0.07, 0.5, 0.02]} />
          <Std c="#111" />
        </mesh>
      </group>
      <group rotation={[0, 0, mAng]} position={[0, 0, 0.1]}>
        <mesh position={[0, 0.36, 0]}>
          <boxGeometry args={[0.04, 0.72, 0.02]} />
          <Std c="#e02a3a" e="#ff1a2a" ei={0.6} />
        </mesh>
      </group>
      <mesh position={[0, 0, 0.12]}>
        <sphereGeometry args={[0.06, 16, 12]} />
        <Std c="#e02a3a" />
      </mesh>
    </group>
  );
};

export const Mug: React.FC<{ position?: V3; rotation?: V3; fill?: number; color?: string; scale?: number }> = ({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  fill = 0.7,
  color = "#e8533a",
  scale = 1,
}) => (
  <group position={position} rotation={rotation} scale={scale}>
    <mesh position={[0, 0.2, 0]}>
      <cylinderGeometry args={[0.16, 0.14, 0.4, 32, 1, true]} />
      <meshStandardMaterial color={color} roughness={0.35} side={THREE.DoubleSide} />
    </mesh>
    <mesh position={[0, 0.005, 0]}>
      <cylinderGeometry args={[0.14, 0.14, 0.01, 32]} />
      <Std c={color} />
    </mesh>
    <mesh position={[0.17, 0.2, 0]} rotation={[0, 0, 0]}>
      <torusGeometry args={[0.09, 0.025, 10, 24, Math.PI]} />
      <Std c={color} />
    </mesh>
    <mesh position={[0, 0.02 + 0.37 * fill, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[0.15, 32]} />
      <Std c="#3b1f12" r={0.15} />
    </mesh>
  </group>
);

/** drifting dust / floating particles, deterministic */
export const Dust: React.FC<{
  t: number;
  n?: number;
  box?: V3;
  center?: V3;
  color?: string;
  size?: number;
  speed?: number;
  opacity?: number;
  seed?: string;
}> = ({ t, n = 120, box = [10, 10, 10], center = [0, 3, 0], color = "#cfe8ff", size = 0.035, speed = 0.15, opacity = 0.8, seed = "d" }) => {
  const base = useMemo(
    () =>
      Array.from({ length: n }).map((_, i) => [
        random(`${seed}x${i}`),
        random(`${seed}y${i}`),
        random(`${seed}z${i}`),
        random(`${seed}s${i}`),
      ]),
    [n, seed],
  );
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    return g;
  }, [n]);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  base.forEach(([x, y, z, s], i) => {
    const yy = ((y + t * speed * (0.4 + s)) % 1) - 0.5;
    pos.setXYZ(
      i,
      center[0] + (x - 0.5) * box[0] + Math.sin(t * 0.7 + s * 20) * 0.15,
      center[1] + yy * box[1],
      center[2] + (z - 0.5) * box[2],
    );
  });
  pos.needsUpdate = true;
  return (
    <points geometry={geo}>
      <pointsMaterial
        color={color}
        size={size}
        sizeAttenuation
        transparent
        opacity={opacity}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
};

/** soft glow sprite (fake bloom) */
export const Glow: React.FC<{ position?: V3; color?: string; size?: number; opacity?: number }> = ({
  position = [0, 0, 0],
  color = "#ffffff",
  size = 1,
  opacity = 1,
}) => {
  const tex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d")!;
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, "rgba(255,255,255,1)");
    gr.addColorStop(0.25, "rgba(255,255,255,0.45)");
    gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c);
    return t;
  }, []);
  return (
    <sprite position={position} scale={[size, size, size]}>
      <spriteMaterial
        map={tex}
        color={color}
        transparent
        opacity={opacity}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </sprite>
  );
};

/** Bedroom set: floor, walls, moonlit window, bed, nightstand + lamp */
export const Bedroom: React.FC<{ t: number; warp?: number; lamp?: number }> = ({ t, warp = 0, lamp = 1 }) => (
  <group>
    <WarpPlane w={30} h={20} position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} color="#2a1d2a" t={t} warp={warp * 0.4} />
    <WarpPlane w={30} h={16} position={[0, 8, -6]} color="#1a2140" t={t} warp={warp} />
    <WarpPlane w={20} h={16} position={[-8, 8, 2]} rotation={[0, Math.PI / 2, 0]} color="#161b36" t={t + 3} warp={warp} />
    {/* window */}
    <group position={[3.6, 5.2, -5.9]}>
      <mesh>
        <planeGeometry args={[3.2, 3.6]} />
        <meshBasicMaterial color="#7fa8ff" />
      </mesh>
      <mesh position={[0, 0, 0.02]}>
        <boxGeometry args={[0.12, 3.6, 0.05]} />
        <Std c="#0d1020" />
      </mesh>
      <mesh position={[0, 0, 0.02]}>
        <boxGeometry args={[3.2, 0.12, 0.05]} />
        <Std c="#0d1020" />
      </mesh>
      <mesh position={[0.7, 0.8, 0.01]}>
        <circleGeometry args={[0.45, 40]} />
        <meshBasicMaterial color="#fffbe8" />
      </mesh>
      <Glow position={[0.7, 0.8, 0.3]} color="#bcd4ff" size={4} opacity={0.6} />
    </group>
    {/* bed */}
    <group position={[-2.6, 0, -2.5]}>
      <mesh position={[0, 0.45, 0]}>
        <boxGeometry args={[3.2, 0.9, 5]} />
        <Std c="#3b2a4a" />
      </mesh>
      <mesh position={[0, 1.0, 0.3]}>
        <boxGeometry args={[3.1, 0.3, 4.2]} />
        <Std c="#4c5bd4" r={0.9} />
      </mesh>
      <mesh position={[0, 1.25, -1.9]} scale={[1.2, 0.35, 0.6]}>
        <sphereGeometry args={[1, 32, 20]} />
        <Std c="#e9e6f5" r={0.95} />
      </mesh>
      <mesh position={[0, 1.6, -2.55]}>
        <boxGeometry args={[3.4, 3.2, 0.25]} />
        <Std c="#2b1c30" />
      </mesh>
    </group>
    {/* nightstand + lamp */}
    <group position={[0.4, 0, -4.4]}>
      <mesh position={[0, 0.6, 0]}>
        <boxGeometry args={[1.1, 1.2, 1]} />
        <Std c="#3a2632" />
      </mesh>
      <mesh position={[0, 1.6, 0]}>
        <cylinderGeometry args={[0.25, 0.4, 0.55, 24]} />
        <Std c="#ffcf8a" e="#ffb347" ei={1.6 * lamp} />
      </mesh>
      <Glow position={[0, 1.6, 0.2]} color="#ffb347" size={2.5 * lamp} opacity={0.7 * lamp} />
    </group>
  </group>
);

/** plane whose vertices wobble (hallucination warp) */
export const WarpPlane: React.FC<{
  w: number;
  h: number;
  position?: V3;
  rotation?: V3;
  color: string;
  t: number;
  warp: number;
  emissive?: string;
  ei?: number;
}> = ({ w, h, position, rotation, color, t, warp, emissive, ei = 0 }) => {
  const geo = useMemo(() => new THREE.PlaneGeometry(w, h, 48, 32), [w, h]);
  const base = useMemo(() => Float32Array.from(geo.attributes.position.array), [geo]);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = base[i * 3];
    const y = base[i * 3 + 1];
    const z = warp * (Math.sin(x * 0.7 + t * 2.2) * 0.6 + Math.sin(y * 0.9 - t * 1.7) * 0.5);
    pos.setXYZ(i, x + warp * Math.sin(y * 0.8 + t * 1.3) * 0.3, y, z);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return (
    <mesh geometry={geo} position={position} rotation={rotation}>
      <meshStandardMaterial color={color} roughness={0.85} emissive={emissive ?? color} emissiveIntensity={emissive ? ei : 0.35} />
    </mesh>
  );
};

/** Shadow figure hallucination */
export const ShadowFigure: React.FC<{ position: V3; t: number; opacity: number; scale?: number; seed?: number }> = ({
  position,
  t,
  opacity,
  scale = 1,
  seed = 0,
}) => {
  const sway = Math.sin(t * 1.3 + seed) * 0.08;
  return (
    <group position={position} scale={[scale, scale * (1 + Math.sin(t * 2 + seed) * 0.04), scale]} rotation={[0, 0, sway]}>
      <mesh position={[0, 2.2, 0]}>
        <capsuleGeometry args={[0.55, 3.2, 8, 20]} />
        <meshBasicMaterial color="#030006" transparent opacity={opacity * 0.92} />
      </mesh>
      <mesh position={[0, 4.55, 0]}>
        <sphereGeometry args={[0.55, 24, 16]} />
        <meshBasicMaterial color="#030006" transparent opacity={opacity * 0.92} />
      </mesh>
      {[-0.18, 0.18].map((x) => (
        <group key={x}>
          <mesh position={[x, 4.6, 0.5]}>
            <sphereGeometry args={[0.06, 12, 8]} />
            <meshBasicMaterial color="#ff2340" transparent opacity={opacity} />
          </mesh>
          <Glow position={[x, 4.6, 0.6]} color="#ff1030" size={0.7} opacity={opacity * 0.9} />
        </group>
      ))}
    </group>
  );
};

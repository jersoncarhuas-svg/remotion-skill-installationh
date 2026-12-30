import React, { useMemo } from "react";
import * as THREE from "three";
import { V3 } from "../../lib/util";

/**
 * Ocean surface with a travelling wave wall along +z (toward the coast at z>0).
 * front: z position of the crest; amp: crest height (m).
 */
export const Ocean: React.FC<{ t: number; front: number; amp: number; size?: [number, number]; center?: V3; curl?: number }> = ({
  t, front, amp, size = [400, 300], center = [0, 0, -60], curl = 0,
}) => {
  const SX = 150, SZ = 170;
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(size[0], size[1], SX, SZ);
    g.rotateX(-Math.PI / 2);
    g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3));
    return g;
  }, []);
  const base = useMemo(() => Float32Array.from(geo.attributes.position.array as Float32Array), [geo]);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const col = geo.attributes.color as THREE.BufferAttribute;
  const deep = new THREE.Color("#0b3a63"), mid = new THREE.Color("#1f78a8"), foam = new THREE.Color("#eaf6ff");
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = base[i * 3] + center[0], z = base[i * 3 + 2] + center[2];
    const dz = z - front;
    // wall: steep front (toward +z), long back slope
    const prof = dz > 0 ? Math.exp(-(dz * dz) / (2 * 9 * 9)) : Math.exp(-(dz * dz) / (2 * 38 * 38));
    const var1 = 1 + 0.18 * Math.sin(x * 0.045 + 1.3) + 0.1 * Math.sin(x * 0.11 + t);
    const ripple = Math.sin(x * 0.35 + t * 2.1) * 0.25 + Math.sin(z * 0.27 - t * 2.7 + x * 0.1) * 0.3 + Math.sin(x * 0.9 - z * 0.7 + t * 4) * 0.08;
    let y = amp * prof * var1 + ripple;
    let xx = base[i * 3];
    let zz = base[i * 3 + 2];
    // curling lip leans forward near the crest
    if (curl > 0 && dz > -6 && dz < 14) zz += curl * prof * prof * 10;
    pos.setXYZ(i, xx, y, zz);
    const h = Math.min(1, Math.max(0, y / Math.max(1, amp)));
    const f = Math.min(1, Math.max(0, (h - 0.72) * 3.5)) + Math.max(0, ripple - 0.4) * 0.6;
    c.copy(deep).lerp(mid, Math.min(1, h * 1.3)).lerp(foam, Math.min(1, f));
    col.setXYZ(i, c.r, c.g, c.b);
  }
  pos.needsUpdate = true;
  col.needsUpdate = true;
  geo.computeVertexNormals();
  return (
    <mesh geometry={geo} position={center}>
      <meshStandardMaterial vertexColors roughness={0.25} metalness={0.15} />
    </mesh>
  );
};

/** spray particles above a crest line */
export const Spray: React.FC<{ t: number; z: number; y: number; width?: number; n?: number; o?: number }> = ({ t, z, y, width = 300, n = 500, o = 1 }) => {
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    return g;
  }, [n]);
  const p = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < n; i++) {
    const a = Math.sin(i * 12.9898) * 43758.5453, r = a - Math.floor(a);
    const b = Math.sin(i * 78.233) * 12345.678, s = b - Math.floor(b);
    const ph = (t * (0.6 + s) + r) % 1;
    p.setXYZ(i, (r - 0.5) * width, y + ph * 14 * (0.5 + s), z + ph * 10 * s - 3);
  }
  p.needsUpdate = true;
  return (
    <points geometry={geo}>
      <pointsMaterial color="#f2fbff" size={0.9} transparent opacity={0.75 * o} depthWrite={false} />
    </points>
  );
};

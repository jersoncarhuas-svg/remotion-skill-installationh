import React, { useMemo } from "react";
import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { random } from "remotion";
import { lerp } from "../lib/util";

const folds = (x: number, y: number, z: number) => {
  const f =
    Math.sin(9 * x + 2.3 * Math.sin(7 * z)) *
    Math.sin(9 * y + 1.7 * Math.sin(6 * x)) *
    Math.sin(9 * z + 2.0 * Math.sin(5 * y));
  return 1 - Math.abs(f);
};

const makeHemisphere = () => {
  const g = mergeVertices(new THREE.IcosahedronGeometry(1, 6));
  const pos = g.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n = v.clone().normalize();
    const d = 1 + 0.13 * Math.pow(folds(n.x, n.y, n.z), 4) - 0.05;
    v.copy(n).multiplyScalar(d);
    // flatten inner (medial) side
    if (v.x < -0.55) v.x = -0.55 + (v.x + 0.55) * 0.25;
    pos.setXYZ(i, v.x * 0.55, v.y * 0.62, v.z * 0.82);
  }
  g.computeVertexNormals();
  return g;
};

type Node = { p: THREE.Vector3 };

/** Stylised brain with folds, neurons and travelling signals. All frame-driven. */
export const Brain: React.FC<{
  t: number; // seconds
  visible?: number;
  activity?: number; // pulse speed / count
  error?: number; // misfiring (red, fizzling) 0..1
  off?: number; // regions switching off 0..1 (microsleep)
  sleep?: number; // slow waves / calm blue 0..1
  pressure?: number; // purple sleep pressure glow 0..1
}> = ({ t, visible = 1, activity = 1, error = 0, off = 0, sleep = 0, pressure = 0 }) => {
  const geo = useMemo(makeHemisphere, []);
  const mat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#ff8fb6",
        roughness: 0.42,
        metalness: 0.05,
        transparent: true,
      }),
    [],
  );
  const nodes = useMemo<Node[]>(() => {
    const out: Node[] = [];
    for (let i = 0; i < 70; i++) {
      const u = random(`n${i}a`) * Math.PI * 2;
      const w = random(`n${i}b`) * 2 - 1;
      const r = 0.55 + random(`n${i}c`) * 0.45;
      const s = Math.sqrt(1 - w * w);
      out.push({
        p: new THREE.Vector3(Math.cos(u) * s * 1.05 * r, w * 0.62 * r + 0.05, Math.sin(u) * s * 0.82 * r),
      });
    }
    return out;
  }, []);
  const edges = useMemo(() => {
    const e: [number, number][] = [];
    nodes.forEach((a, i) => {
      const near = nodes
        .map((b, j) => ({ j, d: a.p.distanceTo(b.p) }))
        .filter((x) => x.j !== i)
        .sort((x, y) => x.d - y.d)
        .slice(0, 2);
      near.forEach((n) => e.push([i, n.j]));
    });
    return e;
  }, [nodes]);
  const lineGeo = useMemo(() => {
    const arr = new Float32Array(edges.length * 6);
    edges.forEach(([a, b], k) => {
      arr.set([...nodes[a].p.toArray(), ...nodes[b].p.toArray()], k * 6);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(arr, 3));
    return g;
  }, [edges, nodes]);

  const offRegion = (p: THREE.Vector3) => (off > 0 ? (p.x + 1.1) / 2.2 < off * 1.1 : false);

  // colours
  const base = new THREE.Color("#ff8fb6")
    .lerp(new THREE.Color("#5f6aa8"), sleep * 0.7)
    .lerp(new THREE.Color("#3a2f40"), off * 0.85)
    .lerp(new THREE.Color("#b46bff"), pressure * 0.6);
  mat.color = base;
  mat.emissive = new THREE.Color("#ff2d78")
    .lerp(new THREE.Color("#2a7bff"), sleep)
    .lerp(new THREE.Color("#9b3dff"), pressure);
  const slowWave = 0.5 + 0.5 * Math.sin(t * Math.PI * 2 * 0.9);
  mat.emissiveIntensity =
    (0.18 + 0.08 * Math.sin(t * 8) * activity) * (1 - off * 0.8) +
    sleep * slowWave * 0.55 +
    pressure * (0.5 + 0.3 * Math.sin(t * 6));
  mat.opacity = visible;

  const pulses: React.ReactNode[] = [];
  const nP = Math.round(lerp(10, 46, Math.min(1, activity)));
  for (let k = 0; k < nP; k++) {
    const [a, b] = edges[(k * 7) % edges.length];
    const speed = (0.6 + random(`ps${k}`) * 0.8) * lerp(0.25, 1.6, Math.min(activity, 1));
    let ph = (t * speed + random(`po${k}`)) % 1;
    const misfire = random(`pm${k}`) < error * 0.65;
    if (misfire) ph = Math.min(ph, 0.35 + random(`pq${k}`) * 0.3);
    const p = nodes[a].p.clone().lerp(nodes[b].p, ph);
    if (offRegion(p)) continue;
    const fade = misfire ? Math.max(0, 1 - ph * 2.5) * (0.5 + 0.5 * Math.sin(t * 40 + k)) : 1;
    const col = misfire ? "#ff2a2a" : sleep > 0.5 ? "#7fc7ff" : "#fff6a0";
    pulses.push(
      <mesh key={k} position={p} scale={0.045 * (0.6 + fade * 0.6)}>
        <sphereGeometry args={[1, 10, 8]} />
        <meshBasicMaterial color={col} transparent opacity={fade * visible} />
      </mesh>,
    );
  }

  return (
    <group>
      <mesh geometry={geo} material={mat} position={[0.3, 0, 0]} />
      <mesh geometry={geo} material={mat} position={[-0.3, 0, 0]} scale={[-1, 1, 1]} />
      {/* cerebellum + stem */}
      <mesh material={mat} position={[0, -0.5, -0.55]} scale={[0.5, 0.25, 0.3]}>
        <sphereGeometry args={[1, 32, 24]} />
      </mesh>
      <mesh material={mat} position={[0, -0.75, -0.3]} rotation={[0.3, 0, 0]}>
        <cylinderGeometry args={[0.12, 0.08, 0.5, 16]} />
      </mesh>
      {/* neural network */}
      <lineSegments geometry={lineGeo}>
        <lineBasicMaterial
          color={sleep > 0.5 ? "#5fb3ff" : "#ffd1e6"}
          transparent
          opacity={0.35 * visible * (1 - off * 0.7)}
        />
      </lineSegments>
      {nodes.map((n, i) =>
        offRegion(n.p) ? null : (
          <mesh key={i} position={n.p} scale={0.022 + 0.012 * Math.sin(t * 6 + i)}>
            <sphereGeometry args={[1, 8, 6]} />
            <meshBasicMaterial color="#ffffff" transparent opacity={0.8 * visible} />
          </mesh>
        ),
      )}
      {pulses}
    </group>
  );
};

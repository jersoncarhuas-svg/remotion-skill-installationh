import React, { useMemo } from "react";
import * as THREE from "three";
import { random } from "remotion";
import { V3, clamp01 } from "../../lib/util";
import { Dust, Glow } from "../../three/Props";

/* ---------------- underwater environment ---------------- */
let RAY: THREE.Texture | null = null;
const rayTex = () => {
  if (RAY) return RAY;
  const c = document.createElement("canvas");
  c.width = 64; c.height = 256;
  const g = c.getContext("2d")!;
  const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, "rgba(255,255,255,0.9)");
  gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 64, 256);
  const im = g.getImageData(0, 0, 64, 256);
  for (let y = 0; y < 256; y++)
    for (let x = 0; x < 64; x++) {
      const k = Math.sin((x / 63) * Math.PI);
      im.data[(y * 64 + x) * 4 + 3] *= k * k;
    }
  g.putImageData(im, 0, 0);
  RAY = new THREE.CanvasTexture(c);
  return RAY;
};

/** sun shafts from the surface */
export const GodRays: React.FC<{ t: number; center?: V3; n?: number; top?: number; len?: number; spread?: number; o?: number; color?: string }> = ({
  t, center = [0, 0, 0], n = 9, top = 30, len = 60, spread = 40, o = 0.25, color = "#bfeaff",
}) => {
  const tex = rayTex();
  return (
    <group position={center}>
      {Array.from({ length: n }).map((_, i) => {
        const x = (random(`rx${i}`) - 0.5) * spread, z = (random(`rz${i}`) - 0.5) * spread * 0.6 - 5;
        const w = 2 + random(`rw${i}`) * 5;
        const flick = 0.6 + 0.4 * Math.sin(t * (0.6 + random(`rf${i}`)) + i * 2);
        return (
          <mesh key={i} position={[x + Math.sin(t * 0.3 + i) * 0.8, top - len / 2, z]} rotation={[0, random(`ry${i}`) * 3, 0.18]}>
            <planeGeometry args={[w, len]} />
            <meshBasicMaterial map={tex} color={color} transparent opacity={o * flick} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} fog={false} />
          </mesh>
        );
      })}
    </group>
  );
};

/** wavy water surface seen from below */
export const SurfaceFromBelow: React.FC<{ t: number; y: number; size?: number; color?: string }> = ({ t, y, size = 300, color = "#9fe6ff" }) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(size, size, 80, 80);
    g.rotateX(Math.PI / 2);
    return g;
  }, [size]);
  const base = useMemo(() => Float32Array.from(geo.attributes.position.array as Float32Array), [geo]);
  const p = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = base[i * 3], z = base[i * 3 + 2];
    p.setY(i, Math.sin(x * 0.25 + t * 1.4) * 0.35 + Math.sin(z * 0.31 - t * 1.1 + x * 0.1) * 0.35);
  }
  p.needsUpdate = true;
  geo.computeVertexNormals();
  return (
    <group position={[0, y, 0]}>
      <mesh geometry={geo}>
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.55} roughness={0.15} metalness={0.4} side={THREE.DoubleSide} transparent opacity={0.85} />
      </mesh>
      <Glow position={[8, 2, -20]} color="#fffbe6" size={40} opacity={0.8} />
    </group>
  );
};

/** rising bubbles */
export const Bubbles: React.FC<{ t: number; n?: number; center?: V3; box?: V3; speed?: number; size?: number; o?: number; seed?: string; burst?: number }> = ({
  t, n = 60, center = [0, 0, 0], box = [6, 8, 6], speed = 1.6, size = 0.08, o = 0.8, seed = "b", burst = 0,
}) => (
  <group position={center}>
    {Array.from({ length: n }).map((_, i) => {
      const r1 = random(`${seed}a${i}`), r2 = random(`${seed}b${i}`), r3 = random(`${seed}c${i}`), r4 = random(`${seed}d${i}`);
      const ph = (r2 + t * speed * (0.5 + r4) / box[1]) % 1;
      const s = size * (0.4 + r3 * 1.6) * (1 + burst);
      const x = (r1 - 0.5) * box[0] * (1 + burst * ph * 2) + Math.sin(t * 4 + i) * 0.08;
      const z = (r3 - 0.5) * box[2] * (1 + burst * ph * 2);
      return (
        <mesh key={i} position={[x, (ph - 0.5) * box[1], z]} scale={[s, s * (0.85 + 0.15 * Math.sin(t * 9 + i)), s]}>
          <sphereGeometry args={[1, 12, 8]} />
          <meshStandardMaterial color="#dff7ff" emissive="#7fd8ff" emissiveIntensity={0.35} roughness={0.05} metalness={0.6} transparent opacity={o * Math.min(1, (1 - ph) * 4)} depthWrite={false} />
        </mesh>
      );
    })}
  </group>
);

/** school of small silver fish swirling around a point */
export const FishSchool: React.FC<{ t: number; center: V3; n?: number; r?: number; scatter?: number; seed?: string; size?: number }> = ({ t, center, n = 120, r = 4, scatter = 0, seed = "f", size = 0.18 }) => {
  const geo = useMemo(() => {
    const g = new THREE.ConeGeometry(0.35, 1.6, 6);
    g.rotateZ(-Math.PI / 2);
    return g;
  }, []);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#c9d8e6", metalness: 0.8, roughness: 0.25, emissive: "#24435e", emissiveIntensity: 0.3 }), []);
  return (
    <group position={center}>
      {Array.from({ length: n }).map((_, i) => {
        const a0 = random(`${seed}a${i}`) * Math.PI * 2, rr = r * (0.4 + random(`${seed}r${i}`) * 0.6);
        const y = (random(`${seed}y${i}`) - 0.5) * r * 0.8;
        const w = 0.7 + random(`${seed}w${i}`) * 0.4;
        const a = a0 + t * w;
        const out = 1 + scatter * (1.5 + random(`${seed}s${i}`) * 3);
        const x = Math.cos(a) * rr * out, z = Math.sin(a) * rr * out;
        return <mesh key={i} geometry={geo} material={mat} position={[x, y + Math.sin(t * 3 + i) * 0.15 + scatter * y, z]} rotation={[0, -a - Math.PI / 2 * (scatter > 0.3 ? 0.4 : 1), Math.sin(t * 12 + i) * 0.15]} scale={size} />;
      })}
    </group>
  );
};

/** underwater set: lights + fog-friendly backdrop + snow + rays */
export const Underwater: React.FC<{ t: number; depth?: number; rays?: number; snow?: number; surface?: boolean; center?: V3 }> = ({ t, depth = 0, rays = 1, snow = 1, surface = true, center = [0, 0, 0] }) => {
  const d = clamp01(depth);
  return (
    <>
      <hemisphereLight args={[new THREE.Color("#7fd3ff").lerp(new THREE.Color("#0b2a55"), d), new THREE.Color("#04101f"), 1.1 - d * 0.6]} />
      <directionalLight position={[10, 40, 10]} intensity={2.4 * (1 - d * 0.75)} color="#cdeeff" />
      <directionalLight position={[-20, -10, 15]} intensity={0.5} color="#2f7dff" />
      {surface && <SurfaceFromBelow t={t} y={center[1] + 26} />}
      {rays > 0 && <GodRays t={t} center={[center[0], center[1], center[2]]} o={0.22 * rays * (1 - d)} />}
      {snow > 0 && <Dust t={t} n={260} box={[30, 24, 30]} center={[center[0], center[1] + 2, center[2]]} color="#cfeeff" size={0.06} speed={-0.05} opacity={0.65 * snow} seed="msnow" />}
    </>
  );
};

/* ---------------- props ---------------- */
export const Kayak: React.FC<{ position?: V3; rotation?: V3; paddle?: number }> = ({ position = [0, 0, 0], rotation = [0, 0, 0], paddle = 0 }) => (
  <group position={position} rotation={rotation}>
    <mesh scale={[2.4, 0.22, 0.36]}>
      <sphereGeometry args={[1, 32, 16]} />
      <meshStandardMaterial color="#ffd21f" roughness={0.35} emissive="#7a5a00" emissiveIntensity={0.25} />
    </mesh>
    <mesh position={[0, 0.25, 0]} rotation={[0, 0, Math.PI / 2 + paddle]}>
      <cylinderGeometry args={[0.03, 0.03, 2.4, 8]} />
      <meshStandardMaterial color="#222" />
    </mesh>
    <mesh position={[0, 0.45, 0]}>
      <capsuleGeometry args={[0.2, 0.4, 4, 10]} />
      <meshStandardMaterial color="#e2533d" roughness={0.7} />
    </mesh>
    <mesh position={[0, 0.9, 0]}>
      <sphereGeometry args={[0.14, 14, 10]} />
      <meshStandardMaterial color="#c99a78" />
    </mesh>
  </group>
);

/** giant squid: mantle + 8 arms + 2 long tentacles */
export const Squid: React.FC<{ t: number; position?: V3; rotation?: V3; scale?: number }> = ({ t, position, rotation, scale = 1 }) => (
  <group position={position} rotation={rotation} scale={scale}>
    <mesh position={[1.6, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
      <coneGeometry args={[0.55, 3.2, 20]} />
      <meshStandardMaterial color="#b4483f" roughness={0.5} emissive="#3a0c0a" emissiveIntensity={0.3} />
    </mesh>
    <mesh position={[3.1, 0, 0]} rotation={[0, 0, Math.PI / 2]} scale={[1, 0.25, 1.4]}>
      <coneGeometry args={[0.6, 0.6, 3]} />
      <meshStandardMaterial color="#a33c35" />
    </mesh>
    <mesh position={[-0.05, 0, 0]} scale={[0.6, 0.55, 0.55]}>
      <sphereGeometry args={[1, 18, 12]} />
      <meshStandardMaterial color="#b4483f" roughness={0.5} />
    </mesh>
    {[-1, 1].map((s) => (
      <mesh key={s} position={[0.05, 0.12, s * 0.42]} scale={0.18}>
        <sphereGeometry args={[1, 12, 10]} />
        <meshStandardMaterial color="#0b0b0b" roughness={0.1} />
      </mesh>
    ))}
    {Array.from({ length: 10 }).map((_, i) => {
      const a = (i / 10) * Math.PI * 2, long = i === 2 || i === 7;
      const L = long ? 6 : 2.6;
      return (
        <group key={i} position={[-0.4, Math.cos(a) * 0.25, Math.sin(a) * 0.25]} rotation={[a, 0, 0]}>
          {Array.from({ length: 6 }).map((_, k) => {
            const kk = k / 6;
            const wv = Math.sin(t * 3 - k * 0.8 + i) * 0.25 * kk;
            return (
              <mesh key={k} position={[-(kk * L) - 0.2, wv * 2, 0]} rotation={[0, 0, Math.PI / 2 + wv]}>
                <cylinderGeometry args={[0.09 * (1 - kk * 0.7), 0.09 * (1 - (kk + 1 / 6) * 0.7), L / 6 + 0.05, 8]} />
                <meshStandardMaterial color="#c0544a" roughness={0.6} />
              </mesh>
            );
          })}
        </group>
      );
    })}
  </group>
);

/** inside of a stomach chamber: pulsing, non-graphic */
export const Stomach: React.FC<{ t: number; fluid: number; pulse?: number }> = ({ t, fluid, pulse = 1 }) => {
  const geo = useMemo(() => new THREE.SphereGeometry(9, 96, 64), []);
  const base = useMemo(() => Float32Array.from(geo.attributes.position.array as Float32Array), [geo]);
  const p = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = base[i * 3], y = base[i * 3 + 1], z = base[i * 3 + 2];
    const k = 1 + 0.06 * Math.sin(y * 2.2 + Math.sin(x * 0.8) * 2) + 0.04 * Math.sin(x * 1.7 + t * 1.5) * pulse + 0.03 * Math.sin(t * 2.4) * pulse;
    p.setXYZ(i, x * k * 1.4, y * k * 0.8, z * k);
  }
  p.needsUpdate = true;
  geo.computeVertexNormals();
  return (
    <group>
      <mesh geometry={geo}>
        <meshStandardMaterial color="#6e2230" roughness={0.35} metalness={0.1} side={THREE.BackSide} emissive="#2a0710" emissiveIntensity={0.5} />
      </mesh>
      {/* murky digestive fluid */}
      <mesh position={[0, -7.2 + fluid * 5.5, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[12, 64]} />
        <meshStandardMaterial color="#8a8f2c" roughness={0.15} metalness={0.3} transparent opacity={0.82} emissive="#2a3006" emissiveIntensity={0.6} />
      </mesh>
      <mesh position={[0, -7.2 + fluid * 5.5 - 3, 0]}>
        <cylinderGeometry args={[12, 12, 6, 48, 1, true]} />
        <meshBasicMaterial color="#3f4512" transparent opacity={0.5} side={THREE.BackSide} />
      </mesh>
    </group>
  );
};

/** match stick with flame; flame 0..1 (movie), spark 0..1 (real attempt), smoke 0..1 */
export const Match: React.FC<{ t: number; position?: V3; rotation?: V3; flame: number; spark?: number; smoke?: number; scale?: number }> = ({ t, position, rotation, flame, spark = 0, smoke = 0, scale = 1 }) => {
  const fl = flame * (0.85 + 0.15 * Math.sin(t * 31) * Math.sin(t * 17));
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh position={[0, -0.5, 0]}>
        <boxGeometry args={[0.07, 1.0, 0.07]} />
        <meshStandardMaterial color="#e8c98f" roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.03, 0]} scale={[0.07, 0.1, 0.07]}>
        <sphereGeometry args={[1, 12, 10]} />
        <meshStandardMaterial color={flame > 0.05 || spark > 0.5 ? "#2a1a14" : "#c0262f"} roughness={0.6} />
      </mesh>
      {fl > 0.01 && (
        <>
          <mesh position={[0, 0.28 * fl, 0]} scale={[0.12 * fl, 0.32 * fl, 0.12 * fl]}>
            <sphereGeometry args={[1, 16, 12]} />
            <meshBasicMaterial color="#ffb347" transparent opacity={0.9} toneMapped={false} />
          </mesh>
          <mesh position={[0, 0.22 * fl, 0]} scale={[0.06 * fl, 0.16 * fl, 0.06 * fl]}>
            <sphereGeometry args={[1, 12, 10]} />
            <meshBasicMaterial color="#fff6d0" toneMapped={false} />
          </mesh>
          <Glow position={[0, 0.25, 0]} color="#ffae4a" size={3 * fl} opacity={0.9} />
          <pointLight position={[0, 0.3, 0.2]} intensity={60 * fl} distance={14} color="#ffae4a" />
        </>
      )}
      {spark > 0.01 && <Glow position={[0, 0.06, 0]} color="#ffd27a" size={0.6 * spark} opacity={spark} />}
      {smoke > 0.01 &&
        [0, 1, 2, 3].map((i) => (
          <mesh key={i} position={[Math.sin(t * 2 + i) * 0.06 * i, 0.15 + i * 0.16 * smoke + smoke * 0.2, 0]} scale={0.05 + i * 0.035 * smoke}>
            <sphereGeometry args={[1, 10, 8]} />
            <meshStandardMaterial color="#a9a3a0" transparent opacity={0.55 * (1 - i * 0.2) * smoke} roughness={1} depthWrite={false} />
          </mesh>
        ))}
    </group>
  );
};

/** 3D subscribe button with canvas label; pressed 0..1 */
const btnTex = (label: string, bg: string, fg: string) => {
  const c = document.createElement("canvas");
  c.width = 1024; c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = bg; g.fillRect(0, 0, 1024, 256);
  g.fillStyle = fg;
  g.font = "900 120px Mont, 'Arial Black', Arial, sans-serif";
  g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(label, 512, 136);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};
export const SubButton: React.FC<{ position?: V3; rotation?: V3; scale?: number; pressed: number; t: number }> = ({ position, rotation, scale = 1, pressed, t }) => {
  const tex = useMemo(() => ({ on: btnTex("SUSCRIBIRME", "#ff0033", "#ffffff"), off: btnTex("SUSCRITO ✓", "#3d3f45", "#ffffff") }), []);
  const done = pressed > 0.5;
  const push = Math.sin(clamp01(pressed) * Math.PI) * 0.12;
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh position={[0, 0, -0.12 - push]}>
        <boxGeometry args={[4.2, 1.15, 0.24]} />
        <meshStandardMaterial color={done ? "#2b2d31" : "#b0001f"} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0, 0.005 - push]}>
        <planeGeometry args={[4.0, 1.0]} />
        <meshBasicMaterial map={done ? tex.off : tex.on} toneMapped={false} />
      </mesh>
      {!done && <Glow position={[0, 0, -0.3]} color="#ff2a4a" size={6 + Math.sin(t * 6) * 0.5} opacity={0.45} />}
      {/* bell */}
      <group position={[2.75, 0, 0]} rotation={[0, 0, done ? Math.sin(t * 22) * 0.35 * Math.max(0, 1 - (pressed - 0.5) * 0.8) : 0]}>
        <mesh position={[0, 0.02, 0]}>
          <cylinderGeometry args={[0.16, 0.38, 0.62, 24]} />
          <meshStandardMaterial color={done ? "#FFE14D" : "#ffffff"} emissive={done ? "#ffcc00" : "#000"} emissiveIntensity={done ? 0.6 : 0} roughness={0.3} metalness={0.3} />
        </mesh>
        <mesh position={[0, -0.36, 0]} scale={0.08}>
          <sphereGeometry args={[1, 10, 8]} />
          <meshStandardMaterial color={done ? "#FFE14D" : "#ffffff"} />
        </mesh>
      </group>
    </group>
  );
};

/** sand floor with rocks */
export const SeaFloor: React.FC<{ y?: number }> = ({ y = -20 }) => (
  <group position={[0, y, 0]}>
    <mesh rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[400, 400, 1, 1]} />
      <meshStandardMaterial color="#3d6a7a" roughness={1} />
    </mesh>
    {Array.from({ length: 30 }).map((_, i) => (
      <mesh key={i} position={[(random(`sx${i}`) - 0.5) * 120, 0, (random(`sz${i}`) - 0.5) * 120 - 20]} scale={[1 + random(`ss${i}`) * 4, 0.6 + random(`sh${i}`) * 2, 1 + random(`st${i}`) * 3]}>
        <icosahedronGeometry args={[1, 0]} />
        <meshStandardMaterial color="#2c4a55" roughness={1} flatShading />
      </mesh>
    ))}
  </group>
);

import React, { useMemo } from "react";
import * as THREE from "three";
import { random } from "remotion";
import { V3, lerp } from "../lib/util";
import { Glow, Std } from "./Props";

/** irregular heartbeat envelope 0..1 */
export const beat = (t: number, bpm: number, irregular = 0) => {
  const jitter = irregular * 0.18 * Math.sin(t * 2.3) * Math.sin(t * 0.7);
  const ph = (t * (bpm / 60) + jitter) % 1;
  const a = Math.exp(-Math.pow((ph - 0.05) / 0.05, 2));
  const b = 0.6 * Math.exp(-Math.pow((ph - 0.22) / 0.06, 2));
  return Math.max(a, b);
};

export const Heart: React.FC<{ t: number; position?: V3; scale?: number; bpm?: number; irregular?: number; glow?: number }> = ({
  t,
  position = [0, 0, 0],
  scale = 1,
  bpm = 80,
  irregular = 0,
  glow = 1,
}) => {
  const b = beat(t, bpm, irregular);
  const s = scale * (1 + b * 0.16);
  const m = (
    <meshStandardMaterial color="#e3263f" roughness={0.35} emissive="#ff1a3a" emissiveIntensity={0.35 + b * 0.9 * glow} />
  );
  return (
    <group position={position} scale={s} rotation={[0, 0, -0.35]}>
      <mesh position={[-0.22, 0.12, 0]}>
        <sphereGeometry args={[0.32, 32, 24]} />
        {m}
      </mesh>
      <mesh position={[0.22, 0.12, 0]}>
        <sphereGeometry args={[0.32, 32, 24]} />
        {m}
      </mesh>
      <mesh position={[0, -0.25, 0]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[0.47, 0.75, 32]} />
        {m}
      </mesh>
      {/* aorta */}
      <mesh position={[0.05, 0.45, -0.05]} rotation={[0, 0, 0.3]}>
        <torusGeometry args={[0.16, 0.07, 12, 24, Math.PI]} />
        <Std c="#d9324f" />
      </mesh>
      <Glow color="#ff2a4a" size={2.2} opacity={0.25 + b * 0.5 * glow} />
    </group>
  );
};

export const Thermometer: React.FC<{ level: number; position?: V3; scale?: number }> = ({ level, position = [0, 0, 0], scale = 1 }) => (
  <group position={position} scale={scale}>
    <mesh>
      <capsuleGeometry args={[0.16, 1.6, 8, 20]} />
      <meshStandardMaterial color="#cfefff" transparent opacity={0.35} roughness={0.05} />
    </mesh>
    <mesh position={[0, -0.95, 0]}>
      <sphereGeometry args={[0.26, 24, 16]} />
      <Std c="#ff3048" e="#ff2040" ei={0.8} />
    </mesh>
    <mesh position={[0, -0.95 + (1.7 * level) / 2, 0]}>
      <cylinderGeometry args={[0.08, 0.08, 1.7 * level, 16]} />
      <Std c="#ff3048" e="#ff2040" ei={0.8} />
    </mesh>
  </group>
);

/** immune cells orbiting the body; `health` dims & slows them */
export const ImmuneCells: React.FC<{ t: number; health: number; center?: V3 }> = ({ t, health, center = [0, 2.6, 0] }) => {
  const cells = useMemo(() => Array.from({ length: 22 }).map((_, i) => [random(`ic${i}`), random(`id${i}`), random(`ie${i}`)]), []);
  return (
    <group position={center}>
      {cells.map(([a, b, c], i) => {
        const ang = a * Math.PI * 2 + t * lerp(0.15, 0.8, health) * (b > 0.5 ? 1 : -1);
        const r = 1.6 + b * 1.2;
        const alive = c < health * 1.1;
        return (
          <group key={i} position={[Math.cos(ang) * r, (c - 0.5) * 3.2, Math.sin(ang) * r]}>
            <mesh scale={0.13 + c * 0.06}>
              <icosahedronGeometry args={[1, 1]} />
              <meshStandardMaterial
                color={alive ? "#f4fbff" : "#6b6f80"}
                emissive={alive ? "#9be7ff" : "#000"}
                emissiveIntensity={alive ? 0.8 : 0}
                flatShading
                transparent
                opacity={alive ? 1 : 0.5}
              />
            </mesh>
            {alive && <Glow color="#7fe0ff" size={0.7} opacity={0.5} />}
          </group>
        );
      })}
    </group>
  );
};

/** small particles converging on a point (adenosine / sleep pressure) */
export const Converge: React.FC<{ t: number; k: number; target: V3; color: string; n?: number; radius?: number }> = ({
  t,
  k,
  target,
  color,
  n = 60,
  radius = 3,
}) => {
  const seeds = useMemo(() => Array.from({ length: n }).map((_, i) => [random(`cv${i}`), random(`cw${i}`), random(`cx${i}`)]), [n]);
  return (
    <group position={target}>
      {seeds.map(([a, b, c], i) => {
        const local = Math.min(1, Math.max(0, k * 1.6 - c * 0.6));
        const r = radius * (1 - local) + 0.55;
        const th = a * Math.PI * 2 + t * 1.5;
        const ph = (b - 0.5) * Math.PI;
        return (
          <mesh key={i} position={[Math.cos(th) * Math.cos(ph) * r, Math.sin(ph) * r * 0.8, Math.sin(th) * Math.cos(ph) * r]} scale={0.05}>
            <octahedronGeometry args={[1, 0]} />
            <meshBasicMaterial color={color} transparent opacity={0.9} />
          </mesh>
        );
      })}
    </group>
  );
};

export const Phone: React.FC<{ position?: V3; rotation?: V3; glow?: number }> = ({ position, rotation, glow = 1 }) => (
  <group position={position} rotation={rotation}>
    <mesh>
      <boxGeometry args={[0.32, 0.62, 0.04]} />
      <Std c="#15151c" r={0.3} m={0.5} />
    </mesh>
    <mesh position={[0, 0, 0.022]}>
      <planeGeometry args={[0.28, 0.56]} />
      <meshBasicMaterial color={new THREE.Color("#8fd8ff").multiplyScalar(0.4 + glow * 0.6)} />
    </mesh>
    <pointLight position={[0, 0, 0.4]} intensity={2.5 * glow} distance={2.5} color="#8fd8ff" />
  </group>
);

export const CoffeePot: React.FC<{ position?: V3; rotation?: V3 }> = ({ position, rotation }) => (
  <group position={position} rotation={rotation}>
    <mesh>
      <cylinderGeometry args={[0.22, 0.3, 0.55, 24]} />
      <meshStandardMaterial color="#cfefff" transparent opacity={0.45} roughness={0.05} />
    </mesh>
    <mesh position={[0, -0.1, 0]}>
      <cylinderGeometry args={[0.2, 0.28, 0.3, 24]} />
      <Std c="#3b1f12" />
    </mesh>
    <mesh position={[0, 0.32, 0]}>
      <cylinderGeometry args={[0.24, 0.22, 0.12, 24]} />
      <Std c="#1a1a22" />
    </mesh>
    <mesh position={[0.3, 0.05, 0]} rotation={[0, 0, 0]}>
      <torusGeometry args={[0.15, 0.035, 10, 20, Math.PI]} />
      <Std c="#1a1a22" />
    </mesh>
  </group>
);

/** cartoon dizzy stars orbiting */
export const Stars: React.FC<{ t: number; position: V3; o: number }> = ({ t, position, o }) => (
  <group position={position}>
    {[0, 1, 2, 3].map((i) => {
      const a = t * 5 + (i / 4) * Math.PI * 2;
      return (
        <mesh key={i} position={[Math.cos(a) * 0.9, 0.08 * Math.sin(a * 2), Math.sin(a) * 0.9]} rotation={[0, a, t * 4]} scale={0.13 * o}>
          <octahedronGeometry args={[1, 0]} />
          <meshBasicMaterial color="#ffd84a" />
        </mesh>
      );
    })}
  </group>
);

/** floating photo memory card that cracks into pieces */
export const Memory: React.FC<{ position: V3; rotation?: V3; t: number; crack: number; hue: number; seed: number }> = ({
  position,
  rotation = [0, 0, 0],
  t,
  crack,
  hue,
  seed,
}) => {
  const pieces = 9;
  const geos = useMemo(
    () =>
      Array.from({ length: pieces }).map((_, i) => {
        const cx = (i % 3) - 1;
        const cy = Math.floor(i / 3) - 1;
        const geo = new THREE.PlaneGeometry(0.4, 0.46);
        const uv = geo.attributes.uv as THREE.BufferAttribute;
        for (let k = 0; k < uv.count; k++) uv.setXY(k, (cx + 1 + uv.getX(k)) / 3, (cy + 1 + uv.getY(k)) / 3);
        return geo;
      }),
    [],
  );
  const tex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 192;
    c.height = 224;
    const g = c.getContext("2d")!;
    g.fillStyle = "#f8f4ea";
    g.fillRect(0, 0, 192, 224);
    const gr = g.createLinearGradient(0, 0, 0, 170);
    gr.addColorStop(0, `hsl(${hue},70%,70%)`);
    gr.addColorStop(1, `hsl(${hue + 40},60%,40%)`);
    g.fillStyle = gr;
    g.fillRect(12, 12, 168, 160);
    // simple scene: sun + two silhouettes
    g.fillStyle = "#fff6c0";
    g.beginPath();
    g.arc(140, 50, 18, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "rgba(20,20,40,0.85)";
    for (const x of [62, 112]) {
      g.beginPath();
      g.arc(x, 100, 16, 0, Math.PI * 2);
      g.fill();
      g.fillRect(x - 18, 118, 36, 54);
    }
    g.fillStyle = "#555";
    g.font = "bold 22px sans-serif";
    g.fillText(["¿2019?", "¿Quién?", "¿Dónde?", "¿Llaves?"][seed % 4], 20, 206);
    return new THREE.CanvasTexture(c);
  }, [hue, seed]);
  return (
    <group position={position} rotation={rotation}>
      {Array.from({ length: pieces }).map((_, i) => {
        const cx = (i % 3) - 1;
        const cy = Math.floor(i / 3) - 1;
        const dir = new THREE.Vector3(cx + (random(`m${seed}${i}`) - 0.5), cy + random(`n${seed}${i}`) - 0.5, random(`o${seed}${i}`));
        const geo = geos[i];
        return (
          <mesh
            key={i}
            geometry={geo}
            position={[cx * 0.4 + dir.x * crack * 1.2, cy * 0.46 + dir.y * crack * 1.2 - crack * crack * 0.8, dir.z * crack]}
            rotation={[crack * dir.y * 3, crack * dir.x * 3, crack * (i - 4) * 0.4 + Math.sin(t + seed) * 0.05]}
          >
            <meshBasicMaterial map={tex} transparent opacity={1 - crack * 0.85} side={THREE.DoubleSide} />
          </mesh>
        );
      })}
    </group>
  );
};

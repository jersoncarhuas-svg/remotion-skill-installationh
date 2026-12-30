import React, { useMemo } from "react";
import * as THREE from "three";
import { random } from "remotion";
import { V3, clamp01 } from "../../lib/util";

/* ---------- textures ---------- */
let WIN: THREE.Texture | null = null;
const winTex = () => {
  if (WIN) return WIN;
  const c = document.createElement("canvas");
  c.width = 256; c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = "#fff"; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 8; y++)
    for (let x = 0; x < 4; x++) {
      const r = random(`w${x}-${y}`);
      g.fillStyle = r > 0.7 ? "#ffe9b0" : r > 0.35 ? "#6d8db3" : "#33475f";
      g.fillRect(x * 64 + 10, y * 32 + 6, 44, 20);
    }
  WIN = new THREE.CanvasTexture(c);
  WIN.colorSpace = THREE.SRGBColorSpace;
  WIN.wrapS = WIN.wrapT = THREE.RepeatWrapping;
  WIN.anisotropy = 8;
  return WIN;
};
let EMI: THREE.Texture | null = null;
const emiTex = () => {
  if (EMI) return EMI;
  const c = document.createElement("canvas");
  c.width = 256; c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = "#000"; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 8; y++)
    for (let x = 0; x < 4; x++) {
      if (random(`w${x}-${y}`) > 0.7) {
        g.fillStyle = "#ffd890";
        g.fillRect(x * 64 + 10, y * 32 + 6, 44, 20);
      }
    }
  EMI = new THREE.CanvasTexture(c);
  EMI.wrapS = EMI.wrapT = THREE.RepeatWrapping;
  return EMI;
};

/* ---------- sky ---------- */
const skyVert = `varying vec3 vW; void main(){ vW = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`;
const skyFrag = `uniform vec3 top; uniform vec3 mid; uniform vec3 bot; uniform vec3 sunDir; uniform vec3 sunCol; uniform float sunK;
varying vec3 vW;
void main(){ float h = vW.y; vec3 c = h > 0.0 ? mix(mid, top, pow(clamp(h*1.6,0.0,1.0),0.7)) : mix(mid, bot, clamp(-h*4.0,0.0,1.0));
 float s = max(dot(normalize(vW), normalize(sunDir)), 0.0); c += sunCol * (pow(s, 900.0)*3.0 + pow(s, 12.0)*0.35) * sunK;
 gl_FragColor = vec4(c,1.0); }`;
export const SkyDome: React.FC<{ top: string; mid: string; bot?: string; sun?: V3; sunColor?: string; sunK?: number; r?: number }> = ({
  top, mid, bot = mid, sun = [0.3, 0.25, -1], sunColor = "#fff1cc", sunK = 1, r = 900,
}) => {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: skyVert,
        fragmentShader: skyFrag,
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, bot: { value: new THREE.Color() },
          sunDir: { value: new THREE.Vector3() }, sunCol: { value: new THREE.Color() }, sunK: { value: 1 },
        },
      }),
    [],
  );
  mat.uniforms.top.value.set(top);
  mat.uniforms.mid.value.set(mid);
  mat.uniforms.bot.value.set(bot);
  mat.uniforms.sunDir.value.set(...sun);
  mat.uniforms.sunCol.value.set(sunColor);
  mat.uniforms.sunK.value = sunK;
  return (
    <mesh material={mat} scale={r} renderOrder={-10}>
      <sphereGeometry args={[1, 48, 32]} />
    </mesh>
  );
};

/* ---------- building ---------- */
const PALETTE = ["#c9c3b8", "#9fb3c8", "#d9b99b", "#8d99a6", "#bfc9d4", "#e0d6c4", "#7f8fa3", "#b7a58f"];
export type BuildingSpec = { x: number; z: number; w: number; d: number; h: number; color: string; seed: number; glass: boolean };

const BuildingMesh: React.FC<{ w: number; d: number; h: number; color: string; glass: boolean; night: number }> = ({ w, d, h, color, glass, night }) => {
  const mats = useMemo(() => {
    const side = (rw: number) => {
      const map = winTex().clone();
      map.needsUpdate = true;
      map.repeat.set(Math.max(1, Math.round(rw / 7)), Math.max(1, Math.round(h / 7)));
      const em = emiTex().clone();
      em.needsUpdate = true;
      em.repeat.copy(map.repeat);
      return new THREE.MeshStandardMaterial({ map, color, roughness: glass ? 0.25 : 0.8, metalness: glass ? 0.45 : 0.05, emissiveMap: em, emissive: new THREE.Color("#ffcf80"), emissiveIntensity: 0 });
    };
    const roof = new THREE.MeshStandardMaterial({ color: "#55585e", roughness: 0.9 });
    const sx = side(d), sz = side(w);
    return [sx, sx, roof, roof, sz, sz];
  }, [w, d, h, color, glass]);
  mats[0].emissiveIntensity = night;
  mats[4].emissiveIntensity = night;
  return (
    <mesh material={mats} position={[0, h / 2, 0]}>
      <boxGeometry args={[w, h, d]} />
    </mesh>
  );
};

export const makeBuildings = (seed: string, x0: number, x1: number, zNear: number, zFar: number, hMin: number, hMax: number): BuildingSpec[] => {
  const out: BuildingSpec[] = [];
  let x = x0, i = 0;
  while (x < x1) {
    const w = 8 + random(`${seed}w${i}`) * 12;
    const d = 8 + random(`${seed}d${i}`) * 10;
    const h = hMin + Math.pow(random(`${seed}h${i}`), 1.6) * (hMax - hMin);
    const z = zNear + Math.sign(zNear) * (d / 2 + random(`${seed}z${i}`) * Math.abs(zFar - zNear) * 0.3);
    out.push({ x: x + w / 2, z, w, d, h, color: PALETTE[Math.floor(random(`${seed}c${i}`) * PALETTE.length)], seed: i, glass: random(`${seed}g${i}`) > 0.6 });
    x += w + 1.5 + random(`${seed}s${i}`) * 3;
    i++;
  }
  return out;
};

/** A building that can snap: the top part shears off and tips over in direction `dir`. */
export const Building: React.FC<{ b: BuildingSpec; brk?: number; dir?: number; night?: number; sway?: number }> = ({ b, brk = 0, dir = 1, night = 0, sway = 0 }) => {
  const split = b.h * (0.45 + random(`sp${b.seed}`) * 0.25);
  const k = clamp01(brk);
  if (k <= 0) {
    return (
      <group position={[b.x, 0, b.z]} rotation={[0, 0, -dir * sway * 0.02]}>
        <BuildingMesh w={b.w} d={b.d} h={b.h} color={b.color} glass={b.glass} night={night} />
      </group>
    );
  }
  const ang = Math.pow(k, 1.7) * 1.35;
  const drop = Math.pow(k, 3) * split * 0.5;
  return (
    <group position={[b.x, 0, b.z]}>
      <BuildingMesh w={b.w} d={b.d} h={split} color={b.color} glass={b.glass} night={night * (1 - k)} />
      <group position={[(dir * b.w) / 2 + dir * k * k * 6, split - drop, 0]} rotation={[0, 0, -dir * ang]}>
        <group position={[(-dir * b.w) / 2, 0, 0]}>
          <BuildingMesh w={b.w} d={b.d} h={b.h - split} color={b.color} glass={b.glass} night={night * (1 - k)} />
        </group>
      </group>
      {/* chunks from the break line */}
      {Array.from({ length: 10 }).map((_, i) => {
        const r1 = random(`ch${b.seed}-${i}`), r2 = random(`ci${b.seed}-${i}`), r3 = random(`cj${b.seed}-${i}`);
        const tt = k * 3;
        return (
          <mesh key={i} position={[dir * (r1 * b.w * 0.5 + tt * (4 + r2 * 10)), split + tt * (2 + r3 * 4) - tt * tt * 2.2, (r2 - 0.5) * b.d]} rotation={[tt * 3 * r1, tt * 4 * r2, tt * 2]} scale={0.6 + r3 * 1.4}>
            <boxGeometry args={[1, 0.8, 1]} />
            <meshStandardMaterial color={b.color} roughness={0.9} />
          </mesh>
        );
      })}
    </group>
  );
};

/* ---------- street props ---------- */
export const Car: React.FC<{ position: V3; rotation?: V3; color: string }> = ({ position, rotation = [0, 0, 0], color }) => (
  <group position={position} rotation={rotation}>
    <mesh position={[0, 0.75, 0]}>
      <boxGeometry args={[4.3, 0.8, 1.85]} />
      <meshStandardMaterial color={color} roughness={0.3} metalness={0.5} />
    </mesh>
    <mesh position={[-0.2, 1.4, 0]}>
      <boxGeometry args={[2.3, 0.6, 1.65]} />
      <meshStandardMaterial color="#1c2733" roughness={0.1} metalness={0.7} />
    </mesh>
    {[[-1.4, 0.92], [1.4, 0.92], [-1.4, -0.92], [1.4, -0.92]].map(([x, z], i) => (
      <mesh key={i} position={[x, 0.38, z]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.38, 0.38, 0.3, 16]} />
        <meshStandardMaterial color="#111" roughness={0.8} />
      </mesh>
    ))}
    <mesh position={[2.16, 0.85, 0.6]}>
      <boxGeometry args={[0.05, 0.2, 0.35]} />
      <meshBasicMaterial color="#fff6d0" />
    </mesh>
    <mesh position={[2.16, 0.85, -0.6]}>
      <boxGeometry args={[0.05, 0.2, 0.35]} />
      <meshBasicMaterial color="#fff6d0" />
    </mesh>
  </group>
);

export const Tree: React.FC<{ position: V3; rotation?: V3; scale?: number; bend?: number }> = ({ position, rotation = [0, 0, 0], scale = 1, bend = 0 }) => (
  <group position={position} rotation={rotation} scale={scale}>
    <group rotation={[0, 0, -bend]}>
      <mesh position={[0, 1.6, 0]}>
        <cylinderGeometry args={[0.18, 0.28, 3.2, 8]} />
        <meshStandardMaterial color="#5a3d2b" roughness={0.9} />
      </mesh>
      <mesh position={[0, 4, 0]}>
        <icosahedronGeometry args={[1.9, 1]} />
        <meshStandardMaterial color="#3f8f3a" roughness={0.85} flatShading />
      </mesh>
      <mesh position={[0.7 + bend * 0.8, 5.1, 0.3]}>
        <icosahedronGeometry args={[1.3, 1]} />
        <meshStandardMaterial color="#4fa346" roughness={0.85} flatShading />
      </mesh>
    </group>
  </group>
);

export const Person: React.FC<{ position: V3; rotation?: V3; color: string; skin?: string }> = ({ position, rotation = [0, 0, 0], color, skin = "#c99a78" }) => (
  <group position={position} rotation={rotation}>
    <mesh position={[0, 1.05, 0]}>
      <capsuleGeometry args={[0.24, 0.75, 4, 10]} />
      <meshStandardMaterial color={color} roughness={0.8} />
    </mesh>
    <mesh position={[0, 1.72, 0]}>
      <sphereGeometry args={[0.17, 14, 10]} />
      <meshStandardMaterial color={skin} roughness={0.7} />
    </mesh>
    <mesh position={[0.09, 0.4, 0]}>
      <capsuleGeometry args={[0.08, 0.5, 4, 8]} />
      <meshStandardMaterial color="#2b3040" />
    </mesh>
    <mesh position={[-0.09, 0.4, 0]}>
      <capsuleGeometry args={[0.08, 0.5, 4, 8]} />
      <meshStandardMaterial color="#2b3040" />
    </mesh>
  </group>
);

export const Lamp: React.FC<{ position: V3; bend?: number; on?: number }> = ({ position, bend = 0, on = 0 }) => (
  <group position={position} rotation={[0, 0, -bend]}>
    <mesh position={[0, 3.2, 0]}>
      <cylinderGeometry args={[0.08, 0.12, 6.4, 10]} />
      <meshStandardMaterial color="#3a3f48" metalness={0.6} roughness={0.4} />
    </mesh>
    <mesh position={[0.6, 6.35, 0]} rotation={[0, 0, Math.PI / 2]}>
      <cylinderGeometry args={[0.06, 0.06, 1.2, 8]} />
      <meshStandardMaterial color="#3a3f48" metalness={0.6} roughness={0.4} />
    </mesh>
    <mesh position={[1.15, 6.2, 0]}>
      <boxGeometry args={[0.5, 0.18, 0.3]} />
      <meshStandardMaterial color="#ddd" emissive="#ffe2a0" emissiveIntensity={on} />
    </mesh>
  </group>
);

/* ---------- debris layout (deterministic) ---------- */
export type Debris = { kind: "car" | "tree" | "person"; x: number; z: number; color: string; r: number[] };
const CAR_COLORS = ["#d23a3a", "#f2c230", "#2d6fd6", "#e8e8e8", "#1f1f24", "#2fa86a", "#f07a2a"];
const SHIRTS = ["#e0533d", "#3d7be0", "#f2c94c", "#2fb38a", "#9b5de5", "#ffffff", "#ff8fa3"];
export const makeDebris = (seed: string, x0: number, x1: number): Debris[] => {
  const out: Debris[] = [];
  for (let i = 0; i < 26; i++) {
    const rr = [0, 1, 2, 3, 4].map((k) => random(`${seed}${i}r${k}`));
    const kind: Debris["kind"] = rr[0] < 0.35 ? "car" : rr[0] < 0.55 ? "tree" : "person";
    const x = x0 + (x1 - x0) * random(`${seed}${i}x`);
    const z = kind === "car" ? (rr[1] > 0.5 ? -2.2 : 2.2) : kind === "tree" ? (rr[1] > 0.5 ? -8 : 8) : (rr[1] > 0.5 ? -6.5 : 6.5) + (rr[2] - 0.5) * 2;
    out.push({ kind, x, z, color: kind === "car" ? CAR_COLORS[i % CAR_COLORS.length] : SHIRTS[i % SHIRTS.length], r: rr });
  }
  return out;
};

/**
 * push: meters travelled by loose objects (sign = direction, +x east).
 * Objects slide, hop and tumble; heavier ones (cars) move less.
 */
export const DebrisField: React.FC<{ items: Debris[]; push: number; t: number }> = ({ items, push, t }) => (
  <group>
    {items.map((d, i) => {
      const m = d.kind === "car" ? 0.75 : d.kind === "tree" ? 0.55 : 1.15;
      const p = push * m * (0.7 + d.r[3] * 0.6);
      const a = Math.abs(p);
      const sgn = Math.sign(p) || 1;
      const hop = a > 0.5 ? Math.abs(Math.sin(a * (0.12 + d.r[4] * 0.1))) * Math.min(4, a * 0.08) * (d.kind === "car" ? 0.7 : 1.4) : 0;
      const tumble = a * (0.04 + d.r[2] * 0.08);
      const pos: V3 = [d.x + p, hop, d.z + (d.r[4] - 0.5) * a * 0.15];
      if (d.kind === "car") return <Car key={i} position={pos} rotation={[tumble * 0.6 * sgn, d.r[1] > 0.5 ? 0 : Math.PI, -sgn * tumble]} color={d.color} />;
      if (d.kind === "tree") {
        const up = clamp01(a / 6);
        return <Tree key={i} position={[d.x + p * up, hop * up, d.z]} rotation={[0, d.r[2] * 6, -sgn * up * 1.3 - sgn * tumble * up]} bend={sgn * Math.min(0.6, a * 0.2) * (1 - up)} scale={0.9 + d.r[3] * 0.4} />;
      }
      return <Person key={i} position={pos} rotation={[Math.sin(t * 3 + i) * tumble, d.r[2] * 6, -sgn * Math.min(1.4, a * 0.3) - sgn * tumble * 1.5]} color={d.color} />;
    })}
  </group>
);

/** Street + sidewalks + lane marks along X */
export const Street: React.FC<{ x0?: number; x1?: number; wet?: number }> = ({ x0 = -300, x1 = 300 }) => {
  const L = x1 - x0, cx = (x0 + x1) / 2;
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[cx, 0, 0]}>
        <planeGeometry args={[L, 10]} />
        <meshStandardMaterial color="#3b3e45" roughness={0.85} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[cx, 0.1, s * 8.5]}>
          <boxGeometry args={[L, 0.2, 7]} />
          <meshStandardMaterial color="#a9a59c" roughness={0.9} />
        </mesh>
      ))}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[cx, -0.01, 0]}>
        <planeGeometry args={[L, 400]} />
        <meshStandardMaterial color="#6f6a5f" roughness={1} />
      </mesh>
      {Array.from({ length: Math.floor(L / 8) }).map((_, i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[x0 + i * 8 + 2, 0.02, 0]}>
          <planeGeometry args={[3, 0.18]} />
          <meshBasicMaterial color="#f0e6b8" />
        </mesh>
      ))}
    </group>
  );
};

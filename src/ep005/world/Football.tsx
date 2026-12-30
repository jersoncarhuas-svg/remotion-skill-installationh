import React, { useMemo } from "react";
import * as THREE from "three";
import { random } from "remotion";
import { V3, clamp01, lerp } from "../../lib/util";
import { Glow } from "../../three/Props";

/* ---------------- helpers ---------------- */
const TEX = new Map<string, THREE.Texture>();
export const canvasTex = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, repeat?: [number, number]) => {
  if (TEX.has(key)) return TEX.get(key)!;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  TEX.set(key, t);
  return t;
};
const shadowTex = () =>
  canvasTex("shadow", 128, 128, (g) => {
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, "rgba(0,0,0,0.85)");
    gr.addColorStop(0.45, "rgba(0,0,0,0.45)");
    gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
  });

/** soft contact shadow on the ground */
export const Shadow: React.FC<{ p: V3; r?: number; o?: number; sx?: number }> = ({ p, r = 0.5, o = 0.7, sx = 1 }) => (
  <mesh position={[p[0], 0.012, p[2]]} rotation={[-Math.PI / 2, 0, 0]} scale={[r * 2 * sx, r * 2, 1]} renderOrder={2}>
    <planeGeometry args={[1, 1]} />
    <meshBasicMaterial map={shadowTex()} transparent opacity={o} depthWrite={false} />
  </mesh>
);

/* ---------------- ball ---------------- */
export const BALL_R = 0.14;
const ICO = (() => {
  const g = new THREE.IcosahedronGeometry(1, 0);
  const p = g.attributes.position as THREE.BufferAttribute;
  const out: THREE.Vector3[] = [];
  for (let i = 0; i < p.count; i++) {
    const v = new THREE.Vector3(p.getX(i), p.getY(i), p.getZ(i)).normalize();
    if (!out.some((o) => o.distanceTo(v) < 0.01)) out.push(v);
  }
  return out;
})();
export const Ball: React.FC<{ p: V3; spin?: V3; r?: number; shadow?: boolean; glow?: number }> = ({ p, spin = [0, 0, 0], r = BALL_R, shadow = true, glow = 0 }) => (
  <>
    <group position={p} rotation={spin} scale={r}>
      <mesh>
        <sphereGeometry args={[1, 32, 24]} />
        <meshPhysicalMaterial color="#f4f4f0" roughness={0.35} clearcoat={0.6} emissive="#ffc23a" emissiveIntensity={glow} />
      </mesh>
      {ICO.map((v, i) => {
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), v);
        return (
          <mesh key={i} position={[v.x * 1.003, v.y * 1.003, v.z * 1.003]} quaternion={q}>
            <circleGeometry args={[0.36, 5]} />
            <meshStandardMaterial color="#15171c" roughness={0.4} />
          </mesh>
        );
      })}
    </group>
    {shadow && <Shadow p={p} r={r * (1.6 + Math.max(0, p[1] - r) * 0.5)} o={0.75 / (1 + Math.max(0, p[1] - r) * 0.9)} />}
  </>
);
/** a ballistic hop from a to b (linear xz, parabolic y) */
export const hop = (a: V3, b: V3, h: number, u: number): V3 => {
  const k = clamp01(u);
  return [lerp(a[0], b[0], k), lerp(a[1], b[1], k) + 4 * h * k * (1 - k), lerp(a[2], b[2], k)];
};

/* ---------------- pitch ---------------- */
const grassTex = () =>
  canvasTex(
    "grass",
    512,
    512,
    (g) => {
      for (let i = 0; i < 8; i++) {
        g.fillStyle = i % 2 ? "#2f7a2c" : "#3a8a33";
        g.fillRect(0, i * 64, 512, 64);
      }
      for (let i = 0; i < 9000; i++) {
        const x = random(`gx${i}`) * 512, y = random(`gy${i}`) * 512;
        g.fillStyle = `rgba(${20 + random(`gr${i}`) * 40},${70 + random(`gg${i}`) * 70},${20 + random(`gb${i}`) * 30},0.35)`;
        g.fillRect(x, y, 1.5, 3);
      }
    },
    [6, 10],
  );
const Line: React.FC<{ a: [number, number]; b: [number, number]; w?: number }> = ({ a, b, w = 0.12 }) => {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const len = Math.hypot(dx, dz);
  return (
    <mesh position={[(a[0] + b[0]) / 2, 0.006, (a[1] + b[1]) / 2]} rotation={[-Math.PI / 2, 0, Math.atan2(dx, dz)]}>
      <planeGeometry args={[w, len]} />
      <meshStandardMaterial color="#f2f5ef" roughness={0.8} />
    </mesh>
  );
};
/** pitch: goal line at z = gz (goal faces +z), field extends to +z */
export const Pitch: React.FC<{ gz?: number; size?: [number, number] }> = ({ gz = -18, size = [70, 110] }) => (
  <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, gz + size[1] / 2 - 8]}>
      <planeGeometry args={size} />
      <meshStandardMaterial map={grassTex()} roughness={0.95} />
    </mesh>
    <Line a={[-34, gz]} b={[34, gz]} />
    <Line a={[-17, gz]} b={[-17, gz + 14]} />
    <Line a={[17, gz]} b={[17, gz + 14]} />
    <Line a={[-17, gz + 14]} b={[17, gz + 14]} />
    <Line a={[-7.5, gz]} b={[-7.5, gz + 5]} />
    <Line a={[7.5, gz]} b={[7.5, gz + 5]} />
    <Line a={[-7.5, gz + 5]} b={[7.5, gz + 5]} />
    <Line a={[-34, gz + 50]} b={[34, gz + 50]} />
    <mesh position={[0, 0.007, gz + 9.5]} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[0.18, 20]} />
      <meshStandardMaterial color="#f2f5ef" />
    </mesh>
    <mesh position={[0, 0.006, gz + 14]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[6.9, 7.02, 64, 1, Math.PI * 0.2, Math.PI * 0.6]} />
      <meshStandardMaterial color="#f2f5ef" />
    </mesh>
  </group>
);
/** 3D grass blades around a point (close-up realism) */
export const Grass: React.FC<{ center: V3; size?: [number, number]; n?: number; seed?: string }> = ({ center, size = [10, 10], n = 5000, seed = "gr" }) => {
  const mesh = useMemo(() => {
    const geo = new THREE.ConeGeometry(0.007, 0.065, 3);
    geo.translate(0, 0.032, 0);
    const m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.9 }), n);
    const d = new THREE.Object3D();
    const c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      d.position.set(center[0] + (random(`${seed}x${i}`) - 0.5) * size[0], 0, center[2] + (random(`${seed}z${i}`) - 0.5) * size[1]);
      d.rotation.set((random(`${seed}a${i}`) - 0.5) * 0.6, random(`${seed}r${i}`) * 6, (random(`${seed}b${i}`) - 0.5) * 0.6);
      d.scale.setScalar(0.6 + random(`${seed}s${i}`) * 0.9);
      d.updateMatrix();
      m.setMatrixAt(i, d.matrix);
      m.setColorAt(i, c.setHSL(0.27 + random(`${seed}h${i}`) * 0.06, 0.55, 0.22 + random(`${seed}l${i}`) * 0.14));
    }
    return m;
  }, [center[0], center[2], size[0], size[1], n, seed]);
  return <primitive object={mesh} />;
};
/** flying turf / dirt particles */
export const Dirt: React.FC<{ t: number; t0: number; p: V3; n?: number; seed?: string; dir?: V3 }> = ({ t, t0, p, n = 26, seed = "d", dir = [0, 0, -1] }) => {
  const dt = t - t0;
  if (dt < 0 || dt > 0.9) return null;
  return (
    <group>
      {Array.from({ length: n }).map((_, i) => {
        const vx = (random(`${seed}x${i}`) - 0.5) * 2 + dir[0] * 1.5, vz = (random(`${seed}z${i}`) - 0.5) * 2 + dir[2] * 1.5, vy = 1.5 + random(`${seed}y${i}`) * 2.5;
        const y = Math.max(0.02, p[1] + vy * dt - 4.9 * dt * dt);
        const s = 0.025 + random(`${seed}s${i}`) * 0.03;
        return (
          <mesh key={i} position={[p[0] + vx * dt, y, p[2] + vz * dt]} rotation={[i, dt * 8 + i, 0]} scale={s * (1 - dt)}>
            <boxGeometry args={[1, 0.6, 1.2]} />
            <meshStandardMaterial color={i % 3 ? "#3d6b25" : "#5a3d22"} roughness={1} />
          </mesh>
        );
      })}
    </group>
  );
};

/* ---------------- goal with a reactive net ---------------- */
export const GOAL_W = 6.2, GOAL_H = 2.35, GOAL_D = 1.9;
/** hit: impact point (goal-local x,y) and time since impact (s) */
export const Goal: React.FC<{ position?: V3; hit?: { x: number; y: number; dt: number; amp?: number } | null }> = ({ position = [0, 0, -18], hit }) => {
  const { geo, base } = useMemo(() => {
    const W = GOAL_W, H = GOAL_H, D = GOAL_D;
    const nx = 24, ny = 10, nz = 8;
    const P = (x: number, y: number, z: number) => [x, y, z];
    const pts: number[][] = [];
    const segs: [number, number][] = [];
    const grid = (f: (u: number, v: number) => number[], nu: number, nv: number) => {
      const o = pts.length;
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) pts.push(f(i / nu, j / nv));
      for (let j = 0; j <= nv; j++)
        for (let i = 0; i <= nu; i++) {
          const id = o + j * (nu + 1) + i;
          if (i < nu) segs.push([id, id + 1]);
          if (j < nv) segs.push([id, id + nu + 1]);
        }
    };
    grid((u, v) => P(-W / 2 + u * W, v * H * 0.92, -D), nx, ny); // back
    grid((u, v) => P(-W / 2 + u * W, H - v * H * 0.08, -v * D), nx, nz); // roof
    grid((u, v) => P(-W / 2, v * H * (1 - 0.08 * u), -u * D), nz, ny); // left
    grid((u, v) => P(W / 2, v * H * (1 - 0.08 * u), -u * D), nz, ny); // right
    const arr = new Float32Array(segs.length * 6);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(arr, 3));
    const b = new Float32Array(segs.length * 6);
    segs.forEach(([a, c], k) => {
      b.set(pts[a], k * 6);
      b.set(pts[c], k * 6 + 3);
    });
    return { geo: g, base: b };
  }, []);
  const p = geo.attributes.position as THREE.BufferAttribute;
  const arr = p.array as Float32Array;
  let A = 0;
  if (hit && hit.dt >= 0) A = (hit.amp ?? 0.9) * (1 - Math.exp(-hit.dt * 30)) * Math.exp(-hit.dt * 2.2) * (1 + 0.25 * Math.sin(hit.dt * 18) * Math.exp(-hit.dt * 3));
  for (let i = 0; i < arr.length; i += 3) {
    const x = base[i], y = base[i + 1], z = base[i + 2];
    let d = 0;
    if (A > 0 && hit) d = A * Math.exp(-((x - hit.x) ** 2 + (y - hit.y) ** 2) / 1.1) * (0.3 + 0.7 * clamp01(-z / GOAL_D));
    arr[i] = x;
    arr[i + 1] = y - d * 0.15;
    arr[i + 2] = z - d;
  }
  p.needsUpdate = true;
  const post = (x: number) => (
    <mesh position={[x, GOAL_H / 2, 0]}>
      <cylinderGeometry args={[0.07, 0.07, GOAL_H, 16]} />
      <meshStandardMaterial color="#ffffff" roughness={0.3} />
    </mesh>
  );
  return (
    <group position={position}>
      {post(-GOAL_W / 2)}
      {post(GOAL_W / 2)}
      <mesh position={[0, GOAL_H, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.07, 0.07, GOAL_W + 0.14, 16]} />
        <meshStandardMaterial color="#ffffff" roughness={0.3} />
      </mesh>
      <lineSegments geometry={geo}>
        <lineBasicMaterial color="#e8ecf2" transparent opacity={0.55} />
      </lineSegments>
      <Shadow p={[0, 0, -GOAL_D / 2]} r={GOAL_W * 0.55} sx={1} o={0.35} />
    </group>
  );
};

/* ---------------- stadium ---------------- */
type Seat = { p: V3; c: THREE.Color; ph: number; h: number };
const CROWD_COLS = ["#c8102e", "#c8102e", "#e23a4c", "#f2f2f2", "#1b1d24", "#2f6b3a", "#ffd23a", "#3a62c8"];
const SKIN = ["#f0c8a0", "#d9a27b", "#b77b55", "#8a5a3c", "#5e3b28", "#f3d1b5"];
const buildSeats = (): { seats: Seat[]; steps: { p: V3; s: V3; ry: number }[] } => {
  const seats: Seat[] = [];
  const steps: { p: V3; s: V3; ry: number }[] = [];
  const stand = (cx: number, cz: number, ry: number, len: number, key: string) => {
    for (let r = 0; r < 14; r++) {
      const off = 4 + r * 0.95, y = 0.9 + r * 0.62;
      const lx = 0, lz = off;
      const cos = Math.cos(ry), sin = Math.sin(ry);
      steps.push({ p: [cx + lz * sin, y / 2, cz + lz * cos], s: [len, y, 0.95], ry });
      for (let i = 0; i < len / 0.72; i++) {
        const x = -len / 2 + 0.36 + i * 0.72 + (random(`${key}j${r}${i}`) - 0.5) * 0.15;
        if (random(`${key}e${r}${i}`) < 0.06) continue;
        seats.push({
          p: [cx + x * cos + lz * sin + lx, y, cz - x * sin + lz * cos],
          c: new THREE.Color(CROWD_COLS[Math.floor(random(`${key}c${r}${i}`) * CROWD_COLS.length)]),
          ph: random(`${key}p${r}${i}`) * 6.28,
          h: 0.85 + random(`${key}h${r}${i}`) * 0.3,
        });
      }
    }
  };
  stand(0, -27, Math.PI, 80, "N"); // behind the goal
  stand(0, 57, 0, 80, "S");
  stand(-38, 15, -Math.PI / 2, 96, "W");
  stand(38, 15, Math.PI / 2, 96, "E");
  return { seats, steps };
};
let SEATS: ReturnType<typeof buildSeats> | null = null;
export const Stadium: React.FC<{ t: number; cheer?: number; lights?: number; flashes?: number }> = ({ t, cheer = 0, lights = 1, flashes = 0.4 }) => {
  if (!SEATS) SEATS = buildSeats();
  const { seats, steps } = SEATS;
  const meshes = useMemo(() => {
    const body = new THREE.InstancedMesh(new THREE.BoxGeometry(0.42, 0.62, 0.3), new THREE.MeshStandardMaterial({ roughness: 0.85 }), seats.length);
    const head = new THREE.InstancedMesh(new THREE.SphereGeometry(0.15, 8, 6), new THREE.MeshStandardMaterial({ roughness: 0.8 }), seats.length);
    seats.forEach((s, i) => {
      body.setColorAt(i, s.c);
      head.setColorAt(i, new THREE.Color(SKIN[i % SKIN.length]));
    });
    return { body, head };
  }, [seats]);
  const d = new THREE.Object3D();
  seats.forEach((s, i) => {
    const j = cheer * Math.max(0, Math.sin(t * 9 + s.ph)) * 0.35 + 0.02 * Math.sin(t * 2 + s.ph);
    d.position.set(s.p[0], s.p[1] + 0.31 * s.h + j, s.p[2]);
    d.rotation.set(0, 0, 0);
    d.scale.set(1, s.h, 1);
    d.updateMatrix();
    meshes.body.setMatrixAt(i, d.matrix);
    d.position.set(s.p[0], s.p[1] + 0.62 * s.h + 0.17 + j, s.p[2]);
    d.scale.set(1, 1, 1);
    d.updateMatrix();
    meshes.head.setMatrixAt(i, d.matrix);
  });
  meshes.body.instanceMatrix.needsUpdate = true;
  meshes.head.instanceMatrix.needsUpdate = true;
  // phone / camera flashes
  const fl = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(400 * 3), 3));
    return g;
  }, []);
  const fp = fl.attributes.position as THREE.BufferAttribute;
  const slot = Math.floor(t * 12);
  for (let i = 0; i < 400; i++) {
    const s = seats[Math.floor(random(`f${i}_${slot}`) * seats.length)];
    const on = random(`fo${i}_${slot}`) < flashes;
    fp.setXYZ(i, s.p[0], on ? s.p[1] + 1.1 : -50, s.p[2]);
  }
  fp.needsUpdate = true;
  const tower = (x: number, z: number) => (
    <group position={[x, 0, z]}>
      <mesh position={[0, 14, 0]}>
        <cylinderGeometry args={[0.35, 0.6, 28, 10]} />
        <meshStandardMaterial color="#2a2e38" metalness={0.6} roughness={0.4} />
      </mesh>
      <group position={[0, 28.5, 0]} rotation={[0, Math.atan2(-x, -z + 15), 0]}>
        <mesh rotation={[-0.5, 0, 0]}>
          <boxGeometry args={[6, 3, 0.4]} />
          <meshStandardMaterial color="#ffffff" emissive="#fffbe8" emissiveIntensity={3 * lights} toneMapped={false} />
        </mesh>
        <Glow position={[0, 0, 0.8]} color="#fff6dc" size={22 * lights} opacity={0.75 * lights} />
      </group>
    </group>
  );
  return (
    <group>
      {steps.map((s, i) => (
        <mesh key={i} position={s.p} rotation={[0, s.ry, 0]}>
          <boxGeometry args={s.s} />
          <meshStandardMaterial color={i % 2 ? "#23262e" : "#1c1f26"} roughness={0.9} />
        </mesh>
      ))}
      <primitive object={meshes.body} />
      <primitive object={meshes.head} />
      <points geometry={fl}>
        <pointsMaterial color="#ffffff" size={0.5} sizeAttenuation transparent opacity={0.9} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </points>
      {/* LED boards */}
      {[
        [0, -22.5, 0, 70],
        [-35, 15, Math.PI / 2, 90],
        [35, 15, -Math.PI / 2, 90],
      ].map(([x, z, ry, len], i) => (
        <mesh key={i} position={[x, 0.5, z]} rotation={[0, ry, 0]}>
          <boxGeometry args={[len, 1, 0.2]} />
          <meshStandardMaterial map={boardTex()} emissiveMap={boardTex()} emissive="#ffffff" emissiveIntensity={0.9} toneMapped={false} />
        </mesh>
      ))}
      {tower(-40, -30)}
      {tower(40, -30)}
      {tower(-40, 60)}
      {tower(40, 60)}
      {/* roof rims */}
      {[
        [0, -40.5, 0, 90],
        [-51, 15, Math.PI / 2, 110],
        [51, 15, -Math.PI / 2, 110],
      ].map(([x, z, ry, len], i) => (
        <mesh key={i} position={[x, 13, z]} rotation={[0, ry, 0]}>
          <boxGeometry args={[len, 1.2, 8]} />
          <meshStandardMaterial color="#14161c" metalness={0.5} roughness={0.5} />
        </mesh>
      ))}
    </group>
  );
};
const boardTex = () =>
  canvasTex(
    "board",
    1024,
    64,
    (g) => {
      g.fillStyle = "#06070c";
      g.fillRect(0, 0, 1024, 64);
      const items: [string, string][] = [["HIPÓTESIS 404", "#3fe0ff"], ["CIENCIA • HUMOR", "#ffe14d"], ["¿Y SI...?", "#ff3b4e"]];
      g.font = "bold 40px sans-serif";
      g.textBaseline = "middle";
      let x = 20;
      for (let k = 0; k < 3; k++)
        for (const [s, c] of items) {
          g.fillStyle = c;
          g.fillText(s, x, 34);
          x += g.measureText(s).width + 50;
        }
    },
    [4, 1],
  );

/* ---------------- confetti ---------------- */
export const Confetti: React.FC<{ t: number; t0: number; center: V3; n?: number; box?: V3 }> = ({ t, t0, center, n = 260, box = [10, 8, 8] }) => {
  const dt = t - t0;
  if (dt < 0) return null;
  const cols = ["#ff3b4e", "#ffe14d", "#3fe0ff", "#ffffff", "#5dffb0", "#ff9a3c"];
  return (
    <group>
      {Array.from({ length: n }).map((_, i) => {
        const x = center[0] + (random(`cx${i}`) - 0.5) * box[0] + Math.sin(dt * 2 + i) * 0.3;
        const y = center[1] + box[1] * (0.5 + random(`cy${i}`) * 0.5) - dt * (0.9 + random(`cv${i}`) * 0.8);
        const z = center[2] + (random(`cz${i}`) - 0.5) * box[2];
        if (y < 0.02) return null;
        return (
          <mesh key={i} position={[x, y, z]} rotation={[dt * 5 + i, dt * 3 + i * 2, i]}>
            <planeGeometry args={[0.09, 0.05]} />
            <meshStandardMaterial color={cols[i % cols.length]} side={THREE.DoubleSide} emissive={cols[i % cols.length]} emissiveIntensity={0.25} />
          </mesh>
        );
      })}
    </group>
  );
};

/* ---------------- H404 football kit (skeleton-local units) ---------------- */
const RED = "#d01a2a";
const SevenGlyph: React.FC<{ color?: string; s?: number }> = ({ color = "#ffffff", s = 1 }) => (
  <group scale={s}>
    <mesh position={[0, 0.3, 0]}>
      <boxGeometry args={[0.42, 0.09, 0.02]} />
      <meshStandardMaterial color={color} roughness={0.5} />
    </mesh>
    <mesh position={[0.04, -0.03, 0]} rotation={[0, 0, -0.42]}>
      <boxGeometry args={[0.1, 0.66, 0.02]} />
      <meshStandardMaterial color={color} roughness={0.5} />
    </mesh>
  </group>
);
export { SevenGlyph };
export const Jersey: React.FC<{ color?: string }> = ({ color = RED }) => (
  <group>
    <mesh position={[0, 2.78, -0.05]} scale={[1, 1, 0.82]}>
      <cylinderGeometry args={[0.7, 0.6, 1.55, 40, 1, true]} />
      <meshStandardMaterial color={color} roughness={0.62} side={THREE.DoubleSide} />
    </mesh>
    <mesh position={[0, 3.52, -0.05]} scale={[1, 0.35, 0.82]}>
      <sphereGeometry args={[0.7, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
      <meshStandardMaterial color={color} roughness={0.62} />
    </mesh>
    {/* collar */}
    <mesh position={[0, 3.66, -0.12]} rotation={[Math.PI / 2 + 0.25, 0, 0]}>
      <torusGeometry args={[0.2, 0.045, 10, 28]} />
      <meshStandardMaterial color="#ffffff" roughness={0.5} />
    </mesh>
    {/* hem stripe */}
    <mesh position={[0, 2.03, -0.05]} scale={[1, 1, 0.82]}>
      <cylinderGeometry args={[0.605, 0.6, 0.06, 40, 1, true]} />
      <meshStandardMaterial color="#ffffff" roughness={0.5} side={THREE.DoubleSide} />
    </mesh>
    {/* numbers */}
    <group position={[0, 2.95, -0.63]} rotation={[0, Math.PI, 0]}>
      <SevenGlyph s={1.15} />
    </group>
    <group position={[0.3, 3.15, 0.54]} rotation={[-0.05, 0.25, 0]}>
      <SevenGlyph s={0.35} />
    </group>
  </group>
);
export const Sleeve: React.FC<{ color?: string }> = ({ color = RED }) => (
  <mesh position={[0, -0.22, 0]}>
    <cylinderGeometry args={[0.17, 0.15, 0.48, 20, 1, true]} />
    <meshStandardMaterial color={color} roughness={0.62} side={THREE.DoubleSide} />
  </mesh>
);
export const ShortsHip: React.FC<{ color?: string }> = ({ color = "#ffffff" }) => (
  <mesh position={[0, -0.05, -0.02]} scale={[1.2, 1, 0.9]}>
    <cylinderGeometry args={[0.44, 0.47, 0.42, 30]} />
    <meshStandardMaterial color={color} roughness={0.6} />
  </mesh>
);
export const ShortsLeg: React.FC<{ color?: string }> = ({ color = "#ffffff" }) => (
  <mesh position={[0, -0.22, 0]}>
    <cylinderGeometry args={[0.22, 0.2, 0.46, 20]} />
    <meshStandardMaterial color={color} roughness={0.6} />
  </mesh>
);
export const SockBoot: React.FC<{ sock?: string; boot?: string }> = ({ sock = RED, boot = "#111216" }) => (
  <group>
    <mesh position={[0, -0.38, 0]}>
      <cylinderGeometry args={[0.105, 0.085, 0.72, 16]} />
      <meshStandardMaterial color={sock} roughness={0.75} />
    </mesh>
    <mesh position={[0, -0.06, 0]}>
      <cylinderGeometry args={[0.112, 0.11, 0.08, 16]} />
      <meshStandardMaterial color="#ffffff" roughness={0.7} />
    </mesh>
    {/* boot */}
    <mesh position={[0, -0.84, 0.11]} scale={[1, 1, 1]}>
      <boxGeometry args={[0.23, 0.13, 0.44]} />
      <meshStandardMaterial color={boot} roughness={0.3} metalness={0.2} />
    </mesh>
    <mesh position={[0, -0.82, 0.33]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 0.55]}>
      <cylinderGeometry args={[0.115, 0.115, 0.13, 16, 1, false, 0, Math.PI]} />
      <meshStandardMaterial color={boot} roughness={0.3} metalness={0.2} />
    </mesh>
    <mesh position={[0, -0.8, 0.12]}>
      <boxGeometry args={[0.235, 0.025, 0.3]} />
      <meshStandardMaterial color="#ffc23a" metalness={0.8} roughness={0.25} />
    </mesh>
  </group>
);
/** stylised muscles over the bones (fatigue visual). heat 0 healthy .. 1 exhausted */
export const muscleMat = (heat: number, pulse: number) => (
  <meshStandardMaterial
    color={new THREE.Color("#e0505a").lerp(new THREE.Color("#7a1030"), heat)}
    emissive={new THREE.Color("#ff2a3a")}
    emissiveIntensity={0.15 + pulse * 0.6 * heat}
    transparent
    opacity={0.78}
    roughness={0.5}
  />
);
export const MuscleTorso: React.FC<{ heat: number; pulse: number }> = ({ heat, pulse }) => (
  <group>
    {[-1, 1].map((s) => (
      <mesh key={s} position={[s * 0.27, 3.2, 0.42]} scale={[0.3, 0.22, 0.12]} rotation={[0, 0, s * 0.2]}>
        <sphereGeometry args={[1, 20, 14]} />
        {muscleMat(heat, pulse)}
      </mesh>
    ))}
    {[0, 1, 2].map((r) =>
      [-1, 1].map((s) => (
        <mesh key={`${r}${s}`} position={[s * 0.12, 2.75 - r * 0.2, 0.38]} scale={[0.1, 0.085, 0.07]}>
          <sphereGeometry args={[1, 14, 10]} />
          {muscleMat(heat, pulse)}
        </mesh>
      )),
    )}
  </group>
);
export const MuscleLimb: React.FC<{ heat: number; pulse: number; len: number; r: number; at?: number; front?: number }> = ({ heat, pulse, len, r, at = 0.45, front = 0.04 }) => (
  <mesh position={[0, -len * at, front]} scale={[r, len * 0.42, r * 1.05]}>
    <sphereGeometry args={[1, 18, 14]} />
    {muscleMat(heat, pulse)}
  </mesh>
);

/* ---------------- stylised human athlete ---------------- */
export type AP = {
  legL?: number; legR?: number; kneeL?: number; kneeR?: number; spreadL?: number; spreadR?: number;
  armL?: V3; armR?: V3; elbowL?: number; elbowR?: number;
  spine?: number; twist?: number; lean?: number; head?: V3; jaw?: number; smile?: number; brow?: number; look?: number; blink?: number;
};
export type Look = {
  shirt: string; shorts: string; socks: string; boots?: string; skin: string; hair: string; hairStyle?: "quiff" | "buzz" | "curly" | "bald" | "side";
  num?: number | null; numColor?: string; suit?: boolean; beard?: boolean;
  stripes?: [string, string]; numLabel?: string; // optional: vertical-striped shirt + printed number (defaults keep the old look)
};
export const stripeTex = (a: string, b: string) =>
  canvasTex(`stripes${a}${b}`, 256, 64, (g) => {
    for (let i = 0; i < 8; i++) {
      g.fillStyle = i % 2 ? b : a;
      g.fillRect(i * 32, 0, 32, 64);
    }
  });
export const numTex = (label: string, color: string, outline = "#1b2a5a") =>
  canvasTex(`num${label}${color}`, 256, 256, (g) => {
    g.font = "bold 190px sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.lineWidth = 14;
    g.strokeStyle = outline;
    g.strokeText(label, 128, 140);
    g.fillStyle = color;
    g.fillText(label, 128, 140);
  });
export const NumPlate: React.FC<{ label: string; color?: string; size?: number }> = ({ label, color = "#ffffff", size = 0.3 }) => (
  <mesh>
    <planeGeometry args={[size, size]} />
    <meshStandardMaterial map={numTex(label, color)} transparent alphaTest={0.05} roughness={0.6} depthWrite={false} />
  </mesh>
);
export const CR_LOOK: Look = { shirt: "#c8102e", shorts: "#14532d", socks: "#c8102e", boots: "#f4f4f4", skin: "#c98d67", hair: "#17110d", hairStyle: "quiff", num: 7, numColor: "#ffd23a" };
const Lim: React.FC<{ len: number; r0: number; r1: number; color: string; y0?: number }> = ({ len, r0, r1, color, y0 = 0 }) => (
  <mesh position={[0, y0 - len / 2, 0]}>
    <capsuleGeometry args={[(r0 + r1) / 2, len, 6, 14]} />
    <meshStandardMaterial color={color} roughness={0.6} />
  </mesh>
);
export const Athlete: React.FC<{ look: Look; pose?: AP; position?: V3; ry?: number; rx?: number; rz?: number; scale?: number; hold?: React.ReactNode; shadow?: boolean; headExtra?: React.ReactNode }> = ({
  look, pose = {}, position = [0, 0, 0], ry = 0, rx = 0, rz = 0, scale = 1, hold, shadow = true, headExtra,
}) => {
  const L = look;
  const pants = L.suit ? L.shorts : L.skin;
  const leg = (s: 1 | -1) => {
    const a = (s === -1 ? pose.legL : pose.legR) ?? 0;
    const k = (s === -1 ? pose.kneeL : pose.kneeR) ?? 0;
    const sp = (s === -1 ? pose.spreadL : pose.spreadR) ?? 0;
    return (
      <group key={s} position={[s * 0.11, 0, 0]} rotation={[a, 0, s * (0.03 + sp)]}>
        <Lim len={0.3} r0={0.085} r1={0.07} color={pants} y0={-0.04} />
        {!L.suit && (
          <mesh position={[0, -0.12, 0]}>
            <cylinderGeometry args={[0.1, 0.095, 0.24, 16]} />
            <meshStandardMaterial color={L.shorts} roughness={0.6} />
          </mesh>
        )}
        <group position={[0, -0.44, 0]} rotation={[k, 0, 0]}>
          <Lim len={0.32} r0={0.065} r1={0.05} color={L.suit ? L.shorts : L.socks} y0={-0.02} />
          {!L.suit && (
            <mesh position={[0, -0.08, 0]}>
              <cylinderGeometry args={[0.068, 0.064, 0.05, 14]} />
              <meshStandardMaterial color="#ffffff" />
            </mesh>
          )}
          <mesh position={[0, -0.44, 0.06]}>
            <boxGeometry args={[0.1, 0.08, 0.26]} />
            <meshStandardMaterial color={L.boots ?? "#111"} roughness={0.35} />
          </mesh>
        </group>
      </group>
    );
  };
  const arm = (s: 1 | -1) => {
    const a = (s === -1 ? pose.armL : pose.armR) ?? [0, 0, s * 0.12];
    const e = (s === -1 ? pose.elbowL : pose.elbowR) ?? -0.2;
    return (
      <group key={s} position={[s * 0.255, 0.5, 0]} rotation={a}>
        <mesh>
          <sphereGeometry args={[0.075, 16, 12]} />
          <meshStandardMaterial color={L.shirt} roughness={0.6} />
        </mesh>
        <Lim len={0.2} r0={0.055} r1={0.05} color={L.suit ? L.shirt : L.skin} y0={-0.03} />
        <mesh position={[0, -0.07, 0]}>
          <cylinderGeometry args={[0.072, 0.065, L.suit ? 0.29 : 0.15, 14]} />
          <meshStandardMaterial color={L.shirt} roughness={0.6} />
        </mesh>
        <group position={[0, -0.28, 0]} rotation={[e, 0, 0]}>
          <Lim len={0.2} r0={0.045} r1={0.038} color={L.suit ? L.shirt : L.skin} y0={-0.01} />
          <mesh position={[0, -0.27, 0.01]} scale={[0.9, 1.1, 0.7]}>
            <sphereGeometry args={[0.052, 14, 10]} />
            <meshStandardMaterial color={L.skin} roughness={0.6} />
          </mesh>
          {s === 1 && hold ? <group position={[0, -0.3, 0.04]}>{hold}</group> : null}
        </group>
      </group>
    );
  };
  const jaw = pose.jaw ?? 0, smile = pose.smile ?? 0, brow = pose.brow ?? 0, gaze = pose.look ?? 0, blink = pose.blink ?? 0;
  const hairM = <meshStandardMaterial color={L.hair} roughness={0.75} />;
  return (
    <group position={position} scale={scale}>
      {shadow && <Shadow p={[0, 0, 0]} r={0.42} o={0.6} />}
      <group rotation={[rx, ry, rz]}>
        <group position={[0, 0.98, 0]}>
          {/* hips */}
          <mesh position={[0, 0.02, 0]} scale={[1.25, 0.8, 0.85]}>
            <sphereGeometry args={[0.15, 20, 14]} />
            <meshStandardMaterial color={L.shorts} roughness={0.6} />
          </mesh>
          {leg(-1)}
          {leg(1)}
          <group rotation={[pose.spine ?? 0, pose.twist ?? 0, pose.lean ?? 0]}>
            {/* torso (V shape) */}
            <mesh position={[0, 0.3, 0]} scale={[1, 1, 0.64]}>
              <cylinderGeometry args={[0.25, 0.165, 0.5, 28]} />
              {L.stripes ? <meshStandardMaterial map={stripeTex(L.stripes[0], L.stripes[1])} roughness={0.6} /> : <meshStandardMaterial color={L.shirt} roughness={0.6} />}
            </mesh>
            <mesh position={[0, 0.53, 0]} scale={[1, 0.38, 0.64]}>
              <sphereGeometry args={[0.25, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2]} />
              <meshStandardMaterial color={L.shirt} roughness={0.6} />
            </mesh>
            {L.suit ? (
              <>
                <mesh position={[0, 0.46, 0.16]} rotation={[-0.15, 0, 0]}>
                  <planeGeometry args={[0.13, 0.2]} />
                  <meshStandardMaterial color="#f5f5f5" side={THREE.DoubleSide} />
                </mesh>
                <mesh position={[0, 0.38, 0.17]} rotation={[-0.12, 0, 0]}>
                  <boxGeometry args={[0.045, 0.24, 0.01]} />
                  <meshStandardMaterial color="#b0122a" />
                </mesh>
              </>
            ) : (
              <mesh position={[0, 0.6, 0.02]} rotation={[Math.PI / 2 + 0.3, 0, 0]}>
                <torusGeometry args={[0.07, 0.016, 8, 20]} />
                <meshStandardMaterial color="#ffffff" />
              </mesh>
            )}
            {L.numLabel && (
              <>
                <group position={[0, 0.32, -0.168]} rotation={[0.05, Math.PI, 0]}>
                  <NumPlate label={L.numLabel} color={L.numColor ?? "#fff"} size={0.26} />
                </group>
                <group position={[0.09, 0.42, 0.155]} rotation={[0, 0.3, 0]}>
                  <NumPlate label={L.numLabel} color={L.numColor ?? "#fff"} size={0.09} />
                </group>
              </>
            )}
            {L.num != null && (
              <>
                <group position={[0, 0.32, -0.165]} rotation={[0.05, Math.PI, 0]}>
                  <SevenGlyph s={0.4} color={L.numColor ?? "#fff"} />
                </group>
                <group position={[0.1, 0.43, 0.15]} rotation={[0, 0.3, 0]}>
                  <SevenGlyph s={0.13} color={L.numColor ?? "#fff"} />
                </group>
              </>
            )}
            {arm(-1)}
            {arm(1)}
            {/* neck */}
            <mesh position={[0, 0.66, 0]}>
              <cylinderGeometry args={[0.055, 0.065, 0.12, 14]} />
              <meshStandardMaterial color={L.skin} roughness={0.6} />
            </mesh>
            {/* head */}
            <group position={[0, 0.72, 0.01]} rotation={pose.head ?? [0, 0, 0]}>
              <mesh position={[0, 0.15, 0]} scale={[0.9, 1.06, 0.98]}>
                <sphereGeometry args={[0.15, 36, 28]} />
                <meshStandardMaterial color={L.skin} roughness={0.55} />
              </mesh>
              {/* strong jaw / chin */}
              <mesh position={[0, 0.06, 0.03]} scale={[0.8, 0.62, 0.86]}>
                <sphereGeometry args={[0.13, 28, 20]} />
                <meshStandardMaterial color={L.skin} roughness={0.55} />
              </mesh>
              {[-1, 1].map((s) => (
                <mesh key={s} position={[s * 0.135, 0.14, -0.005]} scale={[0.4, 0.75, 0.55]}>
                  <sphereGeometry args={[0.05, 12, 10]} />
                  <meshStandardMaterial color={L.skin} roughness={0.6} />
                </mesh>
              ))}
              {/* hair */}
              {L.hairStyle !== "bald" && (
                <>
                  <mesh position={[0, 0.165, -0.008]} scale={[0.93, 1.02, 1.0]} rotation={[-0.35, 0, 0]}>
                    <sphereGeometry args={[0.154, 36, 20, 0, Math.PI * 2, 0, L.hairStyle === "buzz" ? 1.15 : 1.3]} />
                    {hairM}
                  </mesh>
                  <mesh position={[0, 0.17, -0.02]} scale={[0.93, 1.0, 1.0]} rotation={[-1.75, 0, 0]}>
                    <sphereGeometry args={[0.153, 36, 20, 0, Math.PI * 2, 0, 1.2]} />
                    {hairM}
                  </mesh>
                </>
              )}
              {L.hairStyle === "quiff" && (
                <>
                  <mesh position={[0, 0.295, 0.075]} rotation={[0.5, 0, 0]} scale={[0.1, 0.045, 0.075]}>
                    <sphereGeometry args={[1, 20, 14]} />
                    {hairM}
                  </mesh>
                  <mesh position={[0.02, 0.305, 0.02]} rotation={[0.2, 0, 0]} scale={[0.11, 0.04, 0.09]}>
                    <sphereGeometry args={[1, 20, 14]} />
                    {hairM}
                  </mesh>
                </>
              )}
              {L.hairStyle === "side" && (
                <mesh position={[0.035, 0.27, 0.1]} rotation={[0.55, 0, -0.35]} scale={[0.12, 0.035, 0.07]}>
                  <sphereGeometry args={[1, 20, 14]} />
                  {hairM}
                </mesh>
              )}
              {L.hairStyle === "curly" &&
                Array.from({ length: 14 }).map((_, i) => {
                  const a = (i / 14) * Math.PI * 2;
                  return (
                    <mesh key={i} position={[Math.cos(a) * 0.1, 0.27 + Math.sin(i * 2.3) * 0.015, Math.sin(a) * 0.1 - 0.01]}>
                      <sphereGeometry args={[0.055, 10, 8]} />
                      {hairM}
                    </mesh>
                  );
                })}
              {/* face */}
              {[-1, 1].map((s) => (
                <group key={s} position={[s * 0.052, 0.155, 0.125]}>
                  <mesh scale={[1, 1 - blink * 0.9, 0.6]}>
                    <sphereGeometry args={[0.026, 16, 12]} />
                    <meshStandardMaterial color="#ffffff" roughness={0.2} />
                  </mesh>
                  {blink < 0.6 && (
                    <>
                      <mesh position={[gaze * 0.008, 0, 0.012]} scale={[1, 1, 0.5]}>
                        <sphereGeometry args={[0.015, 12, 10]} />
                        <meshStandardMaterial color="#3a2414" roughness={0.2} />
                      </mesh>
                      <mesh position={[gaze * 0.008 + 0.005, 0.006, 0.02]}>
                        <sphereGeometry args={[0.004, 8, 6]} />
                        <meshBasicMaterial color="#ffffff" />
                      </mesh>
                    </>
                  )}
                  <mesh position={[0, 0.042 + brow * 0.012, 0.012]} rotation={[0, 0, s * (-0.12 - brow * 0.25)]}>
                    <boxGeometry args={[0.058, 0.012, 0.012]} />
                    {hairM}
                  </mesh>
                </group>
              ))}
              <mesh position={[0, 0.11, 0.152]} scale={[0.6, 1, 0.7]} rotation={[0.25, 0, 0]}>
                <coneGeometry args={[0.025, 0.06, 10]} />
                <meshStandardMaterial color={L.skin} roughness={0.55} />
              </mesh>
              {/* mouth */}
              <group position={[0, 0.055 - jaw * 0.01, 0.135]}>
                <mesh scale={[0.045 + smile * 0.012, 0.008 + jaw * 0.03, 0.02]}>
                  <sphereGeometry args={[1, 16, 10]} />
                  <meshStandardMaterial color="#3a1210" roughness={0.7} />
                </mesh>
                {smile + jaw > 0.25 && (
                  <mesh position={[0, 0.006 + jaw * 0.012, 0.012]}>
                    <boxGeometry args={[0.06 + smile * 0.01, 0.012, 0.01]} />
                    <meshStandardMaterial color="#ffffff" roughness={0.3} />
                  </mesh>
                )}
              </group>
              {L.beard && (
                <mesh position={[0, 0.03, 0.06]} scale={[0.85, 0.5, 0.82]}>
                  <sphereGeometry args={[0.135, 24, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
                  {hairM}
                </mesh>
              )}
              {headExtra}
            </group>
          </group>
        </group>
      </group>
    </group>
  );
};
/** athlete running cycle */
export const runA = (t: number, k = 1, sp = 9): AP => {
  const ph = t * sp;
  return {
    legL: -0.75 * Math.sin(ph) * k, legR: 0.75 * Math.sin(ph) * k,
    kneeL: (0.25 + 1.1 * Math.max(0, Math.sin(ph + 1.9))) * k, kneeR: (0.25 + 1.1 * Math.max(0, Math.sin(ph + 1.9 + Math.PI))) * k,
    armL: [0.8 * Math.sin(ph) * k, 0, -0.15], armR: [-0.8 * Math.sin(ph) * k, 0, 0.15], elbowL: -1.4 * k - 0.2, elbowR: -1.4 * k - 0.2,
    spine: 0.22 * k,
  };
};
export const runBob = (t: number, k = 1, sp = 9) => 0.06 * Math.abs(Math.sin(t * sp)) * k;

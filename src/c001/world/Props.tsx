import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { cancelRender, continueRender, delayRender, random, staticFile } from "remotion";
import { V3, clamp01 } from "../../lib/util";
import { Glow } from "../../three/Props";

/* ---------------- real product photos (background removed, never redrawn) ---------------- */
const TEX = new Map<string, THREE.Texture>();
export const useTex = (src: string) => {
  const [tex, setTex] = useState<THREE.Texture | null>(TEX.get(src) ?? null);
  const [handle] = useState(() => (TEX.has(src) ? null : delayRender(`tex ${src}`)));
  useEffect(() => {
    if (tex) return;
    new THREE.TextureLoader().load(
      staticFile(src),
      (t) => {
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 8;
        TEX.set(src, t);
        setTex(t);
        if (handle !== null) continueRender(handle);
      },
      undefined,
      (e) => cancelRender(e),
    );
  }, [handle, src, tex]);
  return tex;
};
/** load every product photo before any ThreeCanvas mounts (the canvas only redraws on frame changes) */
export const usePreloadProducts = () => {
  const all = PRODUCTS_SRC;
  const [ready, setReady] = useState(() => all.every((s) => TEX.has(s)));
  const [handle] = useState(() => (ready ? null : delayRender("product photos")));
  useEffect(() => {
    if (ready) return;
    Promise.all(
      all.map(
        (src) =>
          new Promise<void>((res, rej) =>
            new THREE.TextureLoader().load(
              staticFile(src),
              (t) => {
                t.colorSpace = THREE.SRGBColorSpace;
                t.anisotropy = 8;
                TEX.set(src, t);
                res();
              },
              undefined,
              rej,
            ),
          ),
      ),
    )
      .then(() => {
        setReady(true);
        if (handle !== null) continueRender(handle);
      })
      .catch((e) => cancelRender(e));
  }, [all, handle, ready]);
  return ready;
};
const PRODUCTS_SRC = ["mandarin_bottle", "mandarin_set", "khamrah_bottle", "khamrah_set", "9pm_bottle", "9pm_set"].map((n) => `products/${n}.png`);
export type ProductId = "mandarin" | "khamrah" | "9pm";
export const PRODUCTS: Record<ProductId, { bottle: string; set: string; color: string; name: string; brand: string }> = {
  mandarin: { bottle: "products/mandarin_bottle.png", set: "products/mandarin_set.png", color: "#FF8A1E", name: "ODYSSEY MANDARIN SKY", brand: "ARMAF" },
  khamrah: { bottle: "products/khamrah_bottle.png", set: "products/khamrah_set.png", color: "#E9B44C", name: "KHAMRAH QAHWA", brand: "LATTAFA" },
  "9pm": { bottle: "products/9pm_bottle.png", set: "products/9pm_set.png", color: "#B8C6FF", name: "9PM", brand: "AFNAN" },
};
/** camera-facing photo of the real product (front view only). h = height in local units */
export const Product: React.FC<{ id: ProductId; set?: boolean; h: number; position?: V3; o?: number; front?: boolean; tilt?: number }> = ({
  id, set = false, h, position = [0, 0, 0], o = 1, front = false, tilt = 0,
}) => {
  const tex = useTex(set ? PRODUCTS[id].set : PRODUCTS[id].bottle);
  const mat = useMemo(() => new THREE.SpriteMaterial({ transparent: true, toneMapped: false, alphaTest: 0.02 }), []);
  if (!tex) return null;
  const img = tex.image as { width: number; height: number };
  mat.map = tex;
  mat.opacity = o;
  mat.rotation = tilt;
  mat.depthTest = !front;
  mat.needsUpdate = true;
  return <sprite material={mat} position={position} scale={[(h * img.width) / img.height, h, 1]} renderOrder={front ? 50 : 0} />;
};

/* ---------------- spray mist ---------------- */
export const Mist: React.FC<{ k: number; position: V3; dir?: V3; color?: string; n?: number; seed?: string }> = ({ k, position, dir = [-0.3, 0.15, -0.4], color = "#ffffff", n = 160, seed = "mist" }) => {
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    return g;
  }, [n]);
  if (k <= 0 || k >= 1) return null;
  const p = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < n; i++) {
    const r = (a: string) => random(`${seed}${a}${i}`) - 0.5;
    const s = k * (0.6 + random(`${seed}s${i}`) * 0.8);
    p.setXYZ(i, dir[0] * s + r("x") * s * 0.5, dir[1] * s + r("y") * s * 0.5, dir[2] * s + r("z") * s * 0.5);
  }
  p.needsUpdate = true;
  return (
    <group position={position}>
      <points geometry={geo}>
        <pointsMaterial color={color} size={0.025} sizeAttenuation transparent opacity={(1 - k) * 0.9} depthWrite={false} blending={THREE.AdditiveBlending} />
      </points>
      <Glow color={color} size={0.5 + k * 0.6} opacity={(1 - k) * 0.5} />
    </group>
  );
};

/* ---------------- floating things ---------------- */
type Floater = { p: V3; r: V3; s: number; ph: number };
export const useFloaters = (seed: string, n: number, box: V3, center: V3, smin = 0.6, smax = 1.2): Floater[] =>
  useMemo(
    () =>
      Array.from({ length: n }).map((_, i) => ({
        p: [center[0] + (random(`${seed}x${i}`) - 0.5) * box[0], center[1] + (random(`${seed}y${i}`) - 0.5) * box[1], center[2] + (random(`${seed}z${i}`) - 0.5) * box[2]],
        r: [random(`${seed}a${i}`) * 6, random(`${seed}b${i}`) * 6, random(`${seed}c${i}`) * 6],
        s: smin + random(`${seed}s${i}`) * (smax - smin),
        ph: random(`${seed}p${i}`) * 6.28,
      })),
    [seed, n, box, center, smin, smax],
  );

const canvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};
let PEEL: THREE.Texture | null = null;
const peelTex = () =>
  (PEEL ??= canvasTex(256, 128, (g) => {
    g.fillStyle = "#ff8a1a"; g.fillRect(0, 0, 256, 128);
    for (let i = 0; i < 1800; i++) {
      g.fillStyle = random(`pe${i}`) > 0.5 ? "rgba(255,180,80,0.35)" : "rgba(190,70,0,0.25)";
      g.beginPath(); g.arc(random(`px${i}`) * 256, random(`py${i}`) * 128, 0.6 + random(`pr${i}`) * 1.4, 0, 7); g.fill();
    }
  }));
let SLICE: THREE.Texture | null = null;
const sliceTex = () =>
  (SLICE ??= canvasTex(256, 256, (g) => {
    g.fillStyle = "#ff8a1a"; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill();
    g.fillStyle = "#fff3dc"; g.beginPath(); g.arc(128, 128, 112, 0, 7); g.fill();
    for (let i = 0; i < 10; i++) {
      const a0 = (i / 10) * Math.PI * 2 + 0.05, a1 = ((i + 1) / 10) * Math.PI * 2 - 0.05;
      const gr = g.createRadialGradient(128, 128, 10, 128, 128, 104);
      gr.addColorStop(0, "#ffd27a"); gr.addColorStop(1, "#ff9a24");
      g.fillStyle = gr; g.beginPath(); g.moveTo(128, 128); g.arc(128, 128, 104, a0, a1); g.closePath(); g.fill();
    }
  }));

export const MandarinFruit: React.FC<{ position: V3; rotation?: V3; s?: number }> = ({ position, rotation, s = 1 }) => (
  <group position={position} rotation={rotation} scale={s}>
    <mesh scale={[1, 0.82, 1]}>
      <sphereGeometry args={[0.18, 32, 24]} />
      <meshStandardMaterial map={peelTex()} roughness={0.45} emissive="#ff5a00" emissiveIntensity={0.12} />
    </mesh>
    <mesh position={[0, 0.15, 0]}>
      <cylinderGeometry args={[0.012, 0.016, 0.05, 6]} />
      <meshStandardMaterial color="#4a3a14" />
    </mesh>
    <mesh position={[0.06, 0.17, 0]} rotation={[0, 0, -0.7]} scale={[0.09, 0.012, 0.04]}>
      <sphereGeometry args={[1, 12, 8]} />
      <meshStandardMaterial color="#2f8a2a" roughness={0.5} />
    </mesh>
  </group>
);
export const OrangeSlice: React.FC<{ position: V3; rotation?: V3; s?: number }> = ({ position, rotation, s = 1 }) => (
  <group position={position} rotation={rotation} scale={s}>
    <mesh rotation={[Math.PI / 2, 0, 0]}>
      <cylinderGeometry args={[0.2, 0.2, 0.035, 40]} />
      <meshStandardMaterial attach="material-0" color="#ff8a1a" roughness={0.5} />
      <meshStandardMaterial attach="material-1" map={sliceTex()} roughness={0.35} emissive="#ff9a24" emissiveIntensity={0.15} />
      <meshStandardMaterial attach="material-2" map={sliceTex()} roughness={0.35} emissive="#ff9a24" emissiveIntensity={0.15} />
    </mesh>
  </group>
);
/** glossy caramel ribbon (helix) */
export const Caramel: React.FC<{ position: V3; rotation?: V3; s?: number; t: number }> = ({ position, rotation, s = 1, t }) => {
  const geo = useMemo(() => {
    const pts = Array.from({ length: 80 }).map((_, i) => {
      const u = i / 79;
      return new THREE.Vector3(Math.cos(u * 9) * 0.35 * (1 - u * 0.4), u * 2.2 - 1.1, Math.sin(u * 9) * 0.35 * (1 - u * 0.4));
    });
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 200, 0.045, 12, false);
  }, []);
  return (
    <mesh geometry={geo} position={position} rotation={[rotation?.[0] ?? 0, (rotation?.[1] ?? 0) + t * 0.8, rotation?.[2] ?? 0]} scale={s}>
      <meshPhysicalMaterial color="#c8741c" roughness={0.12} metalness={0.1} clearcoat={1} emissive="#7a3a05" emissiveIntensity={0.35} />
    </mesh>
  );
};
export const CoffeeBean: React.FC<{ position: V3; rotation?: V3; s?: number }> = ({ position, rotation, s = 1 }) => (
  <group position={position} rotation={rotation} scale={s}>
    {[-1, 1].map((k) => (
      <mesh key={k} position={[k * 0.012, 0, 0]} scale={[0.05, 0.075, 0.055]}>
        <sphereGeometry args={[1, 16, 12, k > 0 ? 0 : Math.PI, Math.PI]} />
        <meshStandardMaterial color="#3b2112" roughness={0.35} side={THREE.DoubleSide} />
      </mesh>
    ))}
  </group>
);
export const Cinnamon: React.FC<{ position: V3; rotation?: V3; s?: number }> = ({ position, rotation, s = 1 }) => (
  <group position={position} rotation={rotation} scale={s}>
    {[0, 1].map((i) => (
      <mesh key={i} position={[i * 0.05 - 0.025, 0, 0]}>
        <cylinderGeometry args={[0.03, 0.03, 0.5, 14, 1, true, 0.4, 5.2]} />
        <meshStandardMaterial color="#8a4a22" roughness={0.8} side={THREE.DoubleSide} />
      </mesh>
    ))}
  </group>
);
let SMOKE: THREE.Texture | null = null;
const smokeTex = () =>
  (SMOKE ??= canvasTex(128, 128, (g) => {
    for (let i = 0; i < 40; i++) {
      const x = 30 + random(`sx${i}`) * 68, y = 30 + random(`sy${i}`) * 68, r = 12 + random(`sr${i}`) * 26;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, "rgba(255,255,255,0.18)"); gr.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    }
  }));
export const Smoke: React.FC<{ t: number; center: V3; n?: number; color?: string; o?: number; spread?: number; seed?: string }> = ({ t, center, n = 18, color = "#e8c9a0", o = 0.5, spread = 2.5, seed = "sm" }) => (
  <>
    {Array.from({ length: n }).map((_, i) => {
      const ph = (random(`${seed}p${i}`) + t * 0.08) % 1;
      const x = center[0] + (random(`${seed}x${i}`) - 0.5) * spread + Math.sin(t * 0.6 + i) * 0.3;
      const z = center[2] + (random(`${seed}z${i}`) - 0.5) * spread;
      const y = center[1] + ph * 2.4;
      return (
        <sprite key={i} position={[x, y, z]} scale={[0.8 + ph * 1.6, 0.8 + ph * 1.6, 1]}>
          <spriteMaterial map={smokeTex()} color={color} transparent opacity={o * Math.sin(ph * Math.PI)} depthWrite={false} rotation={t * 0.2 + i} />
        </sprite>
      );
    })}
  </>
);
/** glowing particles drifting upwards */
export const Sparks: React.FC<{ t: number; n?: number; box: V3; center: V3; color: string; size?: number; o?: number; seed?: string; speed?: number }> = ({ t, n = 200, box, center, color, size = 0.03, o = 1, seed = "sp", speed = 0.12 }) => {
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    return g;
  }, [n]);
  const p = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < n; i++) {
    const yy = ((random(`${seed}y${i}`) + t * speed * (0.5 + random(`${seed}s${i}`))) % 1) - 0.5;
    p.setXYZ(i, center[0] + (random(`${seed}x${i}`) - 0.5) * box[0] + Math.sin(t + i) * 0.05, center[1] + yy * box[1], center[2] + (random(`${seed}z${i}`) - 0.5) * box[2]);
  }
  p.needsUpdate = true;
  return (
    <points geometry={geo}>
      <pointsMaterial color={color} size={size} sizeAttenuation transparent opacity={o} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
    </points>
  );
};

/* ---------------- wardrobe (fits the original skeleton: unscaled units) ---------------- */
export const Suit: React.FC<{ k?: number }> = ({ k = 1 }) => {
  if (k <= 0) return null;
  return (
    <group scale={[1, clamp01(k), 1]} position={[0, 3.5 * (1 - clamp01(k)), 0]}>
      {/* jacket shell, open at the front */}
      <mesh position={[0, 2.72, 0.02]}>
        <cylinderGeometry args={[0.7, 0.62, 1.7, 40, 1, true, 0.55, Math.PI * 2 - 1.1]} />
        <meshStandardMaterial color="#2a1a12" roughness={0.55} side={THREE.DoubleSide} />
      </mesh>
      {/* shoulders */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.66, 3.5, 0]} scale={[0.26, 0.14, 0.32]}>
          <sphereGeometry args={[1, 20, 12]} />
          <meshStandardMaterial color="#2a1a12" roughness={0.55} />
        </mesh>
      ))}
      {/* shirt + lapels + bow tie */}
      <mesh position={[0, 2.95, 0.58]} rotation={[-0.08, 0, 0]}>
        <planeGeometry args={[0.5, 1.15]} />
        <meshStandardMaterial color="#f3ead8" roughness={0.6} side={THREE.DoubleSide} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.3, 3.05, 0.6]} rotation={[-0.08, 0, s * 0.32]}>
          <boxGeometry args={[0.13, 0.95, 0.03]} />
          <meshStandardMaterial color="#c9952f" metalness={0.75} roughness={0.25} />
        </mesh>
      ))}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.11, 3.5, 0.62]} rotation={[0, 0, (s * Math.PI) / 2]}>
          <coneGeometry args={[0.1, 0.2, 3]} />
          <meshStandardMaterial color="#d6a443" metalness={0.8} roughness={0.2} />
        </mesh>
      ))}
      <mesh position={[0, 3.5, 0.64]}>
        <sphereGeometry args={[0.05, 12, 8]} />
        <meshStandardMaterial color="#d6a443" metalness={0.8} roughness={0.2} />
      </mesh>
      <mesh position={[-0.36, 3.05, 0.66]}>
        <boxGeometry args={[0.18, 0.08, 0.02]} />
        <meshStandardMaterial color="#e9b44c" metalness={0.6} roughness={0.3} />
      </mesh>
    </group>
  );
};
/** dark sunglasses, worn on the skull (head-local units). slide = 0 on the eyes .. 1 lowered on the nose */
export const Shades: React.FC<{ slide?: number; k?: number }> = ({ slide = 0, k = 1 }) => {
  if (k <= 0) return null;
  return (
    <group position={[0, -0.02 - slide * 0.16 + (1 - clamp01(k)) * 1.2, 1.07 - slide * 0.04]} rotation={[-0.05, 0, 0]}>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.37, 0, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1.15, 1, 0.82]}>
          <cylinderGeometry args={[0.3, 0.3, 0.05, 32]} />
          <meshPhysicalMaterial color="#050608" roughness={0.05} metalness={0.6} clearcoat={1} />
        </mesh>
      ))}
      <mesh position={[0, 0.06, 0]}>
        <boxGeometry args={[0.2, 0.05, 0.05]} />
        <meshStandardMaterial color="#c0c6d0" metalness={0.9} roughness={0.2} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.74, 0.05, -0.45]} rotation={[0, s * 0.12, 0]}>
          <boxGeometry args={[0.04, 0.05, 0.95]} />
          <meshStandardMaterial color="#c0c6d0" metalness={0.9} roughness={0.2} />
        </mesh>
      ))}
    </group>
  );
};

/* ---------------- sets ---------------- */
let FLOOR: THREE.Texture | null = null;
const floorTex = () => {
  if (FLOOR) return FLOOR;
  FLOOR = canvasTex(512, 512, (g) => {
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 8; x++) {
        const v = 70 + random(`fl${x}-${y}`) * 40;
        g.fillStyle = `rgb(${v + 40},${v + 12},${v - 18})`;
        g.fillRect(x * 64, y * 32, 63, 31);
      }
  });
  FLOOR.wrapS = FLOOR.wrapT = THREE.RepeatWrapping;
  FLOOR.repeat.set(4, 4);
  return FLOOR;
};
/** wall with an oval opening at (cx, cy) so a mirrored room can be seen through it */
const wallWithHole = (w: number, h: number, cx: number, cy: number, rx: number, ry: number) => {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h); s.lineTo(-w / 2, h); s.lineTo(-w / 2, 0);
  const hole = new THREE.Path();
  hole.absellipse(cx, cy, rx, ry, 0, Math.PI * 2, true, 0);
  s.holes.push(hole);
  return new THREE.ShapeGeometry(s, 64);
};
const RoomShell: React.FC<{ mirror?: boolean }> = ({ mirror = true }) => {
  const wall = useMemo(() => wallWithHole(14, 5, 0, 1.6, 0.85, 1.25), []);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <planeGeometry args={[14, 14]} />
        <meshStandardMaterial map={floorTex()} roughness={0.35} metalness={0.1} />
      </mesh>
      {mirror ? (
        <mesh geometry={wall} position={[0, 0, -3]}>
          <meshStandardMaterial color="#1d3b3a" roughness={0.8} side={THREE.DoubleSide} />
        </mesh>
      ) : (
        <mesh position={[0, 2.5, -3]}>
          <planeGeometry args={[14, 5]} />
          <meshStandardMaterial color="#1d3b3a" roughness={0.8} />
        </mesh>
      )}
      {/* wainscot + gold trim */}
      <mesh position={[-4.5, 0.55, -2.98]}>
        <boxGeometry args={[5, 1.1, 0.04]} />
        <meshStandardMaterial color="#14302f" roughness={0.6} />
      </mesh>
      <mesh position={[4.5, 0.55, -2.98]}>
        <boxGeometry args={[5, 1.1, 0.04]} />
        <meshStandardMaterial color="#14302f" roughness={0.6} />
      </mesh>
      <mesh position={[0, 1.12, -2.97]}>
        <boxGeometry args={[14, 0.04, 0.05]} />
        <meshStandardMaterial color="#c9952f" metalness={0.8} roughness={0.25} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 6, 2.5, 0]} rotation={[0, (-s * Math.PI) / 2, 0]}>
          <planeGeometry args={[14, 5]} />
          <meshStandardMaterial color="#1a3433" roughness={0.85} />
        </mesh>
      ))}
    </group>
  );
};
/** elegant room with a wall mirror (oval) at z=-3; `reflect` renders the mirrored copy of the hero */
export const Room: React.FC<{ reflect?: React.ReactNode; lamp?: number }> = ({ reflect, lamp = 1 }) => (
  <group>
    <RoomShell />
    {/* mirror frame */}
    <mesh position={[0, 1.6, -2.97]} scale={[0.85 / 1.25, 1, 1]}>
      <torusGeometry args={[1.28, 0.06, 16, 96]} />
      <meshStandardMaterial color="#d6a443" metalness={0.9} roughness={0.2} />
    </mesh>
    <mesh position={[0, 1.6, -3.01]} scale={[0.85, 1.25, 1]}>
      <circleGeometry args={[1, 64]} />
      <meshPhysicalMaterial color="#9fc8d0" transparent opacity={0.1} roughness={0} metalness={0} depthWrite={false} />
    </mesh>
    {/* mirrored room behind the wall */}
    <group position={[0, 0, -6]} scale={[1, 1, -1]}>
      <RoomShell mirror={false} />
      {reflect}
    </group>
    {/* wall sconces */}
    {[-1, 1].map((s) => (
      <group key={s} position={[s * 1.55, 2.2, -2.9]}>
        <mesh>
          <cylinderGeometry args={[0.08, 0.12, 0.25, 16]} />
          <meshStandardMaterial color="#fff2d0" emissive="#ffd38a" emissiveIntensity={1.5 * lamp} />
        </mesh>
        <Glow color="#ffcf80" size={1.2} opacity={0.5 * lamp} />
        <pointLight intensity={2.5 * lamp} distance={5} color="#ffcf80" position={[0, 0, 0.3]} />
      </group>
    ))}
  </group>
);
/** round side table with three product photos and spotlights (lit 0..1 each) */
export const Table: React.FC<{ position: V3; lit: [number, number, number]; hide?: ProductId[] }> = ({ position, lit, hide = [] }) => {
  const ids: ProductId[] = ["mandarin", "khamrah", "9pm"];
  return (
    <group position={position}>
      <mesh position={[0, 0.88, 0]}>
        <cylinderGeometry args={[0.7, 0.7, 0.05, 48]} />
        <meshPhysicalMaterial color="#f1ece4" roughness={0.15} clearcoat={1} />
      </mesh>
      <mesh position={[0, 0.44, 0]}>
        <cylinderGeometry args={[0.05, 0.12, 0.88, 16]} />
        <meshStandardMaterial color="#c9952f" metalness={0.85} roughness={0.25} />
      </mesh>
      <mesh position={[0, 0.02, 0]}>
        <cylinderGeometry args={[0.32, 0.36, 0.04, 32]} />
        <meshStandardMaterial color="#c9952f" metalness={0.85} roughness={0.25} />
      </mesh>
      {ids.map((id, i) => {
        const x = (i - 1) * 0.42;
        const L = clamp01(lit[i]);
        return (
          <group key={id} position={[x, 0.9, 0.1 - Math.abs(i - 1) * 0.12]}>
            {!hide.includes(id) && <Product id={id} h={0.34} position={[0, 0.17, 0]} />}
            {L > 0 && (
              <>
                <mesh position={[0, 1.1, 0]}>
                  <coneGeometry args={[0.28, 2.2, 32, 1, true]} />
                  <meshBasicMaterial color={PRODUCTS[id].color} transparent opacity={0.07 * L} depthWrite={false} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} />
                </mesh>
                <Glow position={[0, 0.02, 0]} color={PRODUCTS[id].color} size={0.7} opacity={0.6 * L} />
                <pointLight position={[0, 0.8, 0.4]} intensity={2.5 * L} distance={2.5} color={PRODUCTS[id].color} />
              </>
            )}
          </group>
        );
      })}
    </group>
  );
};
/** luxury platform (black marble + gold) */
export const Platform: React.FC<{ position?: V3; t: number }> = ({ position = [0, 0, 0], t }) => (
  <group position={position}>
    <mesh position={[0, 0.45, 0]}>
      <cylinderGeometry args={[1.5, 1.6, 0.9, 64]} />
      <meshPhysicalMaterial color="#0b0b0e" roughness={0.12} metalness={0.3} clearcoat={1} />
    </mesh>
    {[0.9, 0.02].map((y) => (
      <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[y > 0.5 ? 1.5 : 1.6, 0.025, 12, 96]} />
        <meshStandardMaterial color="#e2b04f" metalness={0.9} roughness={0.2} emissive="#7a5410" emissiveIntensity={0.4} />
      </mesh>
    ))}
    <Glow position={[0, 0.95, 0]} color="#ffd790" size={3.5 + Math.sin(t * 2) * 0.2} opacity={0.25} />
  </group>
);

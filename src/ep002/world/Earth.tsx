import React, { useMemo } from "react";
import * as THREE from "three";
import { random } from "remotion";
import { feature } from "topojson-client";
import land50 from "world-atlas/land-50m.json";
import { V3 } from "../../lib/util";

/* ---------- deterministic value noise ---------- */
const hash = (x: number, y: number, s: number) => {
  const h = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453;
  return h - Math.floor(h);
};
const vnoise = (x: number, y: number, s: number) => {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};
export const fbm = (x: number, y: number, s = 0, oct = 4) => {
  let f = 0, amp = 0.5, fr = 1;
  for (let i = 0; i < oct; i++) {
    f += amp * vnoise(x * fr, y * fr, s + i * 13);
    amp *= 0.5;
    fr *= 2.03;
  }
  return f;
};

/* ---------- textures (built once per browser tab) ---------- */
type EarthTex = { map: THREE.Texture; rough: THREE.Texture; clouds: THREE.Texture; lights: THREE.Texture };
let CACHE: EarthTex | null = null;
const getEarthTex = (): EarthTex => {
  if (CACHE) return CACHE;
  const W = 2048, H = 1024;
  // 1) land mask from Natural Earth (world-atlas)
  const mc = document.createElement("canvas");
  mc.width = W; mc.height = H;
  const mg = mc.getContext("2d")!;
  mg.fillStyle = "#000"; mg.fillRect(0, 0, W, H);
  mg.fillStyle = "#fff";
  const topo = land50 as unknown as Parameters<typeof feature>[0];
  const geo = feature(topo, (topo as any).objects.land) as any;
  const polys: number[][][][] = [];
  for (const f of geo.features) {
    const g = f.geometry;
    if (g.type === "Polygon") polys.push(g.coordinates);
    else if (g.type === "MultiPolygon") polys.push(...g.coordinates);
  }
  for (const poly of polys) {
    mg.beginPath();
    for (const ring of poly) {
      ring.forEach(([lon, lat], i) => {
        const x = ((lon + 180) / 360) * W, y = ((90 - lat) / 180) * H;
        if (i === 0) mg.moveTo(x, y); else mg.lineTo(x, y);
      });
      mg.closePath();
    }
    mg.fill("evenodd");
  }
  mg.fillRect(0, H * (1 - 12 / 180), W, H); // Antarctica interior
  const mask = mg.getImageData(0, 0, W, H).data;
  // blurred mask for shallow water
  const bc = document.createElement("canvas");
  bc.width = W / 4; bc.height = H / 4;
  const bg = bc.getContext("2d")!;
  bg.filter = "blur(3px)";
  bg.drawImage(mc, 0, 0, W / 4, H / 4);
  const blur = bg.getImageData(0, 0, W / 4, H / 4).data;

  const cc = document.createElement("canvas");
  cc.width = W; cc.height = H;
  const cg = cc.getContext("2d")!;
  const img = cg.createImageData(W, H);
  const rc = document.createElement("canvas");
  rc.width = W; rc.height = H;
  const rg = rc.getContext("2d")!;
  const rimg = rg.createImageData(W, H);
  const lc = document.createElement("canvas");
  lc.width = W; lc.height = H;
  const lg = lc.getContext("2d")!;
  const limg = lg.createImageData(W, H);
  for (let y = 0; y < H; y++) {
    const lat = 90 - (y / H) * 180;
    const al = Math.abs(lat);
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      const land = mask[i] / 255;
      const n = fbm(x / 90, y / 90, 1, 5);
      const n2 = fbm(x / 22, y / 22, 7, 3);
      let r, g, b;
      if (land > 0.5) {
        // biome by latitude + noise
        const desert = Math.max(0, 1 - Math.abs(al - 24) / 13) * (0.55 + n * 0.9);
        const tropic = Math.max(0, 1 - al / 16) * 1.2;
        const boreal = Math.max(0, Math.min(1, (al - 45) / 15));
        let gr = [52, 110, 48], ds = [196, 164, 108], br = [86, 104, 66];
        r = gr[0]; g = gr[1]; b = gr[2];
        const kd = Math.min(1, Math.max(0, desert - tropic * 0.6));
        r += (ds[0] - r) * kd; g += (ds[1] - g) * kd; b += (ds[2] - b) * kd;
        r += (br[0] - r) * boreal; g += (br[1] - g) * boreal; b += (br[2] - b) * boreal;
        const v = 0.78 + n2 * 0.45;
        r *= v; g *= v; b *= v;
        const ice = Math.max(0, Math.min(1, (al - 66 - n * 10) / 6));
        r += (240 - r) * ice; g += (246 - g) * ice; b += (252 - b) * ice;
        rimg.data[i] = rimg.data[i + 1] = rimg.data[i + 2] = 235;
        // city lights (night side)
        const li = al < 62 && n2 > 0.62 && hash(x, y, 3) > 0.55 ? 255 : 0;
        limg.data[i] = li; limg.data[i + 1] = li * 0.78; limg.data[i + 2] = li * 0.45;
      } else {
        const sh = blur[((y >> 2) * (W / 4) + (x >> 2)) * 4] / 255;
        const deep = [8, 38, 92], shallow = [24, 118, 168];
        const k = Math.min(1, sh * 1.6);
        r = deep[0] + (shallow[0] - deep[0]) * k;
        g = deep[1] + (shallow[1] - deep[1]) * k;
        b = deep[2] + (shallow[2] - deep[2]) * k;
        const v = 0.9 + n * 0.2;
        r *= v; g *= v; b *= v;
        const ice = Math.max(0, Math.min(1, (al - 76 - n * 8) / 4));
        r += (225 - r) * ice; g += (236 - g) * ice; b += (248 - b) * ice;
        rimg.data[i] = rimg.data[i + 1] = rimg.data[i + 2] = ice > 0.5 ? 220 : 70;
      }
      img.data[i] = r; img.data[i + 1] = g; img.data[i + 2] = b; img.data[i + 3] = 255;
      rimg.data[i + 3] = 255; limg.data[i + 3] = 255;
    }
  }
  cg.putImageData(img, 0, 0);
  rg.putImageData(rimg, 0, 0);
  lg.putImageData(limg, 0, 0);

  // clouds
  const CW = 1024, CH = 512;
  const kc = document.createElement("canvas");
  kc.width = CW; kc.height = CH;
  const kg = kc.getContext("2d")!;
  const kim = kg.createImageData(CW, CH);
  for (let y = 0; y < CH; y++) {
    const lat = 90 - (y / CH) * 180;
    const band = 0.75 + 0.35 * Math.cos((lat / 90) * Math.PI * 3);
    for (let x = 0; x < CW; x++) {
      const i = (y * CW + x) * 4;
      // seamless in x: sample on a cylinder
      const a = (x / CW) * Math.PI * 2;
      const nx = Math.cos(a) * 3 + 10, nz = Math.sin(a) * 3 + 10;
      const n = fbm(nx * 1.6 + y / 40, nz * 1.6 + y / 55, 9, 5);
      const v = Math.max(0, Math.min(1, (n * band - 0.42) * 3.2));
      kim.data[i] = kim.data[i + 1] = kim.data[i + 2] = 255;
      kim.data[i + 3] = v * 235;
    }
  }
  kg.putImageData(kim, 0, 0);

  const mk = (c: HTMLCanvasElement, srgb = true) => {
    const t = new THREE.CanvasTexture(c);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.wrapS = THREE.RepeatWrapping;
    return t;
  };
  CACHE = { map: mk(cc), rough: mk(rc, false), clouds: mk(kc), lights: mk(lc) };
  return CACHE;
};

/** rotation.y that puts longitude `lon` facing +Z */
export const faceLon = (lon: number) => -Math.PI / 2 - (lon * Math.PI) / 180;

const atmoVert = `varying vec3 vN; varying vec3 vP;
void main(){ vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.0); vP = mv.xyz; gl_Position = projectionMatrix*mv; }`;
const rimFrag = `uniform vec3 c; uniform float k; varying vec3 vN; varying vec3 vP;
void main(){ float d = dot(normalize(-vP), vN); float f = pow(1.0 - clamp(d,0.0,1.0), 3.0); gl_FragColor = vec4(c, f*k); }`;
const haloFrag = `uniform vec3 c; uniform float k; varying vec3 vN; varying vec3 vP;
void main(){ float d = dot(normalize(-vP), vN); float f = smoothstep(0.0, 0.55, -d); gl_FragColor = vec4(c, pow(f,1.6)*k); }`;

const Atmo: React.FC<{ r: number; color: string; k: number; halo?: boolean }> = ({ r, color, k, halo }) => {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: atmoVert,
        fragmentShader: halo ? haloFrag : rimFrag,
        uniforms: { c: { value: new THREE.Color(color) }, k: { value: k } },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: halo ? THREE.BackSide : THREE.FrontSide,
      }),
    [halo],
  );
  mat.uniforms.c.value.set(color);
  mat.uniforms.k.value = k;
  return (
    <mesh material={mat} scale={r}>
      <sphereGeometry args={[1, 96, 64]} />
    </mesh>
  );
};

/** Planet Earth. spin: rotation of the ground (rad); cloudSpin: rotation of the atmosphere/clouds */
export const Earth: React.FC<{
  position?: V3;
  radius?: number;
  spin: number;
  cloudSpin?: number;
  tilt?: number;
  atmo?: string;
  atmoK?: number;
  lights?: number;
  equator?: number; // glowing equator ring 0..1
  equatorColor?: string;
  latRings?: number; // latitude speed rings 0..1
  children?: React.ReactNode; // things attached to the ground (rotate with it)
}> = ({ position = [0, 0, 0], radius = 1, spin, cloudSpin, tilt = 0.2, atmo = "#6fb7ff", atmoK = 1, lights = 0.6, equator = 0, equatorColor = "#FFE14D", latRings = 0, children }) => {
  const tex = getEarthTex();
  const mat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: tex.map,
        roughnessMap: tex.rough,
        roughness: 1,
        metalness: 0,
        emissiveMap: tex.lights,
        emissive: new THREE.Color("#ffcf7a"),
      }),
    [],
  );
  mat.emissiveIntensity = lights;
  const cloudMat = useMemo(
    () => new THREE.MeshStandardMaterial({ map: tex.clouds, transparent: true, depthWrite: false, roughness: 1 }),
    [],
  );
  return (
    <group position={position} rotation={[0, 0, tilt]} scale={radius}>
      <group rotation={[0, spin, 0]}>
        <mesh material={mat}>
          <sphereGeometry args={[1, 160, 112]} />
        </mesh>
        {children}
      </group>
      <group rotation={[0, cloudSpin ?? spin, 0]}>
        <mesh material={cloudMat} scale={1.012}>
          <sphereGeometry args={[1, 128, 96]} />
        </mesh>
      </group>
      {equator > 0.01 && (
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.018, 0.006 * equator, 8, 200]} />
          <meshBasicMaterial color={equatorColor} transparent opacity={equator} toneMapped={false} />
        </mesh>
      )}
      {latRings > 0.01 &&
        [15, 30, 45, 60, 75].map((la, i) => {
          const r = Math.cos((la * Math.PI) / 180) * 1.018;
          const y = Math.sin((la * Math.PI) / 180) * 1.018;
          const o = latRings * Math.min(1, Math.max(0, latRings * 6 - i));
          const col = new THREE.Color(equatorColor).lerp(new THREE.Color("#7fe6ff"), i / 4);
          return (
            <mesh key={la} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[r, 0.0045, 6, 160]} />
              <meshBasicMaterial color={col} transparent opacity={o} toneMapped={false} />
            </mesh>
          );
        })}
      <Atmo r={1.018} color={atmo} k={0.9 * atmoK} />
      <Atmo r={1.09} color={atmo} k={0.85 * atmoK} halo />
    </group>
  );
};

/** star field on a big sphere */
export const Starfield: React.FC<{ n?: number; r?: number; size?: number; seed?: string; opacity?: number }> = ({ n = 1800, r = 220, size = 0.9, seed = "s", opacity = 1 }) => {
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const p = new Float32Array(n * 3);
    const c = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const u = random(`${seed}u${i}`) * 2 - 1, a = random(`${seed}a${i}`) * Math.PI * 2;
      const s = Math.sqrt(1 - u * u);
      p.set([Math.cos(a) * s * r, u * r, Math.sin(a) * s * r], i * 3);
      const w = 0.45 + random(`${seed}b${i}`) * 0.55;
      const tint = random(`${seed}t${i}`);
      c.set([w * (tint > 0.8 ? 1 : 0.85), w * 0.9, w * (tint < 0.3 ? 1 : 0.9)], i * 3);
    }
    g.setAttribute("position", new THREE.BufferAttribute(p, 3));
    g.setAttribute("color", new THREE.BufferAttribute(c, 3));
    return g;
  }, [n, r, seed]);
  return (
    <points geometry={geo}>
      <pointsMaterial size={size} vertexColors sizeAttenuation transparent opacity={opacity} depthWrite={false} />
    </points>
  );
};

/** cratered moon */
let MOON: THREE.Texture | null = null;
const moonTex = () => {
  if (MOON) return MOON;
  const W = 512, H = 256;
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d")!;
  const im = g.createImageData(W, H);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      const v = 120 + fbm(x / 40, y / 40, 4, 5) * 110 - (fbm(x / 120, y / 120, 8, 2) > 0.55 ? 45 : 0);
      im.data[i] = v; im.data[i + 1] = v; im.data[i + 2] = v * 1.04; im.data[i + 3] = 255;
    }
  g.putImageData(im, 0, 0);
  MOON = new THREE.CanvasTexture(c);
  MOON.colorSpace = THREE.SRGBColorSpace;
  return MOON;
};
export const Moon: React.FC<{ position?: V3; radius?: number; spin?: number }> = ({ position = [0, 0, 0], radius = 1, spin = 0 }) => {
  const t = moonTex();
  return (
    <mesh position={position} scale={radius} rotation={[0, spin, 0]}>
      <sphereGeometry args={[1, 96, 64]} />
      <meshStandardMaterial map={t} bumpMap={t} bumpScale={2} roughness={0.95} />
    </mesh>
  );
};

import React, { useMemo } from "react";
import * as THREE from "three";
import { random } from "remotion";
import { V3, clamp01 } from "../../lib/util";

/* Procedural whales. Units = metres. Head points to +x, top = +y. */

type Prof = (u: number) => { ry: number; rz: number; y: number };
type ColorFn = (u: number, th: number, out: THREE.Color) => void;

/** tube along x: u in [u0,u1] (0 tail .. 1 snout), angle th in [a0,a1] (0 = top, PI = bottom) */
const tube = (L: number, prof: Prof, col: ColorFn, u0: number, u1: number, a0: number, a1: number, nu: number, nv: number, bump?: (u: number, th: number) => number) => {
  const pos: number[] = [], cols: number[] = [], idx: number[] = [];
  const c = new THREE.Color();
  for (let i = 0; i <= nu; i++) {
    const u = u0 + ((u1 - u0) * i) / nu;
    const p = prof(u);
    for (let j = 0; j <= nv; j++) {
      const th = a0 + ((a1 - a0) * j) / nv;
      const b = 1 + (bump ? bump(u, th) : 0);
      pos.push((u - 0.5) * L, p.y + Math.cos(th) * p.ry * b, Math.sin(th) * p.rz * b);
      col(u, th, c);
      cols.push(c.r, c.g, c.b);
    }
  }
  for (let i = 0; i < nu; i++)
    for (let j = 0; j < nv; j++) {
      const a = i * (nv + 1) + j, b2 = a + nv + 1;
      idx.push(a, a + 1, b2, b2, a + 1, b2 + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};
const ss = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** flat fin / fluke blade from an outline (x,z) extruded thin */
const blade = (pts: [number, number][], thick: number) => {
  const s = new THREE.Shape();
  pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: true, bevelThickness: thick * 0.6, bevelSize: thick * 0.8, bevelSegments: 3, curveSegments: 16 });
  g.translate(0, 0, -thick / 2);
  return g;
};

const Skin: React.FC<{ g: THREE.BufferGeometry; xray: number; inner?: string; rough?: number }> = ({ g, xray, inner = "#4a1820", rough = 0.55 }) => (
  <>
    <mesh geometry={g}>
      <meshStandardMaterial vertexColors roughness={rough} metalness={0.05} transparent={xray > 0} opacity={1 - xray * 0.72} depthWrite={xray < 0.5} emissive="#3f9fff" emissiveIntensity={0.35 * xray} />
    </mesh>
    {xray < 0.5 && (
      <mesh geometry={g}>
        <meshStandardMaterial color={inner} roughness={0.8} side={THREE.BackSide} emissive={inner} emissiveIntensity={0.15} />
      </mesh>
    )}
  </>
);

/* ========================= HUMPBACK ========================= */
const HL = 14; // length (m)
const HJ = 0.72; // jaw hinge (u)
const hProf: Prof = (u) => {
  const body = Math.pow(ss(0, 0.42, u), 0.7) * (1 - 0.62 * ss(0.8, 1.0, u));
  const R = 1.75 * body + 0.06;
  return { ry: R * (u > 0.7 ? 1 - 0.25 * ss(0.7, 1, u) : 1), rz: R * 1.05, y: -0.15 * ss(0.6, 1, u) };
};
const hCol: ColorFn = (u, th, c) => {
  const belly = ss(0.15, 0.6, -Math.cos(th));
  const pleat = u > 0.42 && u < 0.98 ? 0.5 + 0.5 * Math.cos(th * 46) : 1;
  c.set("#232a34");
  if (belly > 0) c.lerp(new THREE.Color(pleat > 0.75 ? "#5a636e" : "#c9cfd4"), belly * ss(0.35, 0.5, u));
  const n = random(`h${Math.round(u * 60)}-${Math.round(th * 8)}`);
  if (n > 0.93 && belly < 0.5) c.lerp(new THREE.Color("#8c949c"), 0.35);
};

export const Humpback: React.FC<{
  position?: V3;
  rotation?: V3;
  scale?: number;
  open?: number; // 0..1 jaw
  t: number;
  xray?: number;
  throatGlow?: number;
  mouthGlow?: number;
  swim?: number; // tail beat amplitude
}> = ({ position = [0, 0, 0], rotation = [0, 0, 0], scale = 1, open = 0, t, xray = 0, throatGlow = 0, mouthGlow = 0, swim = 1 }) => {
  const geo = useMemo(() => {
    const bump = (u: number, th: number) => (u > 0.82 && Math.cos(th) > 0.6 ? 0.05 * Math.max(0, Math.sin(u * 260) * Math.sin(th * 30)) : 0);
    return {
      body: tube(HL, hProf, hCol, 0.02, HJ, 0, Math.PI * 2, 90, 48),
      head: tube(HL, hProf, hCol, HJ, 1.0, -Math.PI / 2, Math.PI / 2, 40, 28, bump),
      jaw: tube(HL, (u) => { const p = hProf(u); return { ...p, ry: p.ry * 1.15, rz: p.rz * 1.03 }; }, hCol, HJ, 1.0, Math.PI / 2, (3 * Math.PI) / 2, 40, 28),
      fin: blade([[0, 0], [1.2, -0.25], [3.2, -0.55], [4.4, -0.62], [4.7, -0.45], [4.3, -0.25], [3.0, 0.05], [1.2, 0.35], [0, 0.42]], 0.12),
      fluke: blade([[0, 0], [-0.8, 1.6], [-1.2, 2.6], [-0.7, 2.4], [-0.3, 1.2], [-0.35, 0], [-0.3, -1.2], [-0.7, -2.4], [-1.2, -2.6], [-0.8, -1.6]], 0.14),
      dorsal: blade([[0, 0], [0.7, 0.45], [1.2, 0.5], [1.0, 0]], 0.12),
    };
  }, []);
  const hingeX = (HJ - 0.5) * HL;
  const hp = hProf(HJ);
  const jawAng = -open * 0.95;
  const beat = Math.sin(t * 2.2) * 0.25 * swim;
  const tailX = (0.02 - 0.5) * HL;
  const white = useMemo(() => new THREE.MeshStandardMaterial({ color: "#d9dde0", roughness: 0.6 }), []);
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <Skin g={geo.body} xray={xray} />
      <Skin g={geo.head} xray={xray} />
      {/* tubercles */}
      {xray < 0.5 &&
        Array.from({ length: 22 }).map((_, i) => {
          const u = 0.8 + random(`tb${i}`) * 0.19, p = hProf(u), th = (random(`tc${i}`) - 0.5) * 1.1;
          return (
            <mesh key={i} position={[(u - 0.5) * HL, p.y + Math.cos(th) * p.ry, Math.sin(th) * p.rz]} scale={0.09}>
              <sphereGeometry args={[1, 10, 8]} />
              <meshStandardMaterial color="#2b323b" roughness={0.7} />
            </mesh>
          );
        })}
      {/* lower jaw + throat pleats (balloon when open) */}
      <group position={[hingeX, hp.y, 0]} rotation={[0, 0, jawAng]}>
        <group position={[-hingeX, -hp.y, 0]} scale={[1, 1 + open * 0.35, 1 + open * 0.15]}>
          <Skin g={geo.jaw} xray={xray} inner="#7a2c36" />
        </group>
        {/* tongue */}
        {xray < 0.5 && (
          <mesh position={[1.6, -0.55 - open * 0.3, 0]} scale={[2.6, 0.55 + open * 0.2, 1.05]}>
            <sphereGeometry args={[1, 32, 20]} />
            <meshStandardMaterial color="#c56b74" roughness={0.45} emissive="#5a1a22" emissiveIntensity={0.25} />
          </mesh>
        )}
      </group>
      {/* baleen plates hanging from the upper jaw */}
      {xray < 0.5 &&
        [-1, 1].map((s) =>
          Array.from({ length: 34 }).map((_, i) => {
            const u = HJ + 0.01 + (i / 34) * 0.25, p = hProf(u);
            return (
              <mesh key={`${s}${i}`} position={[(u - 0.5) * HL, p.y - 0.25, s * p.rz * 0.86]} rotation={[0, s * 0.15, 0]}>
                <boxGeometry args={[0.07, 0.55 * (1 - i / 50), 0.02]} />
                <meshStandardMaterial color="#2b2622" roughness={0.9} />
              </mesh>
            );
          }),
        )}
      {/* eye */}
      <mesh position={[(0.79 - 0.5) * HL, hProf(0.79).y + 0.05, hProf(0.79).rz * 0.93]} scale={0.1}>
        <sphereGeometry args={[1, 12, 10]} />
        <meshStandardMaterial color="#070707" roughness={0.2} />
      </mesh>
      <mesh position={[(0.79 - 0.5) * HL, hProf(0.79).y + 0.05, -hProf(0.79).rz * 0.93]} scale={0.1}>
        <sphereGeometry args={[1, 12, 10]} />
        <meshStandardMaterial color="#070707" roughness={0.2} />
      </mesh>
      {/* long pectoral fins (white undersides) */}
      {[-1, 1].map((s) => (
        <group key={s} position={[(0.66 - 0.5) * HL, -0.9, s * 1.4]} rotation={[s * (0.55 + 0.12 * Math.sin(t * 1.3)), s * 0.9, -0.35]}>
          <mesh geometry={geo.fin} material={white} rotation={[Math.PI / 2, 0, Math.PI]} scale={[1, s, 1]} />
        </group>
      ))}
      <mesh geometry={geo.dorsal} position={[(0.33 - 0.5) * HL, hProf(0.33).ry * 0.95, 0]}>
        <meshStandardMaterial color="#232a34" roughness={0.6} transparent={xray > 0} opacity={1 - xray * 0.8} />
      </mesh>
      {/* fluke */}
      <group position={[tailX, 0, 0]} rotation={[0, 0, beat]}>
        <mesh geometry={geo.fluke} rotation={[Math.PI / 2, 0, 0]} material={white} />
      </group>
      {/* x-ray highlights */}
      {mouthGlow > 0 && (
        <mesh position={[(0.86 - 0.5) * HL, -0.4, 0]} scale={[2.4, 1.5, 1.6]}>
          <sphereGeometry args={[1, 32, 20]} />
          <meshBasicMaterial color="#3FE0FF" transparent opacity={0.28 * mouthGlow} depthWrite={false} blending={THREE.AdditiveBlending} />
        </mesh>
      )}
      {throatGlow > 0 && (
        <group position={[(HJ - 0.04 - 0.5) * HL, -0.2, 0]} rotation={[0, Math.PI / 2, 0]}>
          <mesh>
            <torusGeometry args={[0.16, 0.035, 12, 40]} />
            <meshBasicMaterial color="#FF3B4E" transparent opacity={throatGlow} toneMapped={false} />
          </mesh>

        </group>
      )}
    </group>
  );
};

/* ========================= SPERM WHALE ========================= */
const SL = 16;
const sProf: Prof = (u) => {
  const tail = Math.pow(ss(0, 0.45, u), 0.75);
  const head = ss(0.6, 0.72, u);
  const R = (1.55 * tail + 0.06) * (1 + 0.25 * head);
  const front = 1 - 0.85 * ss(0.975, 1.0, u); // blunt square front
  return { ry: R * front * (1 + 0.1 * head), rz: R * front * 0.9, y: 0.25 * head };
};
const sCol: ColorFn = (u, th, c) => {
  const n = random(`s${Math.round(u * 120)}-${Math.round(th * 10)}`);
  c.set("#3a3533").lerp(new THREE.Color("#544c47"), n * 0.35 + 0.25 * Math.max(0, Math.sin(u * 300) * 0.5));
  if (u > 0.97 && Math.cos(th) < -0.4) c.lerp(new THREE.Color("#cfc8bf"), 0.5);
};
export const SpermWhale: React.FC<{
  position?: V3;
  rotation?: V3;
  scale?: number;
  open?: number;
  t: number;
  xray?: number;
  throatGlow?: number;
  swim?: number;
}> = ({ position = [0, 0, 0], rotation = [0, 0, 0], scale = 1, open = 0, t, xray = 0, throatGlow = 0, swim = 1 }) => {
  const geo = useMemo(() => {
    const wr = (u: number, th: number) => (u < 0.62 ? 0.03 * Math.sin(u * 420 + Math.sin(th * 7) * 2) * Math.sin(th * 13) : 0.012 * Math.sin(u * 250));
    return {
      body: tube(SL, sProf, sCol, 0.02, 1.0, 0, Math.PI * 2, 120, 48, wr),
      fluke: blade([[0, 0], [-0.9, 1.4], [-1.6, 2.4], [-1.0, 2.3], [-0.4, 1.0], [-0.45, 0], [-0.4, -1.0], [-1.0, -2.3], [-1.6, -2.4], [-0.9, -1.4]], 0.16),
      fin: blade([[0, 0], [0.6, -0.2], [1.3, -0.25], [1.5, 0], [1.0, 0.25], [0, 0.3]], 0.1),
    };
  }, []);
  const beat = Math.sin(t * 1.8) * 0.22 * swim;
  const jawHinge = (0.66 - 0.5) * SL;
  const dark = useMemo(() => new THREE.MeshStandardMaterial({ color: "#36302e", roughness: 0.7 }), []);
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <Skin g={geo.body} xray={xray} rough={0.75} />
      {/* narrow lower jaw with teeth */}
      <group position={[jawHinge, -1.45, 0]} rotation={[0, 0, -open * 0.9]}>
        <mesh position={[2.3, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <capsuleGeometry args={[0.28, 4.4, 8, 16]} />
          <meshStandardMaterial color="#d8d0c4" roughness={0.6} transparent={xray > 0} opacity={1 - xray * 0.8} />
        </mesh>
        {xray < 0.5 &&
          Array.from({ length: 20 }).map((_, i) => (
            <mesh key={i} position={[0.6 + (i >> 1) * 0.42, 0.32, (i % 2 ? 1 : -1) * 0.16]}>
              <coneGeometry args={[0.07, 0.26, 8]} />
              <meshStandardMaterial color="#f4efe6" roughness={0.3} />
            </mesh>
          ))}
      </group>
      {/* eyes (small, low on the head) */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[(0.66 - 0.5) * SL, -0.75, s * sProf(0.66).rz * 0.96]} scale={0.08}>
          <sphereGeometry args={[1, 10, 8]} />
          <meshStandardMaterial color="#0a0a0a" roughness={0.2} />
        </mesh>
      ))}
      {[-1, 1].map((s) => (
        <group key={s} position={[(0.6 - 0.5) * SL, -1.2, s * 1.4]} rotation={[s * 0.6, s * 0.5, -0.4]}>
          <mesh geometry={geo.fin} material={dark} rotation={[Math.PI / 2, 0, Math.PI]} />
        </group>
      ))}
      {/* dorsal hump + knuckles */}
      {[0.36, 0.3, 0.25, 0.2].map((u, i) => (
        <mesh key={u} position={[(u - 0.5) * SL, sProf(u).ry * 0.92 + sProf(u).y, 0]} scale={[0.6 - i * 0.1, 0.35 - i * 0.06, 0.3]}>
          <sphereGeometry args={[1, 12, 10]} />
          <meshStandardMaterial color="#3a3533" roughness={0.8} transparent={xray > 0} opacity={1 - xray * 0.8} />
        </mesh>
      ))}
      <group position={[(0.02 - 0.5) * SL, 0, 0]} rotation={[0, 0, beat]}>
        <mesh geometry={geo.fluke} rotation={[Math.PI / 2, 0, 0]} material={dark} />
      </group>
      {throatGlow > 0 && (
        <group position={[(0.6 - 0.5) * SL, -0.9, 0]} rotation={[0, 0, -0.18]}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.55, 0.45, 4.5, 24, 1, true]} />
            <meshBasicMaterial color="#5DFFB0" transparent opacity={0.4 * throatGlow} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[2.2, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[0.55, 0.05, 12, 48]} />
            <meshBasicMaterial color="#5DFFB0" transparent opacity={throatGlow} toneMapped={false} />
          </mesh>
          <mesh position={[-3.6, -0.2, 0]} scale={[1.6, 1.1, 1.1]}>
            <sphereGeometry args={[1, 24, 16]} />
            <meshBasicMaterial color="#FFB43D" transparent opacity={0.25 * throatGlow} depthWrite={false} blending={THREE.AdditiveBlending} />
          </mesh>
        </group>
      )}
    </group>
  );
};

export const HUMPBACK_LEN = HL;
export const SPERM_LEN = SL;
export const humpMouth = (u = 0.86): V3 => [(u - 0.5) * HL, -0.3, 0];

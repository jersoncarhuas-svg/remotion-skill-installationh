import React, { useMemo } from "react";
import * as THREE from "three";
import { V3 } from "../../lib/util";
import { Glow } from "../../three/Props";
import { canvasTex } from "../../ep005/world/Football";

export const Cone: React.FC<{ p: V3; tip?: number }> = ({ p, tip = 0 }) => (
  <group position={p} rotation={[0, 0, tip]}>
    <mesh position={[0, 0.2, 0]}>
      <coneGeometry args={[0.13, 0.4, 20]} />
      <meshStandardMaterial color="#ff7a1a" roughness={0.5} />
    </mesh>
    <mesh position={[0, 0.2, 0]}>
      <cylinderGeometry args={[0.077, 0.095, 0.07, 20]} />
      <meshStandardMaterial color="#ffffff" roughness={0.5} />
    </mesh>
    <mesh position={[0, 0.015, 0]}>
      <boxGeometry args={[0.3, 0.03, 0.3]} />
      <meshStandardMaterial color="#e86a10" roughness={0.6} />
    </mesh>
  </group>
);

/** press backdrop (fictional sponsor wall) */
const wallTex = () =>
  canvasTex(
    "presswall",
    512,
    256,
    (g) => {
      g.fillStyle = "#0d1630";
      g.fillRect(0, 0, 512, 256);
      g.textAlign = "center";
      g.textBaseline = "middle";
      for (let r = 0; r < 4; r++)
        for (let c = 0; c < 3; c++) {
          const x = 90 + c * 170 + (r % 2) * 85, y = 35 + r * 62;
          g.fillStyle = (r + c) % 2 ? "#7fd3ff" : "#ffffff";
          g.font = "bold 26px sans-serif";
          g.fillText((r + c) % 2 ? "H404 FC" : "★ ESTRELLA", x, y);
        }
    },
    [3, 2],
  );
export const PressWall: React.FC<{ position?: V3 }> = ({ position = [0, 0, -2.6] }) => (
  <group position={position}>
    <mesh position={[0, 1.8, 0]}>
      <planeGeometry args={[9, 3.6]} />
      <meshStandardMaterial map={wallTex()} roughness={0.7} emissive="#ffffff" emissiveMap={wallTex()} emissiveIntensity={0.25} />
    </mesh>
    <mesh position={[0, 0, 1.8]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[12, 8]} />
      <meshStandardMaterial color="#1a1c24" roughness={0.6} metalness={0.2} />
    </mesh>
  </group>
);
export const Mic: React.FC<{ color?: string }> = ({ color = "#e23a4c" }) => (
  <group rotation={[-1.3, 0, 0]}>
    <mesh position={[0, -0.08, 0]}>
      <cylinderGeometry args={[0.018, 0.014, 0.2, 10]} />
      <meshStandardMaterial color="#1a1a1e" />
    </mesh>
    <mesh position={[0, 0.04, 0]}>
      <sphereGeometry args={[0.04, 14, 10]} />
      <meshStandardMaterial color="#2a2a30" roughness={0.9} />
    </mesh>
    <mesh position={[0, -0.02, 0]}>
      <boxGeometry args={[0.06, 0.05, 0.06]} />
      <meshStandardMaterial color={color} />
    </mesh>
  </group>
);
export const CamProp: React.FC<{ flash?: number }> = ({ flash = 0 }) => (
  <group rotation={[-1.4, 0, 0]}>
    <mesh>
      <boxGeometry args={[0.16, 0.1, 0.09]} />
      <meshStandardMaterial color="#15161a" roughness={0.4} />
    </mesh>
    <mesh position={[0, 0, 0.08]} rotation={[Math.PI / 2, 0, 0]}>
      <cylinderGeometry args={[0.035, 0.035, 0.08, 16]} />
      <meshStandardMaterial color="#222" metalness={0.5} roughness={0.3} />
    </mesh>
    {flash > 0 && <Glow position={[0.04, 0.07, 0.05]} color="#ffffff" size={1.4} opacity={flash} />}
  </group>
);

/** fictional club contract */
export const contract6Tex = (club: string, color: string) =>
  canvasTex(`c6${club}`, 384, 512, (g) => {
    g.fillStyle = "#fbf7ec";
    g.fillRect(0, 0, 384, 512);
    g.fillStyle = color;
    g.fillRect(0, 0, 384, 90);
    g.fillStyle = "#ffffff";
    g.textAlign = "center";
    g.font = "bold 34px sans-serif";
    g.fillText("CONTRATO", 192, 58);
    g.fillStyle = color;
    g.font = "bold 30px sans-serif";
    g.fillText(club, 192, 145);
    g.fillStyle = "#a0a5b0";
    for (let i = 0; i < 7; i++) g.fillRect(40, 190 + i * 30, 304 - (i % 3) * 50, 9);
    g.fillStyle = "#1b8a3a";
    g.font = "bold 56px sans-serif";
    g.fillText("$$$$$", 192, 450);
  });
export const Contract6: React.FC<{ club: string; color: string; s?: number }> = ({ club, color, s = 1 }) => (
  <mesh scale={s}>
    <planeGeometry args={[0.24, 0.32]} />
    <meshStandardMaterial map={contract6Tex(club, color)} side={THREE.DoubleSide} roughness={0.7} emissive="#ffffff" emissiveMap={contract6Tex(club, color)} emissiveIntensity={0.25} />
  </mesh>
);

/** big red subscribe button on a pedestal */
const btnTex = (on: boolean) =>
  canvasTex(`btn${on}`, 512, 160, (g) => {
    g.fillStyle = on ? "#3a3d48" : "#e02020";
    g.fillRect(0, 0, 512, 160);
    g.fillStyle = "#ffffff";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = "bold 74px sans-serif";
    g.fillText(on ? "SUSCRITO ✓" : "SUSCRÍBETE", 256, 84);
  });
export const SubButton: React.FC<{ position: V3; press: number; done: boolean; ry?: number }> = ({ position, press, done, ry = 0 }) => (
  <group position={position} rotation={[0, ry, 0]}>
    <mesh position={[0, 0.45, 0]}>
      <cylinderGeometry args={[0.14, 0.2, 0.9, 24]} />
      <meshStandardMaterial color="#2a2d36" metalness={0.6} roughness={0.35} />
    </mesh>
    <group position={[0, 0.98 - press * 0.06, 0]} rotation={[0.55, 0, 0]}>
      <mesh>
        <boxGeometry args={[0.78, 0.12, 0.3]} />
        <meshStandardMaterial color={done ? "#3a3d48" : "#e02020"} roughness={0.35} emissive={done ? "#000" : "#ff2020"} emissiveIntensity={done ? 0 : 0.35} />
      </mesh>
      <mesh position={[0, 0.061, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.74, 0.25]} />
        <meshStandardMaterial map={btnTex(done)} emissive="#ffffff" emissiveMap={btnTex(done)} emissiveIntensity={0.6} />
      </mesh>
    </group>
    {!done && <Glow position={[0, 1.05, 0]} color="#ff3030" size={1.6} opacity={0.35} />}
  </group>
);

/** glowing holographic curve */
export const Holo: React.FC<{ pts: V3[]; color?: string; r?: number; o?: number; k?: number }> = ({ pts, color = "#7fd3ff", r = 0.025, o = 0.9, k = 1 }) => {
  const geo = useMemo(() => {
    const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
    return new THREE.TubeGeometry(c, 48, r, 8, false);
  }, [JSON.stringify(pts), r]);
  const n = geo.index ? geo.index.count : 0;
  geo.setDrawRange(0, Math.floor((n * Math.max(0, Math.min(1, k))) / 3) * 3);
  return (
    <mesh geometry={geo}>
      <meshBasicMaterial color={color} transparent opacity={o} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
    </mesh>
  );
};
export const GapRing: React.FC<{ p: V3; t: number; color?: string; o?: number }> = ({ p, t, color = "#5dffb0", o = 1 }) => (
  <group position={[p[0], 0.03, p[2]]} rotation={[-Math.PI / 2, 0, 0]}>
    {[0, 1].map((i) => {
      const ph = (t * 1.3 + i * 0.5) % 1;
      return (
        <mesh key={i} scale={0.3 + ph * 0.6}>
          <ringGeometry args={[0.85, 1, 40]} />
          <meshBasicMaterial color={color} transparent opacity={o * (1 - ph)} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
        </mesh>
      );
    })}
  </group>
);

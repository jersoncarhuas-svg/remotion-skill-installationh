import React from "react";
import * as THREE from "three";
import { canvasTex } from "../../ep005/world/Football";

/** split "fusion" kit: -x half celeste/white stripes, +x half red with a green band.
 *  Cylinder UVs start at +z and run towards +x, so u 0–0.5 = +x half, 0.5–1 = -x half. */
const CEL = "#75AADB";
const fusionTex = () =>
  canvasTex("fusionkit", 512, 128, (g) => {
    // +x half (u 0..0.5) red + green
    g.fillStyle = "#c8102e";
    g.fillRect(0, 0, 256, 128);
    g.fillStyle = "#0f6b3a";
    g.fillRect(0, 70, 256, 22);
    g.fillStyle = "#ffd23a";
    g.fillRect(0, 66, 256, 4);
    // -x half (u 0.5..1) celeste/white stripes
    for (let i = 0; i < 8; i++) {
      g.fillStyle = i % 2 ? "#f7f9fc" : CEL;
      g.fillRect(256 + i * 32, 0, 32, 128);
    }
    // golden seams at front (u=0/1) and back (u=0.5)
    g.fillStyle = "#ffd23a";
    g.fillRect(0, 0, 5, 128);
    g.fillRect(507, 0, 5, 128);
    g.fillRect(252, 0, 8, 128);
  });
const numTex2 = (label: string, color: string) =>
  canvasTex(`fnum${label}${color}`, 256, 256, (g) => {
    g.font = "bold 190px sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.lineWidth = 14;
    g.strokeStyle = "#0b1530";
    g.strokeText(label, 128, 140);
    g.fillStyle = color;
    g.fillText(label, 128, 140);
  });
const Num: React.FC<{ label: string; color: string; size: number; position: [number, number, number]; ry?: number }> = ({ label, color, size, position, ry = 0 }) => (
  <mesh position={position} rotation={[0, ry, 0]}>
    <planeGeometry args={[size, size]} />
    <meshStandardMaterial map={numTex2(label, color)} transparent alphaTest={0.05} roughness={0.6} depthWrite={false} />
  </mesh>
);
export const JerseyFusion: React.FC<{ glow?: number }> = ({ glow = 0 }) => {
  const tex = fusionTex();
  return (
    <group>
      <mesh position={[0, 2.78, -0.05]} scale={[1, 1, 0.82]}>
        <cylinderGeometry args={[0.7, 0.6, 1.55, 48, 1, true]} />
        <meshStandardMaterial map={tex} roughness={0.55} side={THREE.DoubleSide} emissive="#ffffff" emissiveMap={tex} emissiveIntensity={0.08 + glow * 0.35} />
      </mesh>
      <mesh position={[0, 3.52, -0.05]} scale={[1, 0.35, 0.82]}>
        <sphereGeometry args={[0.7, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial map={tex} roughness={0.55} emissive="#ffffff" emissiveMap={tex} emissiveIntensity={0.08 + glow * 0.35} />
      </mesh>
      <mesh position={[0, 3.66, -0.12]} rotation={[Math.PI / 2 + 0.25, 0, 0]}>
        <torusGeometry args={[0.2, 0.045, 10, 28]} />
        <meshStandardMaterial color="#ffd23a" metalness={0.5} roughness={0.35} />
      </mesh>
      <mesh position={[0, 2.03, -0.05]} scale={[1, 1, 0.82]}>
        <cylinderGeometry args={[0.605, 0.6, 0.06, 48, 1, true]} />
        <meshStandardMaterial color="#ffd23a" metalness={0.5} roughness={0.35} side={THREE.DoubleSide} />
      </mesh>
      {/* back: 10 on the celeste half, 7 on the red half */}
      <Num label="10" color="#1b2a5a" size={0.6} position={[-0.27, 2.95, -0.63]} ry={Math.PI + 0.25} />
      <Num label="7" color="#ffd23a" size={0.6} position={[0.27, 2.95, -0.63]} ry={Math.PI - 0.25} />
      {/* chest */}
      <Num label="10" color="#1b2a5a" size={0.24} position={[-0.3, 3.15, 0.54]} ry={-0.3} />
      <Num label="7" color="#ffd23a" size={0.24} position={[0.3, 3.15, 0.54]} ry={0.3} />
    </group>
  );
};
export const SleeveFusion: React.FC = () => (
  <group>
    <mesh position={[0, -0.22, 0]}>
      <cylinderGeometry args={[0.17, 0.15, 0.48, 20, 1, true]} />
      <meshStandardMaterial color="#f4f6fa" roughness={0.6} side={THREE.DoubleSide} />
    </mesh>
    <mesh position={[0, -0.45, 0]}>
      <cylinderGeometry args={[0.152, 0.15, 0.05, 20, 1, true]} />
      <meshStandardMaterial color="#ffd23a" metalness={0.5} roughness={0.35} side={THREE.DoubleSide} />
    </mesh>
  </group>
);

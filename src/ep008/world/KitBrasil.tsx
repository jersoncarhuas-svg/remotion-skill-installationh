import React from "react";
import * as THREE from "three";
import { NumPlate } from "../../ep005/world/Football";

/** yellow #10 kit with green details for the original skeleton (skeleton-local units) */
export const AMARELO = "#FFD21F";
export const VERDE = "#0E9F48";
export const AZUL = "#1D4FA8";
export const JerseyBR: React.FC<{ glow?: number }> = ({ glow = 0 }) => (
  <group>
    <mesh position={[0, 2.78, -0.05]} scale={[1, 1, 0.82]}>
      <cylinderGeometry args={[0.7, 0.6, 1.55, 40, 1, true]} />
      <meshStandardMaterial color={AMARELO} roughness={0.58} side={THREE.DoubleSide} emissive={AMARELO} emissiveIntensity={0.04 + glow * 0.3} />
    </mesh>
    <mesh position={[0, 3.52, -0.05]} scale={[1, 0.35, 0.82]}>
      <sphereGeometry args={[0.7, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
      <meshStandardMaterial color={AMARELO} roughness={0.58} emissive={AMARELO} emissiveIntensity={0.04 + glow * 0.3} />
    </mesh>
    {/* green collar + hem + side panels */}
    <mesh position={[0, 3.66, -0.12]} rotation={[Math.PI / 2 + 0.25, 0, 0]}>
      <torusGeometry args={[0.2, 0.05, 10, 28]} />
      <meshStandardMaterial color={VERDE} roughness={0.5} />
    </mesh>
    <mesh position={[0, 2.03, -0.05]} scale={[1, 1, 0.82]}>
      <cylinderGeometry args={[0.605, 0.6, 0.07, 40, 1, true]} />
      <meshStandardMaterial color={VERDE} roughness={0.5} side={THREE.DoubleSide} />
    </mesh>
    {[-1, 1].map((s) => (
      <mesh key={s} position={[s * 0.655, 2.8, -0.05]} rotation={[0, 0, s * 0.065]} scale={[1, 1, 1]}>
        <boxGeometry args={[0.03, 1.45, 0.22]} />
        <meshStandardMaterial color={VERDE} roughness={0.5} />
      </mesh>
    ))}
    <group position={[0, 2.95, -0.64]} rotation={[0, Math.PI, 0]}>
      <NumPlate label="10" color={VERDE} size={0.75} />
    </group>
    <group position={[0.28, 3.15, 0.55]} rotation={[-0.05, 0.25, 0]}>
      <NumPlate label="10" color={VERDE} size={0.26} />
    </group>
  </group>
);
export const SleeveBR: React.FC = () => (
  <group>
    <mesh position={[0, -0.22, 0]}>
      <cylinderGeometry args={[0.17, 0.15, 0.48, 20, 1, true]} />
      <meshStandardMaterial color={AMARELO} roughness={0.58} side={THREE.DoubleSide} />
    </mesh>
    <mesh position={[0, -0.45, 0]}>
      <cylinderGeometry args={[0.152, 0.15, 0.06, 20, 1, true]} />
      <meshStandardMaterial color={VERDE} roughness={0.5} side={THREE.DoubleSide} />
    </mesh>
  </group>
);

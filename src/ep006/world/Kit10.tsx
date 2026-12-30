import React from "react";
import * as THREE from "three";
import { NumPlate, stripeTex } from "../../ep005/world/Football";

/** albiceleste #10 kit for the original skeleton (skeleton-local units) */
export const CELESTE = "#75AADB";
export const Jersey10: React.FC = () => {
  const tex = stripeTex(CELESTE, "#f7f9fc");
  return (
    <group>
      <mesh position={[0, 2.78, -0.05]} scale={[1, 1, 0.82]}>
        <cylinderGeometry args={[0.7, 0.6, 1.55, 40, 1, true]} />
        <meshStandardMaterial map={tex} roughness={0.62} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 3.52, -0.05]} scale={[1, 0.35, 0.82]}>
        <sphereGeometry args={[0.7, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial map={tex} roughness={0.62} />
      </mesh>
      <mesh position={[0, 3.66, -0.12]} rotation={[Math.PI / 2 + 0.25, 0, 0]}>
        <torusGeometry args={[0.2, 0.045, 10, 28]} />
        <meshStandardMaterial color="#1b2a5a" roughness={0.5} />
      </mesh>
      <mesh position={[0, 2.03, -0.05]} scale={[1, 1, 0.82]}>
        <cylinderGeometry args={[0.605, 0.6, 0.06, 40, 1, true]} />
        <meshStandardMaterial color="#1b2a5a" roughness={0.5} side={THREE.DoubleSide} />
      </mesh>
      <group position={[0, 2.95, -0.64]} rotation={[0, Math.PI, 0]}>
        <NumPlate label="10" color="#1b2a5a" size={0.75} />
      </group>
      <group position={[0.28, 3.15, 0.55]} rotation={[-0.05, 0.25, 0]}>
        <NumPlate label="10" color="#1b2a5a" size={0.26} />
      </group>
    </group>
  );
};
export const Sleeve10: React.FC = () => (
  <mesh position={[0, -0.22, 0]}>
    <cylinderGeometry args={[0.17, 0.15, 0.48, 20, 1, true]} />
    <meshStandardMaterial color={CELESTE} roughness={0.62} side={THREE.DoubleSide} />
  </mesh>
);

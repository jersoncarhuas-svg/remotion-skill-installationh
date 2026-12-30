import React from "react";
import * as THREE from "three";
import { V3, lerp } from "../lib/util";
import { Glow, Mug, Std, WarpPlane } from "./Props";

/** Home office: back wall with a window that cycles day/night */
export const Office: React.FC<{ t: number; dayNight: number }> = ({ t, dayNight }) => {
  // dayNight: 0..1 progress through 24h → sky colour cycles
  const sky = new THREE.Color("#ffb46b")
    .lerp(new THREE.Color("#7ec8ff"), Math.max(0, Math.sin(dayNight * Math.PI * 2)))
    .lerp(new THREE.Color("#0b1030"), Math.max(0, -Math.sin(dayNight * Math.PI * 2)));
  const sunA = dayNight * Math.PI * 2;
  return (
    <group>
      <WarpPlane w={30} h={20} rotation={[-Math.PI / 2, 0, 0]} color="#2b2230" t={t} warp={0} />
      <WarpPlane w={30} h={16} position={[0, 8, -5]} color="#24304f" t={t} warp={0} />
      <group position={[-2.6, 5.6, -4.95]}>
        <mesh>
          <planeGeometry args={[4, 3.4]} />
          <meshBasicMaterial color={sky} />
        </mesh>
        <mesh position={[Math.cos(sunA) * 1.3, Math.sin(sunA) * 1.2, 0.01]}>
          <circleGeometry args={[0.32, 32]} />
          <meshBasicMaterial color={Math.sin(sunA) > 0 ? "#fff1b0" : "#e8eeff"} />
        </mesh>
        <mesh position={[0, 0, 0.03]}>
          <boxGeometry args={[0.1, 3.4, 0.06]} />
          <Std c="#0d1020" />
        </mesh>
        <mesh position={[0, 0, 0.03]}>
          <boxGeometry args={[4, 0.1, 0.06]} />
          <Std c="#0d1020" />
        </mesh>
      </group>
      {/* shelves */}
      <mesh position={[2.8, 6, -4.8]}>
        <boxGeometry args={[3, 0.12, 0.6]} />
        <Std c="#4a3424" />
      </mesh>
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh key={i} position={[1.8 + i * 0.42, 6.42, -4.8]} rotation={[0, 0, (i % 2) * 0.12]}>
          <boxGeometry args={[0.28, 0.75, 0.45]} />
          <Std c={["#e2523b", "#3b8de2", "#f2c14b", "#5fcf8a", "#b06be0"][i]} />
        </mesh>
      ))}
    </group>
  );
};

export const Desk: React.FC<{ t: number; screen?: string; cups?: number; position?: V3 }> = ({
  t,
  screen = "#58d8ff",
  cups = 5,
  position = [0, 0, 1.5],
}) => (
  <group position={position}>
    <mesh position={[0, 2.3, 0]}>
      <boxGeometry args={[4.4, 0.14, 1.8]} />
      <Std c="#5a3d2b" r={0.5} />
    </mesh>
    {[-1.9, 1.9].map((x) => (
      <mesh key={x} position={[x, 1.15, 0]}>
        <boxGeometry args={[0.14, 2.3, 1.6]} />
        <Std c="#3d2a1e" />
      </mesh>
    ))}
    {/* laptop facing the skeleton */}
    <group position={[0, 2.38, 0.2]}>
      <mesh>
        <boxGeometry args={[1.4, 0.05, 0.9]} />
        <Std c="#9aa3b5" m={0.6} r={0.3} />
      </mesh>
      <group position={[0, 0.02, 0.45]} rotation={[-1.85, 0, 0]}>
        <mesh position={[0, 0.45, 0]}>
          <boxGeometry args={[1.4, 0.9, 0.04]} />
          <Std c="#9aa3b5" m={0.6} r={0.3} />
        </mesh>
        <mesh position={[0, 0.45, -0.025]} rotation={[Math.PI, 0, 0]}>
          <planeGeometry args={[1.3, 0.8]} />
          <meshBasicMaterial color={screen} />
        </mesh>
      </group>
      <pointLight position={[0, 0.7, -0.6]} intensity={6} distance={4} color={screen} />
    </group>
    {Array.from({ length: cups }).map((_, i) => (
      <Mug
        key={i}
        position={[-1.6 + (i % 3) * 0.38 + (i > 2 ? 2.5 : 0), 2.37 + (i > 5 ? 0.4 : 0), -0.5 + (i % 2) * 0.35]}
        rotation={[0, i * 1.3, 0]}
        color={["#e8533a", "#f2c14b", "#3b8de2", "#ffffff", "#5fcf8a", "#b06be0", "#e8533a"][i % 7]}
        fill={0.1}
        scale={0.9}
      />
    ))}
    <Glow position={[0, 3.0, 0.6]} color={screen} size={2.4} opacity={0.35 + 0.05 * Math.sin(t * 9)} />
  </group>
);

export const Kitchen: React.FC<{ t: number }> = ({ t }) => (
  <group>
    <WarpPlane w={30} h={20} rotation={[-Math.PI / 2, 0, 0]} color="#30283a" t={t} warp={0} />
    <WarpPlane w={30} h={16} position={[0, 8, -4]} color="#2e4a5c" t={t} warp={0} />
    {/* tiles */}
    {Array.from({ length: 6 }).map((_, r) =>
      Array.from({ length: 10 }).map((__, c) => (
        <mesh key={`${r}-${c}`} position={[-4.5 + c * 1, 3.2 + r * 0.6, -3.95]}>
          <planeGeometry args={[0.95, 0.55]} />
          <Std c={(r + c) % 2 ? "#d9e6ea" : "#c4d6dc"} r={0.3} />
        </mesh>
      )),
    )}
    {/* cabinets */}
    <mesh position={[0, 7.3, -3.6]}>
      <boxGeometry args={[9, 1.6, 0.8]} />
      <Std c="#e56b4a" r={0.5} />
    </mesh>
    {/* fridge */}
    <mesh position={[-4.2, 3.4, -2.8]}>
      <boxGeometry args={[1.8, 6.8, 1.8]} />
      <Std c="#dfe6ee" r={0.25} m={0.3} />
    </mesh>
    {/* pendant lamp */}
    <mesh position={[1.4, 8.2, -0.5]}>
      <coneGeometry args={[0.7, 0.6, 32, 1, true]} />
      <meshStandardMaterial color="#202230" side={THREE.DoubleSide} />
    </mesh>
    <Glow position={[1.4, 7.8, -0.5]} color="#ffd9a0" size={3} opacity={0.6} />
  </group>
);

export const Counter: React.FC<{ position?: V3; puddle?: number }> = ({ position = [0, 0, 1.4], puddle = 0 }) => (
  <group position={position}>
    <mesh position={[0, 1.2, 0]}>
      <boxGeometry args={[6, 2.4, 1.6]} />
      <Std c="#ece4d6" r={0.6} />
    </mesh>
    <mesh position={[0, 2.45, 0]}>
      <boxGeometry args={[6.2, 0.1, 1.8]} />
      <Std c="#3d3f4c" r={0.2} m={0.2} />
    </mesh>
    {puddle > 0 && (
      <mesh position={[0.55, 2.505, -0.1]} rotation={[-Math.PI / 2, 0, 0]} scale={[lerp(0.1, 1.4, puddle), lerp(0.1, 1, puddle), 1]}>
        <circleGeometry args={[0.55, 40]} />
        <Std c="#3b1f12" r={0.05} />
      </mesh>
    )}
  </group>
);

/** X-ray void used for the body tour */
export const XrayVoid: React.FC<{ t: number }> = ({ t }) => (
  <group>
    <gridHelper args={[60, 60, "#1d6f8a", "#0f3b4d"]} position={[0, 0, 0]} />
    {[...Array(14)].map((_, i) => (
      <mesh key={i} position={[Math.sin(i * 2.1) * 9, 2 + ((i * 1.7 + t * 0.6) % 9), -6 - (i % 4) * 2]}>
        <ringGeometry args={[0.3 + (i % 3) * 0.2, 0.34 + (i % 3) * 0.2, 32]} />
        <meshBasicMaterial color="#2fd4ff" transparent opacity={0.25} side={THREE.DoubleSide} />
      </mesh>
    ))}
  </group>
);

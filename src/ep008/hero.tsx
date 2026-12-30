import React from "react";
import { V3 } from "../lib/util";
import { Pose, Skeleton } from "../three/Skeleton";
import { Glow } from "../three/Props";
import { Sparks } from "../c001/world/Props";
import { Shadow, ShortsHip, ShortsLeg, SockBoot } from "../ep005/world/Football";
import { Jersey10, Sleeve10 } from "../ep006/world/Kit10";
import { MS } from "../ep006/base";
import { AZUL, JerseyBR, SleeveBR } from "./world/KitBrasil";

/** H404 (original skeleton, unchanged) in the yellow/green #10 kit; `kit10` = previous albiceleste kit */
export const Hero8: React.FC<{
  pose: Pose; p: V3; ry?: number; rx?: number; rz?: number; t?: number; aura?: number; kit10?: boolean; holdR?: React.ReactNode; holdL?: React.ReactNode; shadow?: boolean; sparks?: number; glow?: number;
}> = ({ pose, p, ry = 0, rx = 0, rz = 0, t = 0, aura = 0, kit10 = false, holdR, holdL, shadow = true, sparks, glow = 0 }) => {
  const pz: Pose = { ...pose, aura, irisColor: pose.irisColor ?? (aura > 0.45 ? (Math.sin(t * 5) > 0 ? "#8dffb5" : "#ffe27a") : undefined), auraColor: pose.auraColor ?? "#59c3ff" };
  const sp = sparks ?? aura;
  return (
    <>
      <group position={p} rotation={[rx, ry, rz]}>
        <Skeleton
          pose={pz}
          position={[0, 0, 0]}
          scale={MS}
          holdR={holdR}
          holdL={holdL}
          torsoWear={kit10 ? <Jersey10 /> : <JerseyBR glow={glow} />}
          armWear={kit10 ? <Sleeve10 /> : <SleeveBR />}
          hipWear={<ShortsHip color={kit10 ? "#1b2a5a" : AZUL} />}
          thighWear={<ShortsLeg color={kit10 ? "#1b2a5a" : AZUL} />}
          shinWear={<SockBoot sock="#f4f4f4" boot={kit10 ? "#101418" : "#0E9F48"} />}
        />
      </group>
      {shadow && <Shadow p={[p[0], 0, p[2] + 0.02]} r={0.55 / (1 + Math.max(0, p[1]) * 0.8)} o={0.7 / (1 + Math.max(0, p[1]) * 1.2)} sx={1.2} />}
      {sp > 0.01 && <Sparks t={t} n={60} box={[0.5, 2.2, 1.0]} center={[p[0] - 0.3, p[1] + 1.0, p[2]]} color="#8dffb5" size={0.035} o={sp} seed="auraV" speed={0.5} />}
      {sp > 0.01 && <Sparks t={t} n={60} box={[0.5, 2.2, 1.0]} center={[p[0] + 0.3, p[1] + 1.0, p[2]]} color="#ffe27a" size={0.035} o={sp} seed="auraA" speed={0.5} />}
      {aura > 0.01 && <Glow position={[p[0] - 0.25, p[1] + 1.1, p[2]]} color="#22d36a" size={2.2} opacity={0.18 * aura} />}
      {aura > 0.01 && <Glow position={[p[0] + 0.25, p[1] + 1.1, p[2]]} color="#ffc61a" size={2.2} opacity={0.18 * aura} />}
    </>
  );
};

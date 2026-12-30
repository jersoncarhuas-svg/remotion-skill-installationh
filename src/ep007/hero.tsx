import React from "react";
import { V3 } from "../lib/util";
import { Pose, Skeleton } from "../three/Skeleton";
import { Glow } from "../three/Props";
import { Sparks } from "../c001/world/Props";
import { MuscleLimb, MuscleTorso, Shadow, ShortsHip, ShortsLeg, SockBoot } from "../ep005/world/Football";
import { Jersey10, Sleeve10 } from "../ep006/world/Kit10";
import { MS, Mus } from "../ep006/base";
import { JerseyFusion, SleeveFusion } from "./world/KitFusion";

/** H404 (original skeleton, unchanged) wearing the fusion kit; `kit10` shows the previous #10 kit */
export const Hero7: React.FC<{
  pose: Pose; p: V3; ry?: number; rx?: number; rz?: number; t?: number; aura?: number; kit10?: boolean; muscles?: Mus; holdR?: React.ReactNode; holdL?: React.ReactNode; shadow?: boolean; sparks?: number; glow?: number; xkit?: boolean;
}> = ({ pose, p, ry = 0, rx = 0, rz = 0, t = 0, aura = 0, kit10 = false, muscles = null, holdR, holdL, shadow = true, sparks, glow = 0, xkit = false }) => {
  const m = muscles;
  const kit = !xkit;
  const pz: Pose = { ...pose, aura, irisColor: pose.irisColor ?? (aura > 0.45 ? (Math.sin(t * 5) > 0 ? "#9fe0ff" : "#ffd27a") : undefined), auraColor: pose.auraColor ?? "#59c3ff" };
  const sp = sparks ?? aura;
  const J = kit10 ? <Jersey10 /> : <JerseyFusion glow={glow} />;
  const S = kit10 ? <Sleeve10 /> : <SleeveFusion />;
  return (
    <>
      <group position={p} rotation={[rx, ry, rz]}>
        <Skeleton
          pose={pz}
          position={[0, 0, 0]}
          scale={MS}
          holdR={holdR}
          holdL={holdL}
          torsoWear={(kit || m) && <>{kit && J}{m && <MuscleTorso heat={m.heat} pulse={m.pulse} />}</>}
          armWear={(kit || m) && <>{kit && S}{m && <MuscleLimb heat={m.heat} pulse={m.pulse} len={0.92} r={0.13} at={0.4} front={0.06} />}</>}
          hipWear={kit ? <ShortsHip color="#1b2a5a" /> : null}
          thighWear={(kit || m) && <>{kit && <ShortsLeg color="#1b2a5a" />}{m && <MuscleLimb heat={m.heat} pulse={m.pulse} len={0.85} r={0.17} at={0.5} front={0.07} />}</>}
          shinWear={(kit || m) && <>{kit && <SockBoot sock="#f4f4f4" boot="#101418" />}{m && <MuscleLimb heat={m.heat} pulse={m.pulse} len={0.8} r={0.12} at={0.35} front={-0.07} />}</>}
        />
      </group>
      {shadow && <Shadow p={[p[0], 0, p[2] + 0.02]} r={0.55 / (1 + Math.max(0, p[1]) * 0.8)} o={0.7 / (1 + Math.max(0, p[1]) * 1.2)} sx={1.2} />}
      {sp > 0.01 && <Sparks t={t} n={60} box={[0.5, 2.2, 1.0]} center={[p[0] - 0.3, p[1] + 1.0, p[2]]} color="#bfe8ff" size={0.035} o={sp} seed="auraB" speed={0.5} />}
      {sp > 0.01 && <Sparks t={t} n={60} box={[0.5, 2.2, 1.0]} center={[p[0] + 0.3, p[1] + 1.0, p[2]]} color="#ffd27a" size={0.035} o={sp} seed="auraG" speed={0.5} />}
      {aura > 0.01 && <Glow position={[p[0] - 0.25, p[1] + 1.1, p[2]]} color="#59c3ff" size={2.2} opacity={0.18 * aura} />}
      {aura > 0.01 && <Glow position={[p[0] + 0.25, p[1] + 1.1, p[2]]} color="#ffb627" size={2.2} opacity={0.18 * aura} />}
    </>
  );
};

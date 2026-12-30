import { ThreeCanvas } from "@remotion/three";
import React from "react";
import { AbsoluteFill, useVideoConfig } from "remotion";
import { Cam } from "../lib/util";
import { CameraRig } from "./CameraRig";

export const Stage: React.FC<{
  cam: Cam;
  bg: string;
  fog?: [number, number];
  fogColor?: string;
  children: React.ReactNode;
  filter?: string;
}> = ({ cam, bg, fog, fogColor, children, filter }) => {
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ backgroundColor: bg, filter }}>
      <ThreeCanvas
        width={width}
        height={height}
        camera={{ fov: 35, position: [0, 4, 10], near: 0.03, far: 300 }}
        gl={{ antialias: true, preserveDrawingBuffer: true, alpha: bg === "transparent" }}
      >
        {bg !== "transparent" && <color attach="background" args={[bg]} />}
        {fog && bg !== "transparent" && <fog attach="fog" args={[fogColor ?? bg, fog[0], fog[1]]} />}
        <CameraRig cam={cam} />
        {children}
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

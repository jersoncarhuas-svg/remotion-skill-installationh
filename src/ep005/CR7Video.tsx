import { Audio } from "@remotion/media";
import React from "react";
import { AbsoluteFill, Sequence, staticFile, useVideoConfig } from "remotion";
import { COLORS, FilmLook, Flash, Glitch } from "../ui/Overlays";
import { Subtitles } from "../ui/Subtitles";
import { Slam } from "../ep002/ui";
import { SHOT_COMPONENTS } from "./Shots";
import { SHOTS, VOICE_END, VT, at } from "./time";
import { Countdown, Ending, Energy, HookTitle, Meters, Pill, Score } from "./ui";

const S = (i: number) => SHOTS[i][1];
const E = (i: number) => SHOTS[i][2];

export const CR7Video: React.FC<{ audio?: string }> = ({ audio = "audio/ep005/mix_005.wav" }) => {
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {SHOTS.map(([name, a, b], i) => {
        const Comp = SHOT_COMPONENTS[i];
        return (
          <Sequence key={i} name={`${String(i + 1).padStart(2, "0")} · ${name}`} from={Math.round(a * fps)} durationInFrames={Math.round((b - a) * fps)}>
            <Comp from={a} dur={b - a} />
          </Sequence>
        );
      })}

      <HookTitle from={0.05} to={E(1)} />
      <Countdown from={S(2) + 0.6} to={55.6} big={[[S(2) + 0.6, E(2)], [S(20), 54.0]]} />
      <Slam at={at("hora") - 0.05} to={at("hora") + 1.5} text="HORA 1" color="#FFC23A" y={300} size={230} />
      <Slam at={at("hora", 1) - 0.05} to={at("hora", 1) + 1.5} text="HORA 5" color="#FFC23A" y={300} size={230} />
      <Slam at={at("hora", 2) - 0.05} to={at("hora", 2) + 1.5} text="HORA 10" color="#FF9A3C" y={300} size={230} />
      <Slam at={at("hora", 3) - 0.05} to={at("hora", 3) + 1.5} text="HORA 23" color="#FF3B4E" y={300} size={230} />
      <Pill from={S(8) + 1.1} to={E(8)} text="REPETICIÓN" color="#FF3B4E" y={300} blinkDot />
      <Meters from={S(10)} to={E(10) + 0.3} peak={27.9} />
      <Energy from={S(12)} to={E(13)} />
      <Pill from={S(13) + 0.2} to={E(13)} text="MODO ANATÓMICO" color="#FF3B4E" y={470} />
      <Score from={S(14) + 1.6} to={E(19)} goalAt={47.25} />
      <Pill from={at("contrato") - 0.1} to={E(23)} text="💰 CONTRATO MILLONARIO" color="#FFE14D" y={300} />
      <Ending from={at("jugar?") - 0.15} brandAt={at("jugar?") + 0.5} />

      {SHOTS.slice(1).map(([, a], i) => (
        <Flash key={i} at={a} peak={0.12} />
      ))}
      <Flash at={0} peak={0.6} len={0.25} />
      <Flash at={3.2} color="#FFD27A" peak={0.75} len={0.4} />
      <Flash at={S(2)} peak={0.9} len={0.35} />
      <Flash at={21.2} color="#FFD27A" peak={0.35} len={0.3} />
      <Flash at={47.25} color="#FFE14D" peak={0.6} len={0.4} />
      <Flash at={S(19) + 1.55} color="#FFD27A" peak={0.4} len={0.35} />
      <Glitch at={52.77} len={0.45} />

      <Sequence name="Subtítulos" from={0} durationInFrames={Math.round((VOICE_END + 0.05) * fps)} layout="none">
        <Subtitles data={VT} y={1300} />
      </Sequence>

      <FilmLook strength={0.5} />
      {audio && <Audio src={staticFile(audio)} />}
    </AbsoluteFill>
  );
};
export { COLORS };

import { Audio } from "@remotion/media";
import React from "react";
import { AbsoluteFill, Sequence, staticFile, useVideoConfig } from "remotion";
import { FilmLook, Flash, Glitch } from "../ui/Overlays";
import { Subtitles } from "../ui/Subtitles";
import { SHOT_COMPONENTS } from "./Shots";
import { G1, G2, G3, SHOTS, VOICE_END, VT, at } from "./time";
import { BigText, Bell, Brand, Chips, Energy, HookTitle, NextQ, Pill, Score, SplitLabels } from "./ui";

const S = (i: number) => SHOTS[i][1];
const E = (i: number) => SHOTS[i][2];

export const FusionVideo: React.FC<{ audio?: string }> = ({ audio = "audio/ep007/mix_007.wav" }) => {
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

      <HookTitle from={0} to={E(1) - 1.0} />
      <Pill from={6.3} to={E(2)} text="⚽ 2 PIERNAS · 2 ESTILOS" color="#FFC23A" y={300} />
      <SplitLabels from={S(3)} mid={S(4)} to={E(4)} />
      <Pill from={S(5) + 0.15} to={S(5) + 1.5} text="👁 ANTICIPACIÓN" color="#5DFFB0" y={300} />
      <Pill from={21.35} to={22.15} text="CÁMARA LENTA" color="#FFC23A" y={300} blinkDot />
      <Pill from={S(7) + 0.1} to={E(7)} text="⚠ PERO HAY UN PROBLEMA..." color="#FF3B4E" y={300} />
      <Chips items={[["ACTIVIDAD CEREBRAL", "#7FD3FF", S(8) + 0.15], ["COORDINACIÓN MOTORA", "#5DFFB0", S(8) + 0.6]]} to={E(8)} />
      <Chips items={[["ACTIVACIÓN MUSCULAR", "#FF7A3A", S(9) + 0.3], ["RITMO CARDÍACO ↑", "#FF3B4E", S(9) + 1.6], ["AGOTAMIENTO", "#FFC23A", S(9) + 2.9]]} to={E(9)} y={300} />
      <Energy from={S(9)} to={E(9)} />
      <BigText from={at("brutal") - 0.1} to={E(9)} text={<>LÍMITE <span style={{ color: "#FF3B4E" }}>HUMANO</span></>} y={560} size={150} />
      <Pill from={S(9) + 0.5} to={E(9)} text="Representación ilustrativa · no es un dato médico" color="#ffffff" y={1560} size={24} />
      <BigText from={at("final") - 0.1} to={E(10)} text={<>FINAL DEL <span style={{ color: "#FFC23A" }}>MUNDIAL</span></>} y={560} size={140} />
      <Score from={S(11)} to={E(16) - 0.2} />
      <Pill from={at("cinco") - 0.05} to={S(11) + 2.0} text="⏱ QUEDAN 5 MINUTOS" color="#FF3B4E" y={300} blinkDot />
      <BigText from={G1} to={G1 + 0.45} text="1 - 2" color="#7FD3FF" y={380} size={190} />
      <BigText from={G2} to={E(13)} text="2 - 2" color="#FFC23A" y={380} size={190} />
      <BigText from={G3} to={E(15)} text={<>¡GOOOOL!<br /><span style={{ fontSize: 150, color: "#fff" }}>3 - 2</span></>} color="#FFC23A" y={230} size={180} rot={-3} />
      <Pill from={S(16) + 0.3} to={E(16)} text="🤝 NADIE GANA SOLO" color="#7FD3FF" y={300} />
      <NextQ from={S(17) + 0.05} to={E(17)} />
      <Bell at={57.1} to={59.4} />
      <Brand from={59.5} />

      {SHOTS.slice(1).map(([, a], i) => (
        <Flash key={i} at={a} peak={0.12} />
      ))}
      <Flash at={0} peak={0.5} len={0.25} />
      <Flash at={2.0} color="#ffffff" peak={0.85} len={0.35} />
      <Flash at={G1} color="#9fe0ff" peak={0.45} len={0.35} />
      <Flash at={G2} color="#FFD27A" peak={0.45} len={0.35} />
      <Flash at={G3} color="#ffffff" peak={0.7} len={0.45} />
      <Flash at={57.05} color="#ff6a6a" peak={0.3} len={0.3} />
      <Glitch at={S(7)} len={0.3} />
      <Glitch at={at("brutal")} len={0.35} />

      <Sequence name="Subtítulos" from={0} durationInFrames={Math.round((VOICE_END + 0.05) * fps)} layout="none">
        <Subtitles data={VT} y={1300} />
      </Sequence>

      <FilmLook strength={0.5} />
      {audio && <Audio src={staticFile(audio)} />}
    </AbsoluteFill>
  );
};

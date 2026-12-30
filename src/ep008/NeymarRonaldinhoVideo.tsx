import { Audio } from "@remotion/media";
import React from "react";
import { AbsoluteFill, Sequence, staticFile, useVideoConfig } from "remotion";
import { FilmLook, Flash, Glitch } from "../ui/Overlays";
import { Subtitles } from "../ui/Subtitles";
import { SHOT_COMPONENTS } from "./Shots";
import { GR, GW, SHOTS, VOICE_END, VT, at } from "./time";
import { BigText, Bell, Brand, Chips, HookTitle, Pill, Score, Versus } from "./ui";

const S = (i: number) => SHOTS[i][1];
const E = (i: number) => SHOTS[i][2];

export const NeymarRonaldinhoVideo: React.FC<{ audio?: string }> = ({ audio = "audio/ep008/mix_008.wav" }) => {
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

      <HookTitle from={0} to={4.5} popA={at("Neymar")} popB={at("Ronaldinho")} />
      <Pill from={at("espectáculo") - 0.1} to={E(3)} text="🎪 TU ESPECTÁCULO PERSONAL" color="#FFC23A" y={300} />
      <Pill from={at("agilidad") - 0.05} to={E(4) - 0.2} text="⚡ AGILIDAD · ESTILO NEYMAR" color="#3EE07A" y={300} />
      <Pill from={at("creatividad") - 0.05} to={at("pases") - 0.1} text="🎩 CREATIVIDAD · ESTILO RONALDINHO" color="#FFC23A" y={300} size={36} />
      <Pill from={at("pases") - 0.05} to={E(5)} text="👀 PASE SIN MIRAR" color="#FFC23A" y={300} />
      <Pill from={at("elásticas") - 0.05} to={21.3} text="🌀 ELÁSTICA" color="#3EE07A" y={300} />
      <BigText from={at("cinco") - 0.05} to={E(7)} text={<>1 <span style={{ color: "#FF3B4E" }}>VS</span> 5</>} y={260} size={200} />
      <Chips items={[["1 · TÚNEL ✔", "#3EE07A", at("túnel")], ["2 · BICICLETA ✔", "#3EE07A", at("bicicleta")], ["3 · SOMBRERITO ✔", "#3EE07A", at("sombrerito")], ["4 · 5 · ¿DÓNDE ESTÁ? 🤷", "#FFC23A", 32.0]]} to={E(11)} y={300} />
      <Pill from={S(12) + 0.15} to={37.5} text="⚠ PERO..." color="#FF3B4E" y={300} />
      <BigText from={at("peor") - 0.05} to={E(12)} text={<>TU PEOR <span style={{ color: "#FF3B4E" }}>ENEMIGO</span></>} y={300} size={140} />
      <Pill from={at("pierdes") - 0.05} to={E(13)} text="❌ BALÓN PERDIDO" color="#FF3B4E" y={300} />
      <Score from={S(14)} to={E(19)} />
      <BigText from={GR} to={E(14)} text="0 - 1" color="#FF3B4E" y={330} size={190} />
      <BigText from={at("20") - 0.05} to={at("ganar") - 0.1} text={<span style={{ textDecoration: "line-through", textDecorationColor: "#fff", textDecorationThickness: 12 }}>20 REGATES</span>} color="#FF3B4E" y={300} size={150} />
      <BigText from={at("ganar") - 0.05} to={E(15)} text="✔ GANAR EL PARTIDO" color="#3EE07A" y={300} size={120} />
      <Pill from={at("última") - 0.1} to={E(16)} text="⏱ ÚLTIMA JUGADA" color="#FFC23A" y={300} blinkDot />
      <Pill from={51.7} to={52.3} text="CÁMARA LENTA" color="#3EE07A" y={300} blinkDot />
      <BigText from={GW} to={E(19)} text={<>¡GOL DE RABONA!<br /><span style={{ fontSize: 150, color: "#fff" }}>1 - 1</span></>} color="#FFC23A" y={260} size={150} rot={-3} />
      <Versus from={S(20) + 0.6} to={E(20)} a={at("¿messi")} b={58.08} />
      <Bell at={60.35} to={62.3} />
      <Brand from={at("descubrir") - 0.3} />

      {SHOTS.slice(1).map(([, a], i) => (
        <Flash key={i} at={a} peak={0.12} />
      ))}
      <Flash at={0} peak={0.5} len={0.25} />
      <Flash at={4.55} color="#ffffff" peak={0.85} len={0.35} />
      <Flash at={GR} color="#ff3b4e" peak={0.4} len={0.35} />
      <Flash at={GW} color="#ffffff" peak={0.7} len={0.45} />
      <Flash at={60.25} color="#ff6a6a" peak={0.3} len={0.3} />
      <Glitch at={S(12)} len={0.3} />
      <Glitch at={at("peor")} len={0.35} />
      <Glitch at={at("pierdes")} len={0.25} />

      <Sequence name="Subtítulos" from={0} durationInFrames={Math.round((VOICE_END + 0.05) * fps)} layout="none">
        <Subtitles data={VT} y={1300} />
      </Sequence>

      <FilmLook strength={0.5} />
      {audio && <Audio src={staticFile(audio)} />}
    </AbsoluteFill>
  );
};

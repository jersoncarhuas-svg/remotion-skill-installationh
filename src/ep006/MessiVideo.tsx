import { Audio } from "@remotion/media";
import React from "react";
import { AbsoluteFill, Sequence, staticFile, useVideoConfig } from "remotion";
import { FilmLook, Flash, Glitch } from "../ui/Overlays";
import { Subtitles } from "../ui/Subtitles";
import { Slam } from "../ep002/ui";
import { SHOT_COMPONENTS } from "./Shots";
import { SHOTS, VOICE_END, VT, ZERO, at } from "./time";
import { Bell, BigText, BrainChips, Countdown, Finale, Headline, HookTitle, Memes, Pill, Score, TeamVS } from "./ui";

const S = (i: number) => SHOTS[i][1];
const E = (i: number) => SHOTS[i][2];

export const MessiVideo: React.FC<{ audio?: string }> = ({ audio = "audio/ep006/mix_006.wav" }) => {
  const { fps } = useVideoConfig();
  const H = (n: number) => at("hora", n);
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
      <Countdown from={S(2) + 0.6} to={53.3} big={[[S(2) + 0.6, E(2)], [S(13) + 0.25, E(13)], [S(17), E(17)]]} />
      <Slam at={H(0) - 0.05} to={H(0) + 1.5} text="HORA 1" color="#7FD3FF" y={300} size={230} />
      <Slam at={H(1) - 0.05} to={H(1) + 1.4} text="HORA 5" color="#7FD3FF" y={300} size={230} />
      <Slam at={H(2) - 0.05} to={H(2) + 1.5} text="HORA 12" color="#FFC23A" y={300} size={230} />
      <Slam at={H(3) - 0.05} to={H(3) + 1.0} text="HORA 20" color="#FFC23A" y={300} size={230} />
      <Slam at={H(4) - 0.05} to={H(4) + 1.4} text="HORA 23" color="#FF3B4E" y={300} size={230} />
      <Pill from={10.0} to={E(3)} text="🦶 PIE IZQUIERDO" color="#7FD3FF" y={300} />
      <BrainChips from={S(6) + 0.1} to={E(6)} />
      <Pill from={S(7) + 0.2} to={S(7) + 1.5} text="👁 VISIÓN DE JUEGO" color="#5DFFB0" y={300} />
      <Pill from={S(9)} to={S(10) + 0.9} text="5 DEFENSORES" color="#FFC23A" y={300} />
      <Pill from={27.5} to={28.55} text="🤫 SILENCIO..." color="#ffffff" y={300} />
      <BigText from={28.55} to={E(10)} text="¡GOLAZO!" color="#FFC23A" y={240} size={200} />
      <Headline from={S(11) + 0.3} to={E(11)} title="NUEVA ESTRELLA MUNDIAL" sub="El jugador misterioso de las 24 horas" />
      <Pill from={S(12) + 0.2} to={E(12)} text="🔥 TODOS QUIEREN FICHARLO" color="#FFE14D" y={300} />
      <Score from={S(14) + 1.2} to={E(18)} />
      <Pill from={at("último") - 0.05} to={E(14)} text="⏱ ÚLTIMO MINUTO" color="#FF3B4E" y={300} blinkDot />
      <Pill from={S(19) + 0.05} to={S(19) + 1.2} text="REPETICIÓN" color="#FF3B4E" y={560} blinkDot />
      <BigText from={at("héroe") - 0.25} to={E(19)} text={<>DE HÉROE<br />A <span style={{ color: "#FF3B4E" }}>MEME</span></>} y={200} size={170} rot={-3} />
      <Memes from={S(19) + 1.35} to={E(19)} />
      <TeamVS from={S(20) + 0.1} to={E(20)} />
      <Bell at={59.0} to={E(21)} />
      <Finale from={S(22)} nextAt={61.4} brandAt={62.7} />

      {SHOTS.slice(1).map(([, a], i) => (
        <Flash key={i} at={a} peak={0.12} />
      ))}
      <Flash at={0} peak={0.6} len={0.25} />
      <Flash at={S(2)} color="#9fe0ff" peak={0.9} len={0.35} />
      <Flash at={28.55} color="#FFD27A" peak={0.5} len={0.4} />
      <Flash at={ZERO} color="#ffffff" peak={0.8} len={0.3} />
      <Flash at={59.0} color="#ff6a6a" peak={0.35} len={0.3} />
      <Glitch at={ZERO - 0.05} len={0.4} />
      <Glitch at={S(19) + 1.25} len={0.35} />

      <Sequence name="Subtítulos" from={0} durationInFrames={Math.round((VOICE_END + 0.05) * fps)} layout="none">
        <Subtitles data={VT} y={1300} />
      </Sequence>

      <FilmLook strength={0.5} />
      {audio && <Audio src={staticFile(audio)} />}
    </AbsoluteFill>
  );
};

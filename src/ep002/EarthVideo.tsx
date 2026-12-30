import { Audio } from "@remotion/media";
import React from "react";
import { AbsoluteFill, Interactive, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Chip, COLORS, FilmLook, Flash, Glitch, Title } from "../ui/Overlays";
import { Subtitles } from "../ui/Subtitles";
import { easeOut, seg } from "../lib/util";
import { SHOT_COMPONENTS } from "./Shots";
import { END, HIT2, RESTART, SHOTS, STOP, VOICE_END, VT, at } from "./time";
import { RealTimer, Slam, SpeedHud, Tag } from "./ui";

const S = (i: number) => SHOTS[i][1]; // start of shot i
const E = (i: number) => SHOTS[i][2];

export const EarthVideo: React.FC<{ audio?: string }> = ({ audio = "audio/final002/mix_002.wav" }) => {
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

      {/* ---- data overlays ---- */}
      <Slam at={at("cinco", 0) - 0.05} to={E(1)} text="5 S" sub="SIN GIRAR" color={COLORS.red} y={260} size={260} />
      <SpeedHud from={S(2) + 0.15} to={E(3)} a={0} b={1670} rampA={at("1.670") - 0.4} rampB={at("1.670") + 0.9} label="VELOCIDAD EN EL ECUADOR" color={COLORS.yellow} />
      <Chip text="NO LO SIENTES" sub="Velocidad constante, como en un avión" from={S(4) + 0.15} to={E(4)} x={540} y={330} color={COLORS.cyan} />
      <Slam at={STOP} to={STOP + 1.3} text="ROTACIÓN: 0" color={COLORS.red} y={250} size={190} />
      <Chip text="INERCIA" sub="Tu cuerpo sigue a 1.670 km/h" from={STOP + 1.35} to={E(5)} x={540} y={330} color={COLORS.yellow} />
      <Chip text="HACIA EL ESTE  →" from={at("este") - 0.1} to={E(6)} x={540} y={330} color={COLORS.yellow} />
      <Chip text="MÁS RÁPIDO QUE EL SONIDO" sub="Sonido ≈ 1.235 km/h · Tú: 1.670 km/h" from={S(7) + 0.2} to={E(7)} x={540} y={330} color={COLORS.cyan} />
      <Chip text="TODO LO QUE NO ESTÉ ANCLADO" from={at("todo", 0) - 0.1} to={E(9)} x={540} y={330} color={COLORS.red} />
      <Chip text="LA ATMÓSFERA NO FRENA" from={S(10) + 0.15} to={E(10)} x={540} y={330} color="#FFB36B" />
      <Slam at={at("cuatro") - 0.05} to={E(11)} text="×4" color={COLORS.red} y={240} size={260} />
      <Tag from={S(12) + 0.3} to={E(12)} x={250} y={560} text="408 KM/H" sub="Récord mundial · 1996" color={COLORS.cyan} />
      <Tag from={at("peor") + 0.5} to={E(12)} x={790} y={470} text="1.670 KM/H" sub="Tierra detenida" color={COLORS.red} />
      <Chip text="ANCLADOS AL SUELO" sub="No pueden moverse con el aire" from={S(13) + 0.15} to={E(13)} x={540} y={330} color={COLORS.yellow} />
      <Chip text="OLAS GIGANTES" sub="El océano sigue moviéndose" from={S(15) + 0.2} to={E(16)} x={540} y={330} color={COLORS.cyan} />
      <Tag from={S(17) + 0.4} to={E(17)} x={540} y={1530} text="ECUADOR 1.670 KM/H" color={COLORS.yellow} />
      <Tag from={S(17) + 0.9} to={E(17)} x={540} y={420} text="POLO ≈ 0 KM/H" sub="Casi no te mueves" color="#7FE6FF" />
      <SpeedHud from={S(18) + 0.15} to={E(18)} a={0} b={0} rampA={0} rampB={1} prefix="≈ " label="TU VELOCIDAD EN EL POLO" color="#7FE6FF" />
      <Slam at={at("cinco", 1) - 0.05} to={E(19)} text="SEGUNDO 5" color={COLORS.red} y={250} size={210} />
      <Slam at={RESTART} to={E(20)} text="VUELVE A GIRAR" color="#FF7A5C" y={260} size={150} />
      <Slam at={HIT2} to={E(21)} text="¡SEGUNDO GOLPE!" color={COLORS.red} y={260} size={150} />
      <Chip text="← SENTIDO CONTRARIO" sub="Ahora hacia el oeste" from={S(22) + 0.1} to={E(22)} x={540} y={330} color={COLORS.red} />
      <Chip text="PROBABILIDAD: CASI NULA" sub="Según la NASA" from={at("nada") - 0.1} to={VOICE_END + 0.1} x={540} y={330} color={COLORS.cyan} />

      <RealTimer from={STOP} to={RESTART} hold={RESTART + 1.2} />

      {/* cut flashes & glitches */}
      {SHOTS.slice(1).map(([, a], i) => (
        <Flash key={i} at={a} peak={0.2} />
      ))}
      <Flash at={STOP} color="#ff3b4e" peak={0.75} len={0.3} />
      <Flash at={at("sonido")} peak={0.8} len={0.25} />
      <Flash at={at("partirían")} peak={0.5} len={0.25} />
      <Flash at={RESTART} color="#ff7a5c" peak={0.7} len={0.3} />
      <Flash at={HIT2} color="#ff3b4e" peak={0.7} len={0.3} />
      <Glitch at={STOP} len={0.3} />
      <Glitch at={RESTART - 0.05} len={0.35} />
      <Glitch at={HIT2} len={0.25} />

      <Sequence name="Subtítulos" from={0} durationInFrames={Math.round((VOICE_END + 0.05) * fps)} layout="none">
        <Subtitles data={VT} />
      </Sequence>

      <Title from={VOICE_END + 0.05} to={END + 1} y={300} size={140} lines={[{ text: "LA TIERRA", color: "#fff" }, { text: "SIGUE GIRANDO", color: COLORS.yellow }]} />
      <Interactive.Div name="Pregunta final" style={{ position: "absolute", top: 1190, left: 0, right: 0, textAlign: "center" }}>
        <EndQuestion from={VOICE_END + 0.45} />
      </Interactive.Div>

      <FilmLook />
      {audio && <Audio src={staticFile(audio)} />}
    </AbsoluteFill>
  );
};

const EndQuestion: React.FC<{ from: number }> = ({ from }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const k = seg(frame / fps, from, from + 0.35, easeOut);
  if (k <= 0) return null;
  return (
    <div style={{ opacity: k, translate: `0px ${(1 - k) * 40}px` }}>
      <div style={{ fontFamily: "Mont", fontWeight: 900, fontSize: 58, color: "#fff", WebkitTextStroke: "10px #000", paintOrder: "stroke fill" }}>
        ¿SABÍAS QUE VIAJAS
        <br />
        TAN RÁPIDO?
      </div>
      <div style={{ fontFamily: "Bebas", fontSize: 54, color: COLORS.cyan, letterSpacing: 10, marginTop: 24, textShadow: "0 0 20px #3fe0ff" }}>HIPÓTESIS 404</div>
    </div>
  );
};

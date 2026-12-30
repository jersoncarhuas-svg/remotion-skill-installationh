import { Audio } from "@remotion/media";
import React from "react";
import { AbsoluteFill, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Chip, COLORS, FilmLook, Flash, Glitch } from "../ui/Overlays";
import { Subtitles } from "../ui/Subtitles";
import { easeOut, seg } from "../lib/util";
import { Slam, Tag } from "../ep002/ui";
import { SHOT_COMPONENTS } from "./Shots";
import { SHOTS, SUB, VOICE_END, VT, at } from "./time";
import { DualClock, Scope, ShareCue, TimeHud } from "./ui";

const S = (i: number) => SHOTS[i][1];
const E = (i: number) => SHOTS[i][2];

export const BHVideo: React.FC<{ audio?: string }> = ({ audio = "audio/final004/mix_004.wav" }) => {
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

      <Scope from={S(13)} to={E(14)} />
      <TimeHud from={0.1} to={E(2)} />
      <Tag from={at("lejos") - 0.1} to={E(3)} x={540} y={400} text="OBSERVADOR LEJANO" sub="A salvo, muy lejos del agujero" color={COLORS.cyan} />
      <Chip text="EL TIEMPO SE DETIENE…" sub="…para quien te mira desde lejos" from={at("detiene") - 0.25} to={E(4)} x={540} y={330} color={COLORS.yellow} />
      <Tag from={at("gravedad") - 0.1} to={E(5)} x={540} y={330} text="LA GRAVEDAD CURVA EL ESPACIO-TIEMPO" color={COLORS.cyan} />
      <Tag from={at("pies") - 0.1} to={E(7)} x={540} y={300} text="PIES: MÁS FUERZA" sub="Están más cerca del agujero" color={COLORS.red} />
      <Tag from={at("cabeza") - 0.15} to={E(7)} x={540} y={470} text="CABEZA: MENOS" color={COLORS.yellow} />
      <Tag from={S(8) + 0.1} to={E(9)} x={540} y={330} text="FUERZAS DE MAREA" sub="La diferencia de gravedad te estira" color={COLORS.cyan} />
      <Chip text="EN AGUJEROS PEQUEÑOS" sub="Ocurre antes del horizonte. En los gigantes, después." from={S(10) + 0.15} to={E(10)} x={540} y={330} color={COLORS.yellow} />
      <Slam at={at("espaguetificación") - 0.05} to={E(11)} text="ESPAGUETIFICACIÓN" sub="Término científico real" color={COLORS.yellow} y={280} size={135} />
      <DualClock from={S(12) + 0.2} to={E(16)} stopAt={at("desvaneciera") + 0.3} />
      <Tag from={at("horizonte") - 0.1} to={E(17)} x={540} y={330} text="HORIZONTE DE SUCESOS" sub="El punto sin retorno" color={COLORS.yellow} />
      <Slam at={at("vuelta") - 0.05} to={E(18)} text="SIN VUELTA ATRÁS" color={COLORS.red} y={290} size={140} />
      <Tag from={at("luz") - 0.15} to={E(19)} x={540} y={330} text="NI LA LUZ ESCAPA" sub="La luz cercana se curva" color={COLORS.yellow} />
      <Slam at={at("centro") - 0.1} to={E(20)} text="¿?" color={COLORS.purple} y={260} size={260} />
      <Tag from={at("ciencia") - 0.1} to={E(21)} x={540} y={330} text="¿SINGULARIDAD?" sub="La física actual aún no puede describirla" color={COLORS.purple} />
      <Chip text="¿A QUIÉN TE LLEVARÍAS? 👇" from={at("atrevería") - 0.1} to={E(22)} x={540} y={330} color="#5DFFB0" />
      <ShareCue from={at("comparte") + 0.2} to={E(22)} />

      {SHOTS.slice(1).map(([, a], i) => (
        <Flash key={i} at={a} peak={0.14} />
      ))}
      <Glitch at={0.02} len={0.3} />
      <Flash at={at("espagueti")} color="#FFB070" peak={0.4} len={0.25} />
      <Flash at={at("detiene")} peak={0.35} len={0.3} />
      <Glitch at={at("desgarrarse")} len={0.35} />
      <Flash at={at("espaguetificación")} color="#FFE14D" peak={0.4} len={0.25} />
      <Flash at={at("desvaneciera") + 0.4} color="#FF3B4E" peak={0.3} len={0.4} />
      <Flash at={E(17) - 0.05} color="#000000" peak={0.9} len={0.3} />
      <Glitch at={at("escapar")} len={0.25} />
      <Flash at={SUB + 0.3} color="#FFE14D" peak={0.4} len={0.3} />
      <Flash at={at("aterradora")} color="#FF3B4E" peak={0.45} len={0.35} />
      <Glitch at={at("aterradora") + 0.05} len={0.35} />

      <Sequence name="Subtítulos" from={0} durationInFrames={Math.round((VOICE_END + 0.05) * fps)} layout="none">
        <Subtitles data={VT} />
      </Sequence>
      <Brand from={VOICE_END + 0.1} />

      <FilmLook />
      {audio && <Audio src={staticFile(audio)} />}
    </AbsoluteFill>
  );
};

const Brand: React.FC<{ from: number }> = ({ from }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const k = seg(frame / fps, from, from + 0.35, easeOut);
  if (k <= 0) return null;
  return (
    <div style={{ position: "absolute", top: 1230, left: 0, right: 0, textAlign: "center", opacity: k, translate: `0px ${(1 - k) * 40}px` }}>
      <div style={{ fontFamily: "Mont", fontWeight: 900, fontSize: 52, color: "#fff", WebkitTextStroke: "10px #000", paintOrder: "stroke fill" }}>TÚ IMAGINAS LO IMPOSIBLE</div>
      <div style={{ fontFamily: "Bebas", fontSize: 64, color: COLORS.cyan, letterSpacing: 10, marginTop: 14, textShadow: "0 0 20px #3fe0ff" }}>HIPÓTESIS 404</div>
    </div>
  );
};

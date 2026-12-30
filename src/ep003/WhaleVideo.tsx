import { Audio } from "@remotion/media";
import React from "react";
import { AbsoluteFill, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Chip, COLORS, FilmLook, Flash, Glitch } from "../ui/Overlays";
import { Subtitles } from "../ui/Subtitles";
import { easeOut, seg } from "../lib/util";
import { Slam, Tag } from "../ep002/ui";
import { SHOT_COMPONENTS } from "./Shots";
import { SHOTS, SUB, VOICE_END, VT, at } from "./time";
import { O2, Poll } from "./ui";

const S = (i: number) => SHOTS[i][1];
const E = (i: number) => SHOTS[i][2];

/** darkness inside the mouth */
const Dark: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const k = seg(t, at("oscuro") - 0.1, at("oscuro") + 0.6) * (1 - seg(t, E(3) - 0.1, E(3) + 0.3));
  if (k <= 0) return null;
  return <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 42%, transparent ${30 - k * 14}%, rgba(0,0,0,${0.55 + 0.4 * k}) 70%)` }} />;
};

export const WhaleVideo: React.FC<{ audio?: string }> = ({ audio = "audio/final003/mix_003.wav" }) => {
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
      <Dark />

      {/* data + story overlays */}
      <O2 windows={[[at("respirar") - 0.2, E(6)], [at("oxígeno") - 0.3, E(24)]]} keys={[[0, 100], [at("respirar"), 100], [E(6), 72], [at("oxígeno"), 38], [E(21), 4], [E(24), 0]]} />
      <Chip text="¿QUÉ PODRÍA SALVARTE?" from={at("salvarte") - 0.6} to={E(7)} x={540} y={330} color={COLORS.yellow} />
      <Tag from={S(8) + 0.3} to={E(8)} x={540} y={360} text="BALLENA JOROBADA" sub="12–16 metros" color={COLORS.cyan} />
      <Tag from={S(9) + 0.2} to={E(9)} x={300} y={420} text="BOCA: ENORME" color={COLORS.cyan} />
      <Tag from={at("garganta") + 0.1} to={E(9)} x={760} y={760} text="GARGANTA" sub="muy estrecha" color={COLORS.red} />
      <Slam at={at("puño") - 0.1} to={E(10)} text="≈ 1 PUÑO" sub="Se estira hasta ~38 cm" color={COLORS.red} y={250} size={200} />
      <Chip text="TE ESCUPE" sub="No puede tragarte" from={at("escupiera") + 0.1} to={E(11)} x={540} y={330} color={COLORS.yellow} />
      <Tag from={S(12) + 0.2} to={E(12)} x={540} y={360} text="CASO REAL · CHILE 2025" sub="Estrecho de Magallanes" color={COLORS.yellow} />
      <Chip text="LO SOLTÓ EN SEGUNDOS" sub="El kayakista salió ileso" from={at("soltó") - 0.1} to={E(13)} x={540} y={330} color={COLORS.cyan} />
      <Tag from={S(15) + 0.2} to={E(15)} x={540} y={360} text="CACHALOTE" sub="Machos: ~16 metros" color={COLORS.red} />
      <Chip text="LA ÚNICA DE ~90 ESPECIES" sub="Con garganta para tragar a una persona" from={S(16) + 0.2} to={E(17)} x={540} y={330} color="#5DFFB0" />
      <Chip text="CALAMARES GIGANTES" sub="Los traga enteros" from={at("calamares") - 0.1} to={E(18)} x={540} y={330} color={COLORS.yellow} />
      <Tag from={at("jugos") - 0.2} to={E(20)} x={540} y={470} text="JUGOS DIGESTIVOS" color="#D4E06A" />
      <Slam at={at("casi") - 0.05} to={E(21)} text="CASI IMPOSIBLE" color={COLORS.red} y={280} size={170} />
      <Slam at={S(22) + 0.05} to={E(22)} text="🎬 EN LAS PELÍCULAS" color={COLORS.yellow} y={300} size={110} />
      <Slam at={at("salvaría") - 0.05} to={E(23)} text="✗ EN LA REALIDAD" color={COLORS.red} y={300} size={110} />
      <Tag from={at("encendería") - 0.2} to={E(24)} x={540} y={400} text="SIN O₂ = SIN FUEGO" sub="El fuego necesita oxígeno" color={COLORS.cyan} />
      <Poll from={at("volverías") - 0.1} to={E(26) + 0.4} />

      {/* cut flashes & accents */}
      {SHOTS.slice(1).map(([, a], i) => (
        <Flash key={i} at={a} peak={0.16} />
      ))}
      <Flash at={at("boca") + 0.2} peak={0.5} len={0.25} />
      <Flash at={at("cachalote") - 0.05} color="#000000" peak={0.6} len={0.3} />
      <Flash at={at("completos")} peak={0.35} len={0.2} />
      <Flash at={SUB} color="#FFE14D" peak={0.45} len={0.3} />
      <Glitch at={at("boca") + 0.15} len={0.25} />
      <Glitch at={at("salvaría") - 0.05} len={0.3} />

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
  const k = seg(frame / fps, from, from + 0.4, easeOut);
  if (k <= 0) return null;
  return (
    <div style={{ position: "absolute", top: 1230, left: 0, right: 0, textAlign: "center", opacity: k, translate: `0px ${(1 - k) * 40}px` }}>
      <div style={{ fontFamily: "Mont", fontWeight: 900, fontSize: 52, color: "#fff", WebkitTextStroke: "10px #000", paintOrder: "stroke fill" }}>TÚ IMAGINAS LO IMPOSIBLE</div>
      <div style={{ fontFamily: "Bebas", fontSize: 64, color: COLORS.cyan, letterSpacing: 10, marginTop: 14, textShadow: "0 0 20px #3fe0ff" }}>HIPÓTESIS 404</div>
    </div>
  );
};

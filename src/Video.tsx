import { Audio } from "@remotion/media";
import React from "react";
import { AbsoluteFill, Interactive, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import timeline from "./timeline.json";
import { Scene1 } from "./scenes/Scene1";
import { Scene2 } from "./scenes/Scene2";
import { Scene3, microsleeps } from "./scenes/Scene3";
import { Scene4 } from "./scenes/Scene4";
import { Scene5 } from "./scenes/Scene5";
import { Scene6 } from "./scenes/Scene6";
import { Blackout, Chip, COLORS, FilmLook, Flash, Glitch, Hud, Title, Trace } from "./ui/Overlays";
import { Subtitles } from "./ui/Subtitles";
import { easeOut, seg } from "./lib/util";

const SC = timeline.scenes;
const rel = (i: number) => SC[i].cuts.map((c) => c - SC[i].from);
const cut = (i: number, k: number) => SC[i].cuts[k];

const SCENES = [Scene1, Scene2, Scene3, Scene4, Scene5, Scene6];

/** HUD: hours awake, shown during the first shot of scenes 2–5 */
const HoursHud: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const conf = [
    { i: 1, a: 0, b: 24, color: COLORS.yellow },
    { i: 2, a: 24, b: 48, color: "#FF9A3D" },
    { i: 3, a: 48, b: 72, color: COLORS.red },
    { i: 4, a: 72, b: 96, color: COLORS.purple },
  ];
  for (const c of conf) {
    const s = SC[c.i];
    const end = s.cuts[1];
    if (t >= s.from && t < end) {
      const v = c.a + (c.b - c.a) * seg(t, s.from, s.from + (c.i === 1 ? 2.0 : 0.8), easeOut);
      const show = seg(t, s.from, s.from + 0.2) * (1 - seg(t, end - 0.2, end));
      return <Hud value={v} label={c.i === 4 ? "Y CONTANDO..." : "HORAS SIN DORMIR"} color={c.color} show={show} glitch={c.i === 3} />;
    }
  }
  return null;
};

const Zzz: React.FC<{ from: number }> = ({ from }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps - from;
  if (t < 0) return null;
  return (
    <>
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const ph = (t * 0.45 + i / 6) % 1;
        if (t < i * 0.35) return null;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: 430 + Math.sin(ph * 6 + i) * 60 + ph * 160,
              top: 900 - ph * 520,
              fontFamily: "Bebas",
              fontSize: 70 + ph * 90,
              color: "#cfe0ff",
              opacity: Math.sin(ph * Math.PI) * 0.9,
              rotate: `${-12 + ph * 20}deg`,
              textShadow: "0 0 24px #7fa8ff",
            }}
          >
            Z
          </div>
        );
      })}
    </>
  );
};

export const SleepVideo: React.FC = () => {
  const { fps } = useVideoConfig();
  const allCuts = SC.flatMap((s) => s.cuts).filter((c) => c > 0);
  const ms = microsleeps(rel(2)).map(([a, b]) => [a + SC[2].from, b + SC[2].from]);
  const end = timeline.end;

  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {SC.map((s, i) => {
        const Comp = SCENES[i];
        return (
          <Sequence
            key={s.id}
            name={`Escena ${s.id}`}
            from={Math.round(s.from * fps)}
            durationInFrames={Math.round((s.to - s.from) * fps)}
          >
            <Comp cuts={rel(i)} />
          </Sequence>
        );
      })}

      {/* overlays */}
      {ms.map(([a, b], i) => (
        <Blackout key={i} a={a} b={b} />
      ))}
      <HoursHud />

      <Chip text="ERRORES" sub="Fallos de atención" from={cut(1, 1) + 0.9} to={cut(1, 2)} x={540} y={380} color={COLORS.red} icon="!" />
      <Chip text="REACCIÓN LENTA" sub="Como tener 0,1% de alcohol en sangre" from={cut(1, 2) + 0.3} to={cut(1, 3)} x={540} y={380} color={COLORS.yellow} />
      <Chip text="NO TE CONCENTRAS" from={cut(1, 3) + 0.6} to={SC[1].to} x={540} y={380} color={COLORS.cyan} />
      <Chip text="MICROSUEÑOS" sub="Apagones de hasta 15 segundos" from={cut(2, 2) + 0.15} to={cut(2, 3)} x={540} y={380} color={COLORS.red} />
      <Trace from={cut(2, 2) + 0.2} to={cut(2, 3)} y={660} color="#7a8cff" mode="flat" />
      <Chip text="ALUCINACIONES" sub="Ves cosas que no existen" from={cut(3, 1) + 0.6} to={cut(3, 2)} x={540} y={380} color={COLORS.red} />
      <Chip text="MEMORIA" sub="Los recuerdos no se guardan" from={cut(3, 2) + 0.3} to={cut(3, 3)} x={540} y={380} color={COLORS.purple} />
      <Chip text="¿REAL O NO?" from={cut(3, 3) + 0.5} to={SC[3].to} x={540} y={380} color={COLORS.yellow} />
      <Chip text="CEREBRO" sub="Atención, memoria y ánimo" from={cut(4, 0) + 0.9} to={cut(4, 1)} x={540} y={640} color="#FF6FA8" />
      <Chip text="CORAZÓN" sub="Sube la presión arterial" from={cut(4, 1) + 0.2} to={cut(4, 2)} x={540} y={380} color={COLORS.red} />
      <Trace from={cut(4, 1) + 0.2} to={cut(4, 2)} y={640} color="#ff4b5e" mode="ecg" />
      <Chip text="TEMPERATURA" sub="Se desregula" from={cut(4, 2) + 0.1} to={cut(4, 3)} x={330} y={360} color={COLORS.cyan} />
      <Chip text="DEFENSAS" sub="Sistema inmune débil" from={cut(4, 2) + 0.45} to={cut(4, 3)} x={720} y={520} color="#E6F7FF" />
      <Chip text="GLUCOSA" sub="Hormonas alteradas" from={cut(4, 2) + 0.8} to={cut(4, 3)} x={360} y={680} color={COLORS.yellow} />
      <Chip text="PRESIÓN DE SUEÑO" sub="La adenosina se acumula" from={cut(4, 3) + 0.5} to={SC[4].to} x={540} y={380} color={COLORS.purple} />
      <Chip text="EL CEREBRO TOMA EL CONTROL" from={cut(5, 0) + 0.4} to={cut(5, 1)} x={540} y={380} color={COLORS.purple} />
      <Trace from={cut(5, 2) + 0.1} to={cut(5, 3)} y={600} color="#5fb3ff" mode="slow" label="ONDAS LENTAS · SUEÑO PROFUNDO" />

      <Zzz from={cut(5, 3) + 0.4} />

      {/* cut flashes & glitches */}
      {allCuts.map((c, i) => (
        <Flash key={i} at={c} peak={SC.some((s) => s.from === c) ? 0.6 : 0.22} />
      ))}
      {SC[3].cuts.map((c, i) => (
        <Glitch key={`g${i}`} at={c} len={0.28} />
      ))}
      <Glitch at={cut(3, 1) + 0.65} len={0.2} />

      <Sequence name="Subtítulos" from={0} durationInFrames={Math.round((timeline.voiceEnd + 0.05) * fps)} layout="none">
        <Subtitles />
      </Sequence>

      <Title
        from={timeline.voiceEnd + 0.05}
        to={end + 1}
        y={470}
        size={140}
        lines={[
          { text: "DORMIR NO ES", color: "#fff" },
          { text: "UNA OPCIÓN", color: "#fff" },
          { text: "ES UNA NECESIDAD", color: COLORS.yellow },
          { text: "BIOLÓGICA", color: COLORS.yellow },
        ]}
      />
      <Interactive.Div name="Pregunta final" style={{ position: "absolute", top: 1190, left: 0, right: 0, textAlign: "center" }}>
        <EndQuestion from={timeline.voiceEnd + 0.8} />
      </Interactive.Div>

      <FilmLook />
      <Audio src={staticFile("audio/final/mix_elevenlabs.wav")} />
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
        ¿CUÁNTAS HORAS
        <br />
        DUERMES TÚ?
      </div>
      <div style={{ fontFamily: "Bebas", fontSize: 54, color: COLORS.cyan, letterSpacing: 10, marginTop: 24, textShadow: "0 0 20px #3fe0ff" }}>
        HIPÓTESIS 404
      </div>
    </div>
  );
};

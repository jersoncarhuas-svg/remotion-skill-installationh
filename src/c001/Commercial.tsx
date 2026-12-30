import { Audio } from "@remotion/media";
import React from "react";
import { AbsoluteFill, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Chip, FilmLook, Flash, Title } from "../ui/Overlays";
import { Subtitles } from "../ui/Subtitles";
import { easeOut, seg } from "../lib/util";
import { SHOT_COMPONENTS } from "./Shots";
import { SHOTS, VOICE_END, VT, at } from "./time";
import { usePreloadProducts } from "./world/Props";

const S = (i: number) => SHOTS[i][1];
const E = (i: number) => SHOTS[i][2];
const useTime = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return frame / fps;
};

/** product name card */
const NameCard: React.FC<{ from: number; to: number; name: string; brand: string; color: string }> = ({ from, to, name, brand, color }) => {
  const t = useTime();
  if (t < from || t > to) return null;
  const k = seg(t, from, from + 0.35, easeOut) * (1 - seg(t, to - 0.2, to));
  return (
    <div style={{ position: "absolute", top: 250, left: 0, right: 0, textAlign: "center", opacity: k }}>
      <div style={{ fontFamily: "Mont", fontWeight: 900, fontSize: 34, letterSpacing: 12, color: "#fff", textShadow: "0 3px 10px #000", translate: `0 ${(1 - k) * -20}px` }}>{brand}</div>
      <div style={{ fontFamily: "Bebas", fontSize: 128, lineHeight: 0.95, color, scale: String(1.25 - 0.25 * k), textShadow: `0 0 40px ${color}aa, 0 8px 0 rgba(0,0,0,0.6)`, WebkitTextStroke: "3px rgba(0,0,0,0.5)" }}>{name}</div>
      <div style={{ margin: "10px auto 0", height: 5, width: 520 * k, background: color, boxShadow: `0 0 20px ${color}` }} />
    </div>
  );
};
/** three adjectives popping one by one */
const Traits: React.FC<{ words: [string, number][]; to: number; color: string; y?: number }> = ({ words, to, color, y = 270 }) => {
  const t = useTime();
  if (t < words[0][1] - 0.1 || t > to) return null;
  const out = 1 - seg(t, to - 0.2, to);
  return (
    <div style={{ position: "absolute", top: y, left: 0, right: 0, display: "flex", justifyContent: "center", gap: 18, opacity: out }}>
      {words.map(([w, a]) => {
        const k = seg(t, a - 0.1, a + 0.15, easeOut);
        return (
          <div key={w} style={{ opacity: k, scale: String(0.5 + 0.5 * k), fontFamily: "Mont", fontWeight: 900, fontSize: 40, color: "#fff", background: "rgba(8,8,14,0.7)", border: `4px solid ${color}`, borderRadius: 40, padding: "10px 24px", boxShadow: `0 0 26px ${color}aa` }}>
            {w}
          </div>
        );
      })}
    </div>
  );
};
const TrioLabels: React.FC<{ from: number; to: number }> = ({ from, to }) => {
  const t = useTime();
  if (t < from || t > to) return null;
  const items: [string, string][] = [["ENERGÉTICO", "#FF8A1E"], ["ELEGANTE", "#E9B44C"], ["NOCTURNO", "#8FA8FF"]];
  return (
    <div style={{ position: "absolute", top: 300, left: 0, right: 0, display: "flex", justifyContent: "space-around", padding: "0 30px" }}>
      {items.map(([w, c], i) => {
        const k = seg(t, from + i * 0.2, from + i * 0.2 + 0.3, easeOut) * (1 - seg(t, to - 0.2, to));
        return (
          <div key={w} style={{ opacity: k, translate: `0 ${(1 - k) * 30}px`, fontFamily: "Bebas", fontSize: 76, color: c, textShadow: `0 0 26px ${c}, 0 5px 0 #000` }}>
            {w}
          </div>
        );
      })}
    </div>
  );
};
const CTA: React.FC<{ from: number }> = ({ from }) => {
  const t = useTime();
  if (t < from) return null;
  const k = seg(t, from, from + 0.4, easeOut);
  const pulse = 1 + 0.04 * Math.sin((t - from) * 7);
  return (
    <div style={{ position: "absolute", top: 1530, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: k }}>
      <div style={{ scale: String((0.6 + 0.4 * k) * pulse), fontFamily: "Mont", fontWeight: 900, fontSize: 56, color: "#1a1206", background: "linear-gradient(180deg,#ffe29a,#e2a93b)", borderRadius: 60, padding: "22px 56px", border: "5px solid #fff4d6", boxShadow: "0 0 50px #ffcf70" }}>
        🛍️ HAZ TU PEDIDO HOY
      </div>
    </div>
  );
};

export const Commercial: React.FC<{ audio?: string }> = ({ audio = "audio/comercial001/mix_comercial001.wav" }) => {
  const { fps } = useVideoConfig();
  const frame = useCurrentFrame();
  const ready = usePreloadProducts();
  if (!ready) return <AbsoluteFill style={{ backgroundColor: "#000" }} />;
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

      <Chip text="¿QUÉ ME FALTA? 🤔" from={at("palabra") - 0.1} to={E(1)} x={540} y={300} color="#E9B44C" />
      <Traits words={[["ENERGÍA", at("energía")], ["FRESCURA", at("frescura")], ["DULZURA", at("dulzura")]]} to={E(5)} color="#FF8A1E" />
      <NameCard from={at("mandarin") - 0.15} to={E(6)} name="ODYSSEY MANDARIN SKY" brand="ARMAF" color="#FFA436" />
      <Traits words={[["INTENSO", at("intenso")], ["CÁLIDO", at("cálido")], ["ENVOLVENTE", at("envolvente")]]} to={E(9)} color="#E9B44C" />
      <NameCard from={at("khamrah") - 0.15} to={E(10)} name="KHAMRAH QAHWA" brand="LATTAFA" color="#E9B44C" />
      <Traits words={[["MISTERIOSO", at("misterioso")], ["SEDUCTOR", at("seductor")], ["DECIDIDO", at("decidido")]]} to={E(13)} color="#8FA8FF" />
      <NameCard from={at("afnan") - 0.15} to={E(14)} name="9PM" brand="AFNAN" color="#C9D3FF" />
      <TrioLabels from={S(15) + 0.2} to={E(16)} />
      <Title lines={[{ text: "NO ELIJAS SOLAMENTE", color: "#ffffff" }, { text: "UN PERFUME.", color: "#ffffff" }]} from={at("no", 2) - 0.1} to={at("elige") - 0.05} y={230} size={120} />
      <Title lines={[{ text: "ELIGE CÓMO QUIERES", color: "#FFD790" }, { text: "QUE TE RECUERDEN", color: "#FFD790" }]} from={at("elige") - 0.05} to={E(18) + 1.0} y={230} size={120} />
      <Chip text="Encuentra tu favorito" from={at("encuentra") + 0.8} to={E(19) + 1} x={540} y={300} color="#FFD790" />
      <CTA from={at("pedido") - 0.3} />

      {SHOTS.slice(1).map(([, a], i) => (
        <Flash key={i} at={a} peak={0.12} />
      ))}
      <Flash at={S(5)} color="#FFB040" peak={0.7} len={0.35} />
      <Flash at={S(8)} color="#FFD27A" peak={0.6} len={0.35} />
      <Flash at={S(12)} color="#8FA8FF" peak={0.6} len={0.35} />
      <Flash at={S(15)} peak={0.4} len={0.3} />
      <Flash at={at("elige")} color="#FFD790" peak={0.3} len={0.3} />

      <Sequence name="Subtítulos" from={0} durationInFrames={Math.round((VOICE_END + 0.05) * fps)} layout="none">
        <Subtitles data={VT} y={frame / fps < S(17) ? 1180 : 1330} />
      </Sequence>

      <FilmLook strength={0.6} />
      {audio && <Audio src={staticFile(audio)} />}
    </AbsoluteFill>
  );
};

import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import timings from "../voice-timings.json";
import { COLORS } from "./Overlays";

type Word = { text: string; start: number; end: number; color: string };

/** Break each line into pages of max ~3 words / ~16 chars */
type Timings = { lines: { words: Word[] }[] };
const buildPages = (tm: Timings): Word[][] => {
  const out: Word[][] = [];
  for (const line of tm.lines) {
    let cur: Word[] = [];
    let chars = 0;
    for (const w of line.words as Word[]) {
      const len = w.text.length;
      if (cur.length && (cur.length >= 3 || chars + len > 16)) {
        out.push(cur);
        cur = [];
        chars = 0;
      }
      cur.push(w);
      chars += len + 1;
      if (/[,.:?…]$/.test(w.text) && cur.length >= 2) {
        out.push(cur);
        cur = [];
        chars = 0;
      }
    }
    if (cur.length) out.push(cur);
  }
  return out;
};
const DEFAULT_PAGES = buildPages(timings as Timings);
const CACHE = new Map<Timings, Word[][]>();

export const Subtitles: React.FC<{ y?: number; data?: Timings }> = ({ y = 1180, data }) => {
  let pages = DEFAULT_PAGES;
  if (data) {
    if (!CACHE.has(data)) CACHE.set(data, buildPages(data));
    pages = CACHE.get(data)!;
  }
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const idx = pages.findIndex((p, i) => {
    const next = pages[i + 1];
    const end = next ? Math.min(next[0].start, p[p.length - 1].end + 0.5) : p[p.length - 1].end + 0.6;
    return t >= p[0].start - 0.05 && t < end;
  });
  if (idx < 0) return null;
  const page = pages[idx];
  const pk = Math.min(1, (t - page[0].start + 0.05) / 0.12);
  return (
    <div
      style={{
        position: "absolute",
        top: y,
        left: 60,
        right: 60,
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "center",
        gap: "0px 26px",
        scale: String(0.9 + 0.1 * pk),
        rotate: `${(idx % 2 ? 1 : -1) * 1.5}deg`,
      }}
    >
      {page.map((w, i) => {
        const active = t >= w.start && t < w.end + 0.05;
        const spoken = t >= w.start;
        const color = w.color === "yellow" ? COLORS.yellow : w.color === "red" ? COLORS.red : w.color === "cyan" ? "#7FD3FF" : w.color === "green" ? "#3EE07A" : COLORS.white;
        const pop = active ? 1 + 0.12 * Math.max(0, 1 - (t - w.start) / 0.15) : 1;
        return (
          <span
            key={i}
            style={{
              fontFamily: "Mont",
              fontWeight: 900,
              fontSize: 92,
              lineHeight: 1.12,
              textTransform: "uppercase",
              color: spoken ? color : "rgba(255,255,255,0.55)",
              WebkitTextStroke: "14px #000",
              paintOrder: "stroke fill",
              textShadow: `0 8px 0 rgba(0,0,0,0.7)${w.color !== "white" && spoken ? `, 0 0 34px ${color}aa` : ""}`,
              scale: String(pop),
              display: "inline-block",
            }}
          >
            {w.text}
          </span>
        );
      })}
    </div>
  );
};

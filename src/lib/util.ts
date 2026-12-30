import { Easing, interpolate, random } from "remotion";

export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const lerp3 = (a: V3, b: V3, k: number): V3 => [
  lerp(a[0], b[0], k),
  lerp(a[1], b[1], k),
  lerp(a[2], b[2], k),
];

/** 0..1 progress of t between a and b, eased */
export const seg = (
  t: number,
  a: number,
  b: number,
  ease: (x: number) => number = Easing.bezier(0.45, 0, 0.2, 1),
) =>
  interpolate(t, [a, b], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: ease,
  });

export const easeOut = Easing.bezier(0.16, 1, 0.3, 1);
export const easeIn = Easing.bezier(0.7, 0, 0.84, 0);
export const easeInOut = Easing.bezier(0.65, 0, 0.35, 1);

/** smooth pseudo-noise in [-1,1] */
export const noise1 = (t: number, seed = 0) =>
  (Math.sin(t * 1.7 + seed * 12.9) * 0.5 +
    Math.sin(t * 3.1 + seed * 4.1) * 0.3 +
    Math.sin(t * 5.3 + seed * 7.7) * 0.2);

export const rand = (seed: string | number) => random(seed);

/** camera shake offset */
export const shake = (t: number, amp: number, seed = 1): V3 => [
  noise1(t * 9, seed) * amp,
  noise1(t * 9, seed + 3) * amp,
  noise1(t * 9, seed + 7) * amp * 0.5,
];

export type Cam = { p: V3; t: V3; fov?: number; roll?: number };
export const camLerp = (a: Cam, b: Cam, k: number): Cam => ({
  p: lerp3(a.p, b.p, k),
  t: lerp3(a.t, b.t, k),
  fov: lerp(a.fov ?? 35, b.fov ?? 35, k),
  roll: lerp(a.roll ?? 0, b.roll ?? 0, k),
});

/** index of the active shot given relative cut times (seconds) */
export const shotOf = (t: number, cuts: number[]) => {
  let i = 0;
  for (let k = 0; k < cuts.length; k++) if (t >= cuts[k]) i = k;
  return i;
};

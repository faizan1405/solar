/* The pinned opening is one timeline, p from 0 to 1. Both the 3D scene and the
   HTML captions read from here so they can never drift apart. */

export type StageState = {
  target: number;
  p: number;
  mx: number;
  my: number;
  /** screen position (px) of each exploded layer's right edge */
  anchors: { x: number; y: number }[];
};

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const smooth = (p: number, a: number, b: number) => {
  const t = clamp01((p - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export const burst = (p: number) => smooth(p, 0.09, 0.175) * (1 - smooth(p, 0.215, 0.3));
export const explode = (p: number) => smooth(p, 0.235, 0.32) * (1 - smooth(p, 0.485, 0.55));
export const charge = (p: number) => smooth(p, 0.565, 0.675);
export const field = (p: number) => smooth(p, 0.7, 0.75);

/** Number of panels standing at p, on the way from one panel to a factory roof */
export const PANEL_STOPS = { home: 6, shop: 48, factory: 930 };
export function panelCount(p: number) {
  const { home, shop, factory } = PANEL_STOPS;
  if (p < 0.72) return 1;
  if (p < 0.8) return lerp(1, home, smooth(p, 0.72, 0.755));
  if (p < 0.88) return lerp(home, shop, smooth(p, 0.8, 0.84));
  return lerp(shop, factory, smooth(p, 0.88, 0.945));
}

/** Caption windows */
export const BEATS = {
  hero: [-1, 0.085],
  parts: [0.135, 0.225],
  layers: [0.3, 0.495],
  light: [0.565, 0.7],
  home: [0.745, 0.8],
  shop: [0.825, 0.88],
  factory: [0.925, 2],
} as const;
export function beat(p: number, [a, b]: readonly [number, number]) {
  const f = 0.018;
  return clamp01(Math.min((p - a) / f, (b - p) / f));
}

export type RGB = [number, number, number];
export const hex = (h: string): RGB => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB;
/* A day of sky: [moment, top, horizon] */
const SKY: [number, RGB, RGB][] = [
  [0, hex("#6db3f8"), hex("#ffe3b4")],
  [0.2, hex("#58a8f7"), hex("#dcefff")],
  [0.4, hex("#4a9ef5"), hex("#cfe8ff")],
  [0.6, hex("#3c94f3"), hex("#c4e3ff")],
  [0.74, hex("#5a9fe8"), hex("#ffdf9e")],
  [0.85, hex("#5a68b8"), hex("#ffae5c")],
  [0.95, hex("#1d2560"), hex("#f2704b")],
  [1, hex("#141a4a"), hex("#dd5a45")],
];
export function skyAt(p: number): [RGB, RGB] {
  let i = 0;
  while (i < SKY.length - 2 && p > SKY[i + 1]![0]) i++;
  const [p0, a0, b0] = SKY[i]!;
  const [p1, a1, b1] = SKY[i + 1]!;
  const t = clamp01((p - p0) / (p1 - p0));
  const mix = (a: RGB, b: RGB) => a.map((v, k) => lerp(v, b[k]!, t)) as RGB;
  return [mix(a0, a1), mix(b0, b1)];
}
export const css = (c: RGB) => `rgb(${c.map(Math.round).join(" ")})`;
/** Sun centre as a fraction of the viewport */
export const sunAt = (p: number) => ({
  x: lerp(0.14, 0.8, p),
  y: 0.78 - Math.sin(Math.PI * lerp(0.16, 0.8, p)) * 0.66,
});

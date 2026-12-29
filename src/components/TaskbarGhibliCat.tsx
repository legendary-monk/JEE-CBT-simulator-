/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import {
  CAT_FIXED_DT,
  CAT_TARGET_FPS,
  createFixedFpsPacer,
  getPacerMetrics,
  KonyaraChoreographyEngine,
  KonyaraPose,
  KonyaraState,
  stepFixedFpsPacer,
  TaskbarToyRect,
} from '../utils/catMascotEngine';

interface TaskbarGhibliCatProps {
  /** Reference to the top taskbar header (desktop) or bottom tab bar (mobile) container */
  headerRef: React.RefObject<HTMLElement | null>;
  /** Sizing variant: desktop 1.5x (192x84) or mobile 1.0x (128x56) */
  variant?: 'desktop' | 'mobile';
}

export interface GhibliCatBenchmarkSnapshot {
  targetFps: number;
  measuredFps: number;
  intervalMsAvg: number;
  intervalMsStdDev: number;
  renderedFrames: number;
  skippedTicks: number;
  currentState: KonyaraState;
  statesVisited: KonyaraState[];
  iconNudges: number;
  xPx: number;
  minXPx: number;
  maxXPx: number;
  travelSpanPx: number;
  stageWidth: number;
  glitches: number;
}

declare global {
  interface Window {
    __ghibliCatBenchmark?: GhibliCatBenchmarkSnapshot;
    __ghibliCatSetState?: (state: KonyaraState) => void;
    __ghibliCatPet?: () => void;
  }
}

// Logical 8-bit pixel grid (128x56) blitted crisply with image-rendering: pixelated.
// Zero WebGL context overhead — locks strictly to 24.0 FPS Ghibli anime cadence
// while freeing the GPU for smooth page scrolling and glass rendering.
const PIXEL_W = 128;
const PIXEL_H = 56;
const GROUND_Y = 48; // Logical pixel row aligned to the top specular rim of the glass bar

const VARIANT_CONFIG = {
  desktop: {
    displayScale: 1.5,
    displayW: 192,
    displayH: 84,
    topClass: '-top-[68px]',
    hitW: 72,
    hitH: 52,
  },
  mobile: {
    displayScale: 1.0,
    displayW: 128,
    displayH: 56,
    topClass: '-top-[44px]',
    hitW: 52,
    hitH: 44,
  },
} as const;

type PaletteTable = readonly [number, number, number, number][];

// Warm sunlit Ghibli Konyara light-mode palette (RGBA bytes for fast ImageData blitting)
const LIGHT_PALETTE: PaletteTable = [
  [0, 0, 0, 0],          // 0: transparent
  [29, 25, 23, 255],     // 1: sumi-ink pixel outline & pupils (#1d1917)
  [255, 252, 244, 255],  // 2: sunlit warm cream highlight (#fffcf4)
  [244, 234, 214, 255],  // 3: main Konyara warm cream coat (#f4ead6)
  [218, 204, 181, 255],  // 4: shaded far legs & flank shadow (#daccb5)
  [36, 32, 29, 255],     // 5: iconic solid charcoal-black ear (#24201d)
  [74, 67, 61, 255],     // 6: subtle charcoal ear interior highlight (#4a433d)
  [242, 168, 162, 255],  // 7: soft pink inner ear, blush, nose, toe-beans (#f2a8a2)
  [217, 102, 110, 255],  // 8: wide cozy yawn mouth (#d9666e)
  [244, 209, 120, 255],  // 9: woven straw hat base (#f4d178)
  [207, 164, 75, 255],   // 10: straw hat weave shading (#cfa44b)
  [224, 42, 52, 255],    // 11: vermilion hat ribbon & butterfly wings (#e02a34)
  [255, 118, 114, 255],  // 12: butterfly wing shimmer (#ff7672)
  [59, 130, 246, 255],   // 13: cozy sleep Z blue (#3b82f6)
  [245, 158, 11, 255],   // 14: play golden sparkle (#f59e0b)
  [244, 63, 94, 255],    // 15: petting pixel heart (#f43f5e)
  [255, 255, 255, 255],  // 16: eye sclera & specular shine (#ffffff)
  [28, 22, 18, 62],      // 17: soft glass-rim contact shadow
  [184, 169, 146, 255],  // 18: deep warm belly/flank shadow (#b8a992)
  [96, 86, 78, 255],     // 19: subtle warm rim gleam on charcoal ear
  [164, 148, 128, 220],  // 20: warm taupe pixel dust puff (legible on light mode)
  [225, 82, 118, 255],   // 21: musical purr note (♪)
  [255, 205, 150, 220],  // 22: butterfly shimmer trail dot
  [255, 232, 158, 255],  // 23: straw hat top crown highlight
  [120, 96, 86, 220],    // 24: purr vibration arc lines
  [99, 102, 241, 105],   // 25: near speed afterimage
  [217, 70, 239, 55],    // 26: far speed afterimage
  [124, 58, 237, 255],   // 27: sunglasses lens sheen
  [168, 24, 36, 255],    // 28: scarf fold shadow
];

// Moonlit dark-mode palette synced to `html.dark` with cool silver rim highlight on black ear
const DARK_PALETTE: PaletteTable = [
  [0, 0, 0, 0],          // 0: transparent
  [19, 17, 28, 255],     // 1: soft twilight-indigo outline (#13111c)
  [248, 246, 255, 255],  // 2: moonlit ivory highlight (#f8f6ff)
  [226, 224, 234, 255],  // 3: cool moonlit cream coat (#e2e0ea)
  [172, 176, 196, 255],  // 4: cool slate-silver flank shadow (#acb0c4)
  [30, 28, 38, 255],     // 5: iconic charcoal-black ear (#1e1c26)
  [88, 92, 114, 255],    // 6: slate charcoal ear interior highlight (#585c72)
  [240, 158, 166, 255],  // 7: warm rosy pink inner ear, blush, nose, toe-beans
  [226, 108, 120, 255],  // 8: cozy yawn mouth
  [242, 206, 118, 255],  // 9: woven straw hat base
  [196, 156, 72, 255],   // 10: straw hat weave shading
  [235, 58, 68, 255],    // 11: luminous vermilion hat ribbon & butterfly wings
  [255, 134, 126, 255],  // 12: butterfly wing shimmer
  [96, 165, 250, 255],   // 13: glowing moonlit sleep Z blue
  [252, 211, 77, 255],   // 14: warmer glowing golden sparkle
  [251, 90, 120, 255],   // 15: luminous petting pixel heart
  [255, 255, 255, 255],  // 16: eye sclera & specular shine
  [6, 8, 16, 115],       // 17: deeper frosted-glass contact shadow
  [126, 132, 156, 255],  // 18: deep cool belly/flank shadow
  [164, 178, 206, 255],  // 19: crisp cool rim highlight along charcoal-black ear
  [136, 148, 172, 195],  // 20: cool slate pixel dust puff
  [251, 191, 36, 255],   // 21: warm golden musical purr note (♪)
  [255, 224, 132, 240],  // 22: bright golden butterfly shimmer trail dot
  [252, 224, 142, 255],  // 23: straw hat top crown highlight
  [186, 200, 226, 235],  // 24: crisp moonlit purr vibration arc lines
  [129, 140, 248, 125],  // 25: near speed afterimage
  [232, 121, 249, 70],   // 26: far speed afterimage
  [139, 92, 246, 255],   // 27: sunglasses lens sheen
  [176, 32, 46, 255],    // 28: scarf fold shadow
];

const C_NONE = 0;
const C_INK = 1;
const C_CREAM_HI = 2;
const C_CREAM = 3;
const C_CREAM_SH = 4;
const C_BLACK_EAR = 5;
const C_BLACK_HI = 6;
const C_PINK = 7;
const C_YAWN = 8;
const C_STRAW = 9;
const C_STRAW_SH = 10;
const C_RED = 11;
const C_RED_HI = 12;
const C_BLUE = 13;
const C_GOLD = 14;
const C_HEART = 15;
const C_WHITE = 16;
const C_SHADOW = 17;
const C_DEEP_SH = 18;
const C_BLACK_RIM = 19;
const C_DUST = 20;
const C_NOTE = 21;
const C_BF_GLOW = 22;
const C_STRAW_HI = 23;
const C_PURR_LINE = 24;
const C_GHOST_NEAR = 25;
const C_GHOST_FAR = 26;
const C_LENS = 27;
const C_SCARF_SH = 28;

interface PixelSurface {
  cat: Uint8Array;
  overlay: Uint8Array;
  img: ImageData;
}

function createPixelSurface(ctx: CanvasRenderingContext2D): PixelSurface {
  return {
    cat: new Uint8Array(PIXEL_W * PIXEL_H),
    overlay: new Uint8Array(PIXEL_W * PIXEL_H),
    img: ctx.createImageData(PIXEL_W, PIXEL_H),
  };
}

function setBufPx(buf: Uint8Array, x: number, y: number, color: number): void {
  const ix = Math.round(x);
  const iy = Math.round(y);
  if (ix < 0 || ix >= PIXEL_W || iy < 0 || iy >= PIXEL_H) return;
  buf[iy * PIXEL_W + ix] = color;
}

function fillEllipseBuf(
  buf: Uint8Array,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  color: number,
  topHighlightColor?: number,
  bottomShadowColor?: number,
  deepShadowColor?: number
): void {
  const minX = Math.max(0, Math.floor(cx - rx - 0.5));
  const maxX = Math.min(PIXEL_W - 1, Math.ceil(cx + rx + 0.5));
  const minY = Math.max(0, Math.floor(cy - ry - 0.5));
  const maxY = Math.min(PIXEL_H - 1, Math.ceil(cy + ry + 0.5));
  const rx2 = Math.max(0.25, rx * rx);
  const ry2 = Math.max(0.25, ry * ry);

  for (let y = minY; y <= maxY; y++) {
    const dy = y - cy;
    const ny2 = (dy * dy) / ry2;
    for (let x = minX; x <= maxX; x++) {
      const dx = x - cx;
      if ((dx * dx) / rx2 + ny2 <= 1.0) {
        let c = color;
        if (topHighlightColor !== undefined && dy < -ry * 0.36) {
          c = topHighlightColor;
        } else if (deepShadowColor !== undefined && dy > ry * 0.66) {
          c = deepShadowColor;
        } else if (bottomShadowColor !== undefined && dy > ry * 0.38) {
          c = bottomShadowColor;
        }
        buf[y * PIXEL_W + x] = c;
      }
    }
  }
}

function fillCircleBuf(buf: Uint8Array, cx: number, cy: number, r: number, color: number): void {
  fillEllipseBuf(buf, cx, cy, r, r, color);
}

function fillTriangleBuf(
  buf: Uint8Array,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: number
): void {
  const minX = Math.max(0, Math.floor(Math.min(x0, x1, x2)));
  const maxX = Math.min(PIXEL_W - 1, Math.ceil(Math.max(x0, x1, x2)));
  const minY = Math.max(0, Math.floor(Math.min(y0, y1, y2)));
  const maxY = Math.min(PIXEL_H - 1, Math.ceil(Math.max(y0, y1, y2)));

  const edge = (ax: number, ay: number, bx: number, by: number, px: number, py: number) =>
    (px - ax) * (by - ay) - (py - ay) * (bx - ax);

  const area = edge(x0, y0, x1, y1, x2, y2);
  if (Math.abs(area) < 0.001) return;
  const sign = area >= 0 ? 1 : -1;

  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const e0 = edge(x0, y0, x1, y1, x, y) * sign;
      const e1 = edge(x1, y1, x2, y2, x, y) * sign;
      const e2 = edge(x2, y2, x0, y0, x, y) * sign;
      if (e0 >= -0.25 && e1 >= -0.25 && e2 >= -0.25) {
        buf[y * PIXEL_W + x] = color;
      }
    }
  }
}

function drawCapsuleBuf(
  buf: Uint8Array,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  radius: number,
  color: number
): void {
  const dist = Math.hypot(x1 - x0, y1 - y0);
  const steps = Math.max(1, Math.ceil(dist * 2));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = x0 + (x1 - x0) * t;
    const y = y0 + (y1 - y0) * t;
    fillCircleBuf(buf, x, y, radius, color);
  }
}

function drawLineBuf(
  buf: Uint8Array,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  color: number
): void {
  let ix0 = Math.round(x0);
  let iy0 = Math.round(y0);
  const ix1 = Math.round(x1);
  const iy1 = Math.round(y1);
  const dx = Math.abs(ix1 - ix0);
  const dy = Math.abs(iy1 - iy0);
  const sx = ix0 < ix1 ? 1 : -1;
  const sy = iy0 < iy1 ? 1 : -1;
  let err = dx - dy;

  while (true) {
    setBufPx(buf, ix0, iy0, color);
    if (ix0 === ix1 && iy0 === iy1) break;
    const e2 = 2 * err;
    if (e2 > -dy) {
      err -= dy;
      ix0 += sx;
    }
    if (e2 < dx) {
      err += dx;
      iy0 += sy;
    }
  }
}

function drawBitmapSprite(
  buf: Uint8Array,
  rows: readonly string[],
  ox: number,
  oy: number,
  colorMap: Record<string, number>
): void {
  const baseX = Math.round(ox);
  const baseY = Math.round(oy);
  for (let r = 0; r < rows.length; r++) {
    const row = rows[r];
    for (let c = 0; c < row.length; c++) {
      const ch = row[c];
      const idx = colorMap[ch];
      if (idx) {
        setBufPx(buf, baseX + c, baseY + r, idx);
      }
    }
  }
}

// Upgraded 5x5 pixel heart with bright specular highlight pixel ('S')
const HEART_8BIT = [
  '.#.#.',
  '#S###',
  '#####',
  '.###.',
  '..#..',
];

// Crisp 4-point golden sparkle with bright center ('W')
const SPARKLE_8BIT = [
  '..#..',
  '..#..',
  '##W##',
  '..#..',
  '..#..',
];

// Tiny 4x5 eighth note (♪) for purring during pet & knead
const NOTE_8BIT = [
  '..##',
  '..#.',
  '..#.',
  '.##.',
  '.##.',
];

const Z_SMALL_8BIT = [
  '###',
  '..#',
  '.#.',
  '###',
];

const Z_BIG_8BIT = [
  '####',
  '..#.',
  '.#..',
  '####',
];

const BUTTERFLY_OPEN_8BIT = [
  '.r...r.',
  'rR.i.Rr',
  'rR.i.Rr',
  '.r.i.r.',
  '..r.r..',
];

const BUTTERFLY_MID_8BIT = [
  '..r.r..',
  '.rRiRr.',
  '.r.i.r.',
  '..r.r..',
];

const BUTTERFLY_CLOSED_8BIT = [
  '...r...',
  '..rRr..',
  '..rIr..',
  '...i...',
];

// Sunglasses; lens centers sit 3px either side of column 6, matching the eye spacing
const SHADES_8BIT = [
  '#############',
  '.#####.#####.',
  '.##vv#.##vv#.',
  '..###...###..',
];

interface FxParticle {
  age: number;
  life: number;
  ox: number;
  oy: number;
  vx: number;
  vy: number;
  kind: 'heart' | 'sparkle' | 'note';
}

interface DustPuff {
  age: number;
  life: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
}

interface TrailDot {
  x: number;
  y: number;
  age: number;
}

interface FxPools {
  particles: FxParticle[];
  dustPuffs: DustPuff[];
  butterflyTrail: TrailDot[];
}

/**
 * Draws a crisp 8-bit pixel-art Studio Ghibli Konyara cat with rich multi-tone
 * coat shading, articulated 2-segment legs, 8-segment S-curve tail, charcoal-black
 * ear with dark-mode rim gleam, detailed straw hat + fluttering vermilion ribbons,
 * vermilion scarf, sunglasses, speed afterimages, butterfly shimmer trail, and all
 * 16 distinct poses onto the 128x56 pixel buffer.
 */
function render8BitCatFrame(
  ctx: CanvasRenderingContext2D,
  surface: PixelSurface,
  pose: KonyaraPose,
  nowMs: number,
  fx: FxPools,
  palette: PaletteTable,
  displayScale: number,
  isDark: boolean
): { bfx: number; bfy: number; bfVisible: boolean } {
  const { cat, overlay, img } = surface;
  cat.fill(0);
  overlay.fill(0);

  const cx = PIXEL_W / 2; // 64
  const dir = pose.facing >= 0 ? 1 : -1;
  const ground = GROUND_Y;
  const st = pose.state;

  // Keep pounce peak safely inside row 0..55 on both 1.5x desktop and 1.0x mobile
  const rawJumpPx = Math.round(pose.jumpOffsetPx * 0.68);
  const dragLiftLogical =
    st === 'drag' || st === 'drop_land'
      ? Math.min(11, Math.round(pose.dragLiftPx * 0.4))
      : 0;
  const jumpPx = st === 'drag' ? dragLiftLogical : Math.min(16, rawJumpPx + dragLiftLogical);
  const baseY = ground - jumpPx;

  const swayShift = st === 'drag' ? pose.dragSway * 4.5 : 0;
  const lx = (x: number) => cx + swayShift + x * dir;

  // 1. Soft 8-bit glass-rim contact shadow (always pinned to GROUND_Y)
  const airHeight = st === 'drag' ? pose.dragLiftPx : pose.jumpOffsetPx;
  const airRatio = Math.max(0.45, 1 - airHeight / 34);
  const shadowRx =
    st === 'sleep' || st === 'roll_yawn'
      ? 17.5
      : st === 'stretch'
        ? 20
        : st === 'crouch' || st === 'drop_land'
          ? 16.5 * Math.max(0.9, pose.squashX)
          : st === 'chase'
            ? 15.5 * airRatio
            : 14.0 * airRatio;
  fillEllipseBuf(overlay, cx + swayShift * 0.35, ground + 1.4, shadowRx, 1.8, C_SHADOW);

  const isSeated =
    st === 'play' ||
    st === 'watch' ||
    st === 'groom' ||
    st === 'hat' ||
    st === 'knead' ||
    st === 'cool' ||
    st === 'pet';

  const pawTicks: [number, number][] = [];
  const toeBeans: [number, number][] = [];
  let strawHat: { x: number; y: number; scale: number; tilt: number } | null = null;
  const earAnchors: {
    creamInner: { x: number; y: number } | null;
    blackEar: {
      baseX: number;
      baseY: number;
      tipX: number;
      tipY: number;
      outerX: number;
      outerY: number;
      upSign: number;
    } | null;
  } = {
    creamInner: null,
    blackEar: null,
  };

  // Helper: articulated 2-segment feline leg with rounded paw pad
  const drawArticulatedLeg = (
    hipX: number,
    hipY: number,
    pawX: number,
    pawY: number,
    kneeBendForward: number,
    color: number,
    isFront: boolean,
    recordTick = false
  ) => {
    const midX = (hipX + pawX) * 0.5 + kneeBendForward * dir;
    const midY = (hipY + pawY) * 0.5 - (isFront ? 0.7 : 1.2);
    drawCapsuleBuf(cat, hipX, hipY, midX, midY, 1.9, color);
    drawCapsuleBuf(cat, midX, midY, pawX, pawY, 1.6, color);
    fillEllipseBuf(cat, pawX + 0.8 * dir, pawY, 2.0, 1.45, color, undefined, color === C_CREAM ? C_CREAM_SH : C_DEEP_SH);
    if (recordTick && pawY >= baseY - 2.2) {
      pawTicks.push([pawX + 1.8 * dir, pawY + 0.3]);
    }
  };

  // Helper: fuller 8-segment S-curve feline tail with cream tip highlight
  const drawCurvedTail = (
    rootX: number,
    rootY: number,
    style: 'upright' | 'stalk' | 'pounce' | 'stretch' | 'sleep' | 'sit' | 'chase' | 'drag'
  ) => {
    const segs = 8;
    let px = rootX;
    let py = rootY;
    const sway = Math.sin(pose.tailPhase);
    const sway2 = Math.cos(pose.tailPhase * 1.4);

    for (let i = 1; i <= segs; i++) {
      const t = i / segs;
      let dx = 0;
      let dy = 0;

      if (style === 'upright') {
        dx = (-1.6 + t * 1.25 + sway * (0.45 + t * 0.85)) * dir;
        dy = -2.2 + t * 0.55;
      } else if (style === 'stalk') {
        dx = (-2.3 + sway * (t > 0.45 ? 0.85 : 0.25)) * dir;
        dy = 0.2 - t * 0.75 + sway2 * (t * 0.9);
      } else if (style === 'pounce') {
        dx = -2.5 * dir;
        dy = -0.35 + Math.sin(pose.tailPhase + t * 2) * 0.55;
      } else if (style === 'chase') {
        dx = -2.45 * dir;
        dy = -1.1 + Math.sin(pose.tailPhase * 1.2 + t * 1.6) * 0.7;
      } else if (style === 'drag') {
        // Pendulum tail swinging loosely beneath body while scruff-lifted
        dx = (-0.55 + Math.sin(pose.tailPhase * 0.85 + t * 1.2) * (0.9 + t * 0.7) + pose.dragSway * 0.9) * dir;
        dy = 1.65 - t * 0.35;
      } else if (style === 'stretch') {
        dx = (-1.1 + t * 1.45 + sway * 0.4) * dir;
        dy = -2.35 + t * 0.75;
      } else if (style === 'sleep') {
        dx = (t < 0.5 ? -1.45 : 1.75) * dir;
        dy = t < 0.5 ? 0.85 : 0.15;
      } else {
        dx = (-1.8 + sway * (0.35 + t * 0.6)) * dir;
        dy = -0.65 - t * 1.1;
      }

      const nx = px + dx;
      const ny = py + dy;
      const radius = 1.95 - t * 0.45;
      drawCapsuleBuf(cat, px, py, nx, ny, radius, t > 0.72 ? C_CREAM_HI : C_CREAM);
      px = nx;
      py = ny;
    }
  };

  interface FaceSpec {
    hx: number;
    hy: number;
    rx: number;
    ry: number;
    eyeMode: 'open' | 'sleep' | 'happy' | 'alert' | 'blink' | 'curious' | 'half' | 'startled';
    yawn: number;
    mouthMode?: 'cat' | 'o';
    facingLookX: number;
    facingLookY: number;
    blush?: boolean;
    purrArcs?: boolean;
  }

  // Gaze offsets active only during calm awake states
  const suppressGaze = st === 'sleep' || st === 'roll_yawn' || st === 'drag';
  const gazeX = suppressGaze ? 0 : pose.lookOffsetX;
  const gazeY = suppressGaze ? 0 : pose.lookOffsetY;

  // Vermilion scarf: drawn over the body but under the head. Its two tails hang when
  // the cat is still and stream behind it as speed rises.
  const drawScarf = (hx: number, hy: number, ry: number) => {
    const upright = isSeated || st === 'drag' || st === 'drop_land';
    const backX = hx - (upright ? 5.4 : 6.6) * dir;
    const backY = upright ? hy + ry - 0.6 : hy + 1.6;
    const frontX = hx + (upright ? 4.6 : 0.6) * dir;
    const frontY = hy + ry + (upright ? -0.2 : 0.2);

    const wind = st === 'chase' || st === 'pounce' ? 1 : st === 'walk' ? pose.gaitSpeedRatio * 0.75 : 0;
    const flutter = st === 'sleep' ? 0 : 0.25 + wind * 0.75;
    for (let tail = 0; tail < 2; tail++) {
      let px = backX;
      let py = backY;
      const segs = tail === 0 ? 5 : 4;
      for (let i = 1; i <= segs; i++) {
        const wave = Math.sin(nowMs * 0.013 - i * 0.95 + tail * 1.3) * flutter;
        const nx = px - (0.5 + wind * 2.1) * dir + (1 - wind) * wave * 0.5;
        const ny = py + (1 - wind) * 1.4 - wind * 0.5 + wind * wave * 1.3 + tail * wind * 0.5;
        drawCapsuleBuf(cat, px, py, nx, ny, 0.9, tail === 0 ? C_RED : C_SCARF_SH);
        px = nx;
        py = ny;
      }
    }

    drawCapsuleBuf(cat, backX, backY + 0.8, frontX, frontY + 0.8, 1.5, C_SCARF_SH);
    drawCapsuleBuf(cat, backX, backY, frontX, frontY, 1.5, C_RED);
  };

  const drawHeadOnCatBuf = (
    hx: number,
    hy: number,
    rx: number,
    ry: number,
    earFlatten: number,
    earTwitchAmt: number,
    upsideDown = false
  ) => {
    const upSign = upsideDown ? 1 : -1;
    drawScarf(hx, hy, ry);
    const earSwivel = gazeX * 0.7;

    // Far cream ear behind head silhouette
    const farEarBaseX = hx - 4.7 * dir;
    const farEarBaseY = hy + upSign * (ry - 1.6);
    const farEarTipX = farEarBaseX + (-2.5 - earFlatten * 2.1 + earSwivel) * dir;
    const farEarTipY = farEarBaseY + upSign * (6.1 - earFlatten * 2.0);
    fillTriangleBuf(
      cat,
      farEarBaseX - 2.8 * dir,
      farEarBaseY,
      farEarBaseX + 2.4 * dir,
      farEarBaseY,
      farEarTipX,
      farEarTipY,
      C_CREAM_SH
    );
    earAnchors.creamInner = {
      x: (farEarBaseX + farEarTipX) * 0.5,
      y: farEarBaseY + upSign * (2.6 - earFlatten * 0.7),
    };

    // Main round mochi head with multi-tone cream shading
    fillEllipseBuf(cat, hx, hy, rx, ry, C_CREAM, C_CREAM_HI, C_CREAM_SH, C_DEEP_SH);

    // Signature Konyara SOLID CHARCOAL-BLACK front ear
    const blkBaseX = hx + 3.0 * dir;
    const blkBaseY = hy + upSign * (ry - 1.8);
    const blkOuterX = blkBaseX + 2.9 * dir;
    const blkOuterY = blkBaseY + upSign * -0.3;
    const blkTipX = blkBaseX + (1.8 - earFlatten * 2.8 + earTwitchAmt * 1.8 + earSwivel * 0.8) * dir;
    const blkTipY = blkBaseY + upSign * (6.6 - earFlatten * 2.2 - Math.abs(earTwitchAmt) * 0.8);
    fillTriangleBuf(
      cat,
      blkBaseX - 3.0 * dir,
      blkBaseY + upSign * -0.5,
      blkOuterX,
      blkOuterY,
      blkTipX,
      blkTipY,
      C_BLACK_EAR
    );
    // Interior subtle charcoal sheen pixel cluster
    setBufPx(cat, (blkBaseX + blkTipX) * 0.5, (blkBaseY + blkTipY) * 0.5, C_BLACK_HI);
    setBufPx(cat, (blkBaseX + blkTipX) * 0.5 - dir, (blkBaseY + blkTipY) * 0.5 + upSign * -1, C_BLACK_HI);

    earAnchors.blackEar = {
      baseX: blkBaseX,
      baseY: blkBaseY,
      tipX: blkTipX,
      tipY: blkTipY,
      outerX: blkOuterX,
      outerY: blkOuterY,
      upSign,
    };
  };

  let faceSpec: FaceSpec = {
    hx: lx(10.5),
    hy: baseY - 16,
    rx: 8.1,
    ry: 6.8,
    eyeMode: 'open',
    yawn: 0,
    facingLookX: dir,
    facingLookY: 0,
  };

  // =========================================================================
  // 2. POSE CHOREOGRAPHY — 16 DISTINCT, RICH 8-BIT FELINE STATES
  // =========================================================================
  const eyeLidMode = (): 'blink' | 'half' | 'open' => {
    if (pose.blinkAmount > 0.55) return 'blink';
    if (pose.blinkAmount > 0.2) return 'half';
    return 'open';
  };

  if (st === 'sleep') {
    const breath = Math.sin(pose.stateTime * 2.4) * 0.7;
    const loafY = baseY - 6.4 + breath * 0.5;
    drawCurvedTail(lx(-12.6), baseY - 3.3, 'sleep');
    fillEllipseBuf(cat, lx(-2.0), loafY, 14.1, 6.9 - breath * 0.45, C_CREAM, C_CREAM_HI, C_CREAM_SH, C_DEEP_SH);
    // Tucked cozy loaf paws under chest
    fillEllipseBuf(cat, lx(6.0), baseY - 1.4, 3.0, 1.6, C_CREAM_SH);
    fillEllipseBuf(cat, lx(10.8), baseY - 1.4, 2.8, 1.6, C_CREAM);
    pawTicks.push([lx(11.6), baseY - 1.1]);

    const hx = lx(9.8);
    const hy = baseY - 7.7 + breath * 0.45;
    drawHeadOnCatBuf(hx, hy, 7.7, 6.2, 0.35, 0);
    faceSpec = {
      hx,
      hy,
      rx: 7.7,
      ry: 6.2,
      eyeMode: 'sleep',
      yawn: 0,
      facingLookX: dir,
      facingLookY: 0,
      blush: true,
    };
  } else if (st === 'roll_yawn') {
    const breath = Math.sin(pose.stateTime * 2.8) * 0.6;
    const kick = Math.sin(pose.stateTime * 5.2) * 1.2;
    const bodyY = baseY - 7.4 + breath * 0.4;

    drawCapsuleBuf(cat, lx(-13.3), baseY - 2.9, lx(-19.2), baseY - 6.4 + kick * 0.5, 1.8, C_CREAM);
    fillEllipseBuf(cat, lx(-1.6), bodyY, 13.6, 7.3, C_CREAM, C_CREAM_HI, C_CREAM_SH, C_DEEP_SH);

    const pawPts: [number, number][] = [
      [lx(-9.0), baseY - 15.1 + kick * 0.7],
      [lx(-4.5), baseY - 16.2 - kick * 0.6],
      [lx(1.6), baseY - 16.0 + kick * 0.8],
      [lx(5.7), baseY - 15.0 - kick * 0.5],
    ];
    for (let i = 0; i < pawPts.length; i++) {
      const [px, py] = pawPts[i];
      const basePawY = bodyY - 3.4;
      const col = i === 0 || i === 2 ? C_CREAM_SH : C_CREAM;
      drawCapsuleBuf(cat, px, basePawY, px, py, 1.8, col);
      toeBeans.push([px, py - 0.4]);
    }

    const hx = lx(11.4);
    const hy = baseY - 7.4 - pose.yawnAmount * 0.9;
    drawHeadOnCatBuf(hx, hy, 7.8, 6.6, 0.25, pose.earTwitch);
    faceSpec = {
      hx,
      hy,
      rx: 7.8,
      ry: 6.6,
      eyeMode: pose.yawnAmount > 0.2 ? 'happy' : 'sleep',
      yawn: pose.yawnAmount,
      facingLookX: dir,
      facingLookY: -1,
      blush: true,
    };
  } else if (st === 'stretch') {
    const u = Math.min(1, pose.stateTime / Math.max(0.1, pose.stateDuration));
    const amt = Math.sin(u * Math.PI);

    const rumpX = lx(-10.4);
    const rumpY = baseY - 14.0 - amt * 3.0;
    drawCurvedTail(rumpX - 3.0 * dir, rumpY - 0.8, 'stretch');

    drawArticulatedLeg(rumpX - 2.0 * dir, rumpY + 3.2, lx(-12.8), baseY - 1.3, -1.0, C_CREAM_SH, false, true);
    drawArticulatedLeg(rumpX + 1.0 * dir, rumpY + 3.2, lx(-9.0), baseY - 1.3, -0.7, C_CREAM, false, true);

    const chestX = lx(6.1 + amt * 1.9);
    const chestY = baseY - 7.7 + amt * 2.8;
    drawCapsuleBuf(cat, rumpX, rumpY, chestX, chestY, 5.7, C_CREAM);
    fillEllipseBuf(cat, rumpX, rumpY + 0.4, 6.9, 6.0, C_CREAM, C_CREAM_HI, C_CREAM_SH, C_DEEP_SH);
    fillEllipseBuf(cat, chestX, chestY, 6.4, 5.0, C_CREAM, C_CREAM_HI, C_CREAM_SH, C_DEEP_SH);

    const reachX = lx(16.2 + amt * 4.8);
    drawCapsuleBuf(cat, chestX + 2.0 * dir, chestY + 1.3, reachX - 1.9 * dir, baseY - 1.3, 1.65, C_CREAM_SH);
    drawCapsuleBuf(cat, chestX + 2.9 * dir, chestY + 1.8, reachX, baseY - 1.3, 1.8, C_CREAM);
    pawTicks.push([reachX + 0.8 * dir, baseY - 1.0]);

    const hx = lx(10.4 + amt * 1.5 + gazeX * 1.1);
    const hy = baseY - 12.0 + amt * 2.0 + gazeY * 0.7;
    drawHeadOnCatBuf(hx, hy, 7.6, 6.4, 0.2 * amt, pose.earTwitch);
    faceSpec = {
      hx,
      hy,
      rx: 7.6,
      ry: 6.4,
      eyeMode: amt > 0.45 ? 'happy' : eyeLidMode(),
      yawn: amt > 0.55 ? (amt - 0.55) * 1.3 : 0,
      facingLookX: dir,
      facingLookY: 0,
      blush: true,
    };
  } else if (st === 'crouch') {
    const wig = pose.wiggleOffset * 2.1;
    const rumpX = lx(-9.6) + wig * 0.45;
    const rumpY = baseY - 9.3 + Math.abs(wig) * 0.55;
    const chestX = lx(5.3);
    const chestY = baseY - 6.3;

    drawCurvedTail(rumpX - 3.2 * dir, rumpY + 0.8, 'stalk');

    drawArticulatedLeg(rumpX - 1.6 * dir, rumpY + 2.4, lx(-11.7) - wig * 0.45, baseY - 1.3, -2.1, C_CREAM_SH, false, true);
    drawArticulatedLeg(rumpX + 1.3 * dir, rumpY + 2.6, lx(-7.7) + wig * 0.6, baseY - 1.3, -2.3, C_CREAM, false, true);

    drawCapsuleBuf(cat, rumpX, rumpY, chestX, chestY, 5.6, C_CREAM);
    fillEllipseBuf(cat, lx(-1.8), baseY - 7.7, 12.2, 5.7, C_CREAM, C_CREAM_HI, C_CREAM_SH, C_DEEP_SH);

    drawArticulatedLeg(chestX + 0.5 * dir, chestY + 2.0, lx(9.0), baseY - 1.3, 1.6, C_CREAM_SH, true, true);
    drawArticulatedLeg(chestX + 2.1 * dir, chestY + 2.1, lx(11.4), baseY - 1.3, 1.9, C_CREAM, true, true);

    const hx = lx(12.0 + gazeX * 1.0);
    const hy = baseY - 10.4 + gazeY * 0.6;
    drawHeadOnCatBuf(hx, hy, 7.8, 6.5, 0.72, pose.earTwitch);
    faceSpec = {
      hx,
      hy,
      rx: 7.8,
      ry: 6.5,
      eyeMode: 'alert',
      yawn: 0,
      facingLookX: dir,
      facingLookY: -0.3,
    };
  } else if (st === 'pounce') {
    const u = Math.min(1, pose.stateTime / Math.max(0.1, pose.stateDuration));
    const isAirborne = u < 0.74;
    const pitch = isAirborne ? (0.38 - u) * 9.0 : 0;

    const rumpX = lx(-9.6);
    const rumpY = baseY - 10.8 + pitch * 0.65;
    const chestX = lx(6.1);
    const chestY = baseY - 11.5 - pitch * 0.65;

    drawCurvedTail(rumpX - 3.3 * dir, rumpY + 0.3, 'pounce');

    if (isAirborne) {
      drawCapsuleBuf(cat, rumpX, rumpY + 1.8, lx(-18.2), rumpY + 6.2, 1.7, C_CREAM_SH);
      drawCapsuleBuf(cat, rumpX + 1.5 * dir, rumpY + 2.3, lx(-16.0), rumpY + 7.2, 1.8, C_CREAM);
      drawCapsuleBuf(cat, chestX, chestY + 1.6, lx(16.0), chestY + 4.4, 1.65, C_CREAM_SH);
      drawCapsuleBuf(cat, chestX + 1.5 * dir, chestY + 2.1, lx(18.2), chestY + 3.1, 1.8, C_CREAM);
    } else {
      drawArticulatedLeg(rumpX, rumpY + 2.8, lx(-11.2), baseY - 1.3, -1.9, C_CREAM_SH, false, true);
      drawArticulatedLeg(rumpX + 2.0 * dir, rumpY + 2.8, lx(-7.7), baseY - 1.3, -1.9, C_CREAM, false, true);
      drawArticulatedLeg(chestX, chestY + 2.8, lx(9.0), baseY - 1.3, 1.8, C_CREAM_SH, true, true);
      drawArticulatedLeg(chestX + 2.0 * dir, chestY + 2.8, lx(11.7), baseY - 1.3, 2.0, C_CREAM, true, true);
    }

    drawCapsuleBuf(cat, rumpX, rumpY, chestX, chestY, 5.7, C_CREAM);
    fillEllipseBuf(cat, (rumpX + chestX) * 0.5, (rumpY + chestY) * 0.5, 11.4, 5.7, C_CREAM, C_CREAM_HI, C_CREAM_SH, C_DEEP_SH);

    const hx = lx(12.6);
    const hy = chestY - 3.3;
    drawHeadOnCatBuf(hx, hy, 7.6, 6.4, 0.3, 0);
    faceSpec = {
      hx,
      hy,
      rx: 7.6,
      ry: 6.4,
      eyeMode: 'alert',
      yawn: 0,
      facingLookX: dir,
      facingLookY: isAirborne ? -0.5 : 0.3,
    };
  } else if (st === 'chase') {
    // Extended low bounding gallop dashing joyfully after the crimson butterfly
    const gp = pose.gaitPhase;
    const stretch = Math.sin(gp);
    const rumpX = lx(-10.2);
    const rumpY = baseY - 11.4 + stretch * 1.4;
    const chestX = lx(6.8);
    const chestY = baseY - 11.8 - stretch * 1.4;

    drawCurvedTail(rumpX - 3.3 * dir, rumpY - 0.5, 'chase');

    // Back legs driving strongly rearward
    const backSwing = stretch * 7.8;
    const frontSwing = -stretch * 8.2;
    drawArticulatedLeg(rumpX - 1.0 * dir, rumpY + 2.4, lx(-10.5 - backSwing), baseY - 1.4 - Math.max(0, -stretch) * 4.2, -1.6, C_CREAM_SH, false);
    drawArticulatedLeg(chestX - 0.8 * dir, chestY + 2.4, lx(7.4 - frontSwing), baseY - 1.4 - Math.max(0, stretch) * 4.8, 2.0, C_CREAM_SH, true);

    drawCapsuleBuf(cat, rumpX, rumpY, chestX, chestY, 5.5, C_CREAM);
    fillEllipseBuf(cat, lx(-1.4), (rumpY + chestY) * 0.5, 12.6, 5.6, C_CREAM, C_CREAM_HI, C_CREAM_SH, C_DEEP_SH);

    drawArticulatedLeg(rumpX + 1.4 * dir, rumpY + 2.6, lx(-7.8 + backSwing * 0.7), baseY - 1.4 - Math.max(0, stretch) * 4.0, -1.4, C_CREAM, false);
    drawArticulatedLeg(chestX + 1.4 * dir, chestY + 2.6, lx(10.0 + frontSwing * 0.8), baseY - 1.4 - Math.max(0, -stretch) * 5.0, 2.2, C_CREAM, true);

    const hx = lx(13.2 + gazeX * 0.8);
    const hy = chestY - 3.6 + gazeY * 0.6;
    drawHeadOnCatBuf(hx, hy, 7.7, 6.5, 0.35, pose.earTwitch);
    faceSpec = {
      hx,
      hy,
      rx: 7.7,
      ry: 6.5,
      eyeMode: 'alert',
      yawn: 0,
      facingLookX: dir,
      facingLookY: -0.25,
      blush: true,
    };
  } else if (st === 'drag') {
    // Scruff-lifted dangling posture: pinched neck tuft, wide startled eyes, tiny 'o' mouth, kicking paws
    const kickA = Math.sin(nowMs * 0.022) * 3.4;
    const kickB = Math.sin(nowMs * 0.022 + Math.PI * 0.7) * 3.4;
    const kickC = Math.sin(nowMs * 0.022 + Math.PI * 1.3) * 3.0;
    const kickD = Math.sin(nowMs * 0.022 + Math.PI * 1.9) * 3.0;

    // Pendulum tail swinging loosely below
    drawCurvedTail(lx(-4.0), baseY - 7.8, 'drag');

    // Back dangling kicking legs (far + near)
    drawCapsuleBuf(cat, lx(-3.5), baseY - 7.5, lx(-6.4) + kickA, baseY + 0.6 + Math.abs(kickA) * 0.25, 1.75, C_CREAM_SH);
    drawCapsuleBuf(cat, lx(1.5), baseY - 7.5, lx(0.6) + kickB, baseY + 1.0 + Math.abs(kickB) * 0.25, 1.85, C_CREAM);

    // Elongated softly swayed torso hanging from scruff
    const torsoX = lx(-0.8 - pose.dragSway * 2.0);
    const torsoY = baseY - 12.6;
    fillEllipseBuf(cat, torsoX, torsoY, 7.8, 8.6, C_CREAM, C_CREAM_HI, C_CREAM_SH, C_DEEP_SH);

    // Front dangling kicking paws
    drawCapsuleBuf(cat, lx(2.4), baseY - 14.5, lx(7.4) + kickC, baseY - 6.6 + kickC * 0.4, 1.65, C_CREAM_SH);
    drawCapsuleBuf(cat, lx(-2.4), baseY - 14.5, lx(-8.2) + kickD, baseY - 6.4 - kickD * 0.4, 1.75, C_CREAM);
    toeBeans.push([lx(-8.2) + kickD, baseY - 6.4 - kickD * 0.4]);

    // Pinched scruff fur tuft at nape above head
    fillTriangleBuf(
      cat,
      lx(-2.5),
      baseY - 22.8,
      lx(2.5),
      baseY - 22.8,
      lx(0) - pose.dragSway * 1.4,
      baseY - 27.6,
      C_CREAM_HI
    );

    // Startled head with flattened ears
    const hx = lx(0.4);
    const hy = baseY - 20.4;
    drawHeadOnCatBuf(hx, hy, 8.0, 6.7, 0.85, 0);
    faceSpec = {
      hx,
      hy,
      rx: 8.0,
      ry: 6.7,
      eyeMode: 'startled',
      mouthMode: 'o',
      yawn: 0,
      facingLookX: dir,
      facingLookY: 0,
      blush: true,
    };
  } else if (st === 'drop_land') {
    // Springy squash-and-stretch landing bounce + brief ear/head shake-off
    const sx = pose.squashX;
    const sy = pose.squashY;
    const shakeX = pose.headTiltZ * 4.5;

    drawCurvedTail(lx(-8.8 * sx), baseY - 3.6 * sy, 'sit');

    // Squatting braced legs
    fillEllipseBuf(cat, lx(-6.8 * sx), baseY - 1.6, 2.5, 1.5, C_CREAM_SH);
    fillEllipseBuf(cat, lx(-3.2 * sx), baseY - 1.5, 2.4, 1.4, C_CREAM);
    fillEllipseBuf(cat, lx(4.2 * sx), baseY - 1.5, 2.4, 1.4, C_CREAM_SH);
    fillEllipseBuf(cat, lx(7.6 * sx), baseY - 1.5, 2.5, 1.5, C_CREAM);
    pawTicks.push([lx(8.4 * sx), baseY - 1.1]);

    // Squashed plump body
    fillEllipseBuf(cat, lx(0), baseY - 6.8 * sy, 11.4 * sx, 6.4 * sy, C_CREAM, C_CREAM_HI, C_CREAM_SH, C_DEEP_SH);

    const hx = lx(3.2 + shakeX);
    const hy = baseY - 13.6 * sy - 1.5;
    drawHeadOnCatBuf(hx, hy, 8.1 * (0.94 + sx * 0.06), 6.7 * (0.92 + sy * 0.08), 0.32, Math.sin(pose.stateTime * 36) * 0.6);
    faceSpec = {
      hx,
      hy,
      rx: 8.1,
      ry: 6.7,
      eyeMode: pose.blinkAmount > 0.35 ? 'blink' : 'happy',
      yawn: 0,
      facingLookX: dir,
      facingLookY: 0,
      blush: true,
    };
  } else if (isSeated) {
    // Expressive seated feline silhouette (upright haunches, chest fluff, 8-seg tail)
    const sitBounce =
      st === 'pet'
        ? Math.sin(pose.stateTime * 15) * 0.9
        : st === 'knead'
          ? Math.sin(pose.stateTime * 11) * 0.45
          : 0;
    const bodyY = baseY - 10.4 - sitBounce;

    drawCurvedTail(lx(-8.8), baseY - 3.3, st === 'pet' ? 'upright' : 'sit');

    // Rounded seated haunches & upright pear-shaped chest with belly tuft
    fillEllipseBuf(cat, lx(-3.2), baseY - 7.2, 8.3, 6.3, C_CREAM, C_CREAM_HI, C_CREAM_SH, C_DEEP_SH);
    fillEllipseBuf(cat, lx(1.9), bodyY, 7.6, 7.8, C_CREAM, C_CREAM_HI, C_CREAM_SH, C_DEEP_SH);
    fillEllipseBuf(cat, lx(3.4), baseY - 8.2 - sitBounce * 0.6, 3.6, 4.2, C_CREAM_HI);
    // Tucked back paw
    fillEllipseBuf(cat, lx(-5.6), baseY - 1.5, 3.0, 1.65, C_CREAM_SH);
    pawTicks.push([lx(-4.2), baseY - 1.1]);

    if (st === 'play') {
      const swipeA = Math.max(0, Math.sin(pose.pawBatPhase));
      const swipeB = Math.max(0, Math.sin(pose.pawBatPhase + Math.PI));
      drawCapsuleBuf(
        cat,
        lx(4.8),
        baseY - 8.8,
        lx(7.7 + swipeB * 5.8),
        baseY - 1.6 - swipeB * 9.0,
        1.7,
        C_CREAM_SH
      );
      drawCapsuleBuf(
        cat,
        lx(6.1),
        baseY - 9.6,
        lx(9.6 + swipeA * 8.2),
        baseY - 1.7 - swipeA * 12.6,
        1.85,
        C_CREAM
      );
      if (swipeA > 0.55) {
        toeBeans.push([lx(9.6 + swipeA * 8.2), baseY - 1.7 - swipeA * 12.6]);
      }
    } else if (st === 'knead') {
      // Cozy alternating biscuit-pressing front paws squishing the glass rim
      const pressA = Math.sin(pose.pawBatPhase);
      const pressB = Math.sin(pose.pawBatPhase + Math.PI);
      const pawAY = baseY - 1.3 - Math.max(0, pressA) * 3.1;
      const pawBY = baseY - 1.3 - Math.max(0, pressB) * 3.1;
      drawCapsuleBuf(cat, lx(3.6), baseY - 8.4, lx(6.4 + pressA * 0.6), pawAY, 1.75, C_CREAM_SH);
      drawCapsuleBuf(cat, lx(6.0), baseY - 8.6, lx(9.4 + pressB * 0.6), pawBY, 1.85, C_CREAM);
      fillEllipseBuf(cat, lx(6.8 + pressA * 0.6), pawAY, 2.1, 1.35, C_CREAM_SH);
      fillEllipseBuf(cat, lx(9.8 + pressB * 0.6), pawBY, 2.2, 1.35, C_CREAM);
      if (pressA <= 0) pawTicks.push([lx(7.8), baseY - 1.0]);
      if (pressB <= 0) pawTicks.push([lx(10.8), baseY - 1.0]);
    } else if (st === 'groom') {
      const wash = Math.sin(pose.pawBatPhase);
      drawCapsuleBuf(cat, lx(4.2), baseY - 8.5, lx(6.1), baseY - 1.4, 1.7, C_CREAM_SH);
      const pawX = lx(7.4 + Math.cos(pose.pawBatPhase) * 1.9);
      const pawY = baseY - 15.6 + wash * 3.0;
      drawCapsuleBuf(cat, lx(5.8), baseY - 9.6, pawX, pawY, 1.8, C_CREAM);
      toeBeans.push([pawX, pawY]);
    } else if (st === 'hat') {
      const lift = Math.max(0, Math.sin(pose.pawBatPhase));
      drawCapsuleBuf(cat, lx(4.2), baseY - 8.5, lx(6.4), baseY - 1.4, 1.7, C_CREAM_SH);
      drawCapsuleBuf(
        cat,
        lx(6.1),
        baseY - 9.3,
        lx(8.5 + lift * 2.4),
        baseY - 16.2 - lift * 5.6,
        1.8,
        C_CREAM
      );
    } else {
      drawCapsuleBuf(cat, lx(3.7), baseY - 8.2, lx(5.8), baseY - 1.4, 1.7, C_CREAM_SH);
      drawCapsuleBuf(cat, lx(6.1), baseY - 8.5, lx(8.5), baseY - 1.4, 1.8, C_CREAM);
      pawTicks.push([lx(9.4), baseY - 1.1]);
    }

    const headBobY =
      st === 'groom'
        ? Math.sin(pose.pawBatPhase) * 1.2
        : st === 'knead'
          ? Math.sin(pose.pawBatPhase * 0.5) * 0.65
          : st === 'cool' && pose.stateTime > 0.6
            ? Math.sin(pose.stateTime * 9) * 1.1
            : 0;
    const hx = lx(3.4 + (st === 'play' ? 1.6 : 0) + gazeX * 1.4);
    const hy = baseY - 20.1 - sitBounce + headBobY + gazeY * 0.9;
    drawHeadOnCatBuf(hx, hy, 8.2, 6.9, st === 'hat' ? 0.55 : st === 'knead' ? 0.2 : 0.08, pose.earTwitch);

    const bfDx = pose.butterflyX - pose.xPx;
    const bfDy = pose.butterflyY - 24;

    faceSpec = {
      hx,
      hy,
      rx: 8.2,
      ry: 6.9,
      eyeMode:
        st === 'pet' || st === 'knead'
          ? 'happy'
          : st === 'groom'
            ? Math.sin(pose.pawBatPhase * 0.5) > -0.2
              ? 'sleep'
              : 'open'
            : st === 'hat'
              ? 'curious'
              : eyeLidMode(),
      yawn: 0,
      facingLookX: st === 'watch' ? Math.sign(bfDx || dir) : dir,
      facingLookY: st === 'watch' || st === 'hat' ? (bfDy > 0 ? -1 : 0) : 0,
      blush: st === 'pet' || st === 'knead' || st === 'groom',
      purrArcs: st === 'pet' || st === 'knead',
    };

    if (st === 'hat' && pose.hatWeight > 0.08) {
      strawHat = {
        x: hx - 0.8 * dir,
        y: hy - 6.6 - (1 - pose.hatWeight) * 11,
        scale: pose.hatWeight,
        tilt: Math.sin(pose.pawBatPhase) * 1.0,
      };
    }
  } else {
    // DEFAULT / 'walk': AUTHENTIC 4-BEAT DIRECT-REGISTERING FELINE WALK & TROT
    const gp = pose.gaitPhase;
    const strideAmt = 4.2 + pose.gaitSpeedRatio * 3.3;
    const liftAmt = 2.6 + pose.gaitSpeedRatio * 1.8;

    const hipBob = Math.sin(gp) * 0.9;
    const shoulderBob = Math.sin(gp + Math.PI * 0.65) * 0.9;

    const rumpX = lx(-9.0);
    const rumpY = baseY - 12.5 + hipBob;
    const chestX = lx(6.1);
    const chestY = baseY - 12.8 + shoulderBob;

    const evalFoot = (anchorX: number, phaseOffset: number, isFront: boolean) => {
      const ph = gp + phaseOffset;
      const swing = Math.sin(ph);
      const lift = Math.max(0, Math.cos(ph));
      const fx = anchorX + swing * strideAmt * dir;
      const fy = baseY - 1.3 - lift * liftAmt;
      const kneeBend = isFront ? 1.4 + lift * 1.3 : -1.6 + swing * 0.8;
      return { fx, fy, kneeBend };
    };

    const backLeft = evalFoot(lx(-8.8), 0, false);
    const frontLeft = evalFoot(lx(5.8), Math.PI * 0.5, true);
    drawArticulatedLeg(rumpX - 1.0 * dir, rumpY + 2.9, backLeft.fx, backLeft.fy, backLeft.kneeBend, C_CREAM_SH, false, true);
    drawArticulatedLeg(chestX - 0.8 * dir, chestY + 2.9, frontLeft.fx, frontLeft.fy, frontLeft.kneeBend, C_CREAM_SH, true, true);

    drawCurvedTail(rumpX - 3.4 * dir, rumpY - 1.0, 'upright');

    drawCapsuleBuf(cat, rumpX, rumpY, chestX, chestY, 5.7, C_CREAM);
    fillEllipseBuf(cat, lx(-1.6), baseY - 12.8 + (hipBob + shoulderBob) * 0.5, 11.7, 6.1, C_CREAM, C_CREAM_HI, C_CREAM_SH, C_DEEP_SH);

    const backRight = evalFoot(lx(-8.2), Math.PI, false);
    const frontRight = evalFoot(lx(6.6), Math.PI * 1.5, true);
    drawArticulatedLeg(rumpX + 1.0 * dir, rumpY + 3.2, backRight.fx, backRight.fy, backRight.kneeBend, C_CREAM, false, true);
    drawArticulatedLeg(chestX + 1.0 * dir, chestY + 3.2, frontRight.fx, frontRight.fy, frontRight.kneeBend, C_CREAM, true, true);

    const hx = lx(12.2 + gazeX * 1.2);
    const hy = baseY - 17.8 + shoulderBob * 0.45 + gazeY * 0.8;
    drawHeadOnCatBuf(hx, hy, 7.9, 6.6, 0.05, pose.earTwitch);

    faceSpec = {
      hx,
      hy,
      rx: 7.9,
      ry: 6.6,
      eyeMode: eyeLidMode(),
      yawn: 0,
      facingLookX: dir,
      facingLookY: 0,
    };
  }

  // =========================================================================
  // 3. AUTOMATIC 1PX SUMI-INK / TWILIGHT-INDIGO OUTLINE PASS
  // =========================================================================
  for (let y = 1; y < PIXEL_H - 1; y++) {
    const rowOff = y * PIXEL_W;
    for (let x = 1; x < PIXEL_W - 1; x++) {
      const idx = rowOff + x;
      if (cat[idx] !== C_NONE) continue;
      if (
        cat[idx - 1] !== C_NONE ||
        cat[idx + 1] !== C_NONE ||
        cat[idx - PIXEL_W] !== C_NONE ||
        cat[idx + PIXEL_W] !== C_NONE
      ) {
        overlay[idx] = C_INK;
      }
    }
  }

  // =========================================================================
  // 4. DARK-MODE EAR RIM HIGHLIGHT, FACIAL DETAILS, TOE-BEANS & STRAW HAT
  // =========================================================================
  if (earAnchors.blackEar) {
    const { tipX, tipY, outerX, outerY } = earAnchors.blackEar;
    const totalLen = Math.max(1, Math.hypot(outerX - tipX, outerY - tipY));
    const maxLen = isDark ? Math.min(totalLen, 4.6) : Math.min(totalLen, 2.2);
    const steps = Math.max(2, Math.ceil(maxLen * 1.5));
    for (let i = 0; i <= steps; i++) {
      const t = ((i / steps) * maxLen) / totalLen;
      const rx = tipX + (outerX - tipX) * t;
      const ry = tipY + (outerY - tipY) * t;
      setBufPx(overlay, rx, ry, C_BLACK_RIM);
      if (isDark && i <= 2) {
        setBufPx(overlay, rx - dir, ry, C_BLACK_RIM);
      }
    }
  }

  if (earAnchors.creamInner) {
    setBufPx(overlay, earAnchors.creamInner.x, earAnchors.creamInner.y, C_PINK);
    setBufPx(overlay, earAnchors.creamInner.x, earAnchors.creamInner.y + 1, C_CREAM_SH);
  }

  for (const [tx, ty] of pawTicks) {
    setBufPx(overlay, tx, ty, C_DEEP_SH);
  }

  for (const [bx, by] of toeBeans) {
    setBufPx(overlay, bx, by, C_PINK);
    setBufPx(overlay, bx + 1, by, C_PINK);
  }

  // Face rendering (anchored to head center + subtle gaze shift)
  const faceX = faceSpec.hx + 1.9 * dir + gazeX * 0.6;
  const faceY = faceSpec.hy + 0.3 + gazeY * 0.35;
  const leftEyeX = faceX - 3.0 * dir;
  const rightEyeX = faceX + 3.0 * dir;
  const eyeY = faceY - 1.0;

  if (faceSpec.eyeMode === 'sleep') {
    for (const ex of [leftEyeX, rightEyeX]) {
      setBufPx(overlay, ex - 1, eyeY, C_INK);
      setBufPx(overlay, ex, eyeY + 1, C_INK);
      setBufPx(overlay, ex + 1, eyeY, C_INK);
    }
  } else if (faceSpec.eyeMode === 'happy') {
    for (const ex of [leftEyeX, rightEyeX]) {
      setBufPx(overlay, ex - 1, eyeY + 1, C_INK);
      setBufPx(overlay, ex, eyeY, C_INK);
      setBufPx(overlay, ex + 1, eyeY + 1, C_INK);
    }
  } else if (faceSpec.eyeMode === 'blink') {
    for (const ex of [leftEyeX, rightEyeX]) {
      setBufPx(overlay, ex - 1, eyeY, C_INK);
      setBufPx(overlay, ex, eyeY, C_INK);
      setBufPx(overlay, ex + 1, eyeY, C_INK);
    }
  } else if (faceSpec.eyeMode === 'half') {
    // Smooth mid-blink half-closed eyelid frame
    for (const ex of [leftEyeX, rightEyeX]) {
      setBufPx(overlay, ex - 1, eyeY, C_INK);
      setBufPx(overlay, ex, eyeY, C_INK);
      setBufPx(overlay, ex + 1, eyeY, C_INK);
      setBufPx(overlay, ex - 1, eyeY + 1, C_WHITE);
      setBufPx(overlay, ex, eyeY + 1, C_INK);
      setBufPx(overlay, ex + 1, eyeY + 1, C_WHITE);
    }
  } else {
    const pupilDx = Math.round(Math.max(-1, Math.min(1, gazeX || (faceSpec.facingLookX >= 0 ? 0 : -1))));
    const pupilDy = Math.round(Math.max(-1, Math.min(1, gazeY || (faceSpec.facingLookY < -0.2 ? -1 : 0))));
    for (const ex of [leftEyeX, rightEyeX]) {
      if (faceSpec.eyeMode === 'startled') {
        // Wide startled scruff-lift eyes with tiny pin pupils
        setBufPx(overlay, ex - 1, eyeY - 1, C_INK);
        setBufPx(overlay, ex, eyeY - 1, C_INK);
        setBufPx(overlay, ex + 1, eyeY - 1, C_INK);
        setBufPx(overlay, ex - 1, eyeY, C_WHITE);
        setBufPx(overlay, ex, eyeY, C_WHITE);
        setBufPx(overlay, ex + 1, eyeY, C_WHITE);
        setBufPx(overlay, ex - 1, eyeY + 1, C_WHITE);
        setBufPx(overlay, ex, eyeY + 1, C_INK);
        setBufPx(overlay, ex + 1, eyeY + 1, C_WHITE);
        setBufPx(overlay, ex - 1, eyeY + 2, C_INK);
        setBufPx(overlay, ex, eyeY + 2, C_INK);
        setBufPx(overlay, ex + 1, eyeY + 2, C_INK);
      } else if (faceSpec.eyeMode === 'alert') {
        setBufPx(overlay, ex - 1, eyeY - 1, C_INK);
        setBufPx(overlay, ex, eyeY - 1, C_INK);
        setBufPx(overlay, ex + 1, eyeY - 1, C_INK);
        setBufPx(overlay, ex - 1, eyeY, C_WHITE);
        setBufPx(overlay, ex, eyeY, C_INK);
        setBufPx(overlay, ex + 1, eyeY, C_WHITE);
        setBufPx(overlay, ex - 1, eyeY + 1, C_INK);
        setBufPx(overlay, ex, eyeY + 1, C_INK);
        setBufPx(overlay, ex + 1, eyeY + 1, C_INK);
        setBufPx(overlay, ex + Math.max(-1, Math.min(1, pupilDx)), eyeY + (pupilDy < 0 ? -1 : 0), C_INK);
      } else {
        // Signature calm Ghibli eyes with gaze-shifting pupil & bright catchlight
        setBufPx(overlay, ex - 1, eyeY - 1, C_INK);
        setBufPx(overlay, ex, eyeY - 1, C_INK);
        setBufPx(overlay, ex + 1, eyeY - 1, C_INK);
        setBufPx(overlay, ex - 1, eyeY, C_WHITE);
        setBufPx(overlay, ex, eyeY, C_WHITE);
        setBufPx(overlay, ex + 1, eyeY, C_WHITE);
        setBufPx(overlay, ex + pupilDx, eyeY, C_INK);
        setBufPx(overlay, ex - (pupilDx >= 0 ? 1 : 0), eyeY, C_WHITE);
        setBufPx(overlay, ex, eyeY + 1, pupilDy > 0 ? C_INK : C_DEEP_SH);
      }
    }
  }

  // Cute pink nose & mouth (cat ':3', startled 'o', or wide cozy yawn)
  const noseX = faceX + 0.3 * dir;
  const noseY = faceY + 1.2;
  setBufPx(overlay, noseX, noseY, C_PINK);

  if (faceSpec.yawn > 0.12) {
    const yr = 1.45 + faceSpec.yawn * 1.9;
    fillEllipseBuf(overlay, noseX, noseY + 2.3, yr * 0.9, yr, C_INK);
    fillEllipseBuf(overlay, noseX, noseY + 2.3, Math.max(0.6, yr * 0.55), Math.max(0.7, yr * 0.65), C_YAWN);
  } else if (faceSpec.mouthMode === 'o') {
    setBufPx(overlay, noseX, noseY + 1.5, C_INK);
    setBufPx(overlay, noseX, noseY + 2.5, C_YAWN);
  } else if (st === 'cool') {
    // Lopsided smirk
    setBufPx(overlay, noseX - dir, noseY + 2, C_INK);
    setBufPx(overlay, noseX, noseY + 2, C_INK);
    setBufPx(overlay, noseX + dir, noseY + 2, C_INK);
    setBufPx(overlay, noseX + 2 * dir, noseY + 1, C_INK);
  } else {
    setBufPx(overlay, noseX - 0.8 * dir, noseY + 1.3, C_INK);
    setBufPx(overlay, noseX + 0.9 * dir, noseY + 1.3, C_INK);
  }

  // Rosy Ghibli cheek blush pixels
  if (faceSpec.blush || st === 'walk' || st === 'play' || st === 'chase') {
    setBufPx(overlay, faceX - 4.7 * dir, faceY + 1.2, C_PINK);
    setBufPx(overlay, faceX + 4.9 * dir, faceY + 1.2, C_PINK);
  }

  // Finer 3-whisker fan on each cheek
  drawLineBuf(overlay, faceX - 5.8 * dir, faceY + 0.1, faceX - 9.2 * dir, faceY - 0.7, C_INK);
  drawLineBuf(overlay, faceX - 5.8 * dir, faceY + 1.2, faceX - 9.0 * dir, faceY + 1.2, C_INK);
  drawLineBuf(overlay, faceX - 5.7 * dir, faceY + 2.3, faceX - 8.6 * dir, faceY + 3.0, C_INK);
  drawLineBuf(overlay, faceX + 5.8 * dir, faceY + 0.1, faceX + 9.2 * dir, faceY - 0.7, C_INK);
  drawLineBuf(overlay, faceX + 5.8 * dir, faceY + 1.2, faceX + 9.0 * dir, faceY + 1.2, C_INK);
  drawLineBuf(overlay, faceX + 5.7 * dir, faceY + 2.3, faceX + 8.6 * dir, faceY + 3.0, C_INK);

  // Sunglasses: worn for the whole chase; in 'cool' they drop onto the nose and fly off at the end
  if (st === 'chase' || st === 'cool') {
    let shadesLift = 0;
    if (st === 'cool') {
      const dropU = Math.max(0, Math.min(1, (pose.stateTime - 0.2) / 0.35));
      const exitU = Math.max(0, Math.min(1, (pose.stateTime - pose.stateDuration + 0.2) / 0.2));
      shadesLift = Math.max(1 - dropU * dropU, exitU * exitU) * 30;
    }
    const sx = Math.round(faceX) - 6;
    const sy = Math.round(eyeY) - 1 - Math.round(shadesLift);
    drawBitmapSprite(overlay, SHADES_8BIT, sx, sy, { '#': C_INK, v: C_LENS });
    // Diagonal glint sweeps across both lenses
    const glint = Math.floor(nowMs / 70) % 18;
    for (const lensX of [1, 7]) {
      for (let row = 0; row < 2; row++) {
        const gx = glint - row;
        if (gx >= 0 && gx < 5) setBufPx(overlay, sx + lensX + gx, sy + 1 + row, C_WHITE);
      }
    }
  }

  // 2-frame purr vibration arcs flanking cheeks in 'pet' and 'knead'
  if (faceSpec.purrArcs) {
    const phase = Math.floor(nowMs / 120) % 2;
    const arcOff = 7.4 + phase * 1.1;
    for (const side of [-1, 1]) {
      const ax = faceX + side * arcOff;
      setBufPx(overlay, ax, faceY - 1.5, C_PURR_LINE);
      setBufPx(overlay, ax + side * 0.8, faceY, C_PURR_LINE);
      setBufPx(overlay, ax, faceY + 1.5, C_PURR_LINE);
    }
  }

  // Detailed Woven 8-bit Straw Hat with Crown Highlight & Fluttering Vermilion Ribbon Tails
  if (strawHat && strawHat.scale > 0.1) {
    const s = strawHat.scale;
    const hatX = strawHat.x;
    const hatY = strawHat.y;
    const brimRx = 15.8 * s;
    const crownRx = 7.8 * s;
    const crownRy = 5.9 * s;

    // Hat outline + straw crown with sunlit highlight band
    fillEllipseBuf(overlay, hatX, hatY - 2.6 * s, crownRx + 1.2, crownRy + 1.2, C_INK);
    fillEllipseBuf(overlay, hatX, hatY - 2.6 * s, crownRx, crownRy, C_STRAW, C_STRAW_HI, C_STRAW_SH);
    // Bold crimson ribbon band around crown
    for (let dx = -Math.round(crownRx); dx <= Math.round(crownRx); dx++) {
      setBufPx(overlay, hatX + dx, hatY - 1.5 * s, C_RED);
      setBufPx(overlay, hatX + dx, hatY - 0.5 * s, C_RED);
    }
    // Wide woven straw brim with 1px ink rim
    fillEllipseBuf(overlay, hatX, hatY + 1.2 * s + strawHat.tilt * 0.4, brimRx + 1.2, 2.9 * s, C_INK);
    fillEllipseBuf(
      overlay,
      hatX,
      hatY + 1.2 * s + strawHat.tilt * 0.4,
      brimRx,
      1.8 * s,
      C_STRAW,
      C_STRAW_HI,
      C_STRAW_SH
    );
    // Straw weave hatch ticks on crown
    setBufPx(overlay, hatX - 3, hatY - 4.7 * s, C_STRAW_SH);
    setBufPx(overlay, hatX + 1, hatY - 5.5 * s, C_STRAW_SH);
    setBufPx(overlay, hatX + 4, hatY - 3.6 * s, C_STRAW_SH);

    // Two fluttering vermilion ribbon tails trailing from rear brim
    const flutter = Math.sin(nowMs * 0.008) * 1.4;
    const tailBaseX = hatX - (crownRx - 0.5) * dir;
    const tailBaseY = hatY - 0.6 * s;
    drawLineBuf(overlay, tailBaseX, tailBaseY, tailBaseX - 6.0 * dir, tailBaseY + 2.2 + flutter, C_RED);
    drawLineBuf(overlay, tailBaseX, tailBaseY + 1, tailBaseX - 4.8 * dir, tailBaseY + 4.4 - flutter * 0.7, C_RED_HI);
  }

  // =========================================================================
  // 5. ANIMATED 8-BIT CRIMSON BUTTERFLY & SHIMMER TRAIL
  // =========================================================================
  let bfx = cx;
  let bfy = 16;
  if (pose.butterflyVisible) {
    // Draw shimmer trail behind butterfly (fading pixel dots, clamped inside buffer)
    for (let i = 0; i < fx.butterflyTrail.length; i++) {
      const dot = fx.butterflyTrail[i];
      if (dot.age < 0.45) {
        const u = dot.age / 0.45;
        const dx = Math.max(0, Math.min(PIXEL_W - 1, dot.x));
        const dy = Math.max(0, Math.min(PIXEL_H - 1, dot.y));
        setBufPx(overlay, dx, dy, C_BF_GLOW);
        if (u < 0.35 && st === 'chase') {
          setBufPx(overlay, Math.min(PIXEL_W - 1, dx + 1), dy, C_BF_GLOW);
          setBufPx(overlay, dx, Math.max(0, dy - 1), C_BF_GLOW);
        }
      }
    }

    const relBfX = Math.max(-56, Math.min(56, (pose.butterflyX - pose.xPx) / displayScale));
    bfx = cx + relBfX;
    bfy = Math.max(4, Math.min(GROUND_Y - 5, GROUND_Y - pose.butterflyY / displayScale));
    // Smoothly arc butterfly upward when passing near the cat's face so it doesn't cross the eyes
    if (st !== 'hat' && st !== 'sleep' && st !== 'roll_yawn') {
      const headDistX = Math.abs(bfx - faceSpec.hx);
      if (headDistX < 20) {
        const t = 1 - headDistX / 20;
        const smooth = t * t * (3 - 2 * t);
        const minClearY = faceSpec.hy - 11;
        const lifted = bfy - 6 * smooth;
        bfy = lifted + (Math.min(lifted, minClearY) - lifted) * smooth;
      }
    }
    const wingAbs = Math.abs(pose.butterflyWingAngle);
    const sprite =
      wingAbs > 0.62
        ? BUTTERFLY_OPEN_8BIT
        : wingAbs > 0.25
          ? BUTTERFLY_MID_8BIT
          : BUTTERFLY_CLOSED_8BIT;
    const bfW = sprite[0].length;
    const bfH = sprite.length;
    bfx = Math.max(3, Math.min(PIXEL_W - 4, bfx));
    bfy = Math.max(3, Math.min(GROUND_Y - 5, bfy));
    const bfDrawX = Math.max(0, Math.min(PIXEL_W - bfW, Math.round(bfx - 3)));
    const bfDrawY = Math.max(0, Math.min(PIXEL_H - bfH, Math.round(bfy - 2)));
    drawBitmapSprite(overlay, sprite, bfDrawX, bfDrawY, {
      r: C_RED,
      R: C_RED_HI,
      i: C_INK,
      I: C_INK,
    });
  }

  // =========================================================================
  // 6. PIXEL DUST PUFFS, SLEEP "z Z", HEARTS, SPARKLES & PURR NOTES (♪)
  // =========================================================================
  for (let i = 0; i < fx.dustPuffs.length; i++) {
    const d = fx.dustPuffs[i];
    if (d.age < d.life) {
      const u = d.age / d.life;
      const r = Math.max(0.6, d.r * (1 - u * 0.72));
      if (r >= 1.1) {
        fillCircleBuf(overlay, d.x, d.y, r, C_DUST);
      } else {
        setBufPx(
          overlay,
          Math.max(0, Math.min(PIXEL_W - 1, d.x)),
          Math.max(0, Math.min(PIXEL_H - 1, d.y)),
          C_DUST
        );
      }
    }
  }

  if (pose.sleepWeight > 0.45 && pose.butterflyVisible) {
    for (let i = 0; i < 2; i++) {
      const cycle = (nowMs * 0.00052 + i * 0.5) % 1;
      if (cycle > 0.08 && cycle < 0.92) {
        const zSprite = cycle > 0.45 ? Z_BIG_8BIT : Z_SMALL_8BIT;
        const zW = zSprite[0].length;
        const zH = zSprite.length;
        const zx = Math.max(
          0,
          Math.min(PIXEL_W - zW, Math.round(cx + dir * (14 + cycle * 11) + Math.sin(cycle * 6.28) * 2.5))
        );
        const zy = Math.max(0, Math.min(PIXEL_H - zH, Math.round(baseY - 15 - cycle * 19)));
        drawBitmapSprite(overlay, zSprite, zx, zy, {
          '#': C_BLUE,
        });
      }
    }
  }

  for (let i = 0; i < fx.particles.length; i++) {
    const p = fx.particles[i];
    if (p.age < p.life) {
      const u = p.age / p.life;
      const px = cx + p.ox + p.vx * u + Math.sin(u * 5 + i) * 2.4;
      const py = baseY - p.oy - p.vy * u;
      if (p.kind === 'heart') {
        const hx = Math.max(0, Math.min(PIXEL_W - HEART_8BIT[0].length, Math.round(px - 2)));
        const hy = Math.max(0, Math.min(PIXEL_H - HEART_8BIT.length, Math.round(py - 2)));
        drawBitmapSprite(overlay, HEART_8BIT, hx, hy, { '#': C_HEART, S: C_WHITE });
      } else if (p.kind === 'note') {
        const nx = Math.max(0, Math.min(PIXEL_W - NOTE_8BIT[0].length, Math.round(px - 2)));
        const ny = Math.max(0, Math.min(PIXEL_H - NOTE_8BIT.length, Math.round(py - 2)));
        drawBitmapSprite(overlay, NOTE_8BIT, nx, ny, { '#': C_NOTE });
      } else {
        const sx = Math.max(0, Math.min(PIXEL_W - SPARKLE_8BIT[0].length, Math.round(px - 2)));
        const sy = Math.max(0, Math.min(PIXEL_H - SPARKLE_8BIT.length, Math.round(py - 2)));
        drawBitmapSprite(overlay, SPARKLE_8BIT, sx, sy, { '#': C_GOLD, W: C_WHITE });
      }
    }
  }

  // =========================================================================
  // 7. COMPOSITE LOGICAL PIXEL BUFFERS INTO IMAGEDATA & BLIT CRISP 8-BIT FRAME
  // =========================================================================
  const data = img.data;
  const total = PIXEL_W * PIXEL_H;
  // Fast poses leave two translucent silhouettes behind the cat
  const showGhosts =
    st === 'chase' || (st === 'pounce' && pose.stateTime < pose.stateDuration * 0.74);
  for (let i = 0; i < total; i++) {
    let cIdx = overlay[i] !== C_NONE ? overlay[i] : cat[i];
    if (showGhosts && cIdx === C_NONE) {
      const x = i % PIXEL_W;
      const nearX = x + 5 * dir;
      const farX = x + 10 * dir;
      if (nearX >= 0 && nearX < PIXEL_W && cat[i + 5 * dir] !== C_NONE) {
        cIdx = C_GHOST_NEAR;
      } else if (farX >= 0 && farX < PIXEL_W && cat[i + 10 * dir] !== C_NONE) {
        cIdx = C_GHOST_FAR;
      }
    }
    const rgba = palette[cIdx];
    const off = i * 4;
    data[off] = rgba[0];
    data[off + 1] = rgba[1];
    data[off + 2] = rgba[2];
    data[off + 3] = rgba[3];
  }
  ctx.putImageData(img, 0, 0);

  return { bfx, bfy, bfVisible: pose.butterflyVisible };
}

export const TaskbarGhibliCat: React.FC<TaskbarGhibliCatProps> = ({
  headerRef,
  variant = 'desktop',
}) => {
  const cfg = VARIANT_CONFIG[variant];
  const trackRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hitboxRef = useRef<HTMLButtonElement | null>(null);
  const [mascotState, setMascotState] = useState<KonyaraState>('walk');

  useEffect(() => {
    const track = trackRef.current;
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    const hitbox = hitboxRef.current;
    if (!track || !stage || !canvas || !hitbox) return;

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;

    let trackRect = track.getBoundingClientRect();
    let stageWidth = Math.max(240, Math.round(trackRect.width || window.innerWidth));
    let isDark = document.documentElement.classList.contains('dark');
    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let isReducedMotion = reducedMotionQuery.matches;

    const surface = createPixelSurface(ctx);
    const engine = new KonyaraChoreographyEngine(stageWidth);
    const pacer = createFixedFpsPacer(CAT_TARGET_FPS);
    const toyElements = new Map<string, HTMLElement>();

    // Pre-allocated fixed-size FX pools (zero per-frame heap allocations)
    const fx: FxPools = {
      particles: Array.from({ length: 8 }, (_, i) => ({
        age: 9,
        life: 0.9,
        ox: (i - 3.5) * 3.5,
        oy: 20,
        vx: 0,
        vy: 14,
        kind: i % 2 === 0 ? 'sparkle' : 'heart',
      })),
      dustPuffs: Array.from({ length: 10 }, () => ({
        age: 9,
        life: 0.45,
        x: 64,
        y: GROUND_Y - 1,
        vx: 0,
        vy: 0,
        r: 1.5,
      })),
      butterflyTrail: Array.from({ length: 6 }, () => ({
        x: 64,
        y: 16,
        age: 9,
      })),
    };
    let nextParticleSlot = 0;
    let nextDustSlot = 0;
    let nextTrailSlot = 0;
    let trailFrameToggle = 0;

    const getPalette = () => (isDark ? DARK_PALETTE : LIGHT_PALETTE);

    const refreshTrackRect = () => {
      trackRect = track.getBoundingClientRect();
    };

    const scanTaskbarToys = () => {
      const headerEl = headerRef.current;
      if (!headerEl) return;
      const headerRect = headerEl.getBoundingClientRect();
      if (headerRect.width < 120) return;

      const found: TaskbarToyRect[] = [];
      toyElements.clear();
      const nodes = headerEl.querySelectorAll<HTMLElement>('[data-cat-toy]');
      nodes.forEach((el) => {
        if (!el.isConnected) return;
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) return;
        const id = el.dataset.catToy || 'toy';
        toyElements.set(id, el);
        found.push({
          id,
          centerX: r.left - headerRect.left + r.width / 2,
        });
      });
      engine.setToys(found);
    };

    const triggerToyNudge = (toyId: string) => {
      const el = toyElements.get(toyId);
      if (!el || !el.isConnected) {
        toyElements.delete(toyId);
        scanTaskbarToys();
        return;
      }
      el.classList.remove('cat-toy-nudge');
      void el.offsetWidth;
      el.classList.add('cat-toy-nudge');
    };

    const spawnParticles = (preferHearts = false) => {
      const count = 3;
      for (let i = 0; i < count; i++) {
        const p = fx.particles[nextParticleSlot];
        nextParticleSlot = (nextParticleSlot + 1) % fx.particles.length;
        p.age = i * 0.1;
        p.life = 0.88;
        p.ox = (i - 1) * 9.5;
        p.oy = i === 1 ? 26 : 21;
        p.vx = (i - 1) * 3.2;
        p.vy = 13 + (i === 1 ? 3 : 0);
        p.kind = preferHearts || i === 1 ? 'heart' : 'sparkle';
      }
    };

    const spawnPurrNote = () => {
      const p = fx.particles[nextParticleSlot];
      nextParticleSlot = (nextParticleSlot + 1) % fx.particles.length;
      p.age = 0;
      p.life = 1.05;
      p.ox = (nextParticleSlot % 2 === 0 ? 1 : -1) * 11;
      p.oy = 24;
      p.vx = (nextParticleSlot % 2 === 0 ? 1 : -1) * 5;
      p.vy = 15;
      p.kind = 'note';
    };

    const spawnDust = (kind: 'step' | 'land', facing: number) => {
      const dir = facing >= 0 ? 1 : -1;
      const count = kind === 'land' ? 5 : 2;
      for (let i = 0; i < count; i++) {
        const d = fx.dustPuffs[nextDustSlot];
        nextDustSlot = (nextDustSlot + 1) % fx.dustPuffs.length;
        d.age = 0;
        if (kind === 'land') {
          const spread = (i - (count - 1) / 2) * 5.2;
          d.life = 0.48 + (i % 2) * 0.08;
          d.x = PIXEL_W / 2 + spread;
          d.y = GROUND_Y - 1;
          d.vx = spread * 2.6;
          d.vy = -8 - Math.abs(i % 3) * 2.5;
          d.r = 2.0 - (i % 2) * 0.35;
        } else {
          d.life = 0.34;
          d.x = PIXEL_W / 2 - dir * (9 + i * 3.5);
          d.y = GROUND_Y - 1;
          d.vx = -dir * (10 + i * 4);
          d.vy = -5 - i * 2;
          d.r = 1.5;
        }
      }
    };

    const updateBenchmark = (pose: KonyaraPose, isStatic = false) => {
      const metrics = getPacerMetrics(pacer);
      const snapshot: GhibliCatBenchmarkSnapshot = {
        targetFps: CAT_TARGET_FPS,
        measuredFps: isStatic ? 0 : metrics.measuredFps,
        intervalMsAvg: isStatic ? 0 : metrics.intervalMsAvg,
        intervalMsStdDev: isStatic ? 0 : metrics.intervalMsStdDev,
        renderedFrames: isStatic ? 1 : pacer.renderedFrames,
        skippedTicks: isStatic ? 0 : pacer.skippedTicks,
        currentState: pose.state,
        statesVisited: pose.statesVisited,
        iconNudges: pose.iconNudges,
        xPx: Number(pose.xPx.toFixed(1)),
        minXPx: Number(pose.minXPx.toFixed(1)),
        maxXPx: Number(pose.maxXPx.toFixed(1)),
        travelSpanPx: Number((pose.maxXPx - pose.minXPx).toFixed(1)),
        stageWidth,
        glitches: pose.glitches,
      };
      window.__ghibliCatBenchmark = snapshot;
      return snapshot;
    };

    const renderStaticFrame = (nowMs: number) => {
      const pose = engine.getStaticReducedMotionPose();
      // Reset floating FX for calm reduced-motion display
      for (let i = 0; i < fx.particles.length; i++) fx.particles[i].age = 9;
      for (let i = 0; i < fx.dustPuffs.length; i++) fx.dustPuffs[i].age = 9;
      for (let i = 0; i < fx.butterflyTrail.length; i++) fx.butterflyTrail[i].age = 9;

      const stageLeftPx = Math.round(pose.xPx - cfg.displayW / 2);
      stage.style.transform = `translate3d(${stageLeftPx}px, 0, 0)`;
      render8BitCatFrame(ctx, surface, pose, nowMs, fx, getPalette(), cfg.displayScale, isDark);

      const snapshot = updateBenchmark(pose, true);
      track.dataset.catFps = '0';
      track.dataset.catFrames = String(snapshot.renderedFrames);
      setMascotState(pose.state);
    };

    scanTaskbarToys();

    // Drag & tap gesture state (kept in local closure for zero React re-renders)
    let disposed = false;
    let activePointerId: number | null = null;
    let dragStartX = 0;
    let dragStartY = 0;
    let isDragging = false;
    let lastReportedState: KonyaraState = 'walk';
    let lastHoverSummonAt = 0;
    let lastGazeUpdateAt = 0;

    const computeLiftPx = (clientY: number) =>
      Math.max(0, Math.min(28, 16 + (dragStartY - clientY) * 0.45));

    const safeReleaseDrag = () => {
      const pid = activePointerId;
      activePointerId = null;
      if (pid !== null) {
        try {
          if (hitbox.hasPointerCapture(pid)) {
            hitbox.releasePointerCapture(pid);
          }
        } catch {
          // Ignore already-released capture errors
        }
      }
      if (isDragging) {
        isDragging = false;
        engine.endDrag();
        lastReportedState = 'drop_land';
        if (!disposed) setMascotState('drop_land');
      }
    };

    const handleHitboxPointerDown = (ev: PointerEvent) => {
      if (isReducedMotion) return;
      if (ev.pointerType === 'mouse' && ev.button !== 0) return;
      if (activePointerId !== null) return;
      ev.stopPropagation();
      refreshTrackRect();
      activePointerId = ev.pointerId;
      dragStartX = ev.clientX;
      dragStartY = ev.clientY;
      isDragging = false;
      try {
        hitbox.setPointerCapture(ev.pointerId);
      } catch {
        // Pointer capture may fail in synthetic events; drag still completes safely
      }
    };

    const handleHitboxPointerMove = (ev: PointerEvent) => {
      if (activePointerId !== ev.pointerId) return;
      const dx = ev.clientX - dragStartX;
      const dy = ev.clientY - dragStartY;
      const localX = ev.clientX - trackRect.left;
      const liftPx = computeLiftPx(ev.clientY);

      if (!isDragging && Math.hypot(dx, dy) > 8) {
        isDragging = true;
        engine.startDrag(localX, liftPx);
        lastReportedState = 'drag';
        setMascotState('drag');
      } else if (isDragging) {
        engine.updateDrag(localX, liftPx);
      }
    };

    const handleHitboxPointerUp = (ev: PointerEvent) => {
      if (activePointerId !== ev.pointerId) return;
      const pid = activePointerId;
      activePointerId = null;
      try {
        if (hitbox.hasPointerCapture(pid)) {
          hitbox.releasePointerCapture(pid);
        }
      } catch {
        // Ignore already-released capture errors
      }
      if (isDragging) {
        isDragging = false;
        engine.endDrag();
        lastReportedState = 'drop_land';
        setMascotState('drop_land');
      } else {
        engine.triggerPet();
        spawnParticles(true);
        spawnPurrNote();
        lastReportedState = 'pet';
        setMascotState('pet');
      }
    };

    const handleHitboxCancel = (ev: PointerEvent) => {
      if (activePointerId === null || ev.pointerId !== activePointerId) return;
      safeReleaseDrag();
    };
    const handleWindowBlur = () => safeReleaseDrag();

    hitbox.addEventListener('pointerdown', handleHitboxPointerDown);
    hitbox.addEventListener('pointermove', handleHitboxPointerMove);
    hitbox.addEventListener('pointerup', handleHitboxPointerUp);
    hitbox.addEventListener('pointercancel', handleHitboxCancel);
    hitbox.addEventListener('lostpointercapture', handleHitboxCancel);
    window.addEventListener('blur', handleWindowBlur);

    // Gaze tracking & toy summon on surrounding header/tabbar
    const headerEl = headerRef.current;

    const updateGazeFromPointer = (clientX: number, clientY: number) => {
      if (isReducedMotion) return;
      const eyeLineY = trackRect.top + (GROUND_Y - 16) * cfg.displayScale;
      engine.setLookTarget(clientX - trackRect.left, clientY - eyeLineY);
    };

    const handleWindowPointerMove = (ev: PointerEvent) => {
      if (variant !== 'desktop' || isReducedMotion || ev.pointerType === 'touch') return;
      const now = performance.now();
      if (now - lastGazeUpdateAt < 50) return;
      lastGazeUpdateAt = now;
      updateGazeFromPointer(ev.clientX, ev.clientY);
    };

    const handleHeaderPointerDown = (ev: PointerEvent) => {
      if (isReducedMotion) return;
      refreshTrackRect();
      updateGazeFromPointer(ev.clientX, ev.clientY);
      if (variant === 'mobile' || ev.pointerType === 'touch') {
        const target = (ev.target as HTMLElement | null)?.closest<HTMLElement>('[data-cat-toy]');
        const toyId = target?.dataset.catToy;
        if (toyId) {
          const now = performance.now();
          if (now - lastHoverSummonAt >= 4200) {
            lastHoverSummonAt = now;
            engine.summonToToy(toyId);
          }
        }
      }
    };

    const handleHeaderPointerOver = (ev: PointerEvent) => {
      if (isReducedMotion || variant === 'mobile') return;
      const target = (ev.target as HTMLElement | null)?.closest<HTMLElement>('[data-cat-toy]');
      if (!target) return;
      const now = performance.now();
      if (now - lastHoverSummonAt < 4200) return;
      lastHoverSummonAt = now;
      const toyId = target.dataset.catToy;
      if (toyId) engine.summonToToy(toyId);
    };

    window.addEventListener('pointermove', handleWindowPointerMove, { passive: true });
    headerEl?.addEventListener('pointerdown', handleHeaderPointerDown, { passive: true });
    headerEl?.addEventListener('pointerover', handleHeaderPointerOver, { passive: true });

    // Debug & automated verification hooks preserved
    window.__ghibliCatSetState = (next: KonyaraState) => {
      engine.forceState(next);
      lastReportedState = next;
      setMascotState(next);
      if (isReducedMotion) renderStaticFrame(performance.now());
    };
    window.__ghibliCatPet = () => {
      engine.triggerPet();
      spawnParticles(true);
      spawnPurrNote();
      lastReportedState = 'pet';
      setMascotState('pet');
      if (isReducedMotion) renderStaticFrame(performance.now());
    };

    const handleResize = () => {
      refreshTrackRect();
      const nextW = Math.max(240, Math.round(trackRect.width || window.innerWidth));
      if (nextW === stageWidth) return;
      stageWidth = nextW;
      engine.setStageWidth(stageWidth);
      scanTaskbarToys();
      if (isReducedMotion) renderStaticFrame(performance.now());
    };
    const ro = new ResizeObserver(handleResize);
    ro.observe(track);
    window.addEventListener('resize', handleResize, { passive: true });

    // Strictly 24 FPS Render Loop (skipped completely when prefers-reduced-motion: reduce)
    let rafId = 0;
    let lastDomAttrSync = 0;

    const stepAndRender = (nowMs: number) => {
      for (const el of toyElements.values()) {
        if (!el.isConnected) {
          scanTaskbarToys();
          break;
        }
      }
      const { pose, nudgedToyId, sparkleEvent, dustEvent, purrNoteEvent } =
        engine.step(CAT_FIXED_DT);

      if (nudgedToyId) triggerToyNudge(nudgedToyId);
      if (sparkleEvent) spawnParticles(false);
      if (dustEvent) spawnDust(dustEvent, pose.facing);
      if (purrNoteEvent) spawnPurrNote();

      for (let i = 0; i < fx.particles.length; i++) {
        if (fx.particles[i].age < fx.particles[i].life + 0.1) {
          fx.particles[i].age += CAT_FIXED_DT;
        }
      }
      for (let i = 0; i < fx.dustPuffs.length; i++) {
        const d = fx.dustPuffs[i];
        if (d.age < d.life) {
          d.age += CAT_FIXED_DT;
          d.x += d.vx * CAT_FIXED_DT;
          d.y += d.vy * CAT_FIXED_DT;
        }
      }
      for (let i = 0; i < fx.butterflyTrail.length; i++) {
        if (fx.butterflyTrail[i].age < 0.6) {
          fx.butterflyTrail[i].age += CAT_FIXED_DT;
        }
      }

      if (pose.state !== lastReportedState) {
        lastReportedState = pose.state;
        setMascotState(pose.state);
      }

      // Snap stage translation to integer CSS pixels so the 8-bit pixel grid stays tack-sharp
      const stageLeftPx = Math.round(pose.xPx - cfg.displayW / 2);
      stage.style.transform = `translate3d(${stageLeftPx}px, 0, 0)`;

      const bfOut = render8BitCatFrame(
        ctx,
        surface,
        pose,
        nowMs,
        fx,
        getPalette(),
        cfg.displayScale,
        isDark
      );

      trailFrameToggle = (trailFrameToggle + 1) % 2;
      if (bfOut.bfVisible && trailFrameToggle === 0) {
        const slot = fx.butterflyTrail[nextTrailSlot];
        nextTrailSlot = (nextTrailSlot + 1) % fx.butterflyTrail.length;
        slot.x = bfOut.bfx;
        slot.y = bfOut.bfy;
        slot.age = 0;
      }

      const snapshot = updateBenchmark(pose, false);
      if (nowMs - lastDomAttrSync > 220) {
        lastDomAttrSync = nowMs;
        track.dataset.catFps = String(snapshot.measuredFps);
        track.dataset.catFrames = String(snapshot.renderedFrames);
      }
    };

    const tick = (nowMs: number) => {
      if (disposed || isReducedMotion) {
        rafId = 0;
        return;
      }
      rafId = window.requestAnimationFrame(tick);

      if (document.hidden) return;
      if (!stepFixedFpsPacer(pacer, nowMs)) return;

      stepAndRender(nowMs);
    };

    const startLoop = () => {
      if (rafId !== 0 || disposed || isReducedMotion) return;
      const startNow = performance.now();
      if (stepFixedFpsPacer(pacer, startNow)) {
        stepAndRender(startNow);
      }
      rafId = window.requestAnimationFrame(tick);
    };

    const stopLoop = () => {
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    // Live theme observation on `<html class="dark">` (ignores 'appearance-switching' churn)
    const themeObserver = new MutationObserver(() => {
      const nextDark = document.documentElement.classList.contains('dark');
      if (nextDark === isDark) return;
      isDark = nextDark;
      if (isReducedMotion) renderStaticFrame(performance.now());
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });

    // Reduced-motion media query subscription
    const handleReducedMotionChange = (ev: MediaQueryListEvent) => {
      isReducedMotion = ev.matches;
      if (isReducedMotion) {
        safeReleaseDrag();
        stopLoop();
        renderStaticFrame(performance.now());
      } else {
        startLoop();
      }
    };
    reducedMotionQuery.addEventListener('change', handleReducedMotionChange);

    if (isReducedMotion) {
      renderStaticFrame(performance.now());
    } else {
      startLoop();
    }

    return () => {
      disposed = true;
      stopLoop();
      safeReleaseDrag();
      ro.disconnect();
      themeObserver.disconnect();
      reducedMotionQuery.removeEventListener('change', handleReducedMotionChange);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('blur', handleWindowBlur);
      window.removeEventListener('pointermove', handleWindowPointerMove);
      hitbox.removeEventListener('pointerdown', handleHitboxPointerDown);
      hitbox.removeEventListener('pointermove', handleHitboxPointerMove);
      hitbox.removeEventListener('pointerup', handleHitboxPointerUp);
      hitbox.removeEventListener('pointercancel', handleHitboxCancel);
      hitbox.removeEventListener('lostpointercapture', handleHitboxCancel);
      headerEl?.removeEventListener('pointerdown', handleHeaderPointerDown);
      headerEl?.removeEventListener('pointerover', handleHeaderPointerOver);
      delete window.__ghibliCatBenchmark;
      delete window.__ghibliCatSetState;
      delete window.__ghibliCatPet;
    };
  }, [headerRef, variant]);

  return (
    <div
      ref={trackRef}
      data-glass-skip=""
      data-testid="taskbar-ghibli-cat"
      data-cat-variant={variant}
      data-cat-state={mascotState}
      data-cat-target-fps={CAT_TARGET_FPS}
      className={`pointer-events-none select-none absolute ${cfg.topClass} left-0 right-0 z-30 overflow-visible`}
      style={{ height: cfg.displayH }}
    >
      <div
        ref={stageRef}
        data-glass-skip=""
        className="pointer-events-none relative will-change-transform"
        style={{ width: cfg.displayW, height: cfg.displayH }}
      >
        <canvas
          ref={canvasRef}
          width={PIXEL_W}
          height={PIXEL_H}
          aria-hidden="true"
          data-glass-skip=""
          className="block pointer-events-none"
          style={{
            width: cfg.displayW,
            height: cfg.displayH,
            imageRendering: 'pixelated',
          }}
        />
        <button
          ref={hitboxRef}
          type="button"
          role="button"
          tabIndex={-1}
          aria-label="Pet or drag the taskbar cat"
          data-glass-skip=""
          className="pointer-events-auto touch-none cursor-grab active:cursor-grabbing select-none absolute bg-transparent border-0 p-0 focus:outline-none"
          style={{
            left: Math.round(cfg.displayW / 2 - cfg.hitW / 2),
            top: Math.max(0, Math.round(GROUND_Y * cfg.displayScale - (cfg.hitH - 4))),
            width: cfg.hitW,
            height: cfg.hitH,
          }}
        />
      </div>
    </div>
  );
};

export default TaskbarGhibliCat;

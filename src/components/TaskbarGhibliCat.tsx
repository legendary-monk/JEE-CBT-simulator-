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
  /** Reference to the top taskbar header container for icon toy detection and pointer reactions */
  headerRef: React.RefObject<HTMLElement | null>;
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

// Logical 8-bit pixel grid scaled 2x cleanly with image-rendering: pixelated.
// Zero WebGL context overhead — renders in <0.15ms per frame so the cat locks
// strictly to 18.0 FPS while freeing the GPU for 120 FPS page rendering.
const PIXEL_W = 96;
const PIXEL_H = 42;
const PIXEL_SCALE = 2;
const DISPLAY_W = PIXEL_W * PIXEL_SCALE; // 192px
const DISPLAY_H = PIXEL_H * PIXEL_SCALE; // 84px
const GROUND_Y = 36; // Logical pixel row aligned to the top specular rim of the glass taskbar

// 8-bit Ghibli Konyara Color Palette (RGBA bytes for fast ImageData blitting)
const PALETTE: readonly [number, number, number, number][] = [
  [0, 0, 0, 0],          // 0: transparent
  [29, 25, 23, 255],     // 1: sumi-ink pixel outline & pupils (#1d1917)
  [255, 252, 244, 255],  // 2: sunlit warm cream highlight (#fffcf4)
  [244, 234, 214, 255],  // 3: main Konyara warm cream coat (#f4ead6)
  [218, 204, 181, 255],  // 4: shaded far legs & belly shadow (#daccb5)
  [36, 32, 29, 255],     // 5: iconic solid charcoal-black ear (#24201d)
  [74, 67, 61, 255],     // 6: subtle charcoal ear highlight (#4a433d)
  [242, 168, 162, 255],  // 7: soft pink inner ear, blush, nose, toe-beans (#f2a8a2)
  [217, 102, 110, 255],  // 8: wide cozy yawn mouth (#d9666e)
  [244, 209, 120, 255],  // 9: woven straw hat base (#f4d178)
  [207, 164, 75, 255],   // 10: straw hat weave shading (#cfa44b)
  [224, 42, 52, 255],    // 11: vermilion hat ribbon & butterfly wings (#e02a34)
  [255, 118, 114, 255],  // 12: butterfly wing shimmer (#ff7672)
  [59, 130, 246, 255],   // 13: cozy sleep Z blue (#3b82f6)
  [245, 158, 11, 255],   // 14: play golden sparkle (#f59e0b)
  [244, 63, 94, 255],    // 15: petting pixel heart (#f43f5e)
  [255, 255, 255, 255],  // 16: eye sclera & shine (#ffffff)
  [28, 22, 18, 62],      // 17: soft taskbar contact shadow
  [184, 169, 146, 255],  // 18: deep warm coat shadow (#b8a992)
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
  bottomShadowColor?: number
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
        if (topHighlightColor !== undefined && dy < -ry * 0.35) {
          c = topHighlightColor;
        } else if (bottomShadowColor !== undefined && dy > ry * 0.42) {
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

const HEART_8BIT = [
  '.#.#.',
  '#####',
  '#####',
  '.###.',
  '..#..',
];

const SPARKLE_8BIT = [
  '..#..',
  '.###.',
  '#####',
  '.###.',
  '..#..',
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

interface SparkleParticle {
  age: number;
  ox: number;
  oy: number;
  kind: 'heart' | 'sparkle';
}

/**
 * Draws a crisp 8-bit pixel-art Studio Ghibli Konyara cat with realistic feline
 * anatomy, 4-beat walking gait, S-curve tail, black ear, straw hat, butterfly,
 * and expressive poses onto the 96x42 logical pixel buffer.
 */
function render8BitCatFrame(
  ctx: CanvasRenderingContext2D,
  surface: PixelSurface,
  pose: KonyaraPose,
  nowMs: number,
  particles: SparkleParticle[]
): void {
  const { cat, overlay, img } = surface;
  cat.fill(0);
  overlay.fill(0);

  const cx = PIXEL_W / 2; // 48
  const dir = pose.facing >= 0 ? 1 : -1;
  const jumpPx = Math.round(pose.jumpOffsetPx * 0.52);
  const ground = GROUND_Y;
  const baseY = ground - jumpPx;

  // Helper to mirror local sprite coordinates around cat center cx
  const lx = (x: number) => cx + x * dir;

  // 1. Soft 8-bit taskbar contact shadow directly on the rim (unoutlined)
  const airRatio = Math.max(0.45, 1 - jumpPx / 16);
  const shadowRx =
    pose.state === 'sleep' || pose.state === 'roll_yawn'
      ? 13
      : pose.state === 'stretch'
        ? 15
        : pose.state === 'crouch'
          ? 12.5
          : 10.5 * airRatio;
  fillEllipseBuf(overlay, cx, ground + 1.2, shadowRx, 1.5, C_SHADOW);

  // Helper: draw an articulated 2-segment feline leg (upper -> knee -> paw)
  const drawArticulatedLeg = (
    hipX: number,
    hipY: number,
    pawX: number,
    pawY: number,
    kneeBendForward: number,
    color: number,
    isFront: boolean
  ) => {
    const midX = (hipX + pawX) * 0.5 + kneeBendForward * dir;
    const midY = (hipY + pawY) * 0.5 - (isFront ? 0.5 : 0.9);
    drawCapsuleBuf(cat, hipX, hipY, midX, midY, 1.45, color);
    drawCapsuleBuf(cat, midX, midY, pawX, pawY, 1.25, color);
    // Cute rounded paw pad
    fillEllipseBuf(cat, pawX + 0.6 * dir, pawY, 1.5, 1.15, color);
  };

  // Helper: draw 6-segment S-curve dynamic feline tail
  const drawCurvedTail = (
    rootX: number,
    rootY: number,
    style: 'upright' | 'stalk' | 'pounce' | 'stretch' | 'sleep' | 'sit'
  ) => {
    const segs = 6;
    let px = rootX;
    let py = rootY;
    const sway = Math.sin(pose.tailPhase);
    const sway2 = Math.cos(pose.tailPhase * 1.4);

    for (let i = 1; i <= segs; i++) {
      const t = i / segs;
      let dx = 0;
      let dy = 0;

      if (style === 'upright') {
        // Confident feline question-mark "?" hook waving cheerfully
        dx = (-1.6 + t * 1.25 + sway * (0.45 + t * 0.85)) * dir;
        dy = -2.25 + t * 0.55;
      } else if (style === 'stalk') {
        // Low sleek stalking tail with rapid snapping tip!
        dx = (-2.3 + sway * (t > 0.5 ? 0.85 : 0.25)) * dir;
        dy = 0.2 - t * 0.8 + sway2 * (t * 0.95);
      } else if (style === 'pounce') {
        // Trailing rudder tail streaming behind during leap
        dx = -2.5 * dir;
        dy = -0.35 + Math.sin(pose.tailPhase + t * 2) * 0.55;
      } else if (style === 'stretch') {
        // Proud high arched tail during big stretch
        dx = (-1.1 + t * 1.5 + sway * 0.4) * dir;
        dy = -2.5 + t * 0.8;
      } else if (style === 'sleep') {
        // Curled snugly around the body loaf
        dx = (t < 0.5 ? -1.4 : 1.7) * dir;
        dy = t < 0.5 ? 0.8 : 0.2;
      } else {
        // Seated gentle sweep along the rim
        dx = (-1.8 + sway * (0.35 + t * 0.6)) * dir;
        dy = -0.65 - t * 1.15;
      }

      const nx = px + dx;
      const ny = py + dy;
      const radius = 1.45 - t * 0.3;
      drawCapsuleBuf(cat, px, py, nx, ny, radius, t > 0.72 ? C_CREAM_HI : C_CREAM);
      px = nx;
      py = ny;
    }
  };

  // Helper: draw Konyara's iconic round pixel head + solid black ear + cream ear
  // Returns eye/face anchor for crisp post-outline detail pass
  interface FaceSpec {
    hx: number;
    hy: number;
    rx: number;
    ry: number;
    eyeMode: 'open' | 'sleep' | 'happy' | 'alert' | 'blink' | 'curious';
    yawn: number;
    facingLookX: number;
    facingLookY: number;
    upsideDown?: boolean;
    hatVisible?: boolean;
    blush?: boolean;
  }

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

    // Back/far cream ear (behind head silhouette)
    const farEarBaseX = hx - 3.6 * dir;
    const farEarBaseY = hy + upSign * (ry - 1.2);
    const farEarTipX = farEarBaseX + (-1.9 - earFlatten * 1.6) * dir;
    const farEarTipY = farEarBaseY + upSign * (4.6 - earFlatten * 1.5);
    fillTriangleBuf(
      cat,
      farEarBaseX - 2.1 * dir,
      farEarBaseY,
      farEarBaseX + 1.8 * dir,
      farEarBaseY,
      farEarTipX,
      farEarTipY,
      C_CREAM_SH
    );

    // Main round mochi head
    fillEllipseBuf(cat, hx, hy, rx, ry, C_CREAM, C_CREAM_HI, C_CREAM_SH);

    // Signature Konyara SOLID CHARCOAL-BLACK front ear!
    const blkBaseX = hx + 2.3 * dir;
    const blkBaseY = hy + upSign * (ry - 1.4);
    const blkTipX = blkBaseX + (1.4 - earFlatten * 2.2 + earTwitchAmt * 1.4) * dir;
    const blkTipY = blkBaseY + upSign * (5.1 - earFlatten * 1.7 - Math.abs(earTwitchAmt) * 0.6);
    fillTriangleBuf(
      cat,
      blkBaseX - 2.3 * dir,
      blkBaseY + upSign * -0.4,
      blkBaseX + 2.2 * dir,
      blkBaseY + upSign * -0.2,
      blkTipX,
      blkTipY,
      C_BLACK_EAR
    );
    // Subtle 8-bit charcoal rim gleam inside the black ear
    setBufPx(cat, (blkBaseX + blkTipX) * 0.5, (blkBaseY + blkTipY) * 0.5, C_BLACK_HI);
  };

  let faceSpec: FaceSpec = {
    hx: lx(8),
    hy: baseY - 12,
    rx: 6.2,
    ry: 5.3,
    eyeMode: 'open',
    yawn: 0,
    facingLookX: dir,
    facingLookY: 0,
  };

  // Optional pink toe-bean coordinates to paint after the outline pass
  const toeBeans: [number, number][] = [];
  // Optional straw hat coordinates to paint on top of the head
  let strawHat: { x: number; y: number; scale: number; tilt: number } | null = null;
  // Optional inner pink ear dot
  let creamInnerEarDot: [number, number] | null = null;

  // =========================================================================
  // 2. POSE CHOREOGRAPHY — 11 DISTINCT, ANATOMICALLY DETAILED FELINE STATES
  // =========================================================================
  const st = pose.state;

  if (st === 'sleep') {
    // Cozy breathing Konyara loaf tucked neatly on the taskbar rim
    const breath = Math.sin(pose.stateTime * 2.4) * 0.55;
    const loafY = baseY - 4.8 + breath * 0.4;
    drawCurvedTail(lx(-9.5), baseY - 2.5, 'sleep');
    fillEllipseBuf(cat, lx(-1.5), loafY, 10.6, 5.2 - breath * 0.35, C_CREAM, C_CREAM_HI, C_CREAM_SH);
    // Tucked paws under chest
    fillEllipseBuf(cat, lx(4.5), baseY - 1.1, 2.3, 1.2, C_CREAM_SH);
    fillEllipseBuf(cat, lx(8.2), baseY - 1.1, 2.1, 1.2, C_CREAM);

    const hx = lx(7.4);
    const hy = baseY - 5.8 + breath * 0.35;
    drawHeadOnCatBuf(hx, hy, 5.8, 4.7, 0.35, 0);
    faceSpec = {
      hx,
      hy,
      rx: 5.8,
      ry: 4.7,
      eyeMode: 'sleep',
      yawn: 0,
      facingLookX: dir,
      facingLookY: 0,
      blush: true,
    };
  } else if (st === 'roll_yawn') {
    // Iconic Studio Ghibli Konyara back-roll with 4 raised paws, pink toe-beans & wide yawn!
    const breath = Math.sin(pose.stateTime * 2.8) * 0.45;
    const kick = Math.sin(pose.stateTime * 5.2) * 0.9;
    const bodyY = baseY - 5.6 + breath * 0.3;

    // Curled tail resting behind
    drawCapsuleBuf(cat, lx(-10), baseY - 2.2, lx(-14.5), baseY - 4.8 + kick * 0.4, 1.35, C_CREAM);
    // Plump back-rolled torso
    fillEllipseBuf(cat, lx(-1.2), bodyY, 10.2, 5.5, C_CREAM, C_CREAM_HI, C_CREAM_SH);

    // 4 cute stubby paws lifted skyward showing tiny pink toe-beans!
    const pawPts: [number, number][] = [
      [lx(-6.8), baseY - 11.4 + kick * 0.5],
      [lx(-3.4), baseY - 12.2 - kick * 0.5],
      [lx(1.2), baseY - 12.1 + kick * 0.6],
      [lx(4.3), baseY - 11.3 - kick * 0.4],
    ];
    for (let i = 0; i < pawPts.length; i++) {
      const [px, py] = pawPts[i];
      const basePawY = bodyY - 2.6;
      const col = i === 0 || i === 2 ? C_CREAM_SH : C_CREAM;
      drawCapsuleBuf(cat, px, basePawY, px, py, 1.35, col);
      toeBeans.push([px, py - 0.3]);
    }

    // Head resting comfortably tilted back for a big cozy yawn
    const hx = lx(8.6);
    const hy = baseY - 5.6 - pose.yawnAmount * 0.7;
    drawHeadOnCatBuf(hx, hy, 5.9, 5.0, 0.25, pose.earTwitch);
    faceSpec = {
      hx,
      hy,
      rx: 5.9,
      ry: 5.0,
      eyeMode: pose.yawnAmount > 0.2 ? 'happy' : 'sleep',
      yawn: pose.yawnAmount,
      facingLookX: dir,
      facingLookY: -1,
      blush: true,
    };
  } else if (st === 'stretch') {
    // Classic real-cat big front-paw stretch: chest low on rim, rump hoisted high, arched spine!
    const u = Math.min(1, pose.stateTime / Math.max(0.1, pose.stateDuration));
    const amt = Math.sin(u * Math.PI);

    // Proud tall curled tail from high rump
    const rumpX = lx(-7.8);
    const rumpY = baseY - 10.5 - amt * 2.4;
    drawCurvedTail(rumpX - 2.4 * dir, rumpY - 0.6, 'stretch');

    // Hind legs planted firmly straight
    drawArticulatedLeg(rumpX - 1.5 * dir, rumpY + 2.5, lx(-9.6), baseY - 1.0, -0.8, C_CREAM_SH, false);
    drawArticulatedLeg(rumpX + 0.8 * dir, rumpY + 2.5, lx(-6.8), baseY - 1.0, -0.5, C_CREAM, false);

    // Arched diagonal feline spine (high rump -> low stretched chest)
    const chestX = lx(4.6 + amt * 1.4);
    const chestY = baseY - 5.8 + amt * 2.1;
    drawCapsuleBuf(cat, rumpX, rumpY, chestX, chestY, 4.3, C_CREAM);
    fillEllipseBuf(cat, rumpX, rumpY + 0.3, 5.2, 4.5, C_CREAM, C_CREAM_HI, C_CREAM_SH);
    fillEllipseBuf(cat, chestX, chestY, 4.8, 3.8, C_CREAM, C_CREAM_HI, C_CREAM_SH);

    // Front paws slid far forward on the taskbar rim!
    const reachX = lx(12.2 + amt * 3.8);
    drawCapsuleBuf(cat, chestX + 1.5 * dir, chestY + 1.0, reachX - 1.4 * dir, baseY - 1.0, 1.25, C_CREAM_SH);
    drawCapsuleBuf(cat, chestX + 2.2 * dir, chestY + 1.4, reachX, baseY - 1.0, 1.35, C_CREAM);

    const hx = lx(7.8 + amt * 1.2);
    const hy = baseY - 9.0 + amt * 1.5;
    drawHeadOnCatBuf(hx, hy, 5.7, 4.8, 0.2 * amt, pose.earTwitch);
    faceSpec = {
      hx,
      hy,
      rx: 5.7,
      ry: 4.8,
      eyeMode: amt > 0.45 ? 'happy' : 'open',
      yawn: amt > 0.55 ? (amt - 0.55) * 1.3 : 0,
      facingLookX: dir,
      facingLookY: 0,
      blush: true,
    };
  } else if (st === 'crouch') {
    // Real feline stalking crouch: flattened chest, radar ears back, rapid hind butt-wiggle!
    const wig = pose.wiggleOffset * 1.6;
    const rumpX = lx(-7.2) + wig * 0.45;
    const rumpY = baseY - 7.0 + Math.abs(wig) * 0.45;
    const chestX = lx(4.0);
    const chestY = baseY - 4.7;

    drawCurvedTail(rumpX - 2.6 * dir, rumpY + 0.6, 'stalk');

    // Coiled hind legs shifting left-right with authentic butt-wiggle!
    drawArticulatedLeg(rumpX - 1.2 * dir, rumpY + 1.8, lx(-8.8) - wig * 0.4, baseY - 1.0, -1.6, C_CREAM_SH, false);
    drawArticulatedLeg(rumpX + 1.0 * dir, rumpY + 2.0, lx(-5.8) + wig * 0.5, baseY - 1.0, -1.8, C_CREAM, false);

    // Sleek low crouched hunter torso
    drawCapsuleBuf(cat, rumpX, rumpY, chestX, chestY, 4.2, C_CREAM);
    fillEllipseBuf(cat, lx(-1.4), baseY - 5.8, 9.2, 4.3, C_CREAM, C_CREAM_HI, C_CREAM_SH);

    // Front paws tucked tightly under shoulders ready to spring
    drawArticulatedLeg(chestX + 0.4 * dir, chestY + 1.5, lx(6.8), baseY - 1.0, 1.2, C_CREAM_SH, true);
    drawArticulatedLeg(chestX + 1.6 * dir, chestY + 1.6, lx(8.6), baseY - 1.0, 1.5, C_CREAM, true);

    const hx = lx(9.0);
    const hy = baseY - 7.8;
    drawHeadOnCatBuf(hx, hy, 5.9, 4.9, 0.72, pose.earTwitch);
    faceSpec = {
      hx,
      hy,
      rx: 5.9,
      ry: 4.9,
      eyeMode: 'alert',
      yawn: 0,
      facingLookX: dir,
      facingLookY: -0.3,
    };
  } else if (st === 'pounce') {
    // 3-phase ballistic feline leap: stretched airborne arc -> cushioned squat landing
    const u = Math.min(1, pose.stateTime / Math.max(0.1, pose.stateDuration));
    const isAirborne = u < 0.74;
    const pitch = isAirborne ? (0.38 - u) * 7.5 : 0; // rises up, then noses downward onto target

    const rumpX = lx(-7.2);
    const rumpY = baseY - 8.2 + pitch * 0.55;
    const chestX = lx(4.6);
    const chestY = baseY - 8.8 - pitch * 0.55;

    drawCurvedTail(rumpX - 2.6 * dir, rumpY + 0.2, 'pounce');

    if (isAirborne) {
      // Back legs kicked far behind, front paws reaching forward to catch!
      drawCapsuleBuf(cat, rumpX, rumpY + 1.4, lx(-13.8), rumpY + 4.8, 1.3, C_CREAM_SH);
      drawCapsuleBuf(cat, rumpX + 1.2 * dir, rumpY + 1.8, lx(-12.2), rumpY + 5.6, 1.35, C_CREAM);
      drawCapsuleBuf(cat, chestX, chestY + 1.2, lx(12.2), chestY + 3.4, 1.25, C_CREAM_SH);
      drawCapsuleBuf(cat, chestX + 1.2 * dir, chestY + 1.6, lx(13.8), chestY + 2.4, 1.35, C_CREAM);
    } else {
      // Soft springy landing squat on taskbar rim
      drawArticulatedLeg(rumpX, rumpY + 2.2, lx(-8.4), baseY - 1.0, -1.5, C_CREAM_SH, false);
      drawArticulatedLeg(rumpX + 1.6 * dir, rumpY + 2.2, lx(-5.8), baseY - 1.0, -1.5, C_CREAM, false);
      drawArticulatedLeg(chestX, chestY + 2.2, lx(6.8), baseY - 1.0, 1.4, C_CREAM_SH, true);
      drawArticulatedLeg(chestX + 1.6 * dir, chestY + 2.2, lx(8.8), baseY - 1.0, 1.6, C_CREAM, true);
    }

    // Elongated athletic mid-leap torso
    drawCapsuleBuf(cat, rumpX, rumpY, chestX, chestY, 4.3, C_CREAM);
    fillEllipseBuf(cat, (rumpX + chestX) * 0.5, (rumpY + chestY) * 0.5, 8.6, 4.3, C_CREAM, C_CREAM_HI, C_CREAM_SH);

    const hx = lx(9.6);
    const hy = chestY - 2.6;
    drawHeadOnCatBuf(hx, hy, 5.8, 4.9, 0.3, 0);
    faceSpec = {
      hx,
      hy,
      rx: 5.8,
      ry: 4.9,
      eyeMode: 'alert',
      yawn: 0,
      facingLookX: dir,
      facingLookY: isAirborne ? -0.5 : 0.3,
    };
  } else if (
    st === 'play' ||
    st === 'watch' ||
    st === 'groom' ||
    st === 'hat' ||
    st === 'pet'
  ) {
    // Expressive seated feline silhouette (upright haunches, curved tail, dynamic front paws)
    const sitBounce = st === 'pet' ? Math.sin(pose.stateTime * 15) * 0.7 : 0;
    const bodyY = baseY - 7.8 - sitBounce;

    drawCurvedTail(lx(-6.6), baseY - 2.5, st === 'pet' ? 'upright' : 'sit');

    // Rounded seated haunches & upright pear-shaped chest
    fillEllipseBuf(cat, lx(-2.4), baseY - 5.4, 6.2, 4.7, C_CREAM, C_CREAM_HI, C_CREAM_SH);
    fillEllipseBuf(cat, lx(1.4), bodyY, 5.7, 5.9, C_CREAM, C_CREAM_HI, C_CREAM_SH);
    // Tucked back paw visible on ground
    fillEllipseBuf(cat, lx(-4.2), baseY - 1.1, 2.3, 1.25, C_CREAM_SH);

    // Front paws tailored to each seated behavior
    if (st === 'play') {
      // Alternating lively paw swipes batting at taskbar icons!
      const swipeA = Math.max(0, Math.sin(pose.pawBatPhase));
      const swipeB = Math.max(0, Math.sin(pose.pawBatPhase + Math.PI));
      // Supporting / secondary paw
      drawCapsuleBuf(
        cat,
        lx(3.6),
        baseY - 6.6,
        lx(5.8 + swipeB * 4.4),
        baseY - 1.2 - swipeB * 6.8,
        1.3,
        C_CREAM_SH
      );
      // Primary batting paw reaching forward & up!
      drawCapsuleBuf(
        cat,
        lx(4.6),
        baseY - 7.2,
        lx(7.2 + swipeA * 6.2),
        baseY - 1.3 - swipeA * 9.5,
        1.4,
        C_CREAM
      );
      if (swipeA > 0.55) {
        toeBeans.push([lx(7.2 + swipeA * 6.2), baseY - 1.3 - swipeA * 9.5]);
      }
    } else if (st === 'groom') {
      // Iconic cat paw-lick & ear-wash gesture!
      const wash = Math.sin(pose.pawBatPhase);
      // Left front paw resting neatly on rim
      drawCapsuleBuf(cat, lx(3.2), baseY - 6.4, lx(4.6), baseY - 1.1, 1.3, C_CREAM_SH);
      // Right front paw lifted to cheek & ear rhythmically
      const pawX = lx(5.6 + Math.cos(pose.pawBatPhase) * 1.4);
      const pawY = baseY - 11.8 + wash * 2.3;
      drawCapsuleBuf(cat, lx(4.4), baseY - 7.2, pawX, pawY, 1.35, C_CREAM);
      toeBeans.push([pawX, pawY]);
    } else if (st === 'hat') {
      // Konyara peeking under the giant straw hat & tapping the brim with one paw!
      const lift = Math.max(0, Math.sin(pose.pawBatPhase));
      drawCapsuleBuf(cat, lx(3.2), baseY - 6.4, lx(4.8), baseY - 1.1, 1.3, C_CREAM_SH);
      drawCapsuleBuf(
        cat,
        lx(4.6),
        baseY - 7.0,
        lx(6.4 + lift * 1.8),
        baseY - 12.2 - lift * 4.2,
        1.35,
        C_CREAM
      );
    } else {
      // Neat upright seated paws ('watch', 'pet')
      drawCapsuleBuf(cat, lx(2.8), baseY - 6.2, lx(4.4), baseY - 1.1, 1.3, C_CREAM_SH);
      drawCapsuleBuf(cat, lx(4.6), baseY - 6.4, lx(6.4), baseY - 1.1, 1.35, C_CREAM);
    }

    const headBobY = st === 'groom' ? Math.sin(pose.pawBatPhase) * 0.9 : 0;
    const hx = lx(2.6 + (st === 'play' ? 1.2 : 0));
    const hy = baseY - 15.2 - sitBounce + headBobY;
    drawHeadOnCatBuf(hx, hy, 6.2, 5.2, st === 'hat' ? 0.55 : 0.08, pose.earTwitch);
    creamInnerEarDot = [hx - 3.6 * dir, hy - 5.2];

    const bfDx = pose.butterflyX - pose.xPx;
    const bfDy = pose.butterflyY - 24;

    faceSpec = {
      hx,
      hy,
      rx: 6.2,
      ry: 5.2,
      eyeMode:
        st === 'pet'
          ? 'happy'
          : st === 'groom'
            ? Math.sin(pose.pawBatPhase * 0.5) > -0.2
              ? 'sleep'
              : 'open'
            : st === 'hat'
              ? 'curious'
              : pose.blinkAmount > 0.55
                ? 'blink'
                : 'open',
      yawn: 0,
      facingLookX: st === 'watch' ? Math.sign(bfDx || dir) : dir,
      facingLookY: st === 'watch' || st === 'hat' ? (bfDy > 0 ? -1 : 0) : 0,
      hatVisible: st === 'hat',
      blush: st === 'pet' || st === 'groom',
    };

    if (st === 'hat' && pose.hatWeight > 0.08) {
      strawHat = {
        x: hx - 0.6 * dir,
        y: hy - 5.0 - (1 - pose.hatWeight) * 9,
        scale: pose.hatWeight,
        tilt: Math.sin(pose.pawBatPhase) * 0.8,
      };
    }
  } else {
    // =========================================================================
    // DEFAULT / 'walk': AUTHENTIC 4-BEAT DIRECT-REGISTERING FELINE WALK & TROT
    // Phase sequence: Back-Left (0) -> Front-Left (0.5π) -> Back-Right (π) -> Front-Right (1.5π)
    // =========================================================================
    const gp = pose.gaitPhase;
    const strideAmt = 3.2 + pose.gaitSpeedRatio * 2.5; // dynamic stride length matching speed
    const liftAmt = 2.0 + pose.gaitSpeedRatio * 1.4;   // crisp paw lift during swing phase

    // Subtle feline shoulder & hip alternation (spine flows smoothly without hopping)
    const hipBob = Math.sin(gp) * 0.7;
    const shoulderBob = Math.sin(gp + Math.PI * 0.65) * 0.7;

    const rumpX = lx(-6.8);
    const rumpY = baseY - 9.4 + hipBob;
    const chestX = lx(4.6);
    const chestY = baseY - 9.6 + shoulderBob;

    // Helper computing foot X/Y for a single feline leg at a given gait phase offset
    const evalFoot = (anchorX: number, phaseOffset: number, isFront: boolean) => {
      const ph = gp + phaseOffset;
      const swing = Math.sin(ph);
      const lift = Math.max(0, Math.cos(ph)); // lifted during forward swing, flat on rim during stance!
      const fx = anchorX + swing * strideAmt * dir;
      const fy = baseY - 1.0 - lift * liftAmt;
      // Knees bend authentically: front elbows/wrists flex forward, hind hocks flex backward
      const kneeBend = isFront ? 1.1 + lift * 1.0 : -1.2 + swing * 0.6;
      return { fx, fy, kneeBend };
    };

    // 1. Far legs (shaded #daccb5) drawn BEFORE torso for authentic depth
    const backLeft = evalFoot(lx(-6.6), 0, false);
    const frontLeft = evalFoot(lx(4.4), Math.PI * 0.5, true);
    drawArticulatedLeg(rumpX - 0.8 * dir, rumpY + 2.2, backLeft.fx, backLeft.fy, backLeft.kneeBend, C_CREAM_SH, false);
    drawArticulatedLeg(chestX - 0.6 * dir, chestY + 2.2, frontLeft.fx, frontLeft.fy, frontLeft.kneeBend, C_CREAM_SH, true);

    // 2. Dynamic S-curve "?" upright happy tail
    drawCurvedTail(rumpX - 2.6 * dir, rumpY - 0.8, 'upright');

    // 3. Sleek supple feline torso (slightly arched back, tapered waist)
    drawCapsuleBuf(cat, rumpX, rumpY, chestX, chestY, 4.3, C_CREAM);
    fillEllipseBuf(cat, lx(-1.2), baseY - 9.6 + (hipBob + shoulderBob) * 0.5, 8.8, 4.6, C_CREAM, C_CREAM_HI, C_CREAM_SH);

    // 4. Near legs (bright cream #f4ead6) drawn OVER torso lower flank!
    const backRight = evalFoot(lx(-6.2), Math.PI, false);
    const frontRight = evalFoot(lx(5.0), Math.PI * 1.5, true);
    drawArticulatedLeg(rumpX + 0.8 * dir, rumpY + 2.4, backRight.fx, backRight.fy, backRight.kneeBend, C_CREAM, false);
    drawArticulatedLeg(chestX + 0.8 * dir, chestY + 2.4, frontRight.fx, frontRight.fy, frontRight.kneeBend, C_CREAM, true);

    // 5. Stabilized feline head held forward & alert
    const hx = lx(9.2);
    const hy = baseY - 13.4 + shoulderBob * 0.35;
    drawHeadOnCatBuf(hx, hy, 5.9, 5.0, 0.05, pose.earTwitch);
    creamInnerEarDot = [hx - 3.6 * dir, hy - 4.9];

    faceSpec = {
      hx,
      hy,
      rx: 5.9,
      ry: 5.0,
      eyeMode: pose.blinkAmount > 0.55 ? 'blink' : 'open',
      yawn: 0,
      facingLookX: dir,
      facingLookY: 0,
    };
  }

  // =========================================================================
  // 3. AUTOMATIC 1PX SUMI-INK 8-BIT PIXEL OUTLINE PASS OVER CAT SILHOUETTE
  // =========================================================================
  // Writes crisp #1d1917 pixels into `overlay` wherever an empty pixel touches
  // a filled pixel in `cat` (4-connected NES/GBC outline style).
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
  // 4. INTERIOR FACIAL DETAILS, PINK TOE-BEANS & WOVEN STRAW HAT (CRISP 8-BIT)
  // =========================================================================
  if (creamInnerEarDot) {
    setBufPx(overlay, creamInnerEarDot[0], creamInnerEarDot[1], C_PINK);
  }

  // Paint pink pixel toe-beans on lifted paws
  for (const [bx, by] of toeBeans) {
    setBufPx(overlay, bx, by, C_PINK);
  }

  // Face rendering (anchored to faceSpec.hx / hy, offset forward in facing direction)
  const faceX = faceSpec.hx + 1.5 * dir;
  const faceY = faceSpec.hy + 0.2;
  const leftEyeX = faceX - 2.3 * dir;
  const rightEyeX = faceX + 2.3 * dir;
  const eyeY = faceY - 0.8;

  if (faceSpec.eyeMode === 'sleep') {
    // Peaceful sleeping closed-eye arcs
    for (const ex of [leftEyeX, rightEyeX]) {
      setBufPx(overlay, ex - 1, eyeY, C_INK);
      setBufPx(overlay, ex, eyeY + 1, C_INK);
      setBufPx(overlay, ex + 1, eyeY, C_INK);
    }
  } else if (faceSpec.eyeMode === 'happy') {
    // Joyful ^ ^ pixel arcs when petted or yawning
    for (const ex of [leftEyeX, rightEyeX]) {
      setBufPx(overlay, ex - 1, eyeY + 1, C_INK);
      setBufPx(overlay, ex, eyeY, C_INK);
      setBufPx(overlay, ex + 1, eyeY + 1, C_INK);
    }
  } else if (faceSpec.eyeMode === 'blink') {
    // Natural horizontal cat blink line
    for (const ex of [leftEyeX, rightEyeX]) {
      setBufPx(overlay, ex - 1, eyeY, C_INK);
      setBufPx(overlay, ex, eyeY, C_INK);
      setBufPx(overlay, ex + 1, eyeY, C_INK);
    }
  } else {
    // Expressive Konyara eyes (alert wide or half-lidded relaxed Ghibli eyes!)
    const lookDx = faceSpec.facingLookX >= 0 ? 1 : 0;
    const lookDy = faceSpec.facingLookY < -0.2 ? -1 : 0;
    for (const ex of [leftEyeX, rightEyeX]) {
      if (faceSpec.eyeMode === 'alert') {
        // Wide hunter eyes with bright catchlight!
        setBufPx(overlay, ex - 1, eyeY - 1, C_INK);
        setBufPx(overlay, ex, eyeY - 1, C_INK);
        setBufPx(overlay, ex + 1, eyeY - 1, C_INK);
        setBufPx(overlay, ex - 1, eyeY, C_WHITE);
        setBufPx(overlay, ex, eyeY, C_INK);
        setBufPx(overlay, ex + 1, eyeY, C_WHITE);
        setBufPx(overlay, ex - 1, eyeY + 1, C_INK);
        setBufPx(overlay, ex, eyeY + 1, C_INK);
        setBufPx(overlay, ex + 1, eyeY + 1, C_INK);
        setBufPx(overlay, ex + (dir > 0 ? 0 : 0), eyeY + lookDy, C_INK);
      } else {
        // Signature calm Ghibli half-lidded eyes with crisp pixel pupil
        setBufPx(overlay, ex - 1, eyeY - 1, C_INK);
        setBufPx(overlay, ex, eyeY - 1, C_INK);
        setBufPx(overlay, ex + 1, eyeY - 1, C_INK);
        setBufPx(overlay, ex - 1, eyeY, C_WHITE);
        setBufPx(overlay, ex, eyeY, C_WHITE);
        setBufPx(overlay, ex + 1, eyeY, C_WHITE);
        setBufPx(overlay, ex + (lookDx ? 0 : -1) + (dir > 0 ? 0 : 0), eyeY + lookDy, C_INK);
        setBufPx(overlay, ex, eyeY + 1, C_DEEP_SH);
      }
    }
  }

  // Cute pink nose & tiny mouth or wide cozy yawn
  const noseX = faceX + 0.2 * dir;
  const noseY = faceY + 0.9;
  setBufPx(overlay, noseX, noseY, C_PINK);

  if (faceSpec.yawn > 0.12) {
    const yr = 1.1 + faceSpec.yawn * 1.45;
    fillEllipseBuf(overlay, noseX, noseY + 1.8, yr * 0.9, yr, C_INK);
    fillEllipseBuf(overlay, noseX, noseY + 1.8, Math.max(0.5, yr * 0.55), Math.max(0.6, yr * 0.65), C_YAWN);
  } else {
    // Classic ":3" tiny cat mouth dot
    setBufPx(overlay, noseX - 0.5 * dir, noseY + 1.1, C_INK);
    setBufPx(overlay, noseX + 0.7 * dir, noseY + 1.1, C_INK);
  }

  // Rosy Ghibli cheek blush pixels
  if (faceSpec.blush || st === 'walk' || st === 'play') {
    setBufPx(overlay, faceX - 3.6 * dir, faceY + 1.0, C_PINK);
    setBufPx(overlay, faceX + 3.8 * dir, faceY + 1.0, C_PINK);
  }

  // Crisp 1px sumi-ink whiskers on left & right of cheeks
  drawLineBuf(overlay, faceX - 4.5 * dir, faceY + 0.3, faceX - 7.0 * dir, faceY - 0.2, C_INK);
  drawLineBuf(overlay, faceX - 4.5 * dir, faceY + 1.6, faceX - 6.8 * dir, faceY + 2.1, C_INK);
  drawLineBuf(overlay, faceX + 4.5 * dir, faceY + 0.3, faceX + 7.0 * dir, faceY - 0.2, C_INK);
  drawLineBuf(overlay, faceX + 4.5 * dir, faceY + 1.6, faceX + 6.8 * dir, faceY + 2.1, C_INK);

  // Woven 8-bit Straw Hat with Bright Crimson Ribbon ('hat' state!)
  if (strawHat && strawHat.scale > 0.1) {
    const s = strawHat.scale;
    const hatX = strawHat.x;
    const hatY = strawHat.y;
    const brimRx = 12.2 * s;
    const crownRx = 6.0 * s;
    const crownRy = 4.6 * s;

    // Hat outline + straw crown
    fillEllipseBuf(overlay, hatX, hatY - 2.0 * s, crownRx + 1, crownRy + 1, C_INK);
    fillEllipseBuf(overlay, hatX, hatY - 2.0 * s, crownRx, crownRy, C_STRAW, C_STRAW, C_STRAW_SH);
    // Bold crimson ribbon band around crown
    for (let dx = -Math.round(crownRx); dx <= Math.round(crownRx); dx++) {
      setBufPx(overlay, hatX + dx, hatY - 1.2 * s, C_RED);
      setBufPx(overlay, hatX + dx, hatY - 0.2 * s, C_RED);
    }
    // Wide woven straw brim with 1px ink rim
    fillEllipseBuf(overlay, hatX, hatY + 0.9 * s + strawHat.tilt * 0.3, brimRx + 1, 2.3 * s, C_INK);
    fillEllipseBuf(
      overlay,
      hatX,
      hatY + 0.9 * s + strawHat.tilt * 0.3,
      brimRx,
      1.4 * s,
      C_STRAW,
      C_STRAW,
      C_STRAW_SH
    );
    // Subtle 8-bit straw weave stitch dashes on crown
    setBufPx(overlay, hatX - 2, hatY - 3.6 * s, C_STRAW_SH);
    setBufPx(overlay, hatX + 1, hatY - 4.2 * s, C_STRAW_SH);
    setBufPx(overlay, hatX + 3, hatY - 2.8 * s, C_STRAW_SH);
  }

  // =========================================================================
  // 5. ANIMATED 8-BIT CRIMSON BUTTERFLY
  // =========================================================================
  if (pose.butterflyVisible) {
    const relBfX = Math.max(-41, Math.min(41, (pose.butterflyX - pose.xPx) / PIXEL_SCALE));
    const bfx = cx + relBfX;
    const bfy = Math.max(4, Math.min(GROUND_Y - 5, GROUND_Y - pose.butterflyY / PIXEL_SCALE));
    const wingAbs = Math.abs(pose.butterflyWingAngle);
    const sprite =
      wingAbs > 0.62
        ? BUTTERFLY_OPEN_8BIT
        : wingAbs > 0.25
          ? BUTTERFLY_MID_8BIT
          : BUTTERFLY_CLOSED_8BIT;
    drawBitmapSprite(overlay, sprite, bfx - 3, bfy - 2, {
      r: C_RED,
      R: C_RED_HI,
      i: C_INK,
      I: C_INK,
    });
  }

  // =========================================================================
  // 6. FLOATING 8-BIT PIXEL "z Z" SLEEP GLYPHS & PLAY/PET HEARTS/SPARKLES
  // =========================================================================
  if (pose.sleepWeight > 0.45) {
    for (let i = 0; i < 2; i++) {
      const cycle = (nowMs * 0.00052 + i * 0.5) % 1;
      if (cycle > 0.08 && cycle < 0.92) {
        const zx = cx + dir * (11 + cycle * 9) + Math.sin(cycle * 6.28) * 2;
        const zy = baseY - 12 - cycle * 15;
        drawBitmapSprite(overlay, cycle > 0.45 ? Z_BIG_8BIT : Z_SMALL_8BIT, zx, zy, {
          '#': C_BLUE,
        });
      }
    }
  }

  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    if (p.age < 0.85) {
      const u = p.age / 0.85;
      const px = cx + p.ox + Math.sin(u * 5 + i) * 2.5;
      const py = baseY - p.oy - u * 11;
      const sprite = p.kind === 'heart' ? HEART_8BIT : SPARKLE_8BIT;
      const col = p.kind === 'heart' ? C_HEART : C_GOLD;
      drawBitmapSprite(overlay, sprite, px - 2, py - 2, { '#': col });
    }
  }

  // =========================================================================
  // 7. COMPOSITE LOGICAL PIXEL BUFFERS INTO IMAGEDATA & BLIT CRISP 8-BIT FRAME
  // =========================================================================
  const data = img.data;
  const total = PIXEL_W * PIXEL_H;
  for (let i = 0; i < total; i++) {
    const cIdx = overlay[i] !== C_NONE ? overlay[i] : cat[i];
    const rgba = PALETTE[cIdx];
    const off = i * 4;
    data[off] = rgba[0];
    data[off + 1] = rgba[1];
    data[off + 2] = rgba[2];
    data[off + 3] = rgba[3];
  }
  ctx.putImageData(img, 0, 0);
}

export const TaskbarGhibliCat: React.FC<TaskbarGhibliCatProps> = ({ headerRef }) => {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [mascotState, setMascotState] = useState<KonyaraState>('walk');

  useEffect(() => {
    const track = trackRef.current;
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!track || !stage || !canvas) return;

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;

    const initialRect = track.getBoundingClientRect();
    let stageWidth = Math.max(320, Math.round(initialRect.width || window.innerWidth));

    const surface = createPixelSurface(ctx);
    const engine = new KonyaraChoreographyEngine(stageWidth);
    const pacer = createFixedFpsPacer(CAT_TARGET_FPS);
    const toyElements = new Map<string, HTMLElement>();

    const particles: SparkleParticle[] = [
      { age: 9, ox: -9, oy: 16, kind: 'sparkle' },
      { age: 9, ox: 0, oy: 20, kind: 'heart' },
      { age: 9, ox: 9, oy: 16, kind: 'sparkle' },
    ];

    const scanTaskbarToys = () => {
      const headerEl = headerRef.current;
      if (!headerEl) return;
      const headerRect = headerEl.getBoundingClientRect();
      if (headerRect.width < 120) return;

      const found: TaskbarToyRect[] = [];
      toyElements.clear();
      const nodes = headerEl.querySelectorAll<HTMLElement>('[data-cat-toy]');
      nodes.forEach((el) => {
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
      if (!el) return;
      el.classList.remove('cat-toy-nudge');
      void el.offsetWidth;
      el.classList.add('cat-toy-nudge');
    };

    const spawnParticles = (preferHearts = false) => {
      for (let i = 0; i < particles.length; i++) {
        particles[i].age = i * 0.12;
        particles[i].kind = preferHearts || i === 1 ? 'heart' : 'sparkle';
      }
    };

    scanTaskbarToys();

    window.__ghibliCatSetState = (next: KonyaraState) => {
      engine.forceState(next);
      setMascotState(next);
    };
    window.__ghibliCatPet = () => {
      engine.triggerPet();
      spawnParticles(true);
      setMascotState('pet');
    };

    const handleResize = () => {
      const rect = track.getBoundingClientRect();
      const nextW = Math.max(320, Math.round(rect.width || window.innerWidth));
      if (nextW === stageWidth) return;
      stageWidth = nextW;
      engine.setStageWidth(stageWidth);
      scanTaskbarToys();
    };
    const ro = new ResizeObserver(handleResize);
    ro.observe(track);

    const headerEl = headerRef.current;
    let lastPoseX = stageWidth * 0.24;
    let lastHoverSummonAt = 0;

    const handleHeaderPointerDown = (ev: PointerEvent) => {
      if (!headerEl) return;
      const rect = headerEl.getBoundingClientRect();
      const px = ev.clientX - rect.left;
      const py = ev.clientY - rect.top;
      if (Math.abs(px - lastPoseX) < 58 && py < 36) {
        engine.triggerPet();
        spawnParticles(true);
      }
    };

    const handleHeaderPointerOver = (ev: PointerEvent) => {
      const target = (ev.target as HTMLElement | null)?.closest<HTMLElement>('[data-cat-toy]');
      if (!target) return;
      const now = performance.now();
      if (now - lastHoverSummonAt < 4200) return;
      lastHoverSummonAt = now;
      const toyId = target.dataset.catToy;
      if (toyId) engine.summonToToy(toyId);
    };

    headerEl?.addEventListener('pointerdown', handleHeaderPointerDown, { passive: true });
    headerEl?.addEventListener('pointerover', handleHeaderPointerOver, { passive: true });

    // Strictly 18 FPS Render Loop
    let rafId = 0;
    let disposed = false;
    let lastReportedState: KonyaraState = 'walk';
    let lastDomAttrSync = 0;

    const stepAndRender = (nowMs: number) => {
      const { pose, nudgedToyId, sparkleEvent } = engine.step(CAT_FIXED_DT);
      lastPoseX = pose.xPx;

      if (nudgedToyId) {
        triggerToyNudge(nudgedToyId);
      }
      if (sparkleEvent) {
        spawnParticles(false);
      }
      if (pose.state === 'pet' && particles[1].age > 0.75) {
        spawnParticles(true);
      }
      for (let i = 0; i < particles.length; i++) {
        if (particles[i].age < 0.9) {
          particles[i].age += CAT_FIXED_DT;
        }
      }

      if (pose.state !== lastReportedState) {
        lastReportedState = pose.state;
        setMascotState(pose.state);
      }

      // Snap stage translation to integer CSS pixels so the 8-bit pixel grid stays tack-sharp
      const stageLeftPx = Math.round(pose.xPx - DISPLAY_W / 2);
      stage.style.transform = `translate3d(${stageLeftPx}px, 0, 0)`;

      render8BitCatFrame(ctx, surface, pose, nowMs, particles);

      const metrics = getPacerMetrics(pacer);
      const snapshot: GhibliCatBenchmarkSnapshot = {
        targetFps: CAT_TARGET_FPS,
        measuredFps: metrics.measuredFps,
        intervalMsAvg: metrics.intervalMsAvg,
        intervalMsStdDev: metrics.intervalMsStdDev,
        renderedFrames: pacer.renderedFrames,
        skippedTicks: pacer.skippedTicks,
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

      if (nowMs - lastDomAttrSync > 220) {
        lastDomAttrSync = nowMs;
        track.dataset.catFps = String(snapshot.measuredFps);
        track.dataset.catFrames = String(snapshot.renderedFrames);
      }
    };

    const tick = (nowMs: number) => {
      if (disposed) return;
      rafId = window.requestAnimationFrame(tick);

      if (document.hidden) return;
      if (!stepFixedFpsPacer(pacer, nowMs)) return;

      stepAndRender(nowMs);
    };

    const startNow = performance.now();
    stepFixedFpsPacer(pacer, startNow);
    stepAndRender(startNow);
    rafId = window.requestAnimationFrame(tick);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      headerEl?.removeEventListener('pointerdown', handleHeaderPointerDown);
      headerEl?.removeEventListener('pointerover', handleHeaderPointerOver);
      delete window.__ghibliCatSetState;
      delete window.__ghibliCatPet;
    };
  }, [headerRef]);

  return (
    <div
      ref={trackRef}
      data-glass-skip=""
      data-testid="taskbar-ghibli-cat"
      data-cat-state={mascotState}
      data-cat-target-fps={CAT_TARGET_FPS}
      className="pointer-events-none select-none absolute -top-[58px] left-0 right-0 h-[84px] z-30 overflow-visible"
      aria-hidden="true"
    >
      <div
        ref={stageRef}
        data-glass-skip=""
        className="pointer-events-none will-change-transform"
        style={{ width: DISPLAY_W, height: DISPLAY_H }}
      >
        <canvas
          ref={canvasRef}
          width={PIXEL_W}
          height={PIXEL_H}
          data-glass-skip=""
          className="block pointer-events-none"
          style={{
            width: DISPLAY_W,
            height: DISPLAY_H,
            imageRendering: 'pixelated',
          }}
        />
      </div>
    </div>
  );
};

export default TaskbarGhibliCat;

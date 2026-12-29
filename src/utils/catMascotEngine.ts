/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Pure, deterministic 8-bit Studio Ghibli "Konyara"-inspired feline locomotion
 * engine and strict 24 FPS fixed-timestep frame pacer.
 *
 * Models authentic feline biomechanics:
 * - Direct-registering 4-beat feline walk & brisk diagonal trot with acceleration/braking
 * - Expressive S-curve multi-segment tail physics & ear swivels
 * - Stalking crouch with rapid hind-quarter butt-wiggle before parabolic pounce
 * - Playful multi-swipe icon batting & butterfly chasing across taskbar icons
 * - Grooming (paw-lick & ear-wipe), cozy biscuit kneading, big arch-back stretch, slow trust blinks
 * - Konyara signature back-roll yawn & woven straw hat with perched crimson butterfly
 * - Interactive scruff-pickup drag & cushioned squash-and-stretch drop landing
 */

export const CAT_TARGET_FPS = 24;
export const CAT_FRAME_INTERVAL_MS = 1000 / CAT_TARGET_FPS; // 41.6666... ms
export const CAT_FIXED_DT = 1 / CAT_TARGET_FPS;

export type KonyaraState =
  | 'sleep'
  | 'roll_yawn'
  | 'watch'
  | 'crouch'
  | 'walk'
  | 'play'
  | 'pounce'
  | 'groom'
  | 'stretch'
  | 'hat'
  | 'knead'
  | 'chase'
  | 'cool'
  | 'pet'
  | 'drag'
  | 'drop_land';

export interface TaskbarToyRect {
  id: string;
  centerX: number;
}

export interface FixedFpsPacerState {
  targetFps: number;
  frameIntervalMs: number;
  nextFrameTimeMs: number | null;
  lastRenderTimeMs: number | null;
  renderedFrames: number;
  skippedTicks: number;
  recentRenderTimestamps: number[];
  recentIntervalsMs: number[];
}

export function createFixedFpsPacer(targetFps = CAT_TARGET_FPS): FixedFpsPacerState {
  const safeTargetFps = Number.isFinite(targetFps) && targetFps > 0 ? targetFps : CAT_TARGET_FPS;
  return {
    targetFps: safeTargetFps,
    frameIntervalMs: 1000 / safeTargetFps,
    nextFrameTimeMs: null,
    lastRenderTimeMs: null,
    renderedFrames: 0,
    skippedTicks: 0,
    recentRenderTimestamps: [],
    recentIntervalsMs: [],
  };
}

/**
 * Strictly gates rendering to `targetFps` (default 24 FPS).
 * - Never bursts multiple frames after tab suspension or long frames.
 * - Uses drift-free scheduling (`nextFrameTimeMs += frameIntervalMs`) when on cadence.
 * - Uses a small 1.25ms tolerance to align cleanly with 60Hz/120Hz/144Hz VSync ticks
 *   without exceeding the target FPS ceiling.
 */
export function stepFixedFpsPacer(pacer: FixedFpsPacerState, nowMs: number): boolean {
  if (!Number.isFinite(nowMs)) return false;

  if (pacer.nextFrameTimeMs === null) {
    pacer.nextFrameTimeMs = nowMs + pacer.frameIntervalMs;
    pacer.lastRenderTimeMs = nowMs;
    pacer.renderedFrames = 1;
    pacer.recentRenderTimestamps.push(nowMs);
    return true;
  }

  if (nowMs + 1.25 < pacer.nextFrameTimeMs) {
    pacer.skippedTicks += 1;
    return false;
  }

  const actualInterval =
    pacer.lastRenderTimeMs !== null ? nowMs - pacer.lastRenderTimeMs : pacer.frameIntervalMs;
  pacer.lastRenderTimeMs = nowMs;
  pacer.renderedFrames += 1;

  if (nowMs - pacer.nextFrameTimeMs > pacer.frameIntervalMs * 2.5) {
    pacer.nextFrameTimeMs = nowMs + pacer.frameIntervalMs;
  } else {
    pacer.nextFrameTimeMs += pacer.frameIntervalMs;
  }

  pacer.recentRenderTimestamps.push(nowMs);
  while (
    pacer.recentRenderTimestamps.length > 2 &&
    nowMs - pacer.recentRenderTimestamps[0] > 2500
  ) {
    pacer.recentRenderTimestamps.shift();
  }

  if (actualInterval > 0 && actualInterval < 500) {
    pacer.recentIntervalsMs.push(actualInterval);
    if (pacer.recentIntervalsMs.length > 45) {
      pacer.recentIntervalsMs.shift();
    }
  }

  return true;
}

export function getPacerMetrics(pacer: FixedFpsPacerState): {
  measuredFps: number;
  intervalMsAvg: number;
  intervalMsStdDev: number;
} {
  const ts = pacer.recentRenderTimestamps;
  let measuredFps = 0;
  if (ts.length >= 2) {
    const spanMs = ts[ts.length - 1] - ts[0];
    if (spanMs > 0) {
      measuredFps = ((ts.length - 1) * 1000) / spanMs;
    }
  }

  const intervals = pacer.recentIntervalsMs;
  if (intervals.length === 0) {
    return {
      measuredFps: Number(measuredFps.toFixed(2)),
      intervalMsAvg: Number(pacer.frameIntervalMs.toFixed(2)),
      intervalMsStdDev: 0,
    };
  }

  const avg = intervals.reduce((a, b) => a + b, 0) / intervals.length;
  const variance = intervals.reduce((acc, v) => acc + (v - avg) * (v - avg), 0) / intervals.length;
  return {
    measuredFps: Number(measuredFps.toFixed(2)),
    intervalMsAvg: Number(avg.toFixed(2)),
    intervalMsStdDev: Number(Math.sqrt(variance).toFixed(2)),
  };
}

export interface KonyaraPose {
  state: KonyaraState;
  stateTime: number;
  stateDuration: number;
  xPx: number;
  velocityXPx: number;
  jumpOffsetPx: number;
  facing: number; // +1 right, -1 left
  targetFacing: number;
  // Detailed feline gait & articulation signals
  gaitPhase: number; // continuous radians for 4-beat walk / 2-beat trot
  gaitSpeedRatio: number; // 0 = idle, 0.5 = walk, 1 = brisk trot
  tailPhase: number;
  blinkAmount: number; // 0 = open, 1 = closed blink
  earTwitch: number; // -1..1 ear flick
  wiggleOffset: number; // hind-quarter butt-wiggle during crouch
  // Smoothed continuous pose weights (0..1)
  sleepWeight: number;
  rollWeight: number;
  yawnAmount: number;
  sitWeight: number;
  crouchWeight: number;
  groomWeight: number;
  stretchWeight: number;
  hatWeight: number;
  petWeight: number;
  walkCycle: number;
  pawBatPhase: number;
  headTiltX: number;
  headTiltY: number;
  headTiltZ: number;
  squashX: number;
  squashY: number;
  // Animated crimson butterfly coordinates in taskbar pixel space
  butterflyX: number;
  butterflyY: number; // height above taskbar rim in px
  butterflyWingAngle: number;
  butterflyVisible: boolean;
  // Interactive scruff drag, gaze tracking & micro-FX pulse signals
  dragLiftPx: number; // 0..28 vertical scruff lift
  dragSway: number; // -1..1 horizontal inertia sway while dragged
  lookOffsetX: number; // -1..1 normalized gaze horizontal offset
  lookOffsetY: number; // -1..1 normalized gaze vertical offset
  purrPulse: number; // 0..1 rhythmic purr intensity during pet/knead
  dustPulse: number; // 0..1 transient dust puff intensity
  // Telemetry
  statesVisited: KonyaraState[];
  iconNudges: number;
  minXPx: number;
  maxXPx: number;
  glitches: number;
}

export interface StepResult {
  pose: KonyaraPose;
  nudgedToyId: string | null;
  sparkleEvent: boolean;
  dustEvent: 'step' | 'land' | null;
  purrNoteEvent: boolean;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function damp(current: number, target: number, lambda: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-lambda * dt));
}

export class KonyaraChoreographyEngine {
  private stageWidth: number;
  private marginPx = 36;
  private toys: TaskbarToyRect[] = [];
  private activeToyId: string | null = null;
  private targetX: number;
  private pounceStartX = 0;
  private pounceEndX = 0;
  private state: KonyaraState = 'walk';
  private stateTime = 0;
  private stateDuration = 2.4;
  private beatIndex = 0;
  private playSwipesTriggered = 0;
  private totalTime = 0;

  // Continuous kinematic state
  private xPx: number;
  private velocityXPx = 0;
  private jumpOffsetPx = 0;
  private facing = 1;
  private targetFacing = 1;
  private gaitPhase = 0;
  private gaitSpeedRatio = 0;
  private tailPhase = 0;
  private blinkTimer = 1.8;
  private blinkAmount = 0;
  private earTwitchTimer = 2.1;
  private earTwitch = 0;
  private wiggleOffset = 0;

  private sleepWeight = 0;
  private rollWeight = 0;
  private yawnAmount = 0;
  private sitWeight = 0;
  private crouchWeight = 0;
  private groomWeight = 0;
  private stretchWeight = 0;
  private hatWeight = 0;
  private petWeight = 0;
  private walkCycle = 0;
  private pawBatPhase = 0;
  private headTiltX = 0;
  private headTiltY = 0;
  private headTiltZ = 0;
  private squashX = 1;
  private squashY = 1;

  // Interactive scruff drag, gaze tracking & micro-FX state
  private dragTargetX = 0;
  private dragLiftPx = 0;
  private dragTargetLiftPx = 0;
  private dropStartLiftPx = 0;
  private dragSway = 0;
  private hasLookTarget = false;
  private lookTargetXPx = 0;
  private lookTargetYPx = 0;
  private lookOffsetX = 0;
  private lookOffsetY = 0;
  private purrPulse = 0;
  private dustPulse = 0;
  private purrNoteTimer = 0.15;
  private pendingLandingDust = false;
  private lastFootfallIndex = 0;
  private stepDustCooldown = 0;

  // Crimson butterfly state
  private butterflyX: number;
  private butterflyY = 28;
  private butterflyPhase = 0;
  private butterflyVisible = true;

  // Benchmark stats
  private statesVisited = new Set<KonyaraState>(['walk']);
  private iconNudges = 0;
  private minXPx: number;
  private maxXPx: number;
  private glitches = 0;

  // Expressive feline + Ghibli Konyara story loop (all 13 autonomous states):
  // brisk roam -> bat icon -> stalk/wiggle -> leap pounce -> sunglasses victory pose -> groom -> knead -> roam ->
  // chase butterfly -> straw hat & butterfly -> cozy loaf nap -> roll & yawn -> big stretch -> roam -> play
  private readonly storySequence: KonyaraState[] = [
    'walk',
    'play',
    'watch',
    'crouch',
    'pounce',
    'cool',
    'groom',
    'knead',
    'walk',
    'chase',
    'hat',
    'sleep',
    'roll_yawn',
    'stretch',
    'walk',
    'play',
  ];

  constructor(initialWidthPx = 1200) {
    const safeWidth = Number.isFinite(initialWidthPx) ? initialWidthPx : 1200;
    this.stageWidth = Math.max(240, safeWidth);
    this.marginPx = this.computeMarginPx(this.stageWidth);
    this.xPx = this.clampX(this.stageWidth * 0.24);
    this.targetX = this.clampX(this.stageWidth * 0.56);
    this.dragTargetX = this.xPx;
    this.pounceStartX = this.xPx;
    this.pounceEndX = this.xPx;
    this.butterflyX = this.clampX(this.xPx + Math.min(66, this.stageWidth * 0.18));
    this.minXPx = this.xPx;
    this.maxXPx = this.xPx;
  }

  private computeMarginPx(widthPx: number): number {
    return Math.min(36, widthPx * 0.14);
  }

  public setStageWidth(widthPx: number): void {
    if (!Number.isFinite(widthPx)) return;
    const prevWidth = this.stageWidth;
    const safeWidth = Math.max(240, widthPx);
    if (Math.abs(safeWidth - prevWidth) < 1) return;
    const ratio = prevWidth > 0 ? safeWidth / prevWidth : 1;
    this.stageWidth = safeWidth;
    this.marginPx = this.computeMarginPx(safeWidth);
    this.xPx = this.clampX(this.xPx * ratio);
    this.targetX = this.clampX(this.targetX * ratio);
    this.pounceStartX = this.clampX(this.pounceStartX * ratio);
    this.pounceEndX = this.clampX(this.pounceEndX * ratio);
    this.dragTargetX = this.clampX(this.dragTargetX * ratio);
    this.butterflyX = this.clampX(this.butterflyX * ratio);
    const scaledMin = Number.isFinite(this.minXPx) ? this.clampX(this.minXPx * ratio) : this.xPx;
    const scaledMax = Number.isFinite(this.maxXPx) ? this.clampX(this.maxXPx * ratio) : this.xPx;
    this.minXPx = Math.min(scaledMin, scaledMax, this.xPx);
    this.maxXPx = Math.max(scaledMin, scaledMax, this.xPx);
  }

  public setToys(toys: TaskbarToyRect[]): void {
    this.toys = toys
      .filter((t) => Number.isFinite(t.centerX))
      .map((t) => ({ id: t.id, centerX: this.clampX(t.centerX) }));
  }

  public triggerPet(): void {
    if (this.state === 'drag' || this.state === 'drop_land') return;
    this.pendingLandingDust = false;
    this.enterState('pet', this.defaultDurationFor('pet'));
  }

  public summonToToy(toyId: string): void {
    if (
      this.state === 'pet' ||
      this.state === 'pounce' ||
      this.state === 'drag' ||
      this.state === 'drop_land'
    ) {
      return;
    }
    const found = this.toys.find((t) => t.id === toyId);
    if (!found) return;
    const targetX = this.clampX(found.centerX);
    this.activeToyId = found.id;
    this.targetX = targetX;
    if (Math.abs(targetX - this.xPx) < 28) {
      this.enterState('play', this.defaultDurationFor('play'));
    } else {
      this.enterState('walk', this.defaultDurationFor('walk'), { x: targetX, toyId: found.id });
    }
  }

  public startDrag(xPx: number, liftPx = 18): void {
    const safeX = Number.isFinite(xPx) ? this.clampX(xPx) : this.xPx;
    const safeLift = clamp(Number.isFinite(liftPx) ? liftPx : 18, 0, 28);
    this.pendingLandingDust = false;
    this.enterState('drag', this.defaultDurationFor('drag'));
    this.xPx = safeX;
    this.dragTargetX = safeX;
    this.velocityXPx = 0;
    this.gaitSpeedRatio = 0;
    this.jumpOffsetPx = 0;
    this.dragLiftPx = safeLift;
    this.dragTargetLiftPx = safeLift;
    this.dragSway = 0;
    this.blinkAmount = 0;
  }

  public updateDrag(xPx: number, liftPx?: number): void {
    if (this.state !== 'drag') return;
    if (Number.isFinite(xPx)) {
      this.dragTargetX = this.clampX(xPx);
    }
    if (liftPx !== undefined && Number.isFinite(liftPx)) {
      this.dragTargetLiftPx = clamp(liftPx, 0, 28);
    }
  }

  public endDrag(): void {
    if (this.state !== 'drag') return;
    this.dropStartLiftPx = clamp(this.dragLiftPx, 0, 28);
    this.dragTargetLiftPx = 0;
    this.pendingLandingDust = true;
    this.velocityXPx = 0;
    this.enterState('drop_land', this.defaultDurationFor('drop_land'));
  }

  /**
   * Sets the gaze target in track-local coordinates:
   * - `xPx`: horizontal position in the same space as `pose.xPx` and `toy.centerX`
   * - `yPx`: vertical offset relative to the cat's head/eye line (0 = level, negative = above, positive = below)
   */
  public setLookTarget(xPx: number | null, yPx: number | null): void {
    if (xPx === null || yPx === null || !Number.isFinite(xPx) || !Number.isFinite(yPx)) {
      this.hasLookTarget = false;
      return;
    }
    this.hasLookTarget = true;
    this.lookTargetXPx = clamp(xPx, -this.stageWidth, this.stageWidth * 2);
    this.lookTargetYPx = clamp(yPx, -600, 600);
  }

  /**
   * Pure snapshot of a calm resting loaf pose for `prefers-reduced-motion: reduce`.
   * Does not mutate engine state.
   */
  public getStaticReducedMotionPose(): KonyaraPose {
    const centerX = this.clampX(this.stageWidth * 0.5);
    return {
      state: 'sleep',
      stateTime: 0,
      stateDuration: this.defaultDurationFor('sleep'),
      xPx: centerX,
      velocityXPx: 0,
      jumpOffsetPx: 0,
      facing: 1,
      targetFacing: 1,
      gaitPhase: 0,
      gaitSpeedRatio: 0,
      tailPhase: 0,
      blinkAmount: 1,
      earTwitch: 0,
      wiggleOffset: 0,
      sleepWeight: 1,
      rollWeight: 0,
      yawnAmount: 0,
      sitWeight: 0,
      crouchWeight: 0,
      groomWeight: 0,
      stretchWeight: 0,
      hatWeight: 0,
      petWeight: 0,
      walkCycle: 0,
      pawBatPhase: 0,
      headTiltX: 0,
      headTiltY: 0,
      headTiltZ: 0,
      squashX: 1.06,
      squashY: 0.92,
      butterflyX: centerX,
      butterflyY: 28,
      butterflyWingAngle: 0,
      butterflyVisible: false,
      dragLiftPx: 0,
      dragSway: 0,
      lookOffsetX: 0,
      lookOffsetY: 0,
      purrPulse: 0,
      dustPulse: 0,
      statesVisited: ['sleep'],
      iconNudges: 0,
      minXPx: centerX,
      maxXPx: centerX,
      glitches: 0,
    };
  }

  public forceState(next: KonyaraState): void {
    this.enterState(next, this.defaultDurationFor(next));
  }

  public getCurrentState(): KonyaraState {
    return this.state;
  }

  private clampX(x: number): number {
    const min = Math.min(this.marginPx, this.stageWidth * 0.18);
    const max = Math.max(min + 20, this.stageWidth - min);
    return clamp(x, min, max);
  }

  private defaultDurationFor(state: KonyaraState): number {
    switch (state) {
      case 'walk':
        return 2.6;
      case 'play':
        return 2.0;
      case 'watch':
        return 1.85;
      case 'crouch':
        return 1.05;
      case 'pounce':
        return 0.85;
      case 'groom':
        return 2.2;
      case 'stretch':
        return 1.9;
      case 'hat':
        return 3.1;
      case 'knead':
        return 2.5;
      case 'chase':
        return 2.4;
      case 'cool':
        return 2.8;
      case 'sleep':
        return 3.0;
      case 'roll_yawn':
        return 2.8;
      case 'pet':
        return 1.7;
      case 'drag':
        return 10.0;
      case 'drop_land':
        return 0.65;
    }
  }

  private pickNextTargetX(): { x: number; toyId: string | null } {
    if (this.toys.length > 0) {
      const distantThreshold = Math.min(105, this.stageWidth * 0.26);
      const distant = this.toys.filter((t) => Math.abs(t.centerX - this.xPx) > distantThreshold);
      const pool = distant.length > 0 ? distant : this.toys;
      const picked = pool[this.beatIndex % pool.length];
      return { x: this.clampX(picked.centerX), toyId: picked.id };
    }
    const anchors = [0.16, 0.44, 0.68, 0.84, 0.30, 0.74];
    const ratio = anchors[this.beatIndex % anchors.length];
    return { x: this.clampX(this.stageWidth * ratio), toyId: null };
  }

  private enterState(
    next: KonyaraState,
    duration: number,
    targetOverride?: { x: number; toyId: string | null }
  ): void {
    this.state = next;
    this.stateTime = 0;
    this.stateDuration = Math.max(0.5, duration);
    this.playSwipesTriggered = 0;
    this.statesVisited.add(next);

    if (next !== 'drop_land') {
      this.pendingLandingDust = false;
    }

    if (next === 'pet' || next === 'knead') {
      this.purrNoteTimer = 0.15;
    } else if (next === 'cool') {
      this.purrNoteTimer = 0.8; // Music starts once the sunglasses land
    }

    if (next === 'walk') {
      const target = targetOverride ?? this.pickNextTargetX();
      this.targetX = target.x;
      this.activeToyId = target.toyId;
      this.targetFacing = this.targetX >= this.xPx ? 1 : -1;
      this.lastFootfallIndex = Math.floor(this.gaitPhase / Math.PI);
    } else if (next === 'chase') {
      this.targetX = this.clampX(
        this.xPx > this.stageWidth * 0.55 ? this.stageWidth * 0.18 : this.stageWidth * 0.82
      );
      this.activeToyId = null;
      this.targetFacing = this.targetX >= this.xPx ? 1 : -1;
      this.lastFootfallIndex = Math.floor(this.gaitPhase / Math.PI);
    } else if (next === 'pounce') {
      this.pounceStartX = this.xPx;
      const dir =
        this.xPx > this.stageWidth * 0.68
          ? -1
          : this.xPx < this.stageWidth * 0.32
            ? 1
            : this.facing >= 0
              ? 1
              : -1;
      this.targetFacing = dir;
      const usableSpan = Math.max(40, this.stageWidth - 2 * this.marginPx);
      const pounceDist = Math.min(155, Math.max(40, usableSpan * 0.22));
      this.pounceEndX = this.clampX(this.xPx + dir * pounceDist);
    } else if (next === 'crouch') {
      const dir =
        this.xPx > this.stageWidth * 0.68
          ? -1
          : this.xPx < this.stageWidth * 0.32
            ? 1
            : this.facing >= 0
              ? 1
              : -1;
      this.targetFacing = dir;
    }
  }

  private advanceBeat(): void {
    this.beatIndex = (this.beatIndex + 1) % this.storySequence.length;
    const next = this.storySequence[this.beatIndex];
    this.enterState(next, this.defaultDurationFor(next));
  }

  public step(dt = CAT_FIXED_DT): StepResult {
    const safeDt = clamp(Number.isFinite(dt) ? dt : CAT_FIXED_DT, 0.005, 0.1);
    this.stateTime += safeDt;
    this.totalTime += safeDt;
    this.butterflyPhase += safeDt;
    this.stepDustCooldown = Math.max(0, this.stepDustCooldown - safeDt);

    // Periodic natural cat blinking & subtle ear radar flicks
    this.blinkTimer -= safeDt;
    if (this.blinkTimer <= 0) {
      this.blinkTimer = 2.2 + ((Math.sin(this.totalTime * 3.7) + 1) * 1.1);
    }
    const inBlink = this.blinkTimer < 0.16;
    let targetBlink = inBlink ? Math.sin((this.blinkTimer / 0.16) * Math.PI) : 0;

    this.earTwitchTimer -= safeDt;
    if (this.earTwitchTimer <= 0) {
      this.earTwitchTimer = 1.9 + ((Math.cos(this.totalTime * 2.9) + 1) * 1.3);
    }
    this.earTwitch = this.earTwitchTimer < 0.18 ? Math.sin((this.earTwitchTimer / 0.18) * Math.PI) : 0;

    let nudgedToyId: string | null = null;
    let sparkleEvent = false;
    let dustEvent: 'step' | 'land' | null = null;
    let purrNoteEvent = false;

    if (this.pendingLandingDust) {
      dustEvent = 'land';
      this.pendingLandingDust = false;
      this.dustPulse = 1.0;
    }

    // Lively, responsive feline cruising speed (never sluggish!)
    const maxSpeedPxPerSec = clamp(this.stageWidth * 0.165, 118, 210);
    let targetJump = 0;
    let targetSquashX = 1;
    let targetSquashY = 1;
    let desiredHeadX = 0;
    let desiredHeadY = 0;
    let desiredHeadZ = 0;
    let desiredVelX = 0;
    let targetWiggle = 0;
    let targetPurrPulse = 0;

    if (this.state === 'walk') {
      const dx = this.targetX - this.xPx;
      const dist = Math.abs(dx);
      if (dist > 6) {
        const dir = Math.sign(dx);
        this.targetFacing = dir;
        // Snappy acceleration + cushioned arrival braking like a real cat trotting to a target
        const brakeScale = clamp(dist / 58, 0.35, 1.0);
        desiredVelX = dir * maxSpeedPxPerSec * brakeScale;
        this.velocityXPx = damp(this.velocityXPx, desiredVelX, 11.5, safeDt);
        const stepDx = this.velocityXPx * safeDt;
        const clampedStep = Math.sign(stepDx) === dir ? Math.min(dist, Math.abs(stepDx)) * dir : stepDx;
        this.xPx = this.clampX(this.xPx + clampedStep);

        const speedAbs = Math.abs(this.velocityXPx);
        this.gaitSpeedRatio = clamp(speedAbs / maxSpeedPxPerSec, 0, 1);
        // Stride frequency scales authentically with velocity (no foot-skating!)
        const strideFreq = 10.5 + this.gaitSpeedRatio * 7.5;
        this.gaitPhase += safeDt * strideFreq;
        this.walkCycle = this.gaitPhase;

        const footfallIdx = Math.floor(this.gaitPhase / Math.PI);
        if (footfallIdx > this.lastFootfallIndex) {
          this.lastFootfallIndex = footfallIdx;
          if (this.gaitSpeedRatio > 0.65 && this.stepDustCooldown <= 0 && dustEvent === null) {
            dustEvent = 'step';
            this.stepDustCooldown = 0.18;
            this.dustPulse = Math.max(this.dustPulse, 0.7);
          }
        }

        // Subtle double-beat feline spring (shoulders & hips alternate without cartoonish hopping)
        targetJump = Math.abs(Math.sin(this.gaitPhase)) * (1.8 + this.gaitSpeedRatio * 1.6);
        targetSquashX = 1 + Math.cos(this.gaitPhase * 2) * 0.035;
        targetSquashY = 1 - Math.cos(this.gaitPhase * 2) * 0.035;
        desiredHeadY = Math.sin(this.gaitPhase) * 0.06;
      } else {
        this.velocityXPx = 0;
        this.gaitSpeedRatio = 0;
        this.advanceBeat();
      }
    } else if (this.state === 'chase') {
      // Bounding playful dash chasing the crimson butterfly back and forth across the bar
      let dx = this.targetX - this.xPx;
      let dist = Math.abs(dx);
      if (dist < 24) {
        this.targetX = this.clampX(
          this.xPx > this.stageWidth * 0.5 ? this.stageWidth * 0.18 : this.stageWidth * 0.82
        );
        dx = this.targetX - this.xPx;
        dist = Math.abs(dx);
      }
      const dir = Math.sign(dx || this.targetFacing || 1);
      this.targetFacing = dir;
      desiredVelX = dir * maxSpeedPxPerSec * 1.28;
      this.velocityXPx = damp(this.velocityXPx, desiredVelX, 13, safeDt);
      const stepDx = this.velocityXPx * safeDt;
      const clampedStep = Math.sign(stepDx) === dir ? Math.min(dist, Math.abs(stepDx)) * dir : stepDx;
      this.xPx = this.clampX(this.xPx + clampedStep);

      const speedAbs = Math.abs(this.velocityXPx);
      this.gaitSpeedRatio = clamp(speedAbs / maxSpeedPxPerSec, 0, 1.3);
      this.gaitPhase += safeDt * (16.5 + this.gaitSpeedRatio * 8.0);
      this.walkCycle = this.gaitPhase;

      const footfallIdx = Math.floor(this.gaitPhase / Math.PI);
      if (footfallIdx > this.lastFootfallIndex) {
        this.lastFootfallIndex = footfallIdx;
        if (this.stepDustCooldown <= 0 && dustEvent === null) {
          dustEvent = 'step';
          this.stepDustCooldown = 0.18;
          this.dustPulse = Math.max(this.dustPulse, 0.7);
        }
      }

      targetJump = Math.abs(Math.sin(this.gaitPhase)) * (4.2 + this.gaitSpeedRatio * 2.5);
      targetSquashX = 1.08 + Math.cos(this.gaitPhase * 2) * 0.06;
      targetSquashY = 0.94 - Math.cos(this.gaitPhase * 2) * 0.06;
      desiredHeadX = -0.18;

      if (this.stateTime >= this.stateDuration) {
        sparkleEvent = true;
        this.advanceBeat();
      }
    } else if (this.state !== 'drag') {
      this.velocityXPx = damp(this.velocityXPx, 0, 14, safeDt);
      this.gaitSpeedRatio = damp(this.gaitSpeedRatio, 0, 12, safeDt);
    }

    if (this.state === 'play') {
      // Crisp 3-beat paw batting at taskbar icon
      this.pawBatPhase += safeDt * 13.5;
      const batPulse = Math.max(0, Math.sin(this.pawBatPhase));
      targetJump = batPulse * 2.0;
      targetSquashX = 1 - batPulse * 0.04;
      targetSquashY = 1 + batPulse * 0.06;
      desiredHeadX = -0.14 - batPulse * 0.14;
      desiredHeadZ = Math.sin(this.pawBatPhase * 0.5) * 0.14;

      if (
        (this.playSwipesTriggered === 0 && this.stateTime >= 0.35) ||
        (this.playSwipesTriggered === 1 && this.stateTime >= 1.15)
      ) {
        this.playSwipesTriggered += 1;
        const nearest = this.findNearestToy(this.xPx, 120);
        nudgedToyId = nearest?.id ?? this.activeToyId;
        if (nudgedToyId) {
          this.iconNudges += 1;
        }
        sparkleEvent = true;
      }
      if (this.stateTime >= this.stateDuration) {
        this.advanceBeat();
      }
    } else if (this.state === 'watch') {
      // Alert sitting pose, tracking the fluttering crimson butterfly with head & ears
      const lookDx = this.butterflyX - this.xPx;
      this.targetFacing = lookDx >= 0 ? 1 : -1;
      desiredHeadX = -0.34 - Math.sin(this.stateTime * 2.8) * 0.08;
      desiredHeadY = clamp(lookDx / 110, -0.45, 0.45);
      desiredHeadZ = Math.sin(this.stateTime * 2.2) * 0.14;
      if (this.stateTime >= this.stateDuration) {
        this.advanceBeat();
      }
    } else if (this.state === 'crouch') {
      // Authentic feline stalking crouch: low shoulders, flattened ears, rapid hind butt-wiggle!
      const wiggle = Math.sin(this.stateTime * 28);
      targetWiggle = wiggle;
      targetSquashX = 1.14;
      targetSquashY = 0.84;
      desiredHeadX = -0.16;
      desiredHeadZ = wiggle * 0.08;
      if (this.stateTime >= this.stateDuration) {
        // Avoid latent double-pounce when the next storySequence slot is already 'pounce'
        const nextIdx = (this.beatIndex + 1) % this.storySequence.length;
        if (this.storySequence[nextIdx] === 'pounce') {
          this.beatIndex = nextIdx;
        }
        this.enterState('pounce', this.defaultDurationFor('pounce'));
      }
    } else if (this.state === 'pounce') {
      // 3-phase ballistic feline leap: kick-off stretch -> arched glide -> soft cushioned landing
      const u = clamp(this.stateTime / this.stateDuration, 0, 1);
      const easeU = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
      this.xPx = this.clampX(this.pounceStartX + (this.pounceEndX - this.pounceStartX) * easeU);
      const arc = Math.sin(u * Math.PI);
      targetJump = arc * 22;
      if (u < 0.72) {
        targetSquashX = 1.12;
        targetSquashY = 0.92;
      } else {
        const land = (u - 0.72) / 0.28;
        const bounce = Math.sin(land * Math.PI);
        targetSquashX = 1 + bounce * 0.14;
        targetSquashY = 1 - bounce * 0.14;
      }
      desiredHeadX = -0.22 * arc;
      if (this.stateTime >= this.stateDuration) {
        sparkleEvent = true;
        dustEvent = 'land';
        this.dustPulse = 1.0;
        const nearest = this.findNearestToy(this.xPx, 95);
        if (nearest) {
          nudgedToyId = nearest.id;
          this.iconNudges += 1;
        }
        this.advanceBeat();
      }
    } else if (this.state === 'groom') {
      // Iconic cat paw-lick & ear-wash sitting ritual
      this.pawBatPhase += safeDt * 9.0;
      desiredHeadX = 0.12 + Math.sin(this.pawBatPhase) * 0.12;
      desiredHeadZ = Math.sin(this.pawBatPhase * 0.5) * 0.12;
      if (this.stateTime >= this.stateDuration) {
        this.advanceBeat();
      }
    } else if (this.state === 'knead') {
      // Cozy biscuit-making alternating paw presses with gentle purr wobble & soft musical notes
      this.pawBatPhase += safeDt * 7.5;
      const purr = Math.sin(this.stateTime * 11);
      targetSquashX = 1.04 + purr * 0.025;
      targetSquashY = 0.95 - purr * 0.025;
      desiredHeadX = 0.1 + Math.sin(this.pawBatPhase * 0.5) * 0.05;
      desiredHeadZ = Math.sin(this.pawBatPhase * 0.5) * 0.08;
      targetPurrPulse = 0.5 + 0.5 * Math.sin(this.stateTime * 14);
      this.purrNoteTimer -= safeDt;
      if (this.purrNoteTimer <= 0) {
        purrNoteEvent = true;
        this.purrNoteTimer = 0.62;
      }
      if (this.stateTime >= this.stateDuration) {
        this.advanceBeat();
      }
    } else if (this.state === 'cool') {
      // Sunglasses drop in, then the cat nods along to its own music
      this.purrNoteTimer -= safeDt;
      if (this.purrNoteTimer <= 0) {
        purrNoteEvent = true;
        this.purrNoteTimer = 0.7;
      }
      if (this.stateTime >= this.stateDuration) {
        this.advanceBeat();
      }
    } else if (this.state === 'stretch') {
      // Deep front-paw feline stretch (chest low, rump high, proud curled tail!)
      const u = clamp(this.stateTime / this.stateDuration, 0, 1);
      const stretchCurve = Math.sin(u * Math.PI);
      targetSquashX = 1 + stretchCurve * 0.16;
      targetSquashY = 1 - stretchCurve * 0.10;
      desiredHeadX = 0.2 * stretchCurve;
      if (this.stateTime >= this.stateDuration) {
        this.advanceBeat();
      }
    } else if (this.state === 'hat') {
      // Iconic Konyara straw-hat beat: peeks out & nudges hat brim
      this.pawBatPhase += safeDt * 5.2;
      desiredHeadX = -0.12;
      desiredHeadY = Math.sin(this.stateTime * 1.6) * 0.18;
      if (this.stateTime >= this.stateDuration) {
        this.advanceBeat();
      }
    } else if (this.state === 'sleep') {
      // Calm curled loaf nap with gentle rhythmic breath
      const breath = Math.sin(this.stateTime * 2.4);
      targetSquashX = 1.06 + breath * 0.025;
      targetSquashY = 0.92 - breath * 0.025;
      desiredHeadX = 0.16;
      if (this.stateTime >= this.stateDuration) {
        this.advanceBeat();
      }
    } else if (this.state === 'roll_yawn') {
      // Rolls onto back with tiny pink toe-beans & wide cozy yawn!
      const breath = Math.sin(this.stateTime * 2.8);
      targetSquashX = 1.04 + breath * 0.02;
      targetSquashY = 0.94 - breath * 0.02;
      desiredHeadX = this.stateTime > 0.85 && this.stateTime < 1.95 ? -0.22 : 0.08;
      if (this.stateTime >= this.stateDuration) {
        this.advanceBeat();
      }
    } else if (this.state === 'pet') {
      // Joyful purr bounce with happy ^ ^ eyes, hearts & soft purr notes
      const purr = Math.sin(this.stateTime * 15);
      targetJump = Math.max(0, purr) * 2.5;
      targetSquashX = 1.04 + purr * 0.03;
      targetSquashY = 0.96 - purr * 0.03;
      desiredHeadZ = Math.sin(this.stateTime * 6.5) * 0.14;
      targetPurrPulse = 0.5 + 0.5 * Math.sin(this.stateTime * 14);
      this.purrNoteTimer -= safeDt;
      if (this.purrNoteTimer <= 0) {
        purrNoteEvent = true;
        this.purrNoteTimer = 0.62;
      }
      if (this.stateTime >= this.stateDuration) {
        this.advanceBeat();
      }
    } else if (this.state === 'drag') {
      // Held up by the scruff indefinitely until endDrag()
      const prevX = this.xPx;
      this.xPx = this.clampX(damp(this.xPx, this.dragTargetX, 18, safeDt));
      const estVelX = (this.xPx - prevX) / safeDt;
      this.velocityXPx = clamp(estVelX, -600, 600);
      this.dragLiftPx = clamp(damp(this.dragLiftPx, this.dragTargetLiftPx, 16, safeDt), 0, 28);
      this.dragSway = clamp(damp(this.dragSway, clamp(-estVelX / 360, -1, 1), 14, safeDt), -1, 1);
      if (Math.abs(this.dragTargetX - prevX) > 4) {
        this.targetFacing = this.dragTargetX >= prevX ? 1 : -1;
      }
      this.pawBatPhase += safeDt * 18.0;
      targetSquashX = 0.9;
      targetSquashY = 1.12;
      targetBlink = 0;
    } else if (this.state === 'drop_land') {
      // Gravity drop -> squash bounce -> quick ear/head shake-off -> resume autonomous loop
      const u = clamp(this.stateTime / this.stateDuration, 0, 1);
      if (u < 0.22) {
        const fallU = u / 0.22;
        this.dragLiftPx = this.dropStartLiftPx * (1 - fallU * fallU);
        targetSquashX = 0.94;
        targetSquashY = 1.08;
      } else if (u < 0.62) {
        this.dragLiftPx = 0;
        const landU = (u - 0.22) / 0.4;
        const sq = Math.sin(landU * Math.PI);
        targetSquashX = 1 + sq * 0.18;
        targetSquashY = 1 - sq * 0.18;
        targetJump = sq * Math.max(0, 1 - landU * 1.4) * 5;
      } else {
        this.dragLiftPx = 0;
        const shakeU = (u - 0.62) / 0.38;
        desiredHeadZ = Math.sin(shakeU * Math.PI * 4) * 0.22 * Math.sin(shakeU * Math.PI);
        if (u <= 0.84) {
          targetBlink = 0.9;
        }
      }
      this.dragSway = damp(this.dragSway, 0, 12, safeDt);
      if (this.stateTime >= this.stateDuration) {
        this.dragLiftPx = 0;
        this.dragSway = 0;
        this.advanceBeat();
      }
    }

    if (this.state !== 'drag' && this.state !== 'drop_land') {
      this.dragLiftPx = clamp(damp(this.dragLiftPx, 0, 14, safeDt), 0, 28);
      this.dragSway = clamp(damp(this.dragSway, 0, 12, safeDt), -1, 1);
    }

    this.blinkAmount = damp(this.blinkAmount, targetBlink, 24, safeDt);

    // Subtle gaze tracking blended into awake states (suppressed during sleep, roll_yawn, drag)
    const suppressLook =
      this.state === 'sleep' || this.state === 'roll_yawn' || this.state === 'drag';
    const targetLookX =
      this.hasLookTarget && !suppressLook
        ? clamp((this.lookTargetXPx - this.xPx) / 180, -1, 1)
        : 0;
    const targetLookY =
      this.hasLookTarget && !suppressLook ? clamp(this.lookTargetYPx / 140, -1, 1) : 0;
    this.lookOffsetX = clamp(damp(this.lookOffsetX, targetLookX, 8, safeDt), -1, 1);
    this.lookOffsetY = clamp(damp(this.lookOffsetY, targetLookY, 8, safeDt), -1, 1);
    if (!suppressLook) {
      desiredHeadY += this.lookOffsetX * 0.22;
      desiredHeadX += this.lookOffsetY * 0.14;
    }

    // Dynamic tail wave speed matches emotional state (calm curl -> brisk sway -> rapid flick!)
    const tailSpeed =
      this.state === 'drag'
        ? 14.0
        : this.state === 'chase'
          ? 12.5
          : this.state === 'crouch'
            ? 11.5
            : this.state === 'pet'
              ? 13.0
              : this.state === 'play' || this.state === 'pounce'
                ? 8.5
                : this.state === 'walk'
                  ? 6.2
                  : this.state === 'drop_land'
                    ? 6.0
                    : this.state === 'knead'
                      ? 4.2
                      : this.state === 'sleep'
                        ? 1.4
                        : 3.4;
    this.tailPhase += safeDt * tailSpeed;

    // 2. Smoothly damp continuous pose blend weights (guaranteed zero pop / zero glitch)
    this.facing = damp(this.facing, this.targetFacing, 13, safeDt);
    this.jumpOffsetPx = damp(this.jumpOffsetPx, targetJump, 16, safeDt);
    this.squashX = damp(this.squashX, targetSquashX, 13, safeDt);
    this.squashY = damp(this.squashY, targetSquashY, 13, safeDt);
    this.headTiltX = damp(this.headTiltX, desiredHeadX, 11, safeDt);
    this.headTiltY = damp(this.headTiltY, desiredHeadY, 11, safeDt);
    this.headTiltZ = damp(this.headTiltZ, desiredHeadZ, 11, safeDt);
    this.wiggleOffset = damp(this.wiggleOffset, targetWiggle, 20, safeDt);
    this.purrPulse = clamp(damp(this.purrPulse, targetPurrPulse, 10, safeDt), 0, 1);
    this.dustPulse = clamp(damp(this.dustPulse, 0, 6.5, safeDt), 0, 1);

    this.sleepWeight = damp(
      this.sleepWeight,
      this.state === 'sleep' || this.state === 'roll_yawn' ? 1 : 0,
      7.5,
      safeDt
    );
    const wantRoll = this.state === 'roll_yawn' && this.stateTime > 0.22 && this.stateTime < 2.35 ? 1 : 0;
    this.rollWeight = damp(this.rollWeight, wantRoll, 7.5, safeDt);

    const wantYawn = this.state === 'roll_yawn' && this.stateTime > 0.9 && this.stateTime < 1.88 ? 1 : 0;
    this.yawnAmount = damp(this.yawnAmount, wantYawn, 11, safeDt);

    this.sitWeight = damp(
      this.sitWeight,
      this.state === 'watch' ||
        this.state === 'play' ||
        this.state === 'groom' ||
        this.state === 'hat' ||
        this.state === 'knead' ||
        this.state === 'cool' ||
        this.state === 'pet'
        ? 1
        : 0,
      8.5,
      safeDt
    );
    this.crouchWeight = damp(this.crouchWeight, this.state === 'crouch' ? 1 : 0, 12, safeDt);
    this.groomWeight = damp(this.groomWeight, this.state === 'groom' ? 1 : 0, 9.5, safeDt);
    this.stretchWeight = damp(this.stretchWeight, this.state === 'stretch' ? 1 : 0, 8.5, safeDt);
    this.hatWeight = damp(this.hatWeight, this.state === 'hat' ? 1 : 0, 9.5, safeDt);
    this.petWeight = damp(this.petWeight, this.state === 'pet' ? 1 : 0, 11, safeDt);

    // 3. Crimson 8-bit butterfly gentle figure-eight flight
    let targetBfX: number;
    let targetBfY: number;
    if (this.state === 'hat') {
      targetBfX = this.xPx + (this.facing >= 0 ? 4 : -4);
      targetBfY = 42 + Math.sin(this.butterflyPhase * 4.5) * 1.4;
      this.butterflyVisible = true;
    } else if (this.state === 'chase') {
      targetBfX = this.clampX(
        this.xPx +
          this.targetFacing * Math.min(62, this.stageWidth * 0.18) +
          Math.sin(this.butterflyPhase * 6.0) * 14
      );
      targetBfY = 26 + Math.abs(Math.sin(this.butterflyPhase * 7.2)) * 12;
      this.butterflyVisible = true;
    } else if (this.state === 'drag') {
      targetBfX = this.clampX(
        this.xPx - this.targetFacing * 28 + Math.sin(this.butterflyPhase * 5.0) * 10
      );
      targetBfY = 34 + Math.cos(this.butterflyPhase * 6.5) * 6;
      this.butterflyVisible = true;
    } else if (this.state === 'sleep') {
      targetBfX = this.clampX(this.xPx + Math.sin(this.butterflyPhase * 0.8) * 68);
      targetBfY = 38 + Math.sin(this.butterflyPhase * 2.4) * 6;
      this.butterflyVisible = true;
    } else if (this.state === 'walk') {
      targetBfX = this.clampX(
        this.xPx + this.targetFacing * 48 + Math.sin(this.butterflyPhase * 2.8) * 12
      );
      targetBfY = 32 + Math.sin(this.butterflyPhase * 4.8) * 7;
      this.butterflyVisible = true;
    } else {
      targetBfX = this.clampX(this.xPx + Math.sin(this.butterflyPhase * 2.1) * 38);
      targetBfY = 34 + Math.cos(this.butterflyPhase * 3.4) * 8;
      this.butterflyVisible = true;
    }
    this.butterflyX = damp(this.butterflyX, targetBfX, this.state === 'chase' ? 8.5 : 5.5, safeDt);
    this.butterflyY = damp(this.butterflyY, targetBfY, this.state === 'chase' ? 8.5 : 6.2, safeDt);
    const wingSpeed = this.state === 'hat' ? 6.0 : this.state === 'chase' ? 24.0 : 18.0;
    const butterflyWingAngle =
      Math.sin(this.butterflyPhase * wingSpeed) * (this.state === 'hat' ? 0.4 : 1.0);

    // 4. Invariant check & telemetry bounds
    if (
      !Number.isFinite(this.xPx) ||
      !Number.isFinite(this.jumpOffsetPx) ||
      !Number.isFinite(this.butterflyX) ||
      !Number.isFinite(this.butterflyY) ||
      !Number.isFinite(this.dragLiftPx) ||
      !Number.isFinite(this.dragSway) ||
      !Number.isFinite(this.lookOffsetX) ||
      !Number.isFinite(this.lookOffsetY) ||
      !Number.isFinite(this.purrPulse) ||
      !Number.isFinite(this.dustPulse) ||
      this.xPx < 0 ||
      this.xPx > this.stageWidth
    ) {
      this.glitches += 1;
      this.xPx = this.clampX(this.stageWidth * 0.5);
      this.jumpOffsetPx = 0;
      this.butterflyX = this.clampX(this.xPx + 36);
      this.butterflyY = 32;
      this.dragLiftPx = 0;
      this.dragTargetLiftPx = 0;
      this.dragSway = 0;
      this.lookOffsetX = 0;
      this.lookOffsetY = 0;
      this.purrPulse = 0;
      this.dustPulse = 0;
    }
    if (!Number.isFinite(this.minXPx)) this.minXPx = this.xPx;
    if (!Number.isFinite(this.maxXPx)) this.maxXPx = this.xPx;
    this.minXPx = Math.min(this.minXPx, this.xPx);
    this.maxXPx = Math.max(this.maxXPx, this.xPx);

    return {
      pose: {
        state: this.state,
        stateTime: this.stateTime,
        stateDuration: this.stateDuration,
        xPx: this.xPx,
        velocityXPx: this.velocityXPx,
        jumpOffsetPx: this.jumpOffsetPx,
        facing: this.facing,
        targetFacing: this.targetFacing,
        gaitPhase: this.gaitPhase,
        gaitSpeedRatio: this.gaitSpeedRatio,
        tailPhase: this.tailPhase,
        blinkAmount: this.blinkAmount,
        earTwitch: this.earTwitch,
        wiggleOffset: this.wiggleOffset,
        sleepWeight: this.sleepWeight,
        rollWeight: this.rollWeight,
        yawnAmount: this.yawnAmount,
        sitWeight: this.sitWeight,
        crouchWeight: this.crouchWeight,
        groomWeight: this.groomWeight,
        stretchWeight: this.stretchWeight,
        hatWeight: this.hatWeight,
        petWeight: this.petWeight,
        walkCycle: this.walkCycle,
        pawBatPhase: this.pawBatPhase,
        headTiltX: this.headTiltX,
        headTiltY: this.headTiltY,
        headTiltZ: this.headTiltZ,
        squashX: this.squashX,
        squashY: this.squashY,
        butterflyX: this.butterflyX,
        butterflyY: this.butterflyY,
        butterflyWingAngle,
        butterflyVisible: this.butterflyVisible,
        dragLiftPx: this.dragLiftPx,
        dragSway: this.dragSway,
        lookOffsetX: this.lookOffsetX,
        lookOffsetY: this.lookOffsetY,
        purrPulse: this.purrPulse,
        dustPulse: this.dustPulse,
        statesVisited: Array.from(this.statesVisited),
        iconNudges: this.iconNudges,
        minXPx: this.minXPx,
        maxXPx: this.maxXPx,
        glitches: this.glitches,
      },
      nudgedToyId,
      sparkleEvent,
      dustEvent,
      purrNoteEvent,
    };
  }

  private findNearestToy(x: number, maxDist: number): TaskbarToyRect | null {
    let best: TaskbarToyRect | null = null;
    let bestD = maxDist;
    for (const toy of this.toys) {
      const d = Math.abs(toy.centerX - x);
      if (d <= bestD) {
        bestD = d;
        best = toy;
      }
    }
    return best;
  }
}

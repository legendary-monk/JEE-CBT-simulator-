/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Pure, deterministic 8-bit Studio Ghibli "Konyara"-inspired feline locomotion
 * engine and strict 18 FPS fixed-timestep frame pacer.
 *
 * Models authentic feline biomechanics:
 * - Direct-registering 4-beat feline walk & brisk diagonal trot with acceleration/braking
 * - Expressive S-curve multi-segment tail physics & ear swivels
 * - Stalking crouch with rapid hind-quarter butt-wiggle before parabolic pounce
 * - Playful multi-swipe icon batting that nudges real taskbar icons
 * - Grooming (paw-lick & ear-wipe), big arch-back stretch, slow trust blinks
 * - Konyara signature back-roll yawn & woven straw hat with perched crimson butterfly
 */

export const CAT_TARGET_FPS = 18;
export const CAT_FRAME_INTERVAL_MS = 1000 / CAT_TARGET_FPS; // 55.5555... ms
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
  | 'pet';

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
  return {
    targetFps,
    frameIntervalMs: 1000 / targetFps,
    nextFrameTimeMs: null,
    lastRenderTimeMs: null,
    renderedFrames: 0,
    skippedTicks: 0,
    recentRenderTimestamps: [],
    recentIntervalsMs: [],
  };
}

/**
 * Strictly gates rendering to `targetFps` (default 18 FPS).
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
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function damp(current: number, target: number, lambda: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-lambda * dt));
}

export class KonyaraChoreographyEngine {
  private stageWidth: number;
  private marginPx = 44;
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

  // Expressive feline + Ghibli Konyara story loop:
  // brisk roam -> bat icon -> stalk/wiggle -> leap pounce -> groom -> roam ->
  // straw hat & butterfly -> cozy loaf nap -> roll & yawn -> big stretch -> watch -> roam
  private readonly storySequence: KonyaraState[] = [
    'walk',
    'play',
    'watch',
    'crouch',
    'pounce',
    'groom',
    'walk',
    'hat',
    'sleep',
    'roll_yawn',
    'stretch',
    'walk',
    'play',
  ];

  constructor(initialWidthPx = 1200) {
    this.stageWidth = Math.max(240, initialWidthPx);
    this.xPx = this.stageWidth * 0.24;
    this.targetX = this.stageWidth * 0.56;
    this.butterflyX = this.xPx + 66;
    this.minXPx = this.xPx;
    this.maxXPx = this.xPx;
  }

  public setStageWidth(widthPx: number): void {
    const safeWidth = Math.max(240, widthPx);
    if (Math.abs(safeWidth - this.stageWidth) < 1) return;
    const ratio = this.xPx / Math.max(1, this.stageWidth);
    this.stageWidth = safeWidth;
    this.xPx = this.clampX(ratio * safeWidth);
    this.targetX = this.clampX(this.targetX);
    this.butterflyX = this.clampX(this.butterflyX);
  }

  public setToys(toys: TaskbarToyRect[]): void {
    this.toys = toys
      .filter((t) => Number.isFinite(t.centerX))
      .map((t) => ({ id: t.id, centerX: this.clampX(t.centerX) }));
  }

  public triggerPet(): void {
    this.enterState('pet', 1.7);
  }

  public summonToToy(toyId: string): void {
    if (this.state === 'pet' || this.state === 'pounce') return;
    const found = this.toys.find((t) => t.id === toyId);
    if (!found) return;
    const targetX = this.clampX(found.centerX);
    this.activeToyId = found.id;
    this.targetX = targetX;
    if (Math.abs(targetX - this.xPx) < 28) {
      this.enterState('play', 2.0);
    } else {
      this.enterState('walk', 2.6, { x: targetX, toyId: found.id });
    }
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
      case 'sleep':
        return 3.0;
      case 'roll_yawn':
        return 2.8;
      case 'pet':
        return 1.7;
    }
  }

  private pickNextTargetX(): { x: number; toyId: string | null } {
    if (this.toys.length > 0) {
      const distant = this.toys.filter((t) => Math.abs(t.centerX - this.xPx) > 105);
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

    if (next === 'walk') {
      const target = targetOverride ?? this.pickNextTargetX();
      this.targetX = target.x;
      this.activeToyId = target.toyId;
      this.targetFacing = this.targetX >= this.xPx ? 1 : -1;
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
      this.pounceEndX = this.clampX(this.xPx + dir * Math.min(155, this.stageWidth * 0.18));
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

    // Periodic natural cat blinking & subtle ear radar flicks
    this.blinkTimer -= safeDt;
    if (this.blinkTimer <= 0) {
      this.blinkTimer = 2.2 + ((Math.sin(this.totalTime * 3.7) + 1) * 1.1);
    }
    const inBlink = this.blinkTimer < 0.16;
    const targetBlink = inBlink ? Math.sin((this.blinkTimer / 0.16) * Math.PI) : 0;
    this.blinkAmount = damp(this.blinkAmount, targetBlink, 24, safeDt);

    this.earTwitchTimer -= safeDt;
    if (this.earTwitchTimer <= 0) {
      this.earTwitchTimer = 1.9 + ((Math.cos(this.totalTime * 2.9) + 1) * 1.3);
    }
    this.earTwitch = this.earTwitchTimer < 0.18 ? Math.sin((this.earTwitchTimer / 0.18) * Math.PI) : 0;

    let nudgedToyId: string | null = null;
    let sparkleEvent = false;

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
    } else {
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
      // Joyful purr bounce with happy ^ ^ eyes & hearts
      const purr = Math.sin(this.stateTime * 15);
      targetJump = Math.max(0, purr) * 2.5;
      targetSquashX = 1.04 + purr * 0.03;
      targetSquashY = 0.96 - purr * 0.03;
      desiredHeadZ = Math.sin(this.stateTime * 6.5) * 0.14;
      if (this.stateTime >= this.stateDuration) {
        this.advanceBeat();
      }
    }

    // Dynamic tail wave speed matches emotional state (calm curl -> brisk sway -> rapid flick!)
    const tailSpeed =
      this.state === 'crouch'
        ? 11.5
        : this.state === 'pet'
          ? 13.0
          : this.state === 'play' || this.state === 'pounce'
            ? 8.5
            : this.state === 'walk'
              ? 6.2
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
    } else if (this.state === 'sleep') {
      targetBfX = this.clampX(this.xPx + Math.sin(this.butterflyPhase * 0.8) * 68);
      targetBfY = 38 + Math.sin(this.butterflyPhase * 2.4) * 6;
      this.butterflyVisible = true;
    } else if (this.state === 'walk') {
      targetBfX = this.clampX(this.xPx + this.targetFacing * 48 + Math.sin(this.butterflyPhase * 2.8) * 12);
      targetBfY = 32 + Math.sin(this.butterflyPhase * 4.8) * 7;
      this.butterflyVisible = true;
    } else {
      targetBfX = this.clampX(this.xPx + Math.sin(this.butterflyPhase * 2.1) * 38);
      targetBfY = 34 + Math.cos(this.butterflyPhase * 3.4) * 8;
      this.butterflyVisible = true;
    }
    this.butterflyX = damp(this.butterflyX, targetBfX, 5.5, safeDt);
    this.butterflyY = damp(this.butterflyY, targetBfY, 6.2, safeDt);
    const wingSpeed = this.state === 'hat' ? 6.0 : 18.0;
    const butterflyWingAngle = Math.sin(this.butterflyPhase * wingSpeed) * (this.state === 'hat' ? 0.4 : 1.0);

    // 4. Invariant check & telemetry bounds
    this.minXPx = Math.min(this.minXPx, this.xPx);
    this.maxXPx = Math.max(this.maxXPx, this.xPx);
    if (
      !Number.isFinite(this.xPx) ||
      !Number.isFinite(this.jumpOffsetPx) ||
      !Number.isFinite(this.butterflyX) ||
      !Number.isFinite(this.butterflyY) ||
      this.xPx < 0 ||
      this.xPx > this.stageWidth
    ) {
      this.glitches += 1;
      this.xPx = this.clampX(this.stageWidth * 0.5);
      this.jumpOffsetPx = 0;
      this.butterflyX = this.xPx + 36;
      this.butterflyY = 32;
    }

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
        statesVisited: Array.from(this.statesVisited),
        iconNudges: this.iconNudges,
        minXPx: this.minXPx,
        maxXPx: this.maxXPx,
        glitches: this.glitches,
      },
      nudgedToyId,
      sparkleEvent,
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

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CAT_FIXED_DT,
  CAT_FRAME_INTERVAL_MS,
  CAT_TARGET_FPS,
  createFixedFpsPacer,
  getPacerMetrics,
  KonyaraChoreographyEngine,
  stepFixedFpsPacer,
} from './catMascotEngine';

test('Fixed FPS pacer strictly locks rendering to 24 FPS at 60Hz, 120Hz, and 144Hz', () => {
  for (const displayHz of [60, 120, 144]) {
    const pacer = createFixedFpsPacer(CAT_TARGET_FPS);
    const tickMs = 1000 / displayHz;
    let now = 0;
    const totalSeconds = 5;
    const totalTicks = Math.round(totalSeconds * displayHz);

    for (let i = 0; i < totalTicks; i++) {
      stepFixedFpsPacer(pacer, now);
      now += tickMs;
    }

    const metrics = getPacerMetrics(pacer);
    // Expected rendered frames over 5s at 24 FPS: ~120 frames (within 23.2–24.8 FPS)
    assert.ok(
      metrics.measuredFps >= 23.2 && metrics.measuredFps <= 24.8,
      `At ${displayHz}Hz expected ~24 FPS, got ${metrics.measuredFps} FPS (rendered ${pacer.renderedFrames})`
    );
    assert.ok(
      Math.abs(metrics.intervalMsAvg - CAT_FRAME_INTERVAL_MS) < 2.0,
      `At ${displayHz}Hz average interval should be ~41.67ms, got ${metrics.intervalMsAvg}ms`
    );
  }
});

test('Fixed FPS pacer never bursts frames after background tab pause', () => {
  const pacer = createFixedFpsPacer(CAT_TARGET_FPS);
  assert.equal(stepFixedFpsPacer(pacer, 0), true);
  assert.equal(stepFixedFpsPacer(pacer, 16), false);
  // Simulate 10 second background tab suspension
  assert.equal(stepFixedFpsPacer(pacer, 10_000), true);
  // Next tick 16ms and 33ms later MUST NOT burst a catch-up frame (41.67ms interval)
  assert.equal(stepFixedFpsPacer(pacer, 10_016), false);
  assert.equal(stepFixedFpsPacer(pacer, 10_033), false);
  assert.equal(stepFixedFpsPacer(pacer, 10_042), true);
});

const AUTONOMOUS_STATES = [
  'walk',
  'play',
  'watch',
  'crouch',
  'pounce',
  'groom',
  'knead',
  'chase',
  'cool',
  'stretch',
  'hat',
  'sleep',
  'roll_yawn',
] as const;

function assertPoseFinite(pose: ReturnType<KonyaraChoreographyEngine['step']>['pose'], maxW: number): void {
  assert.equal(pose.glitches, 0, 'Zero glitches allowed');
  assert.ok(pose.xPx >= 0 && pose.xPx <= maxW, `xPx out of bounds [0, ${maxW}]: ${pose.xPx}`);
  assert.ok(Number.isFinite(pose.jumpOffsetPx), 'jumpOffsetPx must be finite');
  assert.ok(Number.isFinite(pose.velocityXPx), 'velocityXPx must be finite');
  assert.ok(Number.isFinite(pose.butterflyX) && Number.isFinite(pose.butterflyY), 'butterfly coords finite');
  assert.ok(Number.isFinite(pose.dragLiftPx) && pose.dragLiftPx >= 0 && pose.dragLiftPx <= 28, `dragLiftPx out of range: ${pose.dragLiftPx}`);
  assert.ok(Number.isFinite(pose.dragSway) && pose.dragSway >= -1 && pose.dragSway <= 1, `dragSway out of range: ${pose.dragSway}`);
  assert.ok(Number.isFinite(pose.lookOffsetX) && pose.lookOffsetX >= -1 && pose.lookOffsetX <= 1, `lookOffsetX out of range: ${pose.lookOffsetX}`);
  assert.ok(Number.isFinite(pose.lookOffsetY) && pose.lookOffsetY >= -1 && pose.lookOffsetY <= 1, `lookOffsetY out of range: ${pose.lookOffsetY}`);
  assert.ok(Number.isFinite(pose.purrPulse) && pose.purrPulse >= 0 && pose.purrPulse <= 1, `purrPulse out of range: ${pose.purrPulse}`);
  assert.ok(Number.isFinite(pose.dustPulse) && pose.dustPulse >= 0 && pose.dustPulse <= 1, `dustPulse out of range: ${pose.dustPulse}`);
}

test('Konyara choreography traverses desktop taskbar (1280px), visits all 13 autonomous states, emits FX, with zero glitches', () => {
  const engine = new KonyaraChoreographyEngine(1280);
  engine.setToys([
    { id: 'logo', centerX: 90 },
    { id: 'nav-tabs', centerX: 520 },
    { id: 'prompt', centerX: 920 },
    { id: 'deploy', centerX: 1180 },
  ]);

  let totalNudges = 0;
  let maxAbsVelocity = 0;
  let maxGaitPhase = 0;
  let sawDustEvent = false;
  let sawPurrNote = false;
  let lastPose = engine.step(CAT_FIXED_DT).pose;

  // Run 1260 frames at strictly 24 FPS = 52.5 full simulated seconds
  for (let i = 0; i < 1260; i++) {
    const res = engine.step(CAT_FIXED_DT);
    lastPose = res.pose;
    if (res.nudgedToyId) totalNudges += 1;
    if (res.dustEvent !== null) sawDustEvent = true;
    if (res.purrNoteEvent) sawPurrNote = true;
    maxAbsVelocity = Math.max(maxAbsVelocity, Math.abs(lastPose.velocityXPx));
    maxGaitPhase = Math.max(maxGaitPhase, lastPose.gaitPhase);
    assertPoseFinite(lastPose, 1280);
  }

  const travelSpan = lastPose.maxXPx - lastPose.minXPx;
  assert.ok(travelSpan > 250, `Cat should roam widely across taskbar (traveled ${travelSpan.toFixed(1)}px)`);
  assert.ok(maxAbsVelocity > 90, `Cat should walk briskly without sluggishness (peak ${maxAbsVelocity.toFixed(1)}px/s)`);
  assert.ok(maxGaitPhase > 20, `Gait phase should cycle through multiple strides (${maxGaitPhase.toFixed(1)} rad)`);
  assert.ok(totalNudges >= 2, `Cat should playfully nudge taskbar icons (nudged ${totalNudges} times)`);
  assert.ok(sawDustEvent, 'Expected at least one dustEvent during walk/chase/pounce');
  assert.ok(sawPurrNote, 'Expected at least one purrNoteEvent during knead');
  for (const expectedState of AUTONOMOUS_STATES) {
    assert.ok(
      lastPose.statesVisited.includes(expectedState),
      `Expected Konyara to visit "${expectedState}", visited: ${lastPose.statesVisited.join(', ')}`
    );
  }
});

test('Konyara mobile choreography (340px) stays inside bounds and visits all 13 autonomous states', () => {
  const engine = new KonyaraChoreographyEngine(340);
  engine.setToys([
    { id: 'mobile-analysis', centerX: 60 },
    { id: 'mobile-arena', centerX: 170 },
    { id: 'mobile-prompt', centerX: 280 },
  ]);

  let totalNudges = 0;
  let lastPose = engine.step(CAT_FIXED_DT).pose;

  for (let i = 0; i < 1260; i++) {
    const res = engine.step(CAT_FIXED_DT);
    lastPose = res.pose;
    if (res.nudgedToyId) totalNudges += 1;
    assertPoseFinite(lastPose, 340);
  }

  const travelSpan = lastPose.maxXPx - lastPose.minXPx;
  assert.ok(travelSpan > 120, `Cat should roam across mobile bar (traveled ${travelSpan.toFixed(1)}px)`);
  assert.ok(totalNudges >= 2, `Cat should nudge mobile tabs (nudged ${totalNudges} times)`);
  for (const expectedState of AUTONOMOUS_STATES) {
    assert.ok(
      lastPose.statesVisited.includes(expectedState),
      `Expected mobile Konyara to visit "${expectedState}", visited: ${lastPose.statesVisited.join(', ')}`
    );
  }
});

test('Konyara responds smoothly to pet and toy summon without glitches', () => {
  const engine = new KonyaraChoreographyEngine(1000);
  engine.setToys([{ id: 'deploy', centerX: 880 }]);

  engine.triggerPet();
  assert.equal(engine.getCurrentState(), 'pet');
  let sawPurrNote = false;
  let maxPurrPulse = 0;
  for (let i = 0; i < 24; i++) {
    const { pose, purrNoteEvent } = engine.step(CAT_FIXED_DT);
    assert.equal(pose.glitches, 0);
    if (purrNoteEvent) sawPurrNote = true;
    maxPurrPulse = Math.max(maxPurrPulse, pose.purrPulse);
  }
  const midPet = engine.step(CAT_FIXED_DT).pose;
  assert.ok(midPet.petWeight > 0.5, 'petWeight should blend smoothly > 0.5');
  assert.ok(maxPurrPulse > 0, 'purrPulse should rise > 0 during pet');
  assert.ok(sawPurrNote, 'Expected purrNoteEvent during pet');

  // After pet duration finishes (24 + 1 + 24 = 49 frames = 2.04s > 1.7s), summoning to toy triggers walk/play
  for (let i = 0; i < 24; i++) engine.step(CAT_FIXED_DT);
  engine.summonToToy('deploy');
  assert.ok(
    engine.getCurrentState() === 'walk' || engine.getCurrentState() === 'play',
    `Expected walk/play after summonToToy, got ${engine.getCurrentState()}`
  );
});

test('CORE-12: summonToToy preserves targetX and walks directly toward the summoned toy', () => {
  const engine = new KonyaraChoreographyEngine(1000);
  engine.setToys([
    { id: 'left-toy', centerX: 120 },
    { id: 'right-toy', centerX: 880 },
  ]);
  const startX = engine.step(CAT_FIXED_DT).pose.xPx;
  engine.summonToToy('right-toy');
  assert.equal(engine.getCurrentState(), 'walk');
  let pose = engine.step(CAT_FIXED_DT).pose;
  for (let i = 0; i < 54; i++) {
    pose = engine.step(CAT_FIXED_DT).pose;
  }
  assert.ok(pose.xPx > startX + 100, `Expected cat to walk right toward 880 from ${startX}, got ${pose.xPx}`);
  assert.equal(pose.targetFacing, 1);
});

test('Drag & drop lifecycle clamps bounds, ignores invalid input, emits landing dust, and resumes roam', () => {
  const engine = new KonyaraChoreographyEngine(340);
  engine.setToys([{ id: 'mobile-prompt', centerX: 280 }]);

  // Idempotent endDrag when not dragging
  engine.endDrag();
  assert.notEqual(engine.getCurrentState(), 'drop_land');

  engine.startDrag(200, 18);
  assert.equal(engine.getCurrentState(), 'drag');
  // summonToToy and triggerPet must be ignored while dragging
  engine.summonToToy('mobile-prompt');
  engine.triggerPet();
  assert.equal(engine.getCurrentState(), 'drag');

  const initialDrag = engine.step(CAT_FIXED_DT).pose;
  assert.ok(initialDrag.dragLiftPx >= 0 && initialDrag.dragLiftPx <= 28);
  assertPoseFinite(initialDrag, 340);

  // Overshoot drag coordinates and lift must clamp safely
  engine.updateDrag(9999, 99);
  for (let i = 0; i < 20; i++) {
    const pose = engine.step(CAT_FIXED_DT).pose;
    assertPoseFinite(pose, 340);
  }
  const clampedRight = engine.step(CAT_FIXED_DT).pose;
  assert.ok(clampedRight.xPx <= 304, `Expected right clamp <= 304, got ${clampedRight.xPx}`);
  assert.ok(clampedRight.dragLiftPx <= 28);

  // NaN / negative lift must not poison state
  engine.updateDrag(Number.NaN, -10);
  const nanSafe = engine.step(CAT_FIXED_DT).pose;
  assertPoseFinite(nanSafe, 340);
  assert.ok(nanSafe.dragLiftPx >= 0);

  // Release enters drop_land, emits landing dust event on first step, preserves xPx
  const dropX = nanSafe.xPx;
  engine.endDrag();
  assert.equal(engine.getCurrentState(), 'drop_land');
  const firstDrop = engine.step(CAT_FIXED_DT);
  assert.equal(firstDrop.dustEvent, 'land');
  assert.ok(Math.abs(firstDrop.pose.xPx - dropX) < 1);
  assertPoseFinite(firstDrop.pose, 340);

  // Calling endDrag again during drop_land is a no-op
  engine.endDrag();
  assert.equal(engine.getCurrentState(), 'drop_land');

  // After drop_land (0.65s = ~16 frames), cat resumes an autonomous state
  let settled = firstDrop.pose;
  for (let i = 0; i < 24; i++) {
    settled = engine.step(CAT_FIXED_DT).pose;
    assertPoseFinite(settled, 340);
  }
  assert.notEqual(settled.state, 'drag');
  assert.notEqual(settled.state, 'drop_land');
  assert.equal(settled.dragLiftPx, 0);
});

test('setLookTarget tracks gaze within [-1, 1] bounds and decays cleanly on null or non-finite inputs', () => {
  const engine = new KonyaraChoreographyEngine(1000);
  engine.forceState('watch');

  engine.setLookTarget(99999, -99999);
  let pose = engine.step(CAT_FIXED_DT).pose;
  for (let i = 0; i < 12; i++) pose = engine.step(CAT_FIXED_DT).pose;
  assert.ok(pose.lookOffsetX > 0 && pose.lookOffsetX <= 1, `Expected lookOffsetX in (0, 1], got ${pose.lookOffsetX}`);
  assert.ok(pose.lookOffsetY < 0 && pose.lookOffsetY >= -1, `Expected lookOffsetY in [-1, 0), got ${pose.lookOffsetY}`);

  engine.setLookTarget(-99999, 99999);
  for (let i = 0; i < 18; i++) pose = engine.step(CAT_FIXED_DT).pose;
  assert.ok(pose.lookOffsetX < 0 && pose.lookOffsetX >= -1, `Expected lookOffsetX in [-1, 0), got ${pose.lookOffsetX}`);
  assert.ok(pose.lookOffsetY > 0 && pose.lookOffsetY <= 1, `Expected lookOffsetY in (0, 1], got ${pose.lookOffsetY}`);

  const beforeClear = Math.abs(pose.lookOffsetX);
  engine.setLookTarget(Number.NaN, Number.POSITIVE_INFINITY);
  for (let i = 0; i < 12; i++) pose = engine.step(CAT_FIXED_DT).pose;
  assert.ok(Math.abs(pose.lookOffsetX) < beforeClear, 'lookOffsetX should decay after non-finite target');

  const beforeNull = Math.abs(pose.lookOffsetX);
  engine.setLookTarget(null, null);
  for (let i = 0; i < 18; i++) pose = engine.step(CAT_FIXED_DT).pose;
  assert.ok(Math.abs(pose.lookOffsetX) < beforeNull, 'lookOffsetX should decay after null target');
  assert.equal(pose.glitches, 0);
});

test('getStaticReducedMotionPose returns pure calm centered loaf snapshot without mutating engine', () => {
  for (const width of [1280, 340]) {
    const engine = new KonyaraChoreographyEngine(width);
    engine.forceState('chase');
    const pose = engine.getStaticReducedMotionPose();
    assert.equal(engine.getCurrentState(), 'chase', 'getStaticReducedMotionPose must not mutate engine state');
    assert.equal(pose.state, 'sleep');
    assert.equal(pose.sleepWeight, 1);
    assert.equal(pose.xPx, width * 0.5);
    assert.equal(pose.velocityXPx, 0);
    assert.equal(pose.jumpOffsetPx, 0);
    assert.equal(pose.dragLiftPx, 0);
    assert.equal(pose.dragSway, 0);
    assert.equal(pose.lookOffsetX, 0);
    assert.equal(pose.lookOffsetY, 0);
    assert.equal(pose.purrPulse, 0);
    assert.equal(pose.dustPulse, 0);
    assert.equal(pose.butterflyVisible, false);
    assert.equal(pose.glitches, 0);
  }
});

test('Resizing from desktop (1280px) to mobile (340px) mid-pounce keeps cat strictly inside bounds', () => {
  const engine = new KonyaraChoreographyEngine(1280);
  engine.forceState('pounce');
  for (let i = 0; i < 5; i++) engine.step(CAT_FIXED_DT);
  engine.setStageWidth(340);
  for (let i = 0; i < 30; i++) {
    const pose = engine.step(CAT_FIXED_DT).pose;
    assertPoseFinite(pose, 340);
  }
});

test('Crouch transitions into pounce exactly once (no double-pounce)', () => {
  const engine = new KonyaraChoreographyEngine(1280);
  // Advance until crouch is entered
  let enteredCrouch = false;
  let pounceFrames = 0;
  let sawPounce = false;
  for (let i = 0; i < 400; i++) {
    const state = engine.step(CAT_FIXED_DT).pose.state;
    if (!enteredCrouch && state === 'crouch') enteredCrouch = true;
    if (enteredCrouch && state === 'pounce') {
      sawPounce = true;
      pounceFrames += 1;
    } else if (sawPounce && state !== 'pounce') {
      break;
    }
  }
  assert.ok(sawPounce, 'Expected crouch to transition into pounce');
  // Single pounce is 0.85s (~21 frames at 24 FPS); double-pounce would be ~42 frames
  assert.ok(pounceFrames <= 25, `Expected single pounce (<=25 frames), got ${pounceFrames} frames`);
});

test('Non-finite constructor and setStageWidth inputs cannot poison engine state or static pose', () => {
  for (const badWidth of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
    const engine = new KonyaraChoreographyEngine(badWidth);
    const staticPose = engine.getStaticReducedMotionPose();
    assert.ok(Number.isFinite(staticPose.xPx) && Number.isFinite(staticPose.minXPx) && Number.isFinite(staticPose.maxXPx));
    const stepPose = engine.step(CAT_FIXED_DT).pose;
    assert.equal(stepPose.glitches, 0);
    assert.ok(Number.isFinite(stepPose.xPx) && Number.isFinite(stepPose.minXPx) && Number.isFinite(stepPose.maxXPx));

    engine.setStageWidth(Number.NaN);
    engine.setStageWidth(Number.POSITIVE_INFINITY);
    const afterBadResize = engine.step(CAT_FIXED_DT).pose;
    assert.equal(afterBadResize.glitches, 0);
    assert.ok(Number.isFinite(afterBadResize.xPx) && Number.isFinite(afterBadResize.minXPx) && Number.isFinite(afterBadResize.maxXPx));
  }

  // setStageWidth before first step keeps minXPx/maxXPx finite and bounded inside new width
  const shrinking = new KonyaraChoreographyEngine(1280);
  shrinking.setStageWidth(240);
  const reduced = shrinking.getStaticReducedMotionPose();
  assert.ok(reduced.xPx >= 0 && reduced.xPx <= 240);
  const pose = shrinking.step(CAT_FIXED_DT).pose;
  assertPoseFinite(pose, 240);
  assert.ok(pose.minXPx >= 0 && pose.maxXPx <= 240);
});

test('Rapid startDrag -> endDrag -> startDrag before next step never leaks land dust into drag', () => {
  const engine = new KonyaraChoreographyEngine(390);
  for (let i = 0; i < 20; i++) {
    engine.startDrag(120, 20);
    engine.endDrag();
    engine.startDrag(240, 22);
    const res = engine.step(CAT_FIXED_DT);
    assert.equal(res.pose.state, 'drag');
    assert.notEqual(res.dustEvent, 'land', `Iteration ${i} leaked land dust while in drag`);
    assertPoseFinite(res.pose, 390);
  }
});

test('Rapid startDrag -> endDrag -> triggerPet before next step rejects mid-air pet and keeps drop_land clean', () => {
  const engine = new KonyaraChoreographyEngine(390);
  engine.startDrag(180, 20);
  engine.endDrag();
  engine.triggerPet();
  assert.equal(engine.getCurrentState(), 'drop_land', 'triggerPet must be ignored during drop_land');
  const res = engine.step(CAT_FIXED_DT);
  assert.equal(res.pose.state, 'drop_land');
  assert.equal(res.dustEvent, 'land');
  assertPoseFinite(res.pose, 390);
});

test('createFixedFpsPacer validates invalid targetFps values and falls back to CAT_TARGET_FPS', () => {
  for (const invalidFps of [0, -24, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
    const pacer = createFixedFpsPacer(invalidFps);
    assert.equal(pacer.targetFps, CAT_TARGET_FPS);
    assert.equal(pacer.frameIntervalMs, CAT_FRAME_INTERVAL_MS);
    assert.equal(stepFixedFpsPacer(pacer, 0), true);
    assert.equal(stepFixedFpsPacer(pacer, 16), false);
    assert.equal(stepFixedFpsPacer(pacer, 42), true);
  }
});

test('Ratio-scaled setStageWidth mid-pounce and mid-drag stays bounded without snap-back jumps', () => {
  // Mid-pounce shrink: 1280 -> 240
  const pouncer = new KonyaraChoreographyEngine(1280);
  pouncer.forceState('pounce');
  let prev = pouncer.step(CAT_FIXED_DT).pose;
  for (let i = 0; i < 6; i++) prev = pouncer.step(CAT_FIXED_DT).pose;
  const expectedRatioX = prev.xPx * (240 / 1280);
  pouncer.setStageWidth(240);
  const afterResize = pouncer.step(CAT_FIXED_DT).pose;
  assertPoseFinite(afterResize, 240);
  assert.ok(
    Math.abs(afterResize.xPx - expectedRatioX) < 16,
    `Expected smooth ratio-scaled pounce near ${expectedRatioX.toFixed(1)}, got ${afterResize.xPx.toFixed(1)}`
  );

  // Mid-drag shrink: 1280 -> 240 keeps dragTargetX proportional instead of snapping to wall
  const dragger = new KonyaraChoreographyEngine(1280);
  dragger.startDrag(640, 20);
  dragger.step(CAT_FIXED_DT);
  dragger.setStageWidth(240);
  const dragAfter = dragger.step(CAT_FIXED_DT).pose;
  assertPoseFinite(dragAfter, 240);
  assert.ok(
    Math.abs(dragAfter.xPx - 120) < 10,
    `Expected drag to stay centered near 120 after 1280->240 resize, got ${dragAfter.xPx.toFixed(1)}`
  );
});


test('Cool pose follows the pounce, plays music notes, and hands back to grooming', () => {
  const engine = new KonyaraChoreographyEngine(1280);
  const order: string[] = [];
  let coolNotes = 0;
  for (let i = 0; i < 600; i++) {
    const { pose, purrNoteEvent } = engine.step(CAT_FIXED_DT);
    if (order[order.length - 1] !== pose.state) order.push(pose.state);
    if (pose.state === 'cool' && purrNoteEvent) coolNotes += 1;
    if (pose.state === 'groom') break;
  }
  assert.deepEqual(order.slice(-3), ['pounce', 'cool', 'groom']);
  assert.ok(coolNotes >= 2, `Expected at least 2 music notes, got ${coolNotes}`);
});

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

test('Fixed FPS pacer strictly locks rendering to 18 FPS at 60Hz, 120Hz, and 144Hz', () => {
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
    // Expected rendered frames over 5s at 18 FPS: ~90 frames (within 17.4–18.6 FPS)
    assert.ok(
      metrics.measuredFps >= 17.4 && metrics.measuredFps <= 18.6,
      `At ${displayHz}Hz expected ~18 FPS, got ${metrics.measuredFps} FPS (rendered ${pacer.renderedFrames})`
    );
    assert.ok(
      Math.abs(metrics.intervalMsAvg - CAT_FRAME_INTERVAL_MS) < 2.0,
      `At ${displayHz}Hz average interval should be ~55.56ms, got ${metrics.intervalMsAvg}ms`
    );
  }
});

test('Fixed FPS pacer never bursts frames after background tab pause', () => {
  const pacer = createFixedFpsPacer(CAT_TARGET_FPS);
  assert.equal(stepFixedFpsPacer(pacer, 0), true);
  assert.equal(stepFixedFpsPacer(pacer, 16), false);
  // Simulate 10 second background tab suspension
  assert.equal(stepFixedFpsPacer(pacer, 10_000), true);
  // Next tick 16ms later MUST NOT burst a catch-up frame
  assert.equal(stepFixedFpsPacer(pacer, 10_016), false);
  assert.equal(stepFixedFpsPacer(pacer, 10_033), false);
  assert.equal(stepFixedFpsPacer(pacer, 10_056), true);
});

test('Konyara choreography traverses taskbar, cycles expressive Ghibli states, nudges icons, with zero glitches', () => {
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
  let lastPose = engine.step(CAT_FIXED_DT).pose;

  // Run 950 frames at strictly 18 FPS = ~52.8 full simulated seconds
  for (let i = 0; i < 950; i++) {
    const res = engine.step(CAT_FIXED_DT);
    lastPose = res.pose;
    if (res.nudgedToyId) totalNudges += 1;
    maxAbsVelocity = Math.max(maxAbsVelocity, Math.abs(lastPose.velocityXPx));
    maxGaitPhase = Math.max(maxGaitPhase, lastPose.gaitPhase);

    // Verify strict spatial & numerical invariants every single frame
    assert.equal(lastPose.glitches, 0, 'Zero glitches allowed');
    assert.ok(lastPose.xPx >= 0 && lastPose.xPx <= 1280, `xPx out of bounds: ${lastPose.xPx}`);
    assert.ok(Number.isFinite(lastPose.jumpOffsetPx), 'jumpOffsetPx must be finite');
    assert.ok(Number.isFinite(lastPose.velocityXPx), 'velocityXPx must be finite');
    assert.ok(Number.isFinite(lastPose.butterflyX) && Number.isFinite(lastPose.butterflyY), 'butterfly coords finite');
  }

  const travelSpan = lastPose.maxXPx - lastPose.minXPx;
  assert.ok(travelSpan > 250, `Cat should roam widely across taskbar (traveled ${travelSpan.toFixed(1)}px)`);
  assert.ok(maxAbsVelocity > 90, `Cat should walk briskly without sluggishness (peak ${maxAbsVelocity.toFixed(1)}px/s)`);
  assert.ok(maxGaitPhase > 20, `Gait phase should cycle through multiple strides (${maxGaitPhase.toFixed(1)} rad)`);
  assert.ok(totalNudges >= 2, `Cat should playfully nudge taskbar icons (nudged ${totalNudges} times)`);
  for (const expectedState of [
    'walk',
    'play',
    'watch',
    'crouch',
    'pounce',
    'groom',
    'stretch',
    'hat',
    'sleep',
    'roll_yawn',
  ] as const) {
    assert.ok(
      lastPose.statesVisited.includes(expectedState),
      `Expected Konyara to visit "${expectedState}", visited: ${lastPose.statesVisited.join(', ')}`
    );
  }
});

test('Konyara responds smoothly to pet and toy summon without glitches', () => {
  const engine = new KonyaraChoreographyEngine(1000);
  engine.setToys([{ id: 'deploy', centerX: 880 }]);

  engine.triggerPet();
  assert.equal(engine.getCurrentState(), 'pet');
  for (let i = 0; i < 20; i++) {
    const { pose } = engine.step(CAT_FIXED_DT);
    assert.equal(pose.glitches, 0);
  }
  const midPet = engine.step(CAT_FIXED_DT).pose;
  assert.ok(midPet.petWeight > 0.5, 'petWeight should blend smoothly > 0.5');

  // After pet duration finishes, summoning to toy triggers walk/play
  for (let i = 0; i < 20; i++) engine.step(CAT_FIXED_DT);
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
  for (let i = 0; i < 40; i++) {
    pose = engine.step(CAT_FIXED_DT).pose;
  }
  assert.ok(pose.xPx > startX + 100, `Expected cat to walk right toward 880 from ${startX}, got ${pose.xPx}`);
  assert.equal(pose.targetFacing, 1);
});


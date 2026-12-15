/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeGrabOffsetX,
  computeMaxThumbTravel,
  computeSlideProgress,
  shouldConfirmOnDrag,
  shouldConfirmOnRelease,
} from './slideConfirmMath';

test('computeMaxThumbTravel handles normal and tiny tracks safely', () => {
  assert.equal(computeMaxThumbTravel(304, 40), 260);
  assert.equal(computeMaxThumbTravel(20, 40), 0);
});

test('computeSlideProgress clamps cleanly to [0, 1]', () => {
  const trackLeft = 100;
  const trackWidth = 304; // maxTravel = 260
  const thumbSize = 40;
  const grabOffsetX = 20;

  // At initial left position (trackLeft + 2 + 20 = 122)
  assert.equal(
    computeSlideProgress({ clientX: 122, trackLeft, trackWidth, thumbSize, grabOffsetX }),
    0
  );
  // Halfway (122 + 130 = 252)
  assert.equal(
    computeSlideProgress({ clientX: 252, trackLeft, trackWidth, thumbSize, grabOffsetX }),
    0.5
  );
  // Full right (122 + 260 = 382)
  assert.equal(
    computeSlideProgress({ clientX: 382, trackLeft, trackWidth, thumbSize, grabOffsetX }),
    1
  );
  // Overshoot clamps to 1
  assert.equal(
    computeSlideProgress({ clientX: 600, trackLeft, trackWidth, thumbSize, grabOffsetX }),
    1
  );
  // Undershoot clamps to 0
  assert.equal(
    computeSlideProgress({ clientX: 10, trackLeft, trackWidth, thumbSize, grabOffsetX }),
    0
  );
});

test('computeGrabOffsetX preserves offset inside thumb and centers outside thumb', () => {
  // Thumb spans [102, 142] when trackLeft=100, offset=0, thumbSize=40
  assert.equal(computeGrabOffsetX(112, 100, 0, 40), 10);
  assert.equal(computeGrabOffsetX(250, 100, 0, 40), 20);
});

test('confirm thresholds trigger smoothly on end-drag and forgiving release', () => {
  assert.equal(shouldConfirmOnDrag(0.93), false);
  assert.equal(shouldConfirmOnDrag(0.95), true);
  assert.equal(shouldConfirmOnRelease(0.71), false);
  assert.equal(shouldConfirmOnRelease(0.72), true);
  assert.equal(shouldConfirmOnRelease(1), true);
});

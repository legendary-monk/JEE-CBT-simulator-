/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export const SLIDE_RELEASE_THRESHOLD = 0.72;
export const SLIDE_AUTO_CONFIRM_THRESHOLD = 0.94;
export const SLIDE_TRACK_PADDING = 4;

export interface SlideProgressInput {
  clientX: number;
  trackLeft: number;
  trackWidth: number;
  thumbSize: number;
  grabOffsetX: number;
}

/**
 * Computes normalized [0, 1] slide progress from pointer X coordinate while preserving
 * the initial grab offset within the thumb so touch and mouse drags feel locked to the finger.
 */
export function computeSlideProgress(input: SlideProgressInput): number {
  const maxTravel = computeMaxThumbTravel(input.trackWidth, input.thumbSize);
  if (maxTravel <= 0) return 0;
  const thumbLeft = input.clientX - input.trackLeft - input.grabOffsetX - SLIDE_TRACK_PADDING / 2;
  return Math.max(0, Math.min(1, thumbLeft / maxTravel));
}

export function computeMaxThumbTravel(trackWidth: number, thumbSize: number): number {
  return Math.max(0, trackWidth - thumbSize - SLIDE_TRACK_PADDING);
}

/**
 * Computes where inside the thumb the user grabbed (clamped to [0, thumbSize]).
 * If the user pressed outside the thumb along the track, centers the grab at thumbSize / 2.
 */
export function computeGrabOffsetX(
  clientX: number,
  trackLeft: number,
  currentThumbOffsetX: number,
  thumbSize: number
): number {
  const thumbStart = trackLeft + SLIDE_TRACK_PADDING / 2 + currentThumbOffsetX;
  const thumbEnd = thumbStart + thumbSize;
  if (clientX >= thumbStart && clientX <= thumbEnd) {
    return clientX - thumbStart;
  }
  return thumbSize / 2;
}

export function shouldConfirmOnDrag(progress: number): boolean {
  return progress >= SLIDE_AUTO_CONFIRM_THRESHOLD;
}

export function shouldConfirmOnRelease(progress: number): boolean {
  return progress >= SLIDE_RELEASE_THRESHOLD;
}

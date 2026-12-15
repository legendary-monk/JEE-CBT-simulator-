/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { QuestionState } from '../types';

interface UgeePaletteGlyphProps {
  state: QuestionState;
  label: number | string;
  size?: 'sm' | 'md';
  isCurrent?: boolean;
}

/**
 * Pixel-accurate TCS iON Digital Zone (iDC) 5-state geometric question glyphs:
 * 1. NOT_VISITED: #E6E6E6 rounded square with #CCCCCC border
 * 2. NOT_ANSWERED: #D9534F downward-pointing shield / inverted pentagon
 * 3. ANSWERED: #5CB85C upward-pointing shield / pentagon
 * 4. MARKED_FOR_REVIEW: #6A4C93 purple solid circle
 * 5. ANSWERED_AND_MARKED_FOR_REVIEW: #6A4C93 purple circle + #5CB85C bottom-right dot
 */
export const UgeePaletteGlyph: React.FC<UgeePaletteGlyphProps> = ({
  state,
  label,
  size = 'md',
  isCurrent = false,
}) => {
  const dims = size === 'sm' ? { w: 28, h: 26, fontSize: 11 } : { w: 42, h: 36, fontSize: 13 };

  return (
    <span
      className="relative inline-flex items-center justify-center shrink-0 select-none"
      style={{
        width: `${dims.w}px`,
        height: `${dims.h}px`,
        outline: isCurrent ? '2px solid #1A1A1A' : undefined,
        outlineOffset: isCurrent ? '1px' : undefined,
      }}
    >
      {state === 'NOT_VISITED' && (
        <svg
          width={dims.w}
          height={dims.h}
          viewBox="0 0 42 36"
          aria-hidden="true"
          className="block"
        >
          <rect
            x="2"
            y="2"
            width="38"
            height="32"
            rx="4"
            ry="4"
            fill="#E6E6E6"
            stroke="#BFBFBF"
            strokeWidth="1.5"
          />
          <text
            x="21"
            y="22.5"
            textAnchor="middle"
            fill="#333333"
            fontSize={dims.fontSize + 1}
            fontWeight="700"
            fontFamily="Arial, Verdana, sans-serif"
          >
            {label}
          </text>
        </svg>
      )}

      {state === 'NOT_ANSWERED' && (
        <svg
          width={dims.w}
          height={dims.h}
          viewBox="0 0 42 36"
          aria-hidden="true"
          className="block"
        >
          {/* Downward-pointing shield / inverted pentagon */}
          <polygon
            points="2,2 40,2 40,22 21,34 2,22"
            fill="#D9534F"
            stroke="#B52B27"
            strokeWidth="1.2"
          />
          <text
            x="21"
            y="20.5"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize={dims.fontSize + 1}
            fontWeight="700"
            fontFamily="Arial, Verdana, sans-serif"
          >
            {label}
          </text>
        </svg>
      )}

      {state === 'ANSWERED' && (
        <svg
          width={dims.w}
          height={dims.h}
          viewBox="0 0 42 36"
          aria-hidden="true"
          className="block"
        >
          {/* Upward-pointing shield / pentagon */}
          <polygon
            points="21,2 40,14 40,34 2,34 2,14"
            fill="#5CB85C"
            stroke="#449D44"
            strokeWidth="1.2"
          />
          <text
            x="21"
            y="25.5"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize={dims.fontSize + 1}
            fontWeight="700"
            fontFamily="Arial, Verdana, sans-serif"
          >
            {label}
          </text>
        </svg>
      )}

      {state === 'MARKED_FOR_REVIEW' && (
        <svg
          width={dims.w}
          height={dims.h}
          viewBox="0 0 42 36"
          aria-hidden="true"
          className="block"
        >
          <circle
            cx="21"
            cy="18"
            r="16"
            fill="#6A4C93"
            stroke="#533977"
            strokeWidth="1.2"
          />
          <text
            x="21"
            y="22.5"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize={dims.fontSize + 1}
            fontWeight="700"
            fontFamily="Arial, Verdana, sans-serif"
          >
            {label}
          </text>
        </svg>
      )}

      {state === 'ANSWERED_AND_MARKED_FOR_REVIEW' && (
        <svg
          width={dims.w}
          height={dims.h}
          viewBox="0 0 42 36"
          aria-hidden="true"
          className="block"
        >
          <circle
            cx="21"
            cy="18"
            r="16"
            fill="#6A4C93"
            stroke="#533977"
            strokeWidth="1.2"
          />
          <text
            x="21"
            y="22.5"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize={dims.fontSize + 1}
            fontWeight="700"
            fontFamily="Arial, Verdana, sans-serif"
          >
            {label}
          </text>
          {/* Overlapping bottom-right green status indicator (evaluated) */}
          <circle
            cx="33"
            cy="28"
            r="5.5"
            fill="#5CB85C"
            stroke="#FFFFFF"
            strokeWidth="1.6"
          />
        </svg>
      )}
    </span>
  );
};

export default UgeePaletteGlyph;

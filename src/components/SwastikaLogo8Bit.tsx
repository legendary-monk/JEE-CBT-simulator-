/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

interface SwastikaLogo8BitProps {
  size?: number;
  className?: string;
}

/**
 * Traditional orthogonal right-facing Hindu Swastika rendered in crisp 8-bit
 * pixel art (21x21 exact-symmetry pixel grid with 4 auspicious bindu dots,
 * saffron-vermilion body, gold 8-bit highlights, and deep crimson pixel shade)
 * with smooth GPU compositor-only continuous rotation.
 */
export const SwastikaLogo8Bit: React.FC<SwastikaLogo8BitProps> = ({
  size = 40,
  className = '',
}) => {
  return (
    <div
      data-testid="swastika-8bit-logo"
      data-glass-skip=""
      className={`relative inline-flex items-center justify-center rounded-[12px] shrink-0 select-none overflow-hidden ${className}`}
      style={{
        width: size,
        height: size,
        background:
          'linear-gradient(145deg, rgba(255, 247, 237, 0.78) 0%, rgba(254, 215, 170, 0.45) 100%)',
        border: '1px solid rgba(251, 146, 60, 0.45)',
        boxShadow:
          '0 2px 10px rgba(234, 88, 12, 0.22), inset 0 1px 0 rgba(255, 255, 255, 0.85)',
      }}
      aria-label="JEE CBT Atlas 8-bit Hindu Swastika logo"
      title="JEE CBT Atlas"
    >
      {/* Subtle inner 8-bit glass sheen */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[11px]"
        style={{
          background:
            'radial-gradient(circle at 30% 22%, rgba(255, 255, 255, 0.55) 0%, transparent 62%)',
        }}
      />

      {/* Continuously rotating 8-bit pixel-art Hindu Swastika */}
      <svg
        viewBox="0 0 21 21"
        width={Math.round(size * 0.78)}
        height={Math.round(size * 0.78)}
        shapeRendering="crispEdges"
        className="swastika-8bit-spin relative z-10 block"
        role="img"
        aria-hidden="true"
      >
        {/* 8-bit Pixel Drop Shadow Layer (+1,+1 offset in deep kumkum) */}
        <g fill="#7c2d12" opacity="0.45">
          <rect x="10" y="3" width="3" height="17" />
          <rect x="3" y="10" width="17" height="3" />
          <rect x="10" y="3" width="10" height="3" />
          <rect x="17" y="10" width="3" height="10" />
          <rect x="3" y="17" width="10" height="3" />
          <rect x="3" y="3" width="3" height="10" />
          {/* 4 Bindu dot shadows */}
          <rect x="7" y="7" width="2" height="2" />
          <rect x="14" y="7" width="2" height="2" />
          <rect x="14" y="14" width="2" height="2" />
          <rect x="7" y="14" width="2" height="2" />
        </g>

        {/* Primary Auspicious Vermilion-Saffron Body (exact 21x21 symmetry) */}
        <g fill="#ea580c">
          {/* Vertical center spine */}
          <rect x="9" y="2" width="3" height="17" />
          {/* Horizontal center spine */}
          <rect x="2" y="9" width="17" height="3" />
          {/* Top arm turning right */}
          <rect x="9" y="2" width="10" height="3" />
          {/* Right arm turning down */}
          <rect x="16" y="9" width="3" height="10" />
          {/* Bottom arm turning left */}
          <rect x="2" y="16" width="10" height="3" />
          {/* Left arm turning up */}
          <rect x="2" y="2" width="3" height="10" />
        </g>

        {/* Crisp 8-bit Inner Bright Saffron-Orange Core Strips */}
        <g fill="#f97316">
          <rect x="10" y="3" width="1" height="15" />
          <rect x="3" y="10" width="15" height="1" />
          <rect x="10" y="3" width="8" height="1" />
          <rect x="17" y="10" width="1" height="8" />
          <rect x="3" y="17" width="8" height="1" />
          <rect x="3" y="3" width="1" height="8" />
        </g>

        {/* 8-bit Gold Pixel Bevel Highlights (gives crisp retro game-sprite gleam) */}
        <g fill="#fde047">
          {/* Center jewel */}
          <rect x="10" y="10" width="1" height="1" />
          {/* Arm tips */}
          <rect x="17" y="3" width="1" height="1" />
          <rect x="17" y="17" width="1" height="1" />
          <rect x="3" y="17" width="1" height="1" />
          <rect x="3" y="3" width="1" height="1" />
          {/* Elbows */}
          <rect x="10" y="3" width="1" height="1" />
          <rect x="17" y="10" width="1" height="1" />
          <rect x="10" y="17" width="1" height="1" />
          <rect x="3" y="10" width="1" height="1" />
        </g>

        {/* Four Auspicious Bindu Dots (2x2 crisp 8-bit pixel jewels in each quadrant) */}
        <g fill="#dc2626">
          <rect x="6" y="6" width="2" height="2" />
          <rect x="13" y="6" width="2" height="2" />
          <rect x="13" y="13" width="2" height="2" />
          <rect x="6" y="13" width="2" height="2" />
        </g>
        <g fill="#fde047">
          <rect x="6" y="6" width="1" height="1" />
          <rect x="13" y="6" width="1" height="1" />
          <rect x="13" y="13" width="1" height="1" />
          <rect x="6" y="13" width="1" height="1" />
        </g>
      </svg>
    </div>
  );
};

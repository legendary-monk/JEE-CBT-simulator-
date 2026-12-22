/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';

interface LatexRendererProps {
  text: string;
  className?: string;
  darkSurface?: boolean;
}

// Bounded LRU-style KaTeX HTML cache to keep question switching instantaneous (<1ms)
const KATEX_CACHE = new Map<string, string>();
const MAX_CACHE_SIZE = 2000;

function renderKatexCached(expr: string, displayMode: boolean): string {
  const key = `${displayMode ? 'D' : 'I'}:${expr}`;
  const cached = KATEX_CACHE.get(key);
  if (cached !== undefined) return cached;

  const html = katex.renderToString(expr, {
    displayMode,
    throwOnError: false,
    strict: false,
  });

  if (KATEX_CACHE.size >= MAX_CACHE_SIZE) {
    const firstKey = KATEX_CACHE.keys().next().value;
    if (firstKey !== undefined) KATEX_CACHE.delete(firstKey);
  }
  KATEX_CACHE.set(key, html);
  return html;
}

const MATH_ENV_REGEX =
  /^\\begin\s*\{(equation\*?|align\*?|aligned|gather\*?|multline\*?|eqnarray\*?|matrix|pmatrix|bmatrix|vmatrix|Vmatrix|cases)\}/i;

function isEscaped(pos: number, text: string): boolean {
  let count = 0;
  let p = pos - 1;
  while (p >= 0 && text[p] === '\\') {
    count++;
    p--;
  }
  return count % 2 === 1;
}

function sanitizePlainSegment(segment: string): string {
  return segment
    .replace(/\\textbf\{([^{}]*)\}/g, '$1')
    .replace(/\\textit\{([^{}]*)\}/g, '$1')
    .replace(/\\emph\{([^{}]*)\}/g, '$1')
    .replace(/\\underline\{([^{}]*)\}/g, '$1')
    .replace(/\\\\\s*$/gm, '\n')
    .replace(/\\\\\s*/g, '\n')
    .replace(/\\_/g, '_')
    .replace(/\\\$/g, '$')
    .replace(/\\%/g, '%')
    .replace(/\\&/g, '&')
    .replace(/\\#/g, '#')
    .replace(/\\\{/g, '{')
    .replace(/\\\}/g, '}');
}

const LatexRendererComponent: React.FC<LatexRendererProps> = ({
  text,
  className = 'select-text font-sans',
  darkSurface = false,
}) => {
  const renderedNodes = useMemo(() => {
    if (!text) return null;

    const tokens: { type: 'text' | 'inline-math' | 'block-math'; content: string }[] = [];
    let i = 0;
    const len = text.length;

    while (i < len) {
      // Display math \[ ... \]
      if (text.startsWith('\\[', i) && !isEscaped(i, text)) {
        let searchPos = i + 2;
        let endIdx = -1;
        while (searchPos < len) {
          const candidate = text.indexOf('\\]', searchPos);
          if (candidate === -1) break;
          if (!isEscaped(candidate, text)) {
            endIdx = candidate;
            break;
          }
          searchPos = candidate + 2;
        }
        if (endIdx !== -1) {
          tokens.push({ type: 'block-math', content: text.slice(i + 2, endIdx) });
          i = endIdx + 2;
          continue;
        }
      }

      // Display math $$ ... $$
      if (text.startsWith('$$', i) && !isEscaped(i, text)) {
        const endIdx = text.indexOf('$$', i + 2);
        if (endIdx !== -1) {
          tokens.push({ type: 'block-math', content: text.slice(i + 2, endIdx) });
          i = endIdx + 2;
          continue;
        }
      }

      // Standalone math environments
      if (text[i] === '\\' && !isEscaped(i, text) && text.startsWith('\\begin', i)) {
        const envMatch = text.slice(i).match(MATH_ENV_REGEX);
        if (envMatch) {
          const envName = envMatch[1];
          const endPattern = `\\end{${envName}}`;
          const endIdx = text.indexOf(endPattern, i);
          if (endIdx !== -1) {
            tokens.push({
              type: 'block-math',
              content: text.slice(i, endIdx + endPattern.length),
            });
            i = endIdx + endPattern.length;
            continue;
          }
        }
      }

      // Inline math \( ... \)
      if (text.startsWith('\\(', i) && !isEscaped(i, text)) {
        const endIdx = text.indexOf('\\)', i + 2);
        if (endIdx !== -1) {
          tokens.push({ type: 'inline-math', content: text.slice(i + 2, endIdx) });
          i = endIdx + 2;
          continue;
        }
      }

      // Inline math $ ... $
      if (text[i] === '$' && !isEscaped(i, text)) {
        let endIdx = i + 1;
        while (endIdx < len) {
          if (text[endIdx] === '$' && !isEscaped(endIdx, text)) break;
          endIdx++;
        }
        if (endIdx < len) {
          tokens.push({ type: 'inline-math', content: text.slice(i + 1, endIdx) });
          i = endIdx + 1;
          continue;
        }
      }

      // Plain text run
      const start = i;
      i++;
      while (i < len) {
        if (
          (text[i] === '$' && !isEscaped(i, text)) ||
          (text[i] === '\\' &&
            !isEscaped(i, text) &&
            (text.startsWith('\\[', i) ||
              text.startsWith('\\(', i) ||
              (text.startsWith('\\begin', i) && MATH_ENV_REGEX.test(text.slice(i)))))
        ) {
          break;
        }
        i++;
      }
      tokens.push({ type: 'text', content: text.slice(start, i) });
    }

    return tokens.map((token, idx) => {
      if (token.type === 'inline-math') {
        const html = renderKatexCached(token.content, false);
        return (
          <span
            key={idx}
            dangerouslySetInnerHTML={{ __html: html }}
            className="inline-block px-0.5 max-w-full overflow-x-auto align-middle"
          />
        );
      }

      if (token.type === 'block-math') {
        const html = renderKatexCached(token.content, true);
        return (
          <div
            key={idx}
            dangerouslySetInnerHTML={{ __html: html }}
            className={`my-2.5 py-2 px-3 rounded-lg overflow-x-auto ${
              darkSurface
                ? 'bg-[var(--fill-3)] border border-[var(--separator)]/40'
                : 'bg-white/65 border border-slate-200/70'
            }`}
          />
        );
      }

      const sanitized = sanitizePlainSegment(token.content);
      return (
        <span key={idx} className="whitespace-pre-line leading-relaxed">
          {sanitized}
        </span>
      );
    });
  }, [text, darkSurface]);

  return (
    <div data-glass-skip="" className={`leading-relaxed ${className}`}>
      {renderedNodes}
    </div>
  );
};

export const LatexRenderer = React.memo(LatexRendererComponent);
export default LatexRenderer;

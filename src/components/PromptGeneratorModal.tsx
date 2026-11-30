/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import { Check, Copy, FileCode2, X } from 'lucide-react';
import { ExamPreset } from '../types';
import { EXAM_PRESETS } from '../data/jeeAtlasData';
import { buildPdfToLatexPrompt } from '../data/promptGenerator';

interface PromptGeneratorModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultPreset?: ExamPreset;
}

const PRESET_LIST: ExamPreset[] = ['jee-main', 'bitsat', 'kcet', 'jee-advanced', 'custom'];

export const PromptGeneratorModal: React.FC<PromptGeneratorModalProps> = ({
  isOpen,
  onClose,
  defaultPreset = 'jee-main',
}) => {
  const [examPreset, setExamPreset] = useState<ExamPreset>(defaultPreset);
  const [paperTitleHint, setPaperTitleHint] = useState('');
  const [includeDifficultyTags, setIncludeDifficultyTags] = useState(true);
  const [includeSolutions, setIncludeSolutions] = useState(true);
  const [includeBonusSection, setIncludeBonusSection] = useState(defaultPreset === 'bitsat');
  const [customDuration, setCustomDuration] = useState(180);
  const [customMcqPos, setCustomMcqPos] = useState(4);
  const [customMcqNeg, setCustomMcqNeg] = useState(-1);
  const [copied, setCopied] = useState(false);

  const promptText = useMemo(
    () =>
      buildPdfToLatexPrompt({
        examPreset,
        paperTitleHint: paperTitleHint.trim(),
        includeDifficultyTags,
        includeSolutions,
        includeBonusSection: examPreset === 'bitsat' ? true : includeBonusSection,
        customDurationMinutes: customDuration,
        customMcqPos,
        customMcqNeg,
      }),
    [
      examPreset,
      paperTitleHint,
      includeDifficultyTags,
      includeSolutions,
      includeBonusSection,
      customDuration,
      customMcqPos,
      customMcqNeg,
    ]
  );

  if (!isOpen) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(promptText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    } catch {
      // Fallback copy via textarea
      const ta = document.createElement('textarea');
      ta.value = promptText;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="prompt-generator-title"
    >
      <div className="bg-[#161B26] border border-white/10 rounded-xl shadow-2xl w-full max-w-4xl max-h-[88vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-[#89B4FA]/15 text-[#89B4FA] flex items-center justify-center shrink-0">
              <FileCode2 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 id="prompt-generator-title" className="text-base font-bold text-slate-100 truncate">
                PDF to LaTeX Converter Prompt
              </h2>
              <p className="text-xs text-slate-400">
                Paste this one-shot prompt alongside any coaching test PDF into your preferred AI to generate guaranteed-valid CBT LaTeX.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close prompt generator"
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Controls */}
        <div className="px-6 py-4 bg-[#11151E] border-b border-white/10 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 flex-wrap">
              {PRESET_LIST.map((p) => {
                const active = examPreset === p;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => {
                      setExamPreset(p);
                      setIncludeBonusSection(p === 'bitsat');
                    }}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#89B4FA] text-slate-950'
                        : 'bg-[#1B212E] text-slate-300 hover:bg-[#232A3A] hover:text-white'
                    }`}
                  >
                    {EXAM_PRESETS[p].shortLabel}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleCopy}
              className={`px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                copied
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-[#5EEAD4] hover:bg-[#45d9c3] text-slate-950'
              }`}
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copied ? 'Prompt Copied' : 'Copy One-Shot Prompt'}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label htmlFor="prompt-paper-title" className="block text-[11px] font-medium text-slate-400 mb-1">
                Optional Test Title in Header
              </label>
              <input
                id="prompt-paper-title"
                type="text"
                value={paperTitleHint}
                onChange={(e) => setPaperTitleHint(e.target.value)}
                placeholder={`${EXAM_PRESETS[examPreset].label} Mock Test`}
                className="w-full px-3 py-1.5 text-xs rounded-lg bg-[#1B212E] border border-white/10 text-slate-100 placeholder:text-slate-500 focus:border-[#89B4FA] outline-none"
              />
            </div>

            <div className="md:col-span-2 flex flex-wrap items-end gap-4 pb-1">
              <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={includeDifficultyTags}
                  onChange={(e) => setIncludeDifficultyTags(e.target.checked)}
                  className="rounded border-white/20 bg-[#1B212E] text-[#89B4FA]"
                />
                Include Difficulty Tags
              </label>
              <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={includeSolutions}
                  onChange={(e) => setIncludeSolutions(e.target.checked)}
                  className="rounded border-white/20 bg-[#1B212E] text-[#89B4FA]"
                />
                Include Step-by-Step Solutions
              </label>
              <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={examPreset === 'bitsat' ? true : includeBonusSection}
                  disabled={examPreset === 'bitsat'}
                  onChange={(e) => setIncludeBonusSection(e.target.checked)}
                  className="rounded border-white/20 bg-[#1B212E] text-[#89B4FA]"
                />
                Bonus Questions Support
              </label>
            </div>
          </div>

          {examPreset === 'custom' && (
            <div className="grid grid-cols-3 gap-3 pt-1 border-t border-white/5">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Duration (mins)</label>
                <input
                  type="number"
                  value={customDuration}
                  onChange={(e) => setCustomDuration(Math.max(10, Number(e.target.value)))}
                  className="w-full px-2.5 py-1 text-xs font-mono rounded bg-[#1B212E] border border-white/10 text-slate-100"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">MCQ Positive</label>
                <input
                  type="number"
                  value={customMcqPos}
                  onChange={(e) => setCustomMcqPos(Number(e.target.value))}
                  className="w-full px-2.5 py-1 text-xs font-mono rounded bg-[#1B212E] border border-white/10 text-slate-100"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">MCQ Negative</label>
                <input
                  type="number"
                  value={customMcqNeg}
                  onChange={(e) => setCustomMcqNeg(Number(e.target.value))}
                  className="w-full px-2.5 py-1 text-xs font-mono rounded bg-[#1B212E] border border-white/10 text-slate-100"
                />
              </div>
            </div>
          )}
        </div>

        {/* Prompt Preview */}
        <div className="flex-1 overflow-y-auto p-6 bg-[#0E1117]">
          <pre className="text-xs font-mono text-slate-300 whitespace-pre-wrap leading-relaxed select-all">
            {promptText}
          </pre>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-[#161B26] border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-slate-400">
            Includes auto-detected <code className="font-mono text-[#89B4FA]">\begin&#123;examconfig&#125;</code> header for {EXAM_PRESETS[examPreset].label} ({EXAM_PRESETS[examPreset].tagline})
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-[#1B212E] hover:bg-[#232A3A] text-xs font-semibold text-slate-200 transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

export default PromptGeneratorModal;

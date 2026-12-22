/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, FileCode2 } from 'lucide-react';
import { ExamPreset } from '../types';
import { EXAM_PRESETS } from '../data/jeeAtlasData';
import { buildPdfToLatexPrompt } from '../data/promptGenerator';

// Liquid Glass UI
import { GlassButton, GlassTabs } from '@/components/liquid-glass';
import {
  GlassDialog,
  GlassDialogClose,
  GlassDialogContent,
  GlassDialogDescription,
  GlassDialogFooter,
  GlassDialogTitle,
} from '@/components/liquid-glass/glass-dialog';
import { GlassInput } from '@/components/liquid-glass/glass-input';
import { Checkbox } from '@/components/liquid-glass/controls/Checkbox';
import { useSystemAppearance } from '../hooks/useSystemAppearance';

interface PromptGeneratorModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultPreset?: ExamPreset;
}

const PRESET_LIST: ExamPreset[] = ['jee-main', 'bitsat', 'kcet', 'jee-advanced', 'ugee', 'custom'];

export const PromptGeneratorModal: React.FC<PromptGeneratorModalProps> = ({
  isOpen,
  onClose,
  defaultPreset = 'jee-main',
}) => {
  const appearance = useSystemAppearance();
  const [examPreset, setExamPreset] = useState<ExamPreset>(defaultPreset);
  const [paperTitleHint, setPaperTitleHint] = useState('');
  const [includeDifficultyTags, setIncludeDifficultyTags] = useState(true);
  const [includeSolutions, setIncludeSolutions] = useState(true);
  const [includeBonusSection, setIncludeBonusSection] = useState(defaultPreset === 'bitsat');
  const [customDuration, setCustomDuration] = useState('180');
  const [customMcqPos, setCustomMcqPos] = useState(4);
  const [customMcqNeg, setCustomMcqNeg] = useState(-1);
  const [copied, setCopied] = useState(false);
  const copyTimeoutRef = useRef<number | null>(null);

  const clearCopyTimeout = () => {
    if (copyTimeoutRef.current !== null) {
      window.clearTimeout(copyTimeoutRef.current);
      copyTimeoutRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearCopyTimeout();
  }, []);

  useEffect(() => {
    if (isOpen) {
      setExamPreset(defaultPreset);
      setIncludeBonusSection(defaultPreset === 'bitsat');
      clearCopyTimeout();
      setCopied(false);
    }
  }, [isOpen, defaultPreset]);

  const checkboxColor = appearance === 'dark' ? '#0A84FF' : '#0071EC';
  const bonusColor = appearance === 'dark' ? '#30D158' : '#248A3D';

  const promptText = useMemo(() => {
    const parsedDuration = Number(customDuration);
    const effectiveDuration = Number.isFinite(parsedDuration) ? Math.max(10, parsedDuration) : 180;
    return buildPdfToLatexPrompt({
      examPreset,
      paperTitleHint: paperTitleHint.trim(),
      includeDifficultyTags,
      includeSolutions,
      includeBonusSection: examPreset === 'bitsat' ? true : includeBonusSection,
      customDurationMinutes: effectiveDuration,
      customMcqPos,
      customMcqNeg,
    });
  }, [
      examPreset,
      paperTitleHint,
      includeDifficultyTags,
      includeSolutions,
      includeBonusSection,
      customDuration,
      customMcqPos,
      customMcqNeg,
    ]);

  const showCopiedFeedback = () => {
    setCopied(true);
    clearCopyTimeout();
    copyTimeoutRef.current = window.setTimeout(() => {
      copyTimeoutRef.current = null;
      setCopied(false);
    }, 2400);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(promptText);
      showCopiedFeedback();
    } catch {
      const ta = document.createElement('textarea');
      ta.value = promptText;
      document.body.appendChild(ta);
      ta.select();
      try {
        if (document.execCommand('copy')) {
          showCopiedFeedback();
        }
      } finally {
        document.body.removeChild(ta);
      }
    }
  };

  return (
    <GlassDialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <GlassDialogContent className="w-[min(56rem,calc(100%-2rem))] max-h-[88dvh] gap-4">
        {/* Header */}
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-full bg-[var(--fill-2)] text-[var(--accent-text)] flex items-center justify-center shrink-0">
            <FileCode2 className="w-5 h-5" />
          </div>
          <div className="min-w-0 space-y-1">
            <GlassDialogTitle>PDF to LaTeX Converter Prompt</GlassDialogTitle>
            <GlassDialogDescription>
              Paste this one-shot prompt alongside any coaching test PDF into your preferred AI to generate guaranteed-valid CBT LaTeX.
            </GlassDialogDescription>
          </div>
        </div>

        {/* Controls */}
        <div className="rounded-2xl bg-[var(--bg-inset)] border border-[var(--separator)]/45 p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="overflow-x-auto">
              <GlassTabs
                aria-label="Exam preset"
                size="sm"
                value={examPreset}
                onValueChange={(p) => {
                  setExamPreset(p);
                  setIncludeBonusSection(p === 'bitsat');
                }}
                highlightClassName="bg-[var(--bg-elevated)]"
                options={PRESET_LIST.map((p) => ({
                  value: p,
                  label: EXAM_PRESETS[p].shortLabel,
                }))}
              />
            </div>

            <GlassButton
              size="sm"
              material="tinted"
              icon={copied ? <Check /> : <Copy />}
              iconPosition="start"
              onClick={handleCopy}
              className={copied ? 'bg-[var(--green-fill)] text-white' : 'bg-[var(--accent-fill)] text-white'}
            >
              {copied ? 'Prompt Copied' : 'Copy Prompt'}
            </GlassButton>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
            <div>
              <label htmlFor="prompt-paper-title" className="block text-xs font-medium text-[var(--label-2)] mb-1.5">
                Optional Test Title in Header
              </label>
              <GlassInput
                id="prompt-paper-title"
                size="sm"
                clearable
                value={paperTitleHint}
                onValueChange={(val) => setPaperTitleHint(val)}
                placeholder={`${EXAM_PRESETS[examPreset].label} Mock Test`}
                className="w-full"
              />
            </div>

            <div className="md:col-span-2 flex flex-wrap items-center gap-4 pb-1">
              <Checkbox
                checked={includeDifficultyTags}
                onChange={setIncludeDifficultyTags}
                label="Difficulty Tags"
                color={checkboxColor}
                theme={appearance}
                size="sm"
              />
              <Checkbox
                checked={includeSolutions}
                onChange={setIncludeSolutions}
                label="Step-by-Step Solutions"
                color={checkboxColor}
                theme={appearance}
                size="sm"
              />
              <Checkbox
                checked={examPreset === 'bitsat' ? true : includeBonusSection}
                disabled={examPreset === 'bitsat'}
                onChange={setIncludeBonusSection}
                label="Bonus Questions"
                color={bonusColor}
                theme={appearance}
                size="sm"
              />
            </div>
          </div>

          {examPreset === 'custom' && (
            <div className="grid grid-cols-3 gap-3 pt-3 border-t border-[var(--separator)]/45">
              <div>
                <label className="block text-xs text-[var(--label-2)] mb-1">Duration (mins)</label>
                <input
                  type="number"
                  value={customDuration}
                  onChange={(e) => setCustomDuration(e.target.value)}
                  onBlur={() => {
                    const n = Number(customDuration);
                    setCustomDuration(String(Number.isFinite(n) ? Math.max(10, n) : 180));
                  }}
                  className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg bg-[var(--bg-inset)] border border-[var(--separator)]/55 text-[var(--label)] focus:border-[var(--accent)] outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-[var(--label-2)] mb-1">MCQ Positive</label>
                <input
                  type="number"
                  value={customMcqPos}
                  onChange={(e) => setCustomMcqPos(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg bg-[var(--bg-inset)] border border-[var(--separator)]/55 text-[var(--label)] focus:border-[var(--accent)] outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-[var(--label-2)] mb-1">MCQ Negative</label>
                <input
                  type="number"
                  value={customMcqNeg}
                  onChange={(e) => setCustomMcqNeg(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg bg-[var(--bg-inset)] border border-[var(--separator)]/55 text-[var(--label)] focus:border-[var(--accent)] outline-none"
                />
              </div>
            </div>
          )}
        </div>

        {/* Scrollable Prompt Preview */}
        <div className="min-h-0 flex-1 overflow-y-auto rounded-2xl bg-[var(--bg-inset)] border border-[var(--separator)]/45 p-4">
          <pre className="text-xs font-mono text-[var(--label)] whitespace-pre-wrap leading-relaxed select-all">
            {promptText}
          </pre>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--label-2)]">
          <span>
            Includes auto-detected <code className="font-mono text-[var(--accent-text)]">\begin&#123;examconfig&#125;</code> header for {EXAM_PRESETS[examPreset].label}
          </span>
        </div>

        <GlassDialogFooter>
          <GlassDialogClose variant="solid">Done</GlassDialogClose>
        </GlassDialogFooter>
      </GlassDialogContent>
    </GlassDialog>
  );
};

export default PromptGeneratorModal;

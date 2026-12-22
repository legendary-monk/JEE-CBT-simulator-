/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect, useMemo } from 'react';
import { parseTexFile } from '../utils/latexParser';
import { ExamConfig, ExamPreset, MarkingScheme, ParseResult, Test } from '../types';
import { EXAM_PRESETS } from '../data/jeeAtlasData';
import { SAMPLE_TEX_CONTENT } from '../data/sampleTex';

// Liquid Glass UI
import {
  GlassButton,
  GlassButtonGroup,
  GlassButtonGroupItem,
  GlassButtonGroupSeparator,
  GlassTabs,
} from '@/components/liquid-glass';
import { GlassInput, GlassInputError } from '@/components/liquid-glass/glass-input';
import { GlassSelect } from '@/components/liquid-glass/glass-select';
import { GlassSearch, type GlassSearchLayer } from '@/components/liquid-glass/glass-search';
import {
  GlassPopover,
  GlassPopoverClose,
  GlassPopoverContent,
  GlassPopoverDescription,
  GlassPopoverTitle,
  GlassPopoverTrigger,
} from '@/components/liquid-glass/glass-popover';
import { GlassDateReel } from '@/components/liquid-glass/glass-date-reel';
import { Switch } from '@/components/liquid-glass/controls/Switch';
import { Checkbox } from '@/components/liquid-glass/controls/Checkbox';

import { useSystemAppearance } from '../hooks/useSystemAppearance';
import {
  Upload,
  AlertCircle,
  AlertTriangle,
  BookOpen,
  FileCode2,
  CheckCircle2,
  Wand2,
  Play,
  Trash2,
  Clock,
  Code2,
  CalendarClock,
  Atom,
  Zap,
  Award,
  Layers,
  User,
  FileText,
  RotateCcw,
} from 'lucide-react';
import type { PaperAttemptSummary } from '../utils/trajectoryEngine';

interface UploadManagerProps {
  onTestLoaded: (test: Test, markingScheme: MarkingScheme, examConfig: ExamConfig, candidateName: string) => void;
  existingTests: Test[];
  paperStatsByTestId?: Record<string, PaperAttemptSummary>;
  onSelectExistingTest: (test: Test, markingScheme: MarkingScheme, examConfig: ExamConfig, candidateName: string) => void;
  onDeleteTest: (testId: string) => void;
  onOpenPromptGenerator: (preset: ExamPreset) => void;
  onNotify?: (type: 'success' | 'error', message: string) => void;
}

const PRESET_ORDER: ExamPreset[] = ['jee-main', 'bitsat', 'kcet', 'jee-advanced', 'ugee', 'custom'];

function getDefaultScheduleIso(): string {
  const d = new Date(Date.now() + 24 * 60 * 60 * 1000);
  d.setHours(9, 0, 0, 0);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function formatScheduledDisplay(iso: string | null): string | null {
  if (!iso) return null;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const UploadManager: React.FC<UploadManagerProps> = ({
  onTestLoaded,
  existingTests,
  paperStatsByTestId = {},
  onSelectExistingTest,
  onDeleteTest,
  onOpenPromptGenerator,
  onNotify,
}) => {
  const appearance = useSystemAppearance();
  const [candidateName, setCandidateName] = useState('Aarav Sharma');
  const [testName, setTestName] = useState('JEE Main 2027 Part Test — PCM');
  const [activeTab, setActiveTab] = useState<'existing' | 'upload' | 'paste'>('existing');
  const [examFilter, setExamFilter] = useState<'all' | ExamPreset>('all');
  const [pasteContent, setPasteContent] = useState('');

  // Mock Test Scheduler (GlassDateReel persisted to localStorage)
  const [scheduledMockIso, setScheduledMockIso] = useState<string | null>(() => {
    return localStorage.getItem('jee_cbt_scheduled_mock');
  });
  const [draftScheduleIso, setDraftScheduleIso] = useState<string>(() => {
    return localStorage.getItem('jee_cbt_scheduled_mock') || getDefaultScheduleIso();
  });

  // Exam & Marking Config (automatically synced from \begin{examconfig} or manually edited)
  const [examPreset, setExamPreset] = useState<ExamPreset>('jee-main');
  const [durationMinutes, setDurationMinutes] = useState(180);
  const [hasBonusSection, setHasBonusSection] = useState(false);
  const [bonusQuestionCount, setBonusQuestionCount] = useState(0);

  const [mcqPos, setMcqPos] = useState(4);
  const [mcqNeg, setMcqNeg] = useState(-1);
  const [numPos, setNumPos] = useState(4);
  const [numNeg, setNumNeg] = useState(-1);
  const [numNoNeg, setNumNoNeg] = useState(false);
  const [subPos, setSubPos] = useState(4);
  const [subNeg, setSubNeg] = useState(0);

  const [parseResult, setParseResult] = useState<ParseResult | null>(null);
  const [headerAutoDetected, setHeaderAutoDetected] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [isDragActive, setIsDragActive] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<number | null>(null);

  const applyPreset = (presetKey: ExamPreset) => {
    const def = EXAM_PRESETS[presetKey];
    setExamPreset(presetKey);
    setDurationMinutes(def.config.durationMinutes);
    setHasBonusSection(def.config.hasBonusSection);
    setBonusQuestionCount(def.config.bonusQuestionCount);
    setMcqPos(def.markingScheme.mcqPositive);
    setMcqNeg(def.markingScheme.mcqNegative);
    setNumPos(def.markingScheme.numericalPositive);
    setNumNeg(def.markingScheme.numericalNegative);
    setNumNoNeg(def.markingScheme.numericalNoNegative);
    setSubPos(def.markingScheme.subjectivePositive);
    setSubNeg(def.markingScheme.subjectiveNegative);
  };

  const buildCurrentConfigs = (): { scheme: MarkingScheme; config: ExamConfig } => {
    const base = EXAM_PRESETS[examPreset];
    const scheme: MarkingScheme = {
      preset: examPreset,
      mcqPositive: Number(mcqPos),
      mcqNegative: Number(mcqNeg),
      numericalPositive: Number(numPos),
      numericalNegative: numNoNeg ? 0 : Number(numNeg),
      numericalNoNegative: numNoNeg,
      subjectivePositive: Number(subPos),
      subjectiveNegative: Number(subNeg),
      bonusPositive: hasBonusSection ? Number(mcqPos) : undefined,
      bonusNegative: hasBonusSection ? Number(mcqNeg) : undefined,
    };
    const parsedDuration = Number(durationMinutes);
    const parsedBonusCount = Number(bonusQuestionCount);
    const config: ExamConfig = {
      ...base.config,
      examType: examPreset,
      examLabel: base.label,
      durationMinutes: Math.max(5, Number.isFinite(parsedDuration) ? parsedDuration : 180),
      hasBonusSection,
      bonusQuestionCount: hasBonusSection
        ? Math.max(0, Number.isFinite(parsedBonusCount) ? parsedBonusCount : 12)
        : 0,
    };
    return { scheme, config };
  };

  const clearPendingDebounce = () => {
    if (debounceRef.current !== null) {
      window.clearTimeout(debounceRef.current);
      debounceRef.current = null;
    }
  };

  const runStrictParse = (rawTex: string) => {
    clearPendingDebounce();
    setFormError(null);
    setHeaderAutoDetected(null);
    const res = parseTexFile(rawTex);
    setParseResult(res);

    // Apply \begin{examconfig} overrides automatically if detected
    if (res.title) setTestName(res.title);
    if (res.examConfig?.examType) {
      const detectedType = res.examConfig.examType;
      const base = EXAM_PRESETS[detectedType];
      setExamPreset(detectedType);
      setDurationMinutes(res.examConfig.durationMinutes ?? base.config.durationMinutes);
      setHasBonusSection(res.examConfig.hasBonusSection ?? base.config.hasBonusSection);
      setBonusQuestionCount(res.examConfig.bonusQuestionCount ?? base.config.bonusQuestionCount);
      setHeaderAutoDetected(`Auto-configured from \\begin{examconfig}: ${base.label} (${res.examConfig.durationMinutes ?? base.config.durationMinutes} min)`);
    }
    if (res.markingScheme) {
      if (res.markingScheme.mcqPositive !== undefined) setMcqPos(res.markingScheme.mcqPositive);
      if (res.markingScheme.mcqNegative !== undefined) setMcqNeg(res.markingScheme.mcqNegative);
      if (res.markingScheme.numericalPositive !== undefined) setNumPos(res.markingScheme.numericalPositive);
      if (res.markingScheme.numericalNegative !== undefined) setNumNeg(res.markingScheme.numericalNegative);
      if (res.markingScheme.numericalNoNegative !== undefined) setNumNoNeg(res.markingScheme.numericalNoNegative);
      if (res.markingScheme.subjectivePositive !== undefined) setSubPos(res.markingScheme.subjectivePositive);
      if (res.markingScheme.subjectiveNegative !== undefined) setSubNeg(res.markingScheme.subjectiveNegative);
    }
  };

  // Debounced parsing when typing in Paste tab
  const handlePasteChange = (val: string) => {
    setPasteContent(val);
    clearPendingDebounce();
    if (!val.trim()) {
      setParseResult(null);
      return;
    }
    debounceRef.current = window.setTimeout(() => {
      debounceRef.current = null;
      runStrictParse(val);
    }, 320);
  };

  useEffect(() => {
    return () => {
      clearPendingDebounce();
    };
  }, []);

  const handleFileLoad = (file: File) => {
    clearPendingDebounce();
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = (ev.target?.result as string) || '';
      setTestName(file.name.replace(/\.[^/.]+$/, ''));
      setPasteContent(text);
      runStrictParse(text);
    };
    reader.readAsText(file);
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(e.type === 'dragenter' || e.type === 'dragover');
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);
    if (e.dataTransfer.files?.[0]) handleFileLoad(e.dataTransfer.files[0]);
  };

  const handleLoadSampleIntoEditor = () => {
    clearPendingDebounce();
    setActiveTab('paste');
    setPasteContent(SAMPLE_TEX_CONTENT);
    runStrictParse(SAMPLE_TEX_CONTENT);
  };

  const canLaunchParsed =
    parseResult !== null &&
    parseResult.errors.length === 0 &&
    parseResult.questions.length > 0;

  const handleLaunchParsedTest = () => {
    if (!candidateName.trim()) {
      setFormError('Enter a candidate name before launching.');
      return;
    }
    if (!canLaunchParsed || !parseResult) {
      setFormError('Fix all pre-test LaTeX validation errors before launching.');
      return;
    }

    const { scheme, config } = buildCurrentConfigs();
    const newTest: Test = {
      id: crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2),
      name: testName.trim() || 'Untitled CBT Paper',
      questions: parseResult.questions,
      createdAt: Date.now(),
      examConfig: config,
      defaultMarkingScheme: scheme,
    };

    onTestLoaded(newTest, scheme, config, candidateName.trim());
  };

  const handleLaunchSavedTest = (t: Test) => {
    if (!candidateName.trim()) {
      setFormError('Enter a candidate name before launching.');
      return;
    }
    const { scheme, config } = buildCurrentConfigs();
    onSelectExistingTest(
      t,
      t.defaultMarkingScheme || scheme,
      t.examConfig || config,
      candidateName.trim()
    );
  };

  // Multi-layer Liquid Glass Search across all exams, subjects & topics
  const searchLayers = useMemo<GlassSearchLayer[]>(() => {
    const buildItems = (type: ExamPreset) =>
      existingTests
        .filter((t) => (t.examConfig?.examType || 'jee-main') === type)
        .map((t) => {
          const subjects = Array.from(new Set(t.questions.map((q) => q.subject)));
          const topics = Array.from(new Set(t.questions.map((q) => q.topic).filter(Boolean))).slice(0, 12);
          return {
            value: t.id,
            label: t.name,
            description: `${t.questions.length} Qs · ${t.examConfig?.durationMinutes || 180} min · ${subjects.join(', ')}`,
            keywords: [...subjects, ...topics, t.examConfig?.examLabel || type],
          };
        });

    return [
      { value: 'jee-main', label: 'JEE Main', icon: <Atom />, items: buildItems('jee-main') },
      { value: 'bitsat', label: 'BITSAT', icon: <Zap />, items: buildItems('bitsat') },
      { value: 'kcet', label: 'KCET', icon: <Layers />, items: buildItems('kcet') },
      { value: 'jee-advanced', label: 'JEE Adv', icon: <Award />, items: buildItems('jee-advanced') },
      { value: 'ugee', label: 'UGEE', icon: <BookOpen />, items: buildItems('ugee') },
    ];
  }, [existingTests]);

  const presetSelectOptions = useMemo(
    () =>
      PRESET_ORDER.map((key) => ({
        value: key,
        label: `${EXAM_PRESETS[key].shortLabel} (${EXAM_PRESETS[key].config.durationMinutes}m)`,
      })),
    []
  );

  const formattedSchedule = formatScheduledDisplay(scheduledMockIso);
  const switchColor = appearance === 'dark' ? '#30D158' : '#248A3D';
  const checkboxColor = appearance === 'dark' ? '#0A84FF' : '#0071EC';

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 py-4 space-y-6" id="upload-manager-root">
      {/* Top Action Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[var(--separator)]/45 pb-6">
        <div className="space-y-1.5">
          <h1 className="text-2xl font-bold tracking-tight text-[var(--label)]">
            Test Arena &amp; Paper Compiler
          </h1>
          <p className="text-sm text-[var(--label-2)] max-w-2xl leading-relaxed">
            Configure exam rules for JEE Main, BITSAT, KCET, JEE Advanced, IIITH UGEE, or custom papers. Validate LaTeX papers strictly before launch, or generate a ready-to-paste PDF-to-LaTeX prompt.
          </p>
          {formattedSchedule && (
            <div className="inline-flex items-center gap-2 text-xs text-[var(--teal)] font-mono pt-1">
              <CalendarClock className="w-3.5 h-3.5" />
              <span>Next scheduled sitting: {formattedSchedule}</span>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0 self-start lg:self-auto">
          <GlassPopover from="bottom">
            <GlassPopoverTrigger data-testid="schedule-mock-btn" className="text-[var(--label)]">
              <CalendarClock />
              <span>{formattedSchedule ? 'Reschedule' : 'Schedule Mock'}</span>
            </GlassPopoverTrigger>
            <GlassPopoverContent over="edge" side="bottom" align="end" className="w-auto min-w-[300px]">
              <GlassPopoverTitle>Schedule Next CBT Sitting</GlassPopoverTitle>
              <GlassPopoverDescription>
                Pick a target date and exam slot for your next full-length timed mock.
              </GlassPopoverDescription>
              <div className="py-1 flex justify-center">
                <GlassDateReel
                  mode="datetime"
                  minuteStep={15}
                  value={draftScheduleIso}
                  onValueChange={(next) => {
                    if (next) setDraftScheduleIso(next);
                  }}
                  aria-label="Scheduled mock date and time"
                />
              </div>
              <div className="flex justify-end gap-2 pt-1">
                {scheduledMockIso && (
                  <GlassPopoverClose
                    variant="quiet"
                    onClick={() => {
                      localStorage.removeItem('jee_cbt_scheduled_mock');
                      setScheduledMockIso(null);
                      onNotify?.('success', 'Cleared scheduled mock sitting.');
                    }}
                  >
                    Clear
                  </GlassPopoverClose>
                )}
                <GlassPopoverClose
                  variant="solid"
                  onClick={() => {
                    localStorage.setItem('jee_cbt_scheduled_mock', draftScheduleIso);
                    setScheduledMockIso(draftScheduleIso);
                    const label = formatScheduledDisplay(draftScheduleIso) || draftScheduleIso;
                    onNotify?.('success', `Scheduled next mock for ${label}.`);
                  }}
                >
                  Save Slot
                </GlassPopoverClose>
              </div>
            </GlassPopoverContent>
          </GlassPopover>

          <GlassButton
            size="md"
            material="tinted"
            icon={<Wand2 />}
            iconPosition="start"
            onClick={() => onOpenPromptGenerator(examPreset)}
            className="bg-[var(--glass-btn-surface)] text-[var(--label)]"
          >
            PDF → LaTeX Prompt
          </GlassButton>
        </div>
      </div>

      {formError && (
        <div className="p-3.5 rounded-xl bg-[var(--red-tint)] border border-[var(--red-border)] text-[var(--red)] text-xs font-medium flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{formError}</span>
        </div>
      )}

      {/* Main 2-Column Desktop Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column (4 cols): Candidate & Exam Rules Configuration (Standard Apple Grouped Cells) */}
        <div className="lg:col-span-4 space-y-5">
          {/* Session Details */}
          <section className="apple-card p-5 space-y-4">
            <h2 className="text-sm font-semibold text-[var(--label)]">Session Details</h2>
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="candidate-name-input"
                  className="block text-xs font-medium text-[var(--label-2)]"
                >
                  Candidate Name
                </label>
                <GlassInput
                  id="candidate-name-input"
                  size="md"
                  material="tinted"
                  clearable
                  start={<User className="text-[var(--label-3)]" />}
                  value={candidateName}
                  onValueChange={(val) => {
                    setCandidateName(val);
                    if (val.trim()) setFormError(null);
                  }}
                  placeholder="Enter your name"
                  className="w-full bg-[var(--glass-btn-surface)] text-[var(--label)]"
                />
                {!candidateName.trim() && Boolean(formError) && (
                  <GlassInputError>Enter a candidate name before launching.</GlassInputError>
                )}
              </div>

              <div>
                <label htmlFor="paper-title-input" className="block text-xs font-medium text-[var(--label-2)] mb-1.5">
                  Test Title
                </label>
                <GlassInput
                  id="paper-title-input"
                  size="md"
                  material="tinted"
                  clearable
                  start={<FileText className="text-[var(--label-3)]" />}
                  value={testName}
                  onValueChange={(val) => setTestName(val)}
                  placeholder="e.g. JEE Main Part Test 01"
                  className="w-full bg-[var(--glass-btn-surface)] text-[var(--label)]"
                />
              </div>
            </div>
          </section>

          {/* Exam Preset & Marking Rules */}
          <section className="apple-card p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-[var(--label)]">Exam Rules &amp; Marking</h2>
              <span className="text-xs font-mono text-[var(--label-2)] tabular-nums flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                {durationMinutes}m
              </span>
            </div>

            {/* Liquid Glass Exam Preset Select */}
            <GlassSelect
              label={<span className="text-xs font-medium text-[var(--label-2)]">Exam Preset</span>}
              options={presetSelectOptions}
              value={examPreset}
              onValueChange={(val) => {
                if (val) applyPreset(val as ExamPreset);
              }}
              className="w-full"
            />

            <p className="text-xs text-[var(--label-2)] leading-relaxed">
              {EXAM_PRESETS[examPreset].tagline}
            </p>

            {/* Editable Numeric Controls + System-Reactive Switch & Checkbox */}
            <div className="space-y-3.5 pt-3 border-t border-[var(--separator)]/45">
              <div className="grid grid-cols-2 gap-3 items-end">
                <div>
                  <label htmlFor="duration-input" className="block text-xs font-medium text-[var(--label-2)] mb-1">
                    Duration (min)
                  </label>
                  <input
                    id="duration-input"
                    type="number"
                    min={5}
                    max={360}
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(Number(e.target.value))}
                    className="w-full px-3 py-1.5 text-xs font-mono tabular-nums rounded-lg bg-[var(--bg-inset)] border border-[var(--separator)]/55 text-[var(--label)] focus:border-[var(--accent)] outline-none"
                  />
                </div>
                <div className="pb-0.5">
                  <Switch
                    checked={hasBonusSection}
                    onChange={setHasBonusSection}
                    label="Bonus Qs"
                    color={switchColor}
                    theme={appearance}
                    size="sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="mcq-pos-input" className="block text-xs text-[var(--label-2)] mb-1">
                    MCQ Correct (+)
                  </label>
                  <input
                    id="mcq-pos-input"
                    type="number"
                    value={mcqPos}
                    onChange={(e) => {
                      setMcqPos(Number(e.target.value));
                      setExamPreset('custom');
                    }}
                    className="w-full px-3 py-1.5 text-xs font-mono font-semibold tabular-nums rounded-lg bg-[var(--bg-inset)] border border-[var(--separator)]/55 text-[var(--green)] focus:border-[var(--accent)] outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="mcq-neg-input" className="block text-xs text-[var(--label-2)] mb-1">
                    MCQ Wrong (−)
                  </label>
                  <input
                    id="mcq-neg-input"
                    type="number"
                    value={mcqNeg}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      setMcqNeg(v === 0 ? 0 : -Math.abs(v));
                      setExamPreset('custom');
                    }}
                    className="w-full px-3 py-1.5 text-xs font-mono font-semibold tabular-nums rounded-lg bg-[var(--bg-inset)] border border-[var(--separator)]/55 text-[var(--red)] focus:border-[var(--accent)] outline-none"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[var(--label-2)]">Numerical (NAT)</span>
                  <Checkbox
                    checked={numNoNeg}
                    onChange={(checked) => {
                      setNumNoNeg(checked);
                      if (checked) setNumNeg(0);
                    }}
                    label="No Negative"
                    color={checkboxColor}
                    theme={appearance}
                    size="sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="number"
                    aria-label="Numerical positive marks"
                    value={numPos}
                    onChange={(e) => {
                      setNumPos(Number(e.target.value));
                      setExamPreset('custom');
                    }}
                    className="w-full px-3 py-1.5 text-xs font-mono font-semibold tabular-nums rounded-lg bg-[var(--bg-inset)] border border-[var(--separator)]/55 text-[var(--green)] focus:border-[var(--accent)] outline-none"
                  />
                  <input
                    type="number"
                    aria-label="Numerical negative marks"
                    value={numNoNeg ? 0 : numNeg}
                    disabled={numNoNeg}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      setNumNeg(v === 0 ? 0 : -Math.abs(v));
                      setExamPreset('custom');
                    }}
                    className="w-full px-3 py-1.5 text-xs font-mono font-semibold tabular-nums rounded-lg bg-[var(--bg-inset)] border border-[var(--separator)]/55 text-[var(--red)] focus:border-[var(--accent)] outline-none disabled:opacity-40"
                  />
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Right Column (8 cols): Test Library & Strict LaTeX Compiler */}
        <div className="lg:col-span-8 apple-card overflow-hidden flex flex-col min-h-[560px]">
          {/* Liquid Glass Source Tabs */}
          <div className="px-5 py-3.5 border-b border-[var(--separator)]/45 bg-[var(--bg-grouped)]/60 flex items-center justify-between gap-3 overflow-x-auto">
            <GlassTabs
              aria-label="Paper source"
              size="md"
              value={activeTab}
              onValueChange={(next) => setActiveTab(next)}
              highlightClassName="bg-[var(--bg-elevated)]"
              options={[
                {
                  value: 'existing',
                  icon: <BookOpen />,
                  label: `Past Papers (${existingTests.length})`,
                },
                {
                  value: 'upload',
                  icon: <Upload />,
                  label: 'Upload .tex',
                },
                {
                  value: 'paste',
                  icon: <FileCode2 />,
                  label: 'Paste LaTeX',
                },
              ]}
            />
          </div>

          {/* Tab Body */}
          <div className="p-5 sm:p-6 flex-1 flex flex-col gap-4 overflow-y-auto">
            {activeTab === 'existing' && (() => {
              const examAccent: Record<ExamPreset, string> = {
                'jee-main': 'text-[var(--accent-text)]',
                bitsat: 'text-[var(--teal)]',
                kcet: 'text-[var(--orange)]',
                'jee-advanced': 'text-[var(--purple)]',
                ugee: 'text-[var(--green)]',
                custom: 'text-[var(--label-2)]',
              };

              const filterTabs: { id: 'all' | ExamPreset; label: string; count: number }[] = [
                { id: 'all', label: 'All Exams', count: existingTests.length },
                {
                  id: 'jee-main',
                  label: 'JEE Main',
                  count: existingTests.filter((t) => (t.examConfig?.examType || 'jee-main') === 'jee-main').length,
                },
                {
                  id: 'bitsat',
                  label: 'BITSAT',
                  count: existingTests.filter((t) => t.examConfig?.examType === 'bitsat').length,
                },
                {
                  id: 'kcet',
                  label: 'KCET',
                  count: existingTests.filter((t) => t.examConfig?.examType === 'kcet').length,
                },
                {
                  id: 'jee-advanced',
                  label: 'JEE Adv',
                  count: existingTests.filter((t) => t.examConfig?.examType === 'jee-advanced').length,
                },
                {
                  id: 'ugee',
                  label: 'UGEE',
                  count: existingTests.filter((t) => t.examConfig?.examType === 'ugee').length,
                },
              ];

              const filteredTests = existingTests.filter((t) => {
                if (examFilter === 'all') return true;
                return (t.examConfig?.examType || 'jee-main') === examFilter;
              });

              return (
                <div className="space-y-4">
                  {/* Multi-Layer Liquid Glass Search Bar */}
                  <div className="w-full min-w-0" data-testid="arena-glass-search">
                    <GlassSearch
                      label="Search past papers by exam, subject, or topic"
                      placeholder="Search JEE Main, BITSAT, KCET, JEE Adv, UGEE papers or topics…"
                      material="tinted"
                      layers={searchLayers}
                      className="w-full max-w-full bg-[var(--glass-btn-surface)] text-[var(--label)]"
                      onAction={(item) => {
                        const found = existingTests.find((t) => t.id === item.value);
                        if (found) handleLaunchSavedTest(found);
                      }}
                    />
                  </div>

                  {/* Liquid Glass Exam Filter Strip */}
                  <div className="overflow-x-auto pb-1">
                    <GlassTabs
                      aria-label="Filter papers by exam"
                      size="sm"
                      value={examFilter}
                      onValueChange={(next) => setExamFilter(next)}
                      highlightClassName="bg-[var(--bg-elevated)]"
                      options={filterTabs.map((ft) => ({
                        value: ft.id,
                        label: (
                          <span data-testid={`filter-exam-${ft.id}`} className="tabular-nums">
                            {ft.label} ({ft.count})
                          </span>
                        ),
                      }))}
                    />
                  </div>

                  {filteredTests.length === 0 ? (
                    <div className="py-16 text-center space-y-2.5 text-[var(--label-2)]">
                      <BookOpen className="w-9 h-9 mx-auto text-[var(--label-3)]" />
                      <p className="text-sm font-semibold text-[var(--label)]">No papers match this exam filter</p>
                      <p className="text-xs">Upload a .tex paper or paste LaTeX generated from a test PDF.</p>
                    </div>
                  ) : (
                    <div className="space-y-2.5 max-h-[520px] overflow-y-auto pr-1">
                      {filteredTests.map((t) => {
                        const subjCounts: Record<string, number> = {};
                        for (const q of t.questions) {
                          subjCounts[q.subject] = (subjCounts[q.subject] || 0) + 1;
                        }
                        const subjSummary = Object.entries(subjCounts)
                          .map(([k, v]) => `${k} ${v}`)
                          .join(' · ');

                        const eType: ExamPreset = t.examConfig?.examType || 'jee-main';
                        const preset = EXAM_PRESETS[eType] || EXAM_PRESETS.custom;
                        const accentClass = examAccent[eType] || examAccent.custom;
                        const scheme = t.defaultMarkingScheme || preset.markingScheme;
                        const bonusCount = t.questions.filter((q) => q.isBonus).length;
                        const attemptStats = paperStatsByTestId[t.id];

                        return (
                          <div
                            key={t.id}
                            data-testid={`saved-test-card-${t.id}`}
                            className="apple-inset-card px-4 py-3.5 hover:border-[var(--separator-strong)] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3.5"
                          >
                            <div className="space-y-1 min-w-0">
                              <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                                <span className={`font-semibold ${accentClass}`}>
                                  {t.examConfig?.examLabel || preset.label}
                                </span>
                                <span className="text-[var(--label-3)]" aria-hidden="true">·</span>
                                <span className="text-[var(--label-2)] tabular-nums">
                                  {eType === 'ugee'
                                    ? 'SUPR +1/−0.25 · REAP +2/−0.5'
                                    : `+${scheme.mcqPositive} / ${scheme.mcqNegative === 0 ? '0' : scheme.mcqNegative}${bonusCount > 0 ? ` · +${bonusCount} Bonus` : ''}`}
                                </span>
                                {attemptStats && attemptStats.attemptCount > 0 && (
                                  <span
                                    data-testid={`paper-attempt-badge-${t.id}`}
                                    className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--accent-tint)] text-[var(--accent-text)] border border-[var(--accent-border)] tabular-nums"
                                  >
                                    Attempted {attemptStats.attemptCount}&times; · Best{' '}
                                    {attemptStats.bestScore}/{attemptStats.maxScore}
                                  </span>
                                )}
                              </div>
                              <p className="text-sm font-semibold text-[var(--label)] truncate">{t.name}</p>
                              <div className="text-xs text-[var(--label-2)] flex flex-wrap items-center gap-2 font-mono tabular-nums">
                                <span>{t.questions.length} Qs</span>
                                <span aria-hidden="true">·</span>
                                <span>{t.examConfig?.durationMinutes || 180} min</span>
                                <span aria-hidden="true">·</span>
                                <span className="font-sans truncate">{subjSummary}</span>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0 max-w-full overflow-x-auto">
                              <GlassButtonGroup
                                size="sm"
                                material="tinted"
                                aria-label={`Actions for ${t.name}`}
                                className="bg-[var(--glass-btn-surface)] text-[var(--label)]"
                              >
                                <GlassButtonGroupItem
                                  type="button"
                                  onClick={async () => {
                                    let rawTex = SAMPLE_TEX_CONTENT;
                                    if (t.id !== 'demo-jee-test-v3') {
                                      const { serializeTestToTex } = await import('../data/pastPapers');
                                      rawTex = serializeTestToTex(t);
                                    }
                                    setActiveTab('paste');
                                    setPasteContent(rawTex);
                                    runStrictParse(rawTex);
                                  }}
                                  title="Inspect & edit raw LaTeX source"
                                  className="text-[var(--label-2)] hover:text-[var(--label)]"
                                >
                                  <Code2 className="w-3.5 h-3.5" />
                                  <span>.tex</span>
                                </GlassButtonGroupItem>
                                <GlassButtonGroupSeparator />
                                <GlassButtonGroupItem
                                  type="button"
                                  onClick={() => handleLaunchSavedTest(t)}
                                  className="text-[var(--accent-text)] font-semibold"
                                >
                                  {attemptStats && attemptStats.attemptCount > 0 ? (
                                    <>
                                      <RotateCcw className="w-3.5 h-3.5" />
                                      <span>Reattempt CBT</span>
                                    </>
                                  ) : (
                                    <>
                                      <Play className="w-3.5 h-3.5 fill-current" />
                                      <span>Launch CBT</span>
                                    </>
                                  )}
                                </GlassButtonGroupItem>
                                <GlassButtonGroupSeparator />
                                <GlassButtonGroupItem
                                  type="button"
                                  onClick={() => onDeleteTest(t.id)}
                                  aria-label={`Delete test ${t.name}`}
                                  className="text-[var(--label-2)] hover:text-[var(--red)]"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </GlassButtonGroupItem>
                              </GlassButtonGroup>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })()}

            {activeTab === 'upload' && (
              <div className="flex-1 flex flex-col justify-center gap-4">
                <div
                  onDragEnter={handleDrag}
                  onDragOver={handleDrag}
                  onDragLeave={handleDrag}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      fileInputRef.current?.click();
                    }
                  }}
                  className={`flex-1 min-h-[260px] border-2 border-dashed rounded-2xl p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-colors ${
                    isDragActive
                      ? 'border-[var(--accent)] bg-[var(--accent-tint)]'
                      : 'border-[var(--separator)] hover:border-[var(--accent)] bg-[var(--bg-inset)]'
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".tex,.latex,.txt"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      if (file) handleFileLoad(file);
                    }}
                    className="hidden"
                  />
                  <div className="w-11 h-11 rounded-full bg-[var(--fill-2)] text-[var(--accent-text)] flex items-center justify-center mb-3">
                    <Upload className="w-5 h-5" />
                  </div>
                  <p className="text-sm font-semibold text-[var(--label)]">Drop a .tex or .latex test file here</p>
                  <p className="text-xs text-[var(--label-2)] mt-1 max-w-md leading-relaxed">
                    Automatically parses exam configuration headers, nested math, MCQs, numericals, and runs pre-test KaTeX validation.
                  </p>
                  <div className="mt-4">
                    <GlassButton
                      size="sm"
                      material="tinted"
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        fileInputRef.current?.click();
                      }}
                      className="bg-[var(--accent-fill)] text-white"
                    >
                      Select File
                    </GlassButton>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--label-2)] pt-1">
                  <span>Need to convert a coaching PDF to LaTeX?</span>
                  <div className="flex flex-wrap items-center gap-2">
                    <GlassButton
                      size="sm"
                      material="tinted"
                      onClick={() => onOpenPromptGenerator(examPreset)}
                      className="bg-[var(--glass-btn-surface)] text-[var(--teal)]"
                    >
                      Open PDF → LaTeX Prompt
                    </GlassButton>
                    <GlassButton
                      size="sm"
                      material="tinted"
                      onClick={handleLoadSampleIntoEditor}
                      className="bg-[var(--glass-btn-surface)] text-[var(--accent-text)]"
                    >
                      Load Sample Paper
                    </GlassButton>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'paste' && (
              <div className="flex-1 flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label htmlFor="latex-paste-editor" className="text-xs font-medium text-[var(--label-2)]">
                    LaTeX Source (validated strictly before launch)
                  </label>
                  <div className="flex items-center gap-2">
                    <GlassButton
                      size="sm"
                      material="tinted"
                      onClick={handleLoadSampleIntoEditor}
                      className="bg-[var(--glass-btn-surface)] text-[var(--accent-text)]"
                    >
                      Load Sample Paper
                    </GlassButton>
                    <GlassButton
                      size="sm"
                      material="tinted"
                      onClick={() => runStrictParse(pasteContent)}
                      className="bg-[var(--glass-btn-surface)] text-[var(--label)]"
                    >
                      Validate
                    </GlassButton>
                  </div>
                </div>
                <textarea
                  id="latex-paste-editor"
                  value={pasteContent}
                  onChange={(e) => handlePasteChange(e.target.value)}
                  className="w-full flex-1 min-h-[240px] rounded-xl bg-[var(--bg-inset)] border border-[var(--separator)]/55 p-3.5 font-mono text-xs text-[var(--label)] placeholder:text-[var(--placeholder)] focus:border-[var(--accent)] outline-none resize-y leading-relaxed"
                  placeholder={`% Paste LaTeX generated from your test PDF here...
\\begin{examconfig}
\\title{JEE Main Mock 01}
\\examtype{jee-main}
\\duration{180}
\\end{examconfig}

\\begin{quizquestion}{Q1}
\\subject{Physics}
\\topic{Electrostatics}
\\answertype{mcq}
\\difficulty{easy}
Find the SI unit of electric flux.
\\option{$\\text{N}\\cdot\\text{m}/\\text{C}$}
\\correctoption{$\\text{N}\\cdot\\text{m}^2/\\text{C}$}
\\option{$\\text{V}/\\text{m}$}
\\option{$\\text{J}/\\text{C}$}
\\end{quizquestion}`}
                />
              </div>
            )}

            {/* Pre-Test Compiler Diagnostics Panel */}
            {activeTab !== 'existing' && parseResult && (
              <div className="rounded-xl border border-[var(--separator)]/50 bg-[var(--bg-inset)] p-4 space-y-3" data-testid="validation-panel">
                {headerAutoDetected && (
                  <p className="text-xs text-[var(--teal)] font-medium">{headerAutoDetected}</p>
                )}

                {parseResult.errors.length === 0 && parseResult.questions.length > 0 ? (
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 text-[var(--green)] font-semibold">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>
                        Validated {parseResult.summary.totalQuestions} questions ({parseResult.summary.mcqCount} MCQ, {parseResult.summary.numericalCount} Numerical
                        {parseResult.summary.bonusCount > 0 ? `, ${parseResult.summary.bonusCount} Bonus` : ''})
                      </span>
                    </div>
                    <span className="font-mono text-[var(--label-2)]">
                      {Object.entries(parseResult.summary.subjects)
                        .map(([s, c]) => `${s}: ${c}`)
                        .join(' · ')}
                    </span>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-[var(--red)] text-xs font-semibold">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>
                        Pre-Test Validation Blocked Launch ({parseResult.errors.length} error{parseResult.errors.length === 1 ? '' : 's'})
                      </span>
                    </div>
                    <ul className="space-y-1.5 max-h-36 overflow-y-auto pr-1 text-xs font-mono">
                      {parseResult.issues
                        .filter((i) => i.severity === 'error')
                        .map((issue, idx) => (
                          <li key={idx} className="text-[var(--red)] bg-[var(--red-tint)] border border-[var(--red-border)] rounded-lg px-3 py-1.5">
                            <span>{issue.message}</span>
                            {issue.hint && <span className="block text-xs text-[var(--label-2)] mt-0.5 font-sans">Hint: {issue.hint}</span>}
                          </li>
                        ))}
                    </ul>
                  </div>
                )}

                {parseResult.warnings.length > 0 && (
                  <div className="space-y-1.5 pt-2 border-t border-[var(--separator)]/45">
                    <div className="flex items-center gap-1.5 text-[var(--orange)] text-xs font-semibold">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      <span>{parseResult.warnings.length} Warning(s)</span>
                    </div>
                    <ul className="space-y-1 max-h-24 overflow-y-auto text-xs font-mono text-[var(--orange)]">
                      {parseResult.warnings.map((w, idx) => (
                        <li key={idx}>• {w}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Bottom Launch Bar for Upload / Paste */}
          {activeTab !== 'existing' && (
            <div className="px-6 py-4 bg-[var(--bg-grouped)]/70 border-t border-[var(--separator)]/45 flex flex-wrap items-center justify-between gap-4">
              <span className="text-xs text-[var(--label-2)]">
                {canLaunchParsed
                  ? 'All checks passed. Ready to launch CBT simulation.'
                  : 'Provide valid LaTeX with zero errors to enable launch.'}
              </span>
              <GlassButton
                size="md"
                material="tinted"
                disabled={!canLaunchParsed}
                onClick={handleLaunchParsedTest}
                icon={<Play className="fill-current" />}
                iconPosition="start"
                className="bg-[var(--accent-fill)] text-white"
              >
                Launch Exam
              </GlassButton>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default UploadManager;

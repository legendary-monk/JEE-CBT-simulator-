/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { parseTexFile } from '../utils/latexParser';
import { ExamConfig, ExamPreset, MarkingScheme, ParseResult, Test } from '../types';
import { EXAM_PRESETS } from '../data/jeeAtlasData';
import { SAMPLE_TEX_CONTENT } from '../data/sampleTex';
import { REAL_PAST_PAPERS } from '../data/pastPapers';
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
} from 'lucide-react';

interface UploadManagerProps {
  onTestLoaded: (test: Test, markingScheme: MarkingScheme, examConfig: ExamConfig, candidateName: string) => void;
  existingTests: Test[];
  onSelectExistingTest: (test: Test, markingScheme: MarkingScheme, examConfig: ExamConfig, candidateName: string) => void;
  onDeleteTest: (testId: string) => void;
  onOpenPromptGenerator: (preset: ExamPreset) => void;
}

const PRESET_ORDER: ExamPreset[] = ['jee-main', 'bitsat', 'kcet', 'jee-advanced', 'custom'];

export const UploadManager: React.FC<UploadManagerProps> = ({
  onTestLoaded,
  existingTests,
  onSelectExistingTest,
  onDeleteTest,
  onOpenPromptGenerator,
}) => {
  const [candidateName, setCandidateName] = useState('Aarav Sharma');
  const [testName, setTestName] = useState('JEE Main 2027 Part Test — PCM');
  const [activeTab, setActiveTab] = useState<'existing' | 'upload' | 'paste'>('existing');
  const [examFilter, setExamFilter] = useState<'all' | ExamPreset>('all');
  const [pasteContent, setPasteContent] = useState('');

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
    const config: ExamConfig = {
      ...base.config,
      examType: examPreset,
      examLabel: base.label,
      durationMinutes: Math.max(5, Number(durationMinutes) || 180),
      hasBonusSection,
      bonusQuestionCount: hasBonusSection ? Math.max(0, Number(bonusQuestionCount) || 12) : 0,
    };
    return { scheme, config };
  };

  const runStrictParse = (rawTex: string) => {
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

  // Debounced parsing when typing in Paste tab (fixes keystroke lag on large papers!)
  const handlePasteChange = (val: string) => {
    setPasteContent(val);
    if (debounceRef.current) window.clearTimeout(debounceRef.current);
    if (!val.trim()) {
      setParseResult(null);
      return;
    }
    debounceRef.current = window.setTimeout(() => {
      runStrictParse(val);
    }, 320);
  };

  useEffect(() => {
    return () => {
      if (debounceRef.current) window.clearTimeout(debounceRef.current);
    };
  }, []);

  const handleFileLoad = (file: File) => {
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

  return (
    <div className="max-w-7xl mx-auto px-6 py-8 space-y-6" id="upload-manager-root">
      {/* Top Action Banner */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-white/10 pb-6">
        <div className="space-y-1.5">
          <h1 className="text-2xl font-bold tracking-tight text-slate-100">
            CBT Test Arena & Paper Compiler
          </h1>
          <p className="text-sm text-slate-400 max-w-2xl">
            Configure exam rules for JEE Main, BITSAT, KCET, or custom papers. Validate LaTeX papers strictly before launch, or generate a ready-to-paste PDF-to-LaTeX prompt.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onOpenPromptGenerator(examPreset)}
          className="px-4 py-2.5 rounded-lg bg-[#1B212E] hover:bg-[#232A3A] border border-white/10 text-xs font-semibold text-[#5EEAD4] flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start lg:self-auto"
        >
          <Wand2 className="w-4 h-4" />
          PDF to LaTeX Prompt Generator
        </button>
      </div>

      {formError && (
        <div className="p-3.5 rounded-lg bg-red-950/50 border border-red-500/30 text-red-300 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{formError}</span>
        </div>
      )}

      {/* Main 2-Column Desktop Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column (4 cols): Candidate & Exam Rules Configuration */}
        <div className="lg:col-span-4 space-y-5">
          {/* Candidate & Paper Details */}
          <section className="bg-[#161C29] border border-white/[0.08] rounded-2xl p-5 space-y-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
            <h2 className="text-sm font-bold text-slate-100">Session Details</h2>
            <div className="space-y-3">
              <div>
                <label htmlFor="candidate-name-input" className="block text-xs font-medium text-slate-400 mb-1">
                  Candidate Name
                </label>
                <input
                  id="candidate-name-input"
                  type="text"
                  value={candidateName}
                  onChange={(e) => setCandidateName(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg bg-[#0E1117] border border-white/10 text-slate-100 focus:border-[#89B4FA] outline-none"
                  placeholder="Enter your name"
                />
              </div>
              <div>
                <label htmlFor="paper-title-input" className="block text-xs font-medium text-slate-400 mb-1">
                  Test Title
                </label>
                <input
                  id="paper-title-input"
                  type="text"
                  value={testName}
                  onChange={(e) => setTestName(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg bg-[#0E1117] border border-white/10 text-slate-100 focus:border-[#89B4FA] outline-none"
                  placeholder="e.g. JEE Main Part Test 01"
                />
              </div>
            </div>
          </section>

          {/* Exam Preset & Marking Rules */}
          <section className="bg-[#161C29] border border-white/[0.08] rounded-2xl p-5 space-y-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-100">Exam Rules & Marking</h2>
              <span className="text-xs font-mono text-slate-400 tabular-nums flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                {durationMinutes}m
              </span>
            </div>

            {/* Exam Preset Segmented Selector */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-1.5">
              {PRESET_ORDER.map((key) => {
                const active = examPreset === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => applyPreset(key)}
                    className={`px-3 py-2 rounded-lg text-xs font-semibold text-left transition-colors cursor-pointer whitespace-nowrap truncate ${
                      active
                        ? 'bg-[#89B4FA] text-slate-950'
                        : 'bg-[#0E1117] text-slate-300 border border-white/5 hover:border-white/15 hover:text-white'
                    }`}
                  >
                    {EXAM_PRESETS[key].shortLabel}
                  </button>
                );
              })}
            </div>

            <p className="text-xs text-slate-400 leading-relaxed">
              {EXAM_PRESETS[examPreset].tagline}
            </p>

            {/* Editable Numeric Controls */}
            <div className="space-y-3 pt-2 border-t border-white/10">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="duration-input" className="block text-[11px] font-medium text-slate-400 mb-1">
                    Duration (Minutes)
                  </label>
                  <input
                    id="duration-input"
                    type="number"
                    min={5}
                    max={360}
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(Number(e.target.value))}
                    className="w-full px-3 py-1.5 text-xs font-mono tabular-nums rounded-lg bg-[#0E1117] border border-white/10 text-slate-100 focus:border-[#89B4FA] outline-none"
                  />
                </div>
                <div className="flex flex-col justify-end pb-1">
                  <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={hasBonusSection}
                      onChange={(e) => setHasBonusSection(e.target.checked)}
                      className="rounded border-white/20 bg-[#0E1117]"
                    />
                    Bonus Section (BITSAT)
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">MCQ Correct (+)</label>
                  <input
                    type="number"
                    value={mcqPos}
                    onChange={(e) => {
                      setMcqPos(Number(e.target.value));
                      setExamPreset('custom');
                    }}
                    className="w-full px-3 py-1.5 text-xs font-mono tabular-nums rounded-lg bg-[#0E1117] border border-white/10 text-emerald-400 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">MCQ Wrong (−)</label>
                  <input
                    type="number"
                    value={mcqNeg}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      setMcqNeg(v === 0 ? 0 : -Math.abs(v));
                      setExamPreset('custom');
                    }}
                    className="w-full px-3 py-1.5 text-xs font-mono tabular-nums rounded-lg bg-[#0E1117] border border-white/10 text-rose-400 outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium text-slate-400">Numerical (NAT)</span>
                  <label className="flex items-center gap-1.5 text-[11px] text-slate-400 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={numNoNeg}
                      onChange={(e) => {
                        setNumNoNeg(e.target.checked);
                        if (e.target.checked) setNumNeg(0);
                      }}
                      className="rounded border-white/20 bg-[#0E1117]"
                    />
                    No Negative
                  </label>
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
                    className="w-full px-3 py-1.5 text-xs font-mono tabular-nums rounded-lg bg-[#0E1117] border border-white/10 text-emerald-400 outline-none"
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
                    className="w-full px-3 py-1.5 text-xs font-mono tabular-nums rounded-lg bg-[#0E1117] border border-white/10 text-rose-400 outline-none disabled:opacity-40"
                  />
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Right Column (8 cols): Test Library & Strict LaTeX Compiler */}
        <div className="lg:col-span-8 bg-[#161C29] border border-white/[0.08] rounded-2xl overflow-hidden flex flex-col min-h-[560px] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
          {/* Tabs */}
          <div className="flex border-b border-white/[0.08] bg-[#11151E]" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'existing'}
              onClick={() => setActiveTab('existing')}
              className={`flex-1 py-3.5 px-4 text-xs font-semibold flex items-center justify-center gap-2 border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'existing'
                  ? 'border-[#89B4FA] text-white bg-[#161C29]'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <BookOpen className="w-4 h-4" />
              Past Papers &amp; Saved Tests ({existingTests.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'upload'}
              onClick={() => setActiveTab('upload')}
              className={`flex-1 py-3.5 px-4 text-xs font-semibold flex items-center justify-center gap-2 border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'upload'
                  ? 'border-[#89B4FA] text-white bg-[#161C29]'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Upload className="w-4 h-4" />
              Upload .tex File
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'paste'}
              onClick={() => setActiveTab('paste')}
              className={`flex-1 py-3.5 px-4 text-xs font-semibold flex items-center justify-center gap-2 border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'paste'
                  ? 'border-[#89B4FA] text-white bg-[#161C29]'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <FileCode2 className="w-4 h-4" />
              Paste &amp; Validate LaTeX
            </button>
          </div>

          {/* Tab Body */}
          <div className="p-6 flex-1 flex flex-col gap-4 overflow-y-auto">
            {activeTab === 'existing' && (() => {
              const examAccent: Record<ExamPreset, { text: string; bar: string }> = {
                'jee-main': { text: 'text-[#89B4FA]', bar: 'bg-[#89B4FA]' },
                bitsat: { text: 'text-[#5EEAD4]', bar: 'bg-[#5EEAD4]' },
                kcet: { text: 'text-[#FB923C]', bar: 'bg-[#FB923C]' },
                'jee-advanced': { text: 'text-[#C084FC]', bar: 'bg-[#C084FC]' },
                custom: { text: 'text-slate-300', bar: 'bg-slate-400' },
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
              ];

              const filteredTests = existingTests.filter((t) => {
                if (examFilter === 'all') return true;
                return (t.examConfig?.examType || 'jee-main') === examFilter;
              });

              const getRawTexForTest = (id: string): string | null => {
                if (id === 'demo-jee-test-v3') return SAMPLE_TEX_CONTENT;
                return REAL_PAST_PAPERS.find((p) => p.id === id)?.tex || null;
              };

              return (
                <div className="space-y-4">
                  {/* Exam Filter Strip */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
                    <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter papers by exam">
                      {filterTabs.map((ft) => {
                        const active = examFilter === ft.id;
                        return (
                          <button
                            key={ft.id}
                            type="button"
                            data-testid={`filter-exam-${ft.id}`}
                            onClick={() => setExamFilter(ft.id)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap tabular-nums ${
                              active
                                ? 'bg-white text-[#0F172A] shadow-xs'
                                : 'bg-[#11151E] text-slate-300 border border-white/[0.07] hover:border-white/20 hover:text-white'
                            }`}
                          >
                            {ft.label} <span className={active ? 'text-slate-600' : 'text-slate-500'}>({ft.count})</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {filteredTests.length === 0 ? (
                    <div className="py-16 text-center space-y-3 text-slate-400">
                      <BookOpen className="w-10 h-10 mx-auto text-slate-600" />
                      <p className="text-sm font-semibold text-slate-300">No papers match this exam filter</p>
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
                        const accent = examAccent[eType] || examAccent.custom;
                        const scheme = t.defaultMarkingScheme || EXAM_PRESETS[eType].markingScheme;
                        const bonusCount = t.questions.filter((q) => q.isBonus).length;
                        const rawTex = getRawTexForTest(t.id);

                        return (
                          <div
                            key={t.id}
                            data-testid={`saved-test-card-${t.id}`}
                            className="relative pl-4 pr-4 py-3.5 rounded-xl bg-[#1B2231] border border-white/[0.08] hover:border-white/20 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 overflow-hidden"
                          >
                            <div aria-hidden="true" className={`absolute left-0 top-3 bottom-3 w-[3px] rounded-r-full ${accent.bar}`} />

                            <div className="space-y-1 min-w-0">
                              <div className="flex items-center gap-2 text-[11px] font-mono">
                                <span className={`font-bold ${accent.text}`}>
                                  {t.examConfig?.examLabel || EXAM_PRESETS[eType].label}
                                </span>
                                <span className="text-slate-600" aria-hidden="true">·</span>
                                <span className="text-slate-400 tabular-nums">
                                  +{scheme.mcqPositive} / {scheme.mcqNegative === 0 ? '0' : scheme.mcqNegative}
                                  {bonusCount > 0 ? ` · +${bonusCount} Bonus` : ''}
                                </span>
                              </div>
                              <p className="text-sm font-bold text-slate-100 truncate">{t.name}</p>
                              <div className="text-xs text-slate-400 flex flex-wrap items-center gap-2 font-mono tabular-nums">
                                <span>{t.questions.length} Qs</span>
                                <span aria-hidden="true">·</span>
                                <span>{t.examConfig?.durationMinutes || 180} min</span>
                                <span aria-hidden="true">·</span>
                                <span className="text-slate-400 font-sans truncate">{subjSummary}</span>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              {rawTex && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveTab('paste');
                                    setPasteContent(rawTex);
                                    runStrictParse(rawTex);
                                  }}
                                  title="Inspect & edit raw LaTeX source"
                                  className="px-2.5 py-2 rounded-lg bg-[#111622] border border-white/10 hover:border-white/25 text-slate-300 hover:text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                                >
                                  <Code2 className="w-3.5 h-3.5 text-slate-400" />
                                  .tex
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleLaunchSavedTest(t)}
                                className="px-4 py-2 rounded-lg bg-[#89B4FA] hover:bg-[#74a5f8] text-slate-950 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shadow-xs"
                              >
                                <Play className="w-3.5 h-3.5 fill-current" />
                                Launch CBT
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteTest(t.id)}
                                aria-label={`Delete test ${t.name}`}
                                className="p-2 rounded-lg border border-white/10 text-slate-400 hover:text-rose-400 hover:border-rose-500/40 transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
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
                    if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click();
                  }}
                  className={`flex-1 min-h-[260px] border-2 border-dashed rounded-xl p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-colors ${
                    isDragActive
                      ? 'border-[#89B4FA] bg-[#89B4FA]/10'
                      : 'border-white/15 hover:border-[#89B4FA]/60 bg-[#0E1117]/60'
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".tex,.latex,.txt"
                    onChange={(e) => {
                      if (e.target.files?.[0]) handleFileLoad(e.target.files[0]);
                    }}
                    className="hidden"
                  />
                  <div className="w-12 h-12 rounded-xl bg-[#1B212E] text-[#89B4FA] flex items-center justify-center mb-3">
                    <Upload className="w-6 h-6" />
                  </div>
                  <p className="text-sm font-bold text-slate-100">Drop a .tex or .latex test file here</p>
                  <p className="text-xs text-slate-400 mt-1 max-w-md">
                    Automatically parses exam configuration headers, nested math, MCQs, numericals, and runs pre-test KaTeX validation.
                  </p>
                  <span className="mt-4 px-4 py-2 rounded-lg bg-[#89B4FA] text-slate-950 text-xs font-bold">
                    Select File
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-400 pt-1">
                  <span>Need to convert a coaching PDF to LaTeX?</span>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onOpenPromptGenerator(examPreset)}
                      className="text-[#5EEAD4] hover:underline font-semibold cursor-pointer"
                    >
                      Open PDF → LaTeX Prompt
                    </button>
                    <button
                      type="button"
                      onClick={handleLoadSampleIntoEditor}
                      className="text-[#89B4FA] hover:underline font-semibold cursor-pointer"
                    >
                      Load Sample Paper
                    </button>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'paste' && (
              <div className="flex-1 flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <label htmlFor="latex-paste-editor" className="text-xs font-medium text-slate-400">
                    LaTeX Source (validated strictly before launch)
                  </label>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={handleLoadSampleIntoEditor}
                      className="text-xs text-[#89B4FA] hover:underline font-semibold cursor-pointer"
                    >
                      Load Sample Paper
                    </button>
                    <button
                      type="button"
                      onClick={() => runStrictParse(pasteContent)}
                      className="px-3 py-1 rounded-md bg-[#1B212E] hover:bg-[#232A3A] border border-white/10 text-xs font-semibold text-slate-200 cursor-pointer"
                    >
                      Validate Now
                    </button>
                  </div>
                </div>
                <textarea
                  id="latex-paste-editor"
                  value={pasteContent}
                  onChange={(e) => handlePasteChange(e.target.value)}
                  className="w-full flex-1 min-h-[240px] rounded-lg bg-[#0E1117] border border-white/10 p-3.5 font-mono text-xs text-slate-200 focus:border-[#89B4FA] outline-none resize-y leading-relaxed"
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
              <div className="rounded-xl border border-white/10 bg-[#0E1117] p-4 space-y-3" data-testid="validation-panel">
                {headerAutoDetected && (
                  <p className="text-xs text-[#5EEAD4] font-medium">{headerAutoDetected}</p>
                )}

                {parseResult.errors.length === 0 && parseResult.questions.length > 0 ? (
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 text-emerald-400 font-semibold">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>
                        Validated {parseResult.summary.totalQuestions} questions ({parseResult.summary.mcqCount} MCQ, {parseResult.summary.numericalCount} Numerical
                        {parseResult.summary.bonusCount > 0 ? `, ${parseResult.summary.bonusCount} Bonus` : ''})
                      </span>
                    </div>
                    <span className="font-mono text-slate-400">
                      {Object.entries(parseResult.summary.subjects)
                        .map(([s, c]) => `${s}: ${c}`)
                        .join(' · ')}
                    </span>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-rose-400 text-xs font-bold">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>
                        Pre-Test Validation Blocked Launch ({parseResult.errors.length} error{parseResult.errors.length === 1 ? '' : 's'})
                      </span>
                    </div>
                    <ul className="space-y-1.5 max-h-36 overflow-y-auto pr-1 text-xs font-mono">
                      {parseResult.issues
                        .filter((i) => i.severity === 'error')
                        .map((issue, idx) => (
                          <li key={idx} className="text-rose-300 bg-rose-950/30 border border-rose-500/20 rounded-md px-3 py-1.5">
                            <span>{issue.message}</span>
                            {issue.hint && <span className="block text-[11px] text-slate-400 mt-0.5 font-sans">Hint: {issue.hint}</span>}
                          </li>
                        ))}
                    </ul>
                  </div>
                )}

                {parseResult.warnings.length > 0 && (
                  <div className="space-y-1.5 pt-2 border-t border-white/10">
                    <div className="flex items-center gap-1.5 text-amber-400 text-xs font-semibold">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      <span>{parseResult.warnings.length} Warning(s)</span>
                    </div>
                    <ul className="space-y-1 max-h-24 overflow-y-auto text-[11px] font-mono text-amber-300/90">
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
            <div className="px-6 py-4 bg-[#11151E] border-t border-white/10 flex items-center justify-between gap-4">
              <span className="text-xs text-slate-400">
                {canLaunchParsed
                  ? 'All checks passed. Ready to launch CBT simulation.'
                  : 'Provide valid LaTeX with zero errors to enable launch.'}
              </span>
              <button
                type="button"
                disabled={!canLaunchParsed}
                onClick={handleLaunchParsedTest}
                className={`px-5 py-2.5 rounded-lg text-xs font-bold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 ${
                  canLaunchParsed
                    ? 'bg-[#89B4FA] hover:bg-[#74a5f8] text-slate-950 cursor-pointer'
                    : 'bg-[#1B212E] text-slate-500 cursor-not-allowed'
                }`}
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                Launch Exam Simulation
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default UploadManager;

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Test, Attempt, MarkingScheme, ExamConfig, ExamPreset } from './types';
import {
  getAllTests,
  getAllAttempts,
  saveTest,
  saveAttempt,
  deleteTest,
  deleteAttempt,
  exportDatabaseState,
  importDatabaseState,
} from './db';
import { parseTexFile } from './utils/latexParser';
import { SAMPLE_TEX_CONTENT, createSeedDemoAttempt } from './data/sampleTex';
import { buildRealPastPaperTests } from './data/pastPapers';
import { EXAM_PRESETS } from './data/jeeAtlasData';
import { useSystemAppearance } from './hooks/useSystemAppearance';

// Components
import { UploadManager } from './components/UploadManager';
import { CbtExamEngine } from './components/CbtExamEngine';
import { AttemptReview } from './components/AttemptReview';
import { AnalyticsDashboard } from './components/AnalyticsDashboard';
import { PromptGeneratorModal } from './components/PromptGeneratorModal';
import { SwastikaLogo8Bit } from './components/SwastikaLogo8Bit';
import { TaskbarGhibliCat } from './components/TaskbarGhibliCat';

// Liquid Glass UI (verbatim registry components, customized only via props & classes)
import {
  GlassButton,
  GlassButtonGroup,
  GlassButtonGroupItem,
  GlassButtonGroupSeparator,
  GlassTabs,
  setGlassTempo,
  type GlassTempo,
} from '@/components/liquid-glass';
import {
  GlassDialog,
  GlassDialogClose,
  GlassDialogContent,
  GlassDialogDescription,
  GlassDialogFooter,
  GlassDialogIcon,
  GlassDialogTitle,
} from '@/components/liquid-glass/glass-dialog';
import {
  GlassMenu,
  GlassMenuCheckboxItem,
  GlassMenuContent,
  GlassMenuGroup,
  GlassMenuItem,
  GlassMenuLabel,
  GlassMenuRadioGroup,
  GlassMenuRadioItem,
  GlassMenuSeparator,
  GlassMenuTrigger,
} from '@/components/liquid-glass/glass-menu';
import { GlassToaster, toast } from '@/components/liquid-glass/glass-toast';

import {
  Download,
  Upload as UploadIcon,
  Wand2,
  Trash2,
  BarChart3,
  FileCode2,
  Play,
  Clock,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';

function useMediaMatch(query: string): boolean {
  const [matches, setMatches] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia(query).matches : true
  );
  useEffect(() => {
    const mql = window.matchMedia(query);
    const onChange = (e: MediaQueryListEvent) => setMatches(e.matches);
    setMatches(mql.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, [query]);
  return matches;
}

export default function App() {
  // Follow OS light/dark appearance automatically (Apple HIG Dark Mode discipline)
  useSystemAppearance();
  const isLgViewport = useMediaMatch('(min-width: 1024px)');
  const isMdViewport = useMediaMatch('(min-width: 768px)');

  const [tests, setTests] = useState<Test[]>([]);
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [activeTab, setActiveTab] = useState<'arena' | 'analytics'>('analytics');
  const [isLoading, setIsLoading] = useState(true);

  // Active CBT & Review Modes
  const [activeAttempt, setActiveAttempt] = useState<Attempt | null>(null);
  const [activeReviewAttempt, setActiveReviewAttempt] = useState<Attempt | null>(null);
  const [latestSubmittedAttemptId, setLatestSubmittedAttemptId] = useState<string | null>(null);

  // Exam Launch Configuration
  const [examTest, setExamTest] = useState<Test | null>(null);
  const [examScheme, setExamScheme] = useState<MarkingScheme | null>(null);
  const [examConfig, setExamConfig] = useState<ExamConfig | null>(null);
  const [examCandidateName, setExamCandidateName] = useState('');

  // Prompt Generator Modal
  const [promptModalOpen, setPromptModalOpen] = useState(false);
  const [promptDefaultPreset, setPromptDefaultPreset] = useState<ExamPreset>('jee-main');

  // Liquid Glass workspace preferences (defaults to quick tempo for ultra-smooth, low-latency response)
  const [motionTempo, setMotionTempo] = useState<GlassTempo>(() => {
    const saved = localStorage.getItem('jee_cbt_glass_tempo');
    return saved === 'default' ? 'default' : 'quick';
  });
  const [ambientBackdrop, setAmbientBackdrop] = useState<boolean>(() => {
    return localStorage.getItem('jee_cbt_ambient_glass') !== 'false';
  });

  // Iframe-safe custom confirmation dialogs
  const [attemptToDelete, setAttemptToDelete] = useState<string | null>(null);
  const [testToDelete, setTestToDelete] = useState<string | null>(null);

  const backupInputRef = useRef<HTMLInputElement>(null);
  const taskbarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setGlassTempo(motionTempo);
    localStorage.setItem('jee_cbt_glass_tempo', motionTempo);
  }, [motionTempo]);

  useEffect(() => {
    localStorage.setItem('jee_cbt_ambient_glass', ambientBackdrop ? 'true' : 'false');
  }, [ambientBackdrop]);

  const showNotification = useCallback((type: 'success' | 'error', message: string) => {
    if (type === 'success') {
      toast.success(message);
    } else {
      toast.error(message);
    }
  }, []);

  const refreshState = useCallback(async () => {
    const [t, a] = await Promise.all([getAllTests(), getAllAttempts()]);
    setTests(t);
    setAttempts(a);
  }, []);

  // Auto-seed diagnostic mock + realistic reconciled telemetry attempt + 8 real past papers (2 per exam)
  useEffect(() => {
    let mounted = true;
    async function loadData() {
      try {
        const hasSeededV3 = localStorage.getItem('seeded_jee_atlas_v3') === 'true';
        const hasSeededFullPapersV5 = localStorage.getItem('seeded_full_past_papers_v5') === 'true';
        let loadedTests = await getAllTests();
        let loadedAttempts = await getAllAttempts();
        let mutated = false;

        if (!hasSeededV3) {
          const parsed = parseTexFile(SAMPLE_TEX_CONTENT);
          if (parsed.questions.length > 0) {
            const preset = EXAM_PRESETS['jee-main'];
            const demoTest: Test = {
              id: 'demo-jee-test-v3',
              name: parsed.title || 'JEE Main 2027 Part Test — PCM (Sec A + Sec B)',
              questions: parsed.questions,
              createdAt: Date.now(),
              examConfig: { ...preset.config, ...(parsed.examConfig || {}) },
              defaultMarkingScheme: { ...preset.markingScheme, ...(parsed.markingScheme || {}) },
            };
            await saveTest(demoTest);

            const hasSubmitted = loadedAttempts.some((a) => a.isSubmitted);
            if (!hasSubmitted) {
              const seededAttempt = createSeedDemoAttempt(demoTest);
              await saveAttempt(seededAttempt);
            }

            localStorage.setItem('seeded_jee_atlas_v3', 'true');
            mutated = true;
          }
        }

        if (!hasSeededFullPapersV5) {
          const pastPaperTests = buildRealPastPaperTests();
          for (const pt of pastPaperTests) {
            if (pt.questions.length > 0) {
              await saveTest(pt);
              mutated = true;
            }
          }
          localStorage.setItem('seeded_full_past_papers_v5', 'true');
        }

        if (mutated) {
          loadedTests = await getAllTests();
          loadedAttempts = await getAllAttempts();
        }

        if (!mounted) return;
        setTests(loadedTests);
        setAttempts(loadedAttempts);

        // Auto-resume any in-progress attempt immediately so browser refreshes never lose session state
        const inProgress = loadedAttempts.find((a) => !a.isSubmitted);
        if (inProgress) {
          const matchedTest = loadedTests.find((t) => t.id === inProgress.testId);
          if (matchedTest) {
            const fallbackPreset =
              EXAM_PRESETS[inProgress.examConfig?.examType || 'jee-main'] || EXAM_PRESETS['jee-main'];
            setExamTest(matchedTest);
            setExamScheme(inProgress.markingScheme);
            setExamConfig(inProgress.examConfig || matchedTest.examConfig || fallbackPreset.config);
            setExamCandidateName(inProgress.candidateName);
            setActiveAttempt(inProgress);
            showNotification('success', `Resumed in-progress CBT session for ${inProgress.candidateName}`);
          }
        } else {
          const hasSubmitted = loadedAttempts.some((a) => a.isSubmitted);
          setActiveTab(hasSubmitted ? 'analytics' : 'arena');
        }
      } catch (err) {
        console.error('IndexedDB startup error', err);
      } finally {
        if (mounted) setIsLoading(false);
      }
    }
    loadData();
    return () => {
      mounted = false;
    };
  }, [showNotification]);

  const handleTestLoaded = async (
    newTest: Test,
    scheme: MarkingScheme,
    config: ExamConfig,
    candidateName: string
  ) => {
    await saveTest(newTest);
    setExamTest(newTest);
    setExamScheme(scheme);
    setExamConfig(config);
    setExamCandidateName(candidateName);
    setActiveAttempt(null);
    await refreshState();
  };

  const handleSelectExistingTest = (
    selectedTest: Test,
    scheme: MarkingScheme,
    config: ExamConfig,
    candidateName: string
  ) => {
    setExamTest(selectedTest);
    setExamScheme(scheme);
    setExamConfig(config);
    setExamCandidateName(candidateName);
    setActiveAttempt(null);
  };

  const handleExamSubmitted = async (finishedAttempt: Attempt) => {
    await refreshState();
    setLatestSubmittedAttemptId(finishedAttempt.id);
    setActiveAttempt(null);
    setExamTest(null);
    setExamScheme(null);
    setExamConfig(null);
    setActiveReviewAttempt(null);
    setActiveTab('analytics');
    showNotification('success', 'Exam submitted. Full reconciled analysis is ready.');
  };

  const handleResumePausedAttempt = (paused: Attempt) => {
    const matchedTest = tests.find((t) => t.id === paused.testId);
    if (!matchedTest) {
      showNotification('error', 'The test paper for this paused session is no longer available.');
      return;
    }
    const fallbackPreset =
      EXAM_PRESETS[paused.examConfig?.examType || 'jee-main'] || EXAM_PRESETS['jee-main'];
    setExamTest(matchedTest);
    setExamScheme(paused.markingScheme);
    setExamConfig(paused.examConfig || matchedTest.examConfig || fallbackPreset.config);
    setExamCandidateName(paused.candidateName);
    setActiveAttempt(paused);
  };

  const handleAttemptUpdated = (updated: Attempt) => {
    setAttempts((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
  };

  const handleOpenPromptGenerator = (preset: ExamPreset) => {
    setPromptDefaultPreset(preset);
    setPromptModalOpen(true);
  };

  const handleExportBackup = async () => {
    try {
      const dataStr = await exportDatabaseState();
      const blob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `JEE_CBT_Atlas_Backup_${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      showNotification('success', 'Local IndexedDB backup exported.');
    } catch {
      showNotification('error', 'Failed to export backup.');
    }
  };

  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onload = async (event) => {
        const text = event.target?.result as string;
        const res = await importDatabaseState(text);
        if (res.success) {
          await refreshState();
          showNotification('success', 'Backup restored successfully.');
        } else {
          showNotification('error', `Import failed: ${res.error}`);
        }
      };
      reader.readAsText(file);
    }
  };

  if (isLoading) {
    return (
      <div className="relative min-h-screen flex items-center justify-center p-4">
        <div className="glass-ambient-layer" data-glass-skip="" aria-hidden="true" />
        <div className="relative z-10 apple-card px-8 py-6 flex flex-col items-center gap-3">
          <SwastikaLogo8Bit size={44} />
          <p className="text-[13px] font-medium text-[var(--label-2)]">
            Loading CBT Engine &amp; Local Telemetry…
          </p>
        </div>
      </div>
    );
  }

  // Fullscreen distraction-free CBT Exam Engine (translucent frosted exam shell)
  if (examTest && examScheme && examConfig && examCandidateName && !activeReviewAttempt) {
    return (
      <div className="relative min-h-screen p-2 md:p-4 flex flex-col items-center justify-center">
        <div className="glass-ambient-layer" data-glass-skip="" aria-hidden="true" />
        <GlassToaster title="JEE CBT Atlas" offset={64} />
        <div className="relative z-10 w-full max-w-[1440px]">
          <CbtExamEngine
            test={examTest}
            markingScheme={examScheme}
            examConfig={examConfig}
            candidateName={examCandidateName}
            resumeAttempt={activeAttempt}
            onExamSubmitted={handleExamSubmitted}
            onExit={() => {
              setExamTest(null);
              setExamScheme(null);
              setExamConfig(null);
              setActiveAttempt(null);
              refreshState();
            }}
          />
        </div>
      </div>
    );
  }

  const submittedCount = attempts.filter((a) => a.isSubmitted).length;
  const pausedAttempt = attempts.find((a) => !a.isSubmitted) || null;

  return (
    <div
      className="relative min-h-screen text-[var(--label)] flex flex-col font-sans"
      id="app-portal-wrapper"
    >
      {/* Fixed Studio Ambient Atmospheric Backdrop (GPU-composited, zero repaint) */}
      {ambientBackdrop && (
        <div className="glass-ambient-layer" data-glass-skip="" aria-hidden="true" />
      )}

      {/* Root Liquid Glass Toast Stack (offset below floating top taskbar) */}
      <GlassToaster title="JEE CBT Atlas" offset={110} />

      {/* Hidden File Input for Backup Import */}
      <input
        ref={backupInputRef}
        type="file"
        onChange={handleImportBackup}
        accept=".json"
        className="hidden"
        aria-label="Import backup file"
      />

      {/* Functional Layer: Floating Liquid Glass Top Taskbar + 3D Ghibli Cat Mascot */}
      <header className="sticky top-0 z-40 pt-[max(50px,env(safe-area-inset-top))] pb-2 px-3 sm:px-6 pointer-events-none">
        {/* Soft Scroll Edge Fade beneath floating toolbar */}
        <div className="apple-scroll-edge-top absolute inset-x-0 top-0 h-36 -z-10" aria-hidden="true" />

        <div ref={taskbarRef} className="relative max-w-[1440px] mx-auto pointer-events-auto">
          {/* 3D Studio Ghibli Fat Cat Mascot roaming, sleeping & playing with taskbar icons */}
          <TaskbarGhibliCat headerRef={taskbarRef} />

          <div className="apple-glass-chrome rounded-full px-3 sm:px-4 h-14 flex items-center justify-between gap-3">
            {/* Zone 1: 8-bit Rotating Hindu Swastika Brand Wordmark */}
            <button
              type="button"
              data-cat-toy="logo"
              onClick={() => {
                setActiveReviewAttempt(null);
                setActiveTab('analytics');
              }}
              className="flex items-center gap-2.5 text-left cursor-pointer whitespace-nowrap group pl-0.5 rounded-full"
            >
              <SwastikaLogo8Bit
                size={38}
                className="group-hover:scale-[1.06] transition-transform duration-200"
              />
              <div className="min-w-0">
                <span className="text-[15px] font-semibold text-[var(--label)] tracking-[-0.015em] block leading-tight">
                  JEE CBT Atlas
                </span>
                <span className="hidden sm:block text-[12px] text-[var(--label-2)] leading-tight mt-0.5">
                  2026 Shift Analytics
                </span>
              </div>
            </button>

            {/* Zone 2: Wide Layout Primary Navigation (>= 1024px / lg) */}
            {!activeReviewAttempt && isLgViewport && (
              <nav aria-label="Primary navigation" data-cat-toy="nav-tabs">
                <GlassTabs
                  aria-label="Primary workspace view"
                  size="md"
                  value={activeTab}
                  onValueChange={(next) => setActiveTab(next)}
                  highlightClassName="bg-[var(--bg-elevated)] shadow-xs"
                  options={[
                    {
                      value: 'analytics',
                      icon: <BarChart3 />,
                      label: (
                        <span data-testid="tab-analytics" className="inline-flex items-center gap-1.5">
                          <span>Test Analysis</span>
                          <span className="font-mono text-[12px] text-[var(--label-2)] tabular-nums">
                            ({submittedCount})
                          </span>
                        </span>
                      ),
                    },
                    {
                      value: 'arena',
                      icon: <FileCode2 />,
                      label: (
                        <span data-testid="tab-arena" className="inline-flex items-center gap-1.5">
                          <span>Test Arena</span>
                          <span className="font-mono text-[12px] text-[var(--label-2)] tabular-nums">
                            ({tests.length})
                          </span>
                        </span>
                      ),
                    },
                  ]}
                />
              </nav>
            )}

            {/* Zone 3: Grouped Liquid Glass Utilities (GPU-accelerated tinted glass) */}
            <div className="flex items-center gap-2 shrink-0">
              {/* Desktop & Tablet (>= md) Grouped Utilities */}
              {isMdViewport ? (
              <div className="flex items-center" data-cat-toy="utilities">
                <GlassButtonGroup
                  size="md"
                  material="tinted"
                  className="bg-[var(--glass-btn-surface)] text-[var(--label)]"
                  aria-label="Workspace utilities"
                >
                  <GlassButtonGroupItem
                    data-testid="open-prompt-generator-header"
                    data-cat-toy="prompt"
                    aria-label="Open PDF to LaTeX prompt generator"
                    onClick={() => handleOpenPromptGenerator('jee-main')}
                  >
                    <Wand2 />
                    <span className="hidden xl:inline">PDF → LaTeX</span>
                  </GlassButtonGroupItem>
                  <GlassButtonGroupSeparator />
                  <GlassButtonGroupItem
                    reveal="Export"
                    data-cat-toy="export"
                    aria-label="Export local backup"
                    onClick={handleExportBackup}
                  >
                    <Download />
                  </GlassButtonGroupItem>
                  <GlassButtonGroupItem
                    reveal="Import"
                    aria-label="Import local backup"
                    onClick={() => backupInputRef.current?.click()}
                  >
                    <UploadIcon />
                  </GlassButtonGroupItem>
                  <GlassButtonGroupSeparator />
                  <GlassMenu>
                    <GlassMenuTrigger asChild>
                      <GlassButtonGroupItem
                        data-testid="workspace-settings-menu-btn"
                        aria-label="Workspace preferences"
                      >
                        <SlidersHorizontal />
                      </GlassButtonGroupItem>
                    </GlassMenuTrigger>
                    <GlassMenuContent align="end">
                      <GlassMenuGroup>
                        <GlassMenuLabel>Motion Tempo</GlassMenuLabel>
                        <GlassMenuRadioGroup
                          value={motionTempo}
                          onValueChange={(v) => setMotionTempo(v === 'quick' ? 'quick' : 'default')}
                        >
                          <GlassMenuRadioItem value="default">Default (Fluid)</GlassMenuRadioItem>
                          <GlassMenuRadioItem value="quick">Quick (250 ms)</GlassMenuRadioItem>
                        </GlassMenuRadioGroup>
                      </GlassMenuGroup>
                      <GlassMenuSeparator />
                      <GlassMenuCheckboxItem
                        value="ambient-backdrop"
                        checked={ambientBackdrop}
                        onCheckedChange={(checked) => setAmbientBackdrop(Boolean(checked))}
                      >
                        <Sparkles />
                        Ambient Backdrop Depth
                      </GlassMenuCheckboxItem>
                      <GlassMenuSeparator />
                      <GlassMenuItem onSelect={() => handleOpenPromptGenerator('jee-main')}>
                        <Wand2 />
                        Generate LaTeX Prompt
                      </GlassMenuItem>
                      <GlassMenuItem onSelect={handleExportBackup}>
                        <Download />
                        Export Backup JSON
                      </GlassMenuItem>
                      <GlassMenuItem onSelect={() => backupInputRef.current?.click()}>
                        <UploadIcon />
                        Import Backup JSON
                      </GlassMenuItem>
                    </GlassMenuContent>
                  </GlassMenu>
                </GlassButtonGroup>
              </div>
              ) : (
              /* Compact Mobile (< md) Single Preferences Menu Trigger */
              <div className="flex items-center">
                <GlassMenu>
                  <GlassMenuTrigger asChild>
                    <GlassButton
                      size="sm"
                      material="tinted"
                      className="bg-[var(--glass-btn-surface)] text-[var(--label)]"
                      icon={<SlidersHorizontal />}
                      aria-label="Workspace utilities and preferences"
                    />
                  </GlassMenuTrigger>
                  <GlassMenuContent align="end">
                    <GlassMenuGroup>
                      <GlassMenuLabel>Motion Tempo</GlassMenuLabel>
                      <GlassMenuRadioGroup
                        value={motionTempo}
                        onValueChange={(v) => setMotionTempo(v === 'quick' ? 'quick' : 'default')}
                      >
                        <GlassMenuRadioItem value="default">Default (Fluid)</GlassMenuRadioItem>
                        <GlassMenuRadioItem value="quick">Quick (250 ms)</GlassMenuRadioItem>
                      </GlassMenuRadioGroup>
                    </GlassMenuGroup>
                    <GlassMenuSeparator />
                    <GlassMenuCheckboxItem
                      value="ambient-backdrop-mobile"
                      checked={ambientBackdrop}
                      onCheckedChange={(checked) => setAmbientBackdrop(Boolean(checked))}
                    >
                      <Sparkles />
                      Ambient Backdrop Depth
                    </GlassMenuCheckboxItem>
                    <GlassMenuSeparator />
                    <GlassMenuItem onSelect={() => handleOpenPromptGenerator('jee-main')}>
                      <Wand2 />
                      Generate LaTeX Prompt
                    </GlassMenuItem>
                    <GlassMenuItem onSelect={handleExportBackup}>
                      <Download />
                      Export Backup JSON
                    </GlassMenuItem>
                    <GlassMenuItem onSelect={() => backupInputRef.current?.click()}>
                      <UploadIcon />
                      Import Backup JSON
                    </GlassMenuItem>
                  </GlassMenuContent>
                </GlassMenu>
              </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Layer Workspace */}
      <main data-glass-skip="" className="relative z-10 flex-1 pt-3 pb-28 lg:pb-10 px-4 sm:px-6">
        <div className="max-w-[1440px] mx-auto space-y-5">
          {pausedAttempt && !activeReviewAttempt && (
            <div
              data-testid="paused-session-banner"
              className="apple-card px-5 py-3.5 flex flex-wrap items-center justify-between gap-4 border-[var(--accent-border)]"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-[10px] bg-[var(--accent-tint)] text-[var(--accent-text)] flex items-center justify-center shrink-0">
                  <Clock className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-[14px] font-semibold text-[var(--label)] truncate">
                    Paused CBT Session: {pausedAttempt.testName}
                  </div>
                  <div className="text-[12px] text-[var(--label-2)] font-mono tabular-nums mt-0.5">
                    {pausedAttempt.candidateName} · {Math.floor(pausedAttempt.timeLeftSeconds / 60)}m{' '}
                    {String(pausedAttempt.timeLeftSeconds % 60).padStart(2, '0')}s remaining · Active time paused
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <GlassButton
                  data-testid="resume-paused-btn"
                  size="sm"
                  material="tinted"
                  className="bg-[var(--accent-fill)] text-white"
                  icon={<Play className="fill-current" />}
                  iconPosition="start"
                  onClick={() => handleResumePausedAttempt(pausedAttempt)}
                >
                  Resume Exam
                </GlassButton>
                <GlassButton
                  size="sm"
                  material="tinted"
                  className="bg-[var(--glass-btn-surface)] text-[var(--label)]"
                  onClick={() => setAttemptToDelete(pausedAttempt.id)}
                >
                  Discard
                </GlassButton>
              </div>
            </div>
          )}

          {activeReviewAttempt ? (
            <div key="view-review" className="view-smooth-enter">
              <AttemptReview
                attempt={activeReviewAttempt}
                testQuestions={
                  tests.find((t) => t.id === activeReviewAttempt.testId)?.questions || []
                }
                onReviewUpdated={(updated) => {
                  setActiveReviewAttempt(updated);
                  handleAttemptUpdated(updated);
                }}
                onClose={() => {
                  setActiveReviewAttempt(null);
                  setActiveTab('analytics');
                }}
              />
            </div>
          ) : activeTab === 'arena' ? (
            <div key="view-arena" className="view-smooth-enter">
              <UploadManager
                onTestLoaded={handleTestLoaded}
                existingTests={tests}
                onSelectExistingTest={handleSelectExistingTest}
                onDeleteTest={(id) => setTestToDelete(id)}
                onOpenPromptGenerator={handleOpenPromptGenerator}
                onNotify={showNotification}
              />
            </div>
          ) : (
            <div key="view-analytics" className="view-smooth-enter">
              <AnalyticsDashboard
                attempts={attempts}
                tests={tests}
                initialSelectedAttemptId={latestSubmittedAttemptId}
                onReviewAttempt={(att) => setActiveReviewAttempt(att)}
                onDeleteAttempt={(id) => setAttemptToDelete(id)}
                onLaunchPractice={() => setActiveTab('arena')}
                onAttemptUpdated={handleAttemptUpdated}
                onReportDownloaded={(filename) =>
                  showNotification('success', `Downloaded analysis report: ${filename}`)
                }
              />
            </div>
          )}
        </div>
      </main>

      {/* Functional Layer: Narrow Viewport (< 1024px) Floating Liquid Glass Bottom Tab Bar */}
      {!activeReviewAttempt && !isLgViewport && (
        <div className="fixed inset-x-0 bottom-0 z-40 pointer-events-none pb-[max(12px,env(safe-area-inset-bottom))] pt-4 px-4">
          <div className="apple-scroll-edge-bottom absolute inset-x-0 bottom-0 h-24 -z-10" aria-hidden="true" />
          <nav
            aria-label="Mobile navigation"
            className="apple-tabbar max-w-sm mx-auto p-1.5 grid grid-cols-3 gap-1.5 pointer-events-auto"
          >
            <GlassButton
              data-testid="mobile-tab-analytics"
              size="sm"
              material="tinted"
              aria-current={activeTab === 'analytics' ? 'page' : undefined}
              icon={<BarChart3 />}
              iconPosition="start"
              onClick={() => setActiveTab('analytics')}
              className={`w-full min-h-[42px] text-[12px] font-semibold ${
                activeTab === 'analytics'
                  ? 'bg-[var(--accent-fill)] text-white'
                  : 'bg-[var(--glass-btn-surface)] text-[var(--label)]'
              }`}
            >
              Analysis
            </GlassButton>
            <GlassButton
              data-testid="mobile-tab-arena"
              size="sm"
              material="tinted"
              aria-current={activeTab === 'arena' ? 'page' : undefined}
              icon={<FileCode2 />}
              iconPosition="start"
              onClick={() => setActiveTab('arena')}
              className={`w-full min-h-[42px] text-[12px] font-semibold ${
                activeTab === 'arena'
                  ? 'bg-[var(--accent-fill)] text-white'
                  : 'bg-[var(--glass-btn-surface)] text-[var(--label)]'
              }`}
            >
              Arena
            </GlassButton>
            <GlassButton
              data-testid="mobile-tab-prompt"
              size="sm"
              material="tinted"
              icon={<Wand2 />}
              iconPosition="start"
              onClick={() => handleOpenPromptGenerator('jee-main')}
              className="w-full min-h-[42px] text-[12px] font-semibold bg-[var(--glass-btn-surface)] text-[var(--label)]"
            >
              Prompt
            </GlassButton>
          </nav>
        </div>
      )}

      {/* Built-In PDF -> LaTeX Prompt Generator Dialog */}
      <PromptGeneratorModal
        isOpen={promptModalOpen}
        onClose={() => setPromptModalOpen(false)}
        defaultPreset={promptDefaultPreset}
      />

      {/* Liquid Glass Alert Dialog: Delete Attempt */}
      <GlassDialog
        alert
        open={Boolean(attemptToDelete)}
        onOpenChange={(open) => {
          if (!open) setAttemptToDelete(null);
        }}
      >
        <GlassDialogContent>
          <GlassDialogIcon className="text-[var(--red)]">
            <Trash2 />
          </GlassDialogIcon>
          <GlassDialogTitle>Delete Attempt Record?</GlassDialogTitle>
          <GlassDialogDescription>
            This permanently removes the attempt and its active-time telemetry log from local IndexedDB storage.
          </GlassDialogDescription>
          <GlassDialogFooter>
            <GlassDialogClose variant="quiet">Cancel</GlassDialogClose>
            <GlassDialogClose
              variant="destructive"
              onClick={async () => {
                if (!attemptToDelete) return;
                await deleteAttempt(attemptToDelete);
                await refreshState();
                setAttemptToDelete(null);
                showNotification('success', 'Attempt deleted.');
              }}
            >
              Delete Attempt
            </GlassDialogClose>
          </GlassDialogFooter>
        </GlassDialogContent>
      </GlassDialog>

      {/* Liquid Glass Alert Dialog: Delete Test Paper */}
      <GlassDialog
        alert
        open={Boolean(testToDelete)}
        onOpenChange={(open) => {
          if (!open) setTestToDelete(null);
        }}
      >
        <GlassDialogContent>
          <GlassDialogIcon className="text-[var(--red)]">
            <Trash2 />
          </GlassDialogIcon>
          <GlassDialogTitle>Delete Test Paper?</GlassDialogTitle>
          <GlassDialogDescription>
            Deleting this paper also permanently deletes all associated attempts stored in IndexedDB.
          </GlassDialogDescription>
          <GlassDialogFooter>
            <GlassDialogClose variant="quiet">Cancel</GlassDialogClose>
            <GlassDialogClose
              variant="destructive"
              onClick={async () => {
                if (!testToDelete) return;
                await deleteTest(testToDelete);
                await refreshState();
                setTestToDelete(null);
                showNotification('success', 'Test paper deleted.');
              }}
            >
              Delete Paper
            </GlassDialogClose>
          </GlassDialogFooter>
        </GlassDialogContent>
      </GlassDialog>
    </div>
  );
}

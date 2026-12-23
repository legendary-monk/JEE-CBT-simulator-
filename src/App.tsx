/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useRef, useMemo, lazy, Suspense } from 'react';
import { Test, Attempt, MarkingScheme, ExamConfig, ExamPreset } from './types';
import {
  getAllTests,
  getAllAttempts,
  saveTest,
  saveTestsBatch,
  saveAttempt,
  deleteTest,
  deleteAttempt,
  clearAllDatabaseState,
  exportDatabaseState,
  importDatabaseState,
} from './db';
import {
  consumeJustResetNotice,
  executeFullWorkspaceReset,
  shouldSkipDemoAttemptSeeding,
} from './utils/workspaceReset';
import { buildCrossAttemptTrajectory } from './utils/trajectoryEngine';
import { EXAM_PRESETS } from './data/jeeAtlasData';
import { useSystemAppearance } from './hooks/useSystemAppearance';

// Always-visible shell & Overview Analytics
import { AnalyticsDashboard, type SectionKey } from './components/AnalyticsDashboard';
import { SwastikaLogo8Bit } from './components/SwastikaLogo8Bit';
import { TaskbarGhibliCat } from './components/TaskbarGhibliCat';
import type { ExecutableCommand } from './components/CommandPalette';

// Lazily loaded workspaces (keeps KaTeX, pastPapers, and modals out of first paint)
const loadUploadManager = () => import('./components/UploadManager');
const UploadManager = lazy(() => loadUploadManager().then((m) => ({ default: m.UploadManager })));
const CbtExamEngine = lazy(() =>
  import('./components/CbtExamEngine').then((m) => ({ default: m.CbtExamEngine }))
);
const UgeeTcsIonEngine = lazy(() =>
  import('./components/UgeeTcsIonEngine').then((m) => ({ default: m.UgeeTcsIonEngine }))
);
const AttemptReview = lazy(() =>
  import('./components/AttemptReview').then((m) => ({ default: m.AttemptReview }))
);
const PromptGeneratorModal = lazy(() =>
  import('./components/PromptGeneratorModal').then((m) => ({ default: m.PromptGeneratorModal }))
);
const CommandPalette = lazy(() =>
  import('./components/CommandPalette').then((m) => ({ default: m.CommandPalette }))
);

// Zero-canvas GPU-composited optical glass controls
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
  Search,
  LayoutGrid,
  TrendingUp,
  CornerUpRight,
  Gauge,
  GitCommitHorizontal,
  RotateCcw,
  AlertTriangle,
  Check,
  Repeat2,
  Cat,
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

const WorkspaceFallback: React.FC<{ label?: string }> = ({ label = 'Loading workspace…' }) => (
  <div className="apple-card p-10 flex items-center justify-center min-h-[320px]">
    <span className="text-[13px] font-medium text-[var(--label-2)]">{label}</span>
  </div>
);

export default function App() {
  useSystemAppearance();
  const isLgViewport = useMediaMatch('(min-width: 1024px)');
  const isMdViewport = useMediaMatch('(min-width: 768px)');
  const isSmViewport = useMediaMatch('(min-width: 640px)');

  const [tests, setTests] = useState<Test[]>([]);
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [activeTab, setActiveTab] = useState<'arena' | 'analytics'>('analytics');
  const [requestedSection, setRequestedSection] = useState<{
    section: SectionKey;
    nonce: number;
  } | null>(null);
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

  // Prompt Generator Modal & Command Palette
  const [promptModalOpen, setPromptModalOpen] = useState(false);
  const [promptDefaultPreset, setPromptDefaultPreset] = useState<ExamPreset>('jee-main');
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);

  // Workspace motion & backdrop preferences
  const [motionTempo, setMotionTempo] = useState<GlassTempo>(() => {
    const saved = localStorage.getItem('jee_cbt_glass_tempo');
    return saved === 'default' ? 'default' : 'quick';
  });
  const [ambientBackdrop, setAmbientBackdrop] = useState<boolean>(() => {
    return localStorage.getItem('jee_cbt_ambient_glass') !== 'false';
  });
  const [catMascotEnabled, setCatMascotEnabled] = useState<boolean>(() => {
    return localStorage.getItem('jee_cbt_cat_mascot') !== 'false';
  });

  // Iframe-safe custom confirmation dialogs
  const [attemptToDelete, setAttemptToDelete] = useState<string | null>(null);
  const [testToDelete, setTestToDelete] = useState<string | null>(null);
  const [fullResetDialogOpen, setFullResetDialogOpen] = useState(false);
  const [isResettingWorkspace, setIsResettingWorkspace] = useState(false);
  const [backupExportedInResetDialog, setBackupExportedInResetDialog] = useState(false);

  const backupInputRef = useRef<HTMLInputElement>(null);
  const taskbarRef = useRef<HTMLDivElement>(null);
  const mobileTabbarRef = useRef<HTMLElement>(null);

  useEffect(() => {
    setGlassTempo(motionTempo);
    localStorage.setItem('jee_cbt_glass_tempo', motionTempo);
  }, [motionTempo]);

  useEffect(() => {
    localStorage.setItem('jee_cbt_ambient_glass', ambientBackdrop ? 'true' : 'false');
  }, [ambientBackdrop]);

  useEffect(() => {
    localStorage.setItem('jee_cbt_cat_mascot', catMascotEnabled ? 'true' : 'false');
  }, [catMascotEnabled]);

  // Global Cmd+K / Ctrl+K shortcut for instant keyboard navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        if (examTest && !activeReviewAttempt) return;
        if (fullResetDialogOpen || isResettingWorkspace || attemptToDelete || testToDelete) return;
        e.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [examTest, activeReviewAttempt, fullResetDialogOpen, isResettingWorkspace, attemptToDelete, testToDelete]);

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

  // Fast non-blocking startup: render immediately with lightweight demo, seed 8 past papers on idle
  useEffect(() => {
    let mounted = true;
    let idleHandle: number | null = null;

    const skipDemoAttempt = shouldSkipDemoAttemptSeeding(localStorage);

    async function seedPastPapersInBackground(skipStateRefresh = false) {
      if (localStorage.getItem('seeded_full_past_papers_v6') === 'true') {
        return false;
      }
      try {
        const { buildRealPastPaperTests } = await import('./data/pastPapers');
        const pastPaperTests = buildRealPastPaperTests().filter((pt) => pt.questions.length > 0);
        if (pastPaperTests.length > 0) {
          await saveTestsBatch(pastPaperTests);
        }
        localStorage.setItem('seeded_full_past_papers_v6', 'true');
        if (!mounted || skipStateRefresh) return true;
        const refreshedTests = await getAllTests();
        if (mounted) setTests(refreshedTests);
        return true;
      } catch (err) {
        console.error('Background past paper seeding error', err);
        return false;
      }
    }

    async function loadData() {
      try {
        const hasSeededV3 = localStorage.getItem('seeded_jee_atlas_v3') === 'true';
        let [loadedTests, loadedAttempts] = await Promise.all([getAllTests(), getAllAttempts()]);
        let mutated = false;

        if (!hasSeededV3) {
          const [{ parseTexFile }, { SAMPLE_TEX_CONTENT, createSeedDemoAttempt }] = await Promise.all([
            import('./utils/latexParser'),
            import('./data/sampleTex'),
          ]);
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
            if (!hasSubmitted && !skipDemoAttempt) {
              const seededAttempt = createSeedDemoAttempt(demoTest);
              await saveAttempt(seededAttempt);
            }

            localStorage.setItem('seeded_jee_atlas_v3', 'true');
            mutated = true;
          }
        }

        // After an explicit Full Reset, restore all built-in past papers immediately before first paint
        if (skipDemoAttempt && localStorage.getItem('seeded_full_past_papers_v6') !== 'true') {
          const seededBuiltIns = await seedPastPapersInBackground(true);
          if (seededBuiltIns) mutated = true;
        }

        if (mutated) {
          [loadedTests, loadedAttempts] = await Promise.all([getAllTests(), getAllAttempts()]);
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
        if (mounted) {
          setIsLoading(false);
          if (consumeJustResetNotice(sessionStorage)) {
            showNotification(
              'success',
              'Workspace reset complete. All user history cleared and built-in papers restored.'
            );
          }
          const scheduleIdle =
            typeof window !== 'undefined' && 'requestIdleCallback' in window
              ? (cb: () => void) =>
                  (window as unknown as { requestIdleCallback: (fn: () => void, o?: { timeout: number }) => number }).requestIdleCallback(
                    cb,
                    { timeout: 1200 }
                  )
              : (cb: () => void) => window.setTimeout(cb, 350);
          idleHandle = scheduleIdle(() => {
            void seedPastPapersInBackground();
          });
        }
      }
    }

    loadData();
    return () => {
      mounted = false;
      if (idleHandle !== null && typeof window !== 'undefined') {
        const w = window as unknown as { cancelIdleCallback?: (id: number) => void };
        if (typeof w.cancelIdleCallback === 'function') {
          w.cancelIdleCallback(idleHandle);
        } else {
          globalThis.clearTimeout(idleHandle);
        }
      }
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

  const handleSelectExistingTest = useCallback(
    (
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
    },
    []
  );

  const handleReattemptTest = useCallback(
    (testId: string) => {
      const matchedTest = tests.find((t) => t.id === testId);
      if (!matchedTest) {
        showNotification('error', 'This test paper is no longer available in your library.');
        return;
      }
      const latestForTest = attempts.find((a) => a.testId === testId && a.isSubmitted);
      const presetKey: ExamPreset =
        matchedTest.examConfig?.examType || latestForTest?.examConfig?.examType || 'jee-main';
      const fallback = EXAM_PRESETS[presetKey] || EXAM_PRESETS['jee-main'];

      setActiveReviewAttempt(null);
      setExamTest(matchedTest);
      setExamScheme(
        latestForTest?.markingScheme || matchedTest.defaultMarkingScheme || fallback.markingScheme
      );
      setExamConfig(
        latestForTest?.examConfig || matchedTest.examConfig || fallback.config
      );
      setExamCandidateName(latestForTest?.candidateName || 'Aarav Sharma');
      setActiveAttempt(null);
    },
    [tests, attempts, showNotification]
  );

  const paperStatsByTestId = useMemo(
    () => buildCrossAttemptTrajectory(attempts, tests).paperStatsByTestId,
    [attempts, tests]
  );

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

  const handleOpenPromptGenerator = useCallback((preset: ExamPreset) => {
    setPromptDefaultPreset(preset);
    setPromptModalOpen(true);
  }, []);

  const handleExportBackup = useCallback(async (): Promise<boolean> => {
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
      return true;
    } catch {
      showNotification('error', 'Failed to export backup.');
      return false;
    }
  }, [showNotification]);

  const handleOpenFullResetDialog = useCallback(() => {
    setBackupExportedInResetDialog(false);
    setFullResetDialogOpen(true);
  }, []);

  const handleFullWorkspaceReset = useCallback(async () => {
    if (isResettingWorkspace) return;
    setIsResettingWorkspace(true);
    try {
      await executeFullWorkspaceReset({
        clearDatabase: clearAllDatabaseState,
        localStorage: window.localStorage,
        sessionStorage: window.sessionStorage,
        clearCaches: async () => {
          if (typeof window !== 'undefined' && 'caches' in window) {
            const keys = await window.caches.keys();
            await Promise.all(keys.map((key) => window.caches.delete(key)));
          }
        },
        relaunch: () => {
          window.location.reload();
        },
      });
    } catch {
      setIsResettingWorkspace(false);
      showNotification('error', 'Failed to reset workspace data.');
    }
  }, [isResettingWorkspace, showNotification]);

  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onerror = () => {
      showNotification('error', 'Failed to read backup file.');
    };
    reader.onload = async (event) => {
      try {
        const text = event.target?.result as string;
        const res = await importDatabaseState(text);
        if (res.success) {
          await refreshState();
          showNotification('success', 'Backup restored successfully.');
        } else {
          showNotification('error', `Import failed: ${res.error}`);
        }
      } catch (err) {
        showNotification(
          'error',
          `Import failed: ${err instanceof Error ? err.message : 'Unexpected error'}`
        );
      }
    };
    reader.readAsText(file);
  };

  const jumpToAnalyticsSection = useCallback((section: SectionKey) => {
    setActiveReviewAttempt(null);
    setActiveTab('analytics');
    setRequestedSection({ section, nonce: Date.now() });
  }, []);

  const paletteCommands = useMemo<ExecutableCommand[]>(() => {
    const navCommands: ExecutableCommand[] = [
      {
        id: 'nav-overview',
        title: 'Overview & Shift Projection',
        subtitle: 'Overall score, 2026 percentile band, and subject breakdown',
        group: 'Analytics',
        keywords: ['overview', 'score', 'percentile', 'shift', 'air'],
        icon: <LayoutGrid />,
        onSelect: () => jumpToAnalyticsSection('overview'),
      },
      {
        id: 'nav-trajectory',
        title: 'Progress & Cross-Attempt Trajectory',
        subtitle: 'Compare repeated attempts of the same paper and score trends over time',
        group: 'Analytics',
        keywords: ['trajectory', 'progress', 'reattempt', 'history', 'trend', 'compare'],
        icon: <Repeat2 />,
        onSelect: () => jumpToAnalyticsSection('trajectory'),
      },
      {
        id: 'nav-performance',
        title: 'Performance Analysis',
        subtitle: 'Subject accuracy, error tagging, and mistake review',
        group: 'Analytics',
        keywords: ['performance', 'accuracy', 'errors', 'mistakes'],
        icon: <TrendingUp />,
        onSelect: () => jumpToAnalyticsSection('performance'),
      },
      {
        id: 'nav-potential',
        title: 'Score Potential Simulator',
        subtitle: 'Simulate negative-marking recovery and unattempted easy gains',
        group: 'Analytics',
        keywords: ['potential', 'recovery', 'simulator', 'marks lost'],
        icon: <Sparkles />,
        onSelect: () => jumpToAnalyticsSection('potential'),
      },
      {
        id: 'nav-attempts',
        title: 'Attempt Analysis',
        subtitle: 'Question-by-question response pattern and streaks',
        group: 'Analytics',
        keywords: ['attempt', 'responses', 'pattern'],
        icon: <CornerUpRight />,
        onSelect: () => jumpToAnalyticsSection('attempts'),
      },
      {
        id: 'nav-time',
        title: 'Time Analysis',
        subtitle: 'Active time quadrants, overtime traps, and revisit outliers',
        group: 'Analytics',
        keywords: ['time', 'quadrants', 'speed', 'clock'],
        icon: <Clock />,
        onSelect: () => jumpToAnalyticsSection('time'),
      },
      {
        id: 'nav-difficulty',
        title: 'Difficulty Analysis',
        subtitle: 'Easy, moderate, and tough kill-rate diagnostics',
        group: 'Analytics',
        keywords: ['difficulty', 'easy', 'hard', 'kill rate'],
        icon: <Gauge />,
        onSelect: () => jumpToAnalyticsSection('difficulty'),
      },
      {
        id: 'nav-movement',
        title: 'Subject Movement',
        subtitle: 'Chronological subject-switching timeline across the exam',
        group: 'Analytics',
        keywords: ['movement', 'timeline', 'switches'],
        icon: <GitCommitHorizontal />,
        onSelect: () => jumpToAnalyticsSection('movement'),
      },
      {
        id: 'nav-arena',
        title: 'Open Test Arena & Paper Compiler',
        subtitle: `${tests.length} saved papers · Upload or validate LaTeX`,
        group: 'Navigation',
        keywords: ['arena', 'upload', 'latex', 'tests', 'papers'],
        icon: <FileCode2 />,
        onSelect: () => {
          setActiveReviewAttempt(null);
          setActiveTab('arena');
        },
      },
      {
        id: 'action-prompt',
        title: 'PDF → LaTeX Prompt Generator',
        subtitle: 'Generate strict parser-compliant conversion prompts',
        group: 'Actions',
        keywords: ['pdf', 'latex', 'prompt', 'convert'],
        icon: <Wand2 />,
        onSelect: () => handleOpenPromptGenerator('jee-main'),
      },
      {
        id: 'action-export',
        title: 'Export IndexedDB Backup JSON',
        subtitle: 'Download all saved tests and attempt telemetry',
        group: 'Actions',
        keywords: ['export', 'backup', 'json', 'download'],
        icon: <Download />,
        onSelect: () => void handleExportBackup(),
      },
      {
        id: 'action-import',
        title: 'Import IndexedDB Backup JSON',
        subtitle: 'Restore tests and attempts from a JSON backup',
        group: 'Actions',
        keywords: ['import', 'restore', 'backup'],
        icon: <UploadIcon />,
        onSelect: () => backupInputRef.current?.click(),
      },
    ];

    const paperCommands: ExecutableCommand[] = tests.slice(0, 12).map((t) => {
      const presetKey: ExamPreset = t.examConfig?.examType || 'jee-main';
      const fallback = EXAM_PRESETS[presetKey] || EXAM_PRESETS['jee-main'];
      return {
        id: `launch-${t.id}`,
        title: t.name,
        subtitle: `${t.examConfig?.examLabel || fallback.label} · ${t.questions.length} Qs · ${
          t.examConfig?.durationMinutes || fallback.config.durationMinutes
        } min`,
        group: 'Past Papers',
        keywords: [
          presetKey,
          t.examConfig?.examLabel || '',
          'launch',
          'cbt',
          'mock',
          'paper',
        ],
        icon: <Play />,
        onSelect: () => {
          handleSelectExistingTest(
            t,
            t.defaultMarkingScheme || fallback.markingScheme,
            t.examConfig || fallback.config,
            'Aarav Sharma'
          );
        },
      };
    });

    return [...navCommands, ...paperCommands];
  }, [tests, jumpToAnalyticsSection, handleOpenPromptGenerator, handleExportBackup, handleSelectExistingTest]);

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

  // Fullscreen distraction-free CBT Exam Engine (dedicated TCS iON runner for IIITH UGEE)
  if (examTest && examScheme && examConfig && examCandidateName && !activeReviewAttempt) {
    if (examConfig.examType === 'ugee') {
      return (
        <Suspense fallback={<WorkspaceFallback label="Initializing IIITH UGEE TCS iON Terminal…" />}>
          <UgeeTcsIonEngine
            test={examTest}
            markingScheme={examScheme}
            examConfig={examConfig}
            candidateName={examCandidateName}
            onExamSubmitted={handleExamSubmitted}
            onExit={() => {
              setExamTest(null);
              setExamScheme(null);
              setExamConfig(null);
              setActiveAttempt(null);
              refreshState();
            }}
          />
        </Suspense>
      );
    }

    return (
      <div className="relative min-h-screen p-2 md:p-4 flex flex-col items-center justify-center">
        <div className="glass-ambient-layer" data-glass-skip="" aria-hidden="true" />
        <GlassToaster title="JEE CBT Atlas" offset={64} />
        <div className="relative z-10 w-full max-w-[1440px]">
          <Suspense fallback={<WorkspaceFallback label="Initializing CBT Exam Engine & KaTeX…" />}>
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
          </Suspense>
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

      {/* Root Toast Stack */}
      <GlassToaster title="JEE CBT Atlas" offset={96} />

      {/* Hidden File Input for Backup Import */}
      <input
        ref={backupInputRef}
        type="file"
        onChange={handleImportBackup}
        accept=".json"
        className="hidden"
        aria-label="Import backup file"
      />

      {/* Functional Layer: Floating Optical Glass Top Taskbar + 8-bit Ghibli Konyara Cat Mascot */}
      <header className="sticky top-0 z-40 pt-[max(12px,env(safe-area-inset-top))] sm:pt-[max(68px,env(safe-area-inset-top))] pb-1.5 sm:pb-2 px-3 sm:px-6 pointer-events-none">
        {/* Soft Scroll Edge Fade beneath floating toolbar */}
        <div className="apple-scroll-edge-top absolute inset-x-0 top-0 h-20 sm:h-28 -z-10" aria-hidden="true" />

        <div ref={taskbarRef} className="relative max-w-[1440px] mx-auto pointer-events-auto">
          {/* 8-bit Studio Ghibli Konyara Cat Mascot roaming, sleeping & playing with taskbar icons */}
          {isSmViewport && catMascotEnabled && (
            <TaskbarGhibliCat headerRef={taskbarRef} variant="desktop" />
          )}

          <div className="apple-glass-chrome rounded-full px-3 sm:px-4 h-12 sm:h-[52px] flex items-center justify-between gap-3">
            {/* Zone 1: 8-bit Rotating Hindu Swastika Brand Wordmark */}
            <button
              type="button"
              data-cat-toy="logo"
              translate="no"
              onClick={() => {
                setActiveReviewAttempt(null);
                setActiveTab('analytics');
              }}
              className="flex items-center gap-2.5 text-left cursor-pointer whitespace-nowrap group pl-0.5 rounded-full"
            >
              <SwastikaLogo8Bit
                size={34}
                className="group-hover:scale-[1.06] transition-transform duration-200"
              />
              <span className="text-[15px] font-bold text-[var(--label)] tracking-[-0.02em] leading-none">
                JEE CBT Atlas
              </span>
            </button>

            {/* Zone 2: Wide Layout Primary Navigation (>= 1024px / lg) */}
            {!activeReviewAttempt && isLgViewport && (
              <nav
                aria-label="Primary navigation"
                data-cat-toy="nav-tabs"
                onMouseEnter={() => {
                  void loadUploadManager();
                }}
              >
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
                          <span className="font-mono text-[11.5px] text-[var(--label-2)] tabular-nums">
                            {submittedCount}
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
                          <span className="font-mono text-[11.5px] text-[var(--label-2)] tabular-nums">
                            {tests.length}
                          </span>
                        </span>
                      ),
                    },
                  ]}
                />
              </nav>
            )}

            {/* Zone 3: Grouped Optical Glass Utilities + Cmd+K Trigger */}
            <div className="flex items-center gap-2 shrink-0">
              {isMdViewport ? (
                <div className="flex items-center gap-2" data-cat-toy="utilities">
                  <button
                    type="button"
                    data-testid="command-palette-trigger"
                    onClick={() => setCommandPaletteOpen(true)}
                    aria-label="Open command palette"
                    className="opt-glass-btn h-8 px-2.5 rounded-full bg-[var(--glass-btn-surface)] text-[var(--label-2)] hover:text-[var(--label)] inline-flex items-center gap-2 text-[12px] font-medium cursor-pointer"
                  >
                    <Search className="w-3.5 h-3.5" />
                    <span className="hidden xl:inline">Jump…</span>
                    <kbd className="font-mono text-[10.5px] px-1.5 py-0.5 rounded bg-[var(--fill-2)] text-[var(--label-2)] leading-none">
                      ⌘K
                    </kbd>
                  </button>

                  <GlassButtonGroup
                    size="sm"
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
                            <GlassMenuRadioItem value="quick">Quick (140 ms)</GlassMenuRadioItem>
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
                        <GlassMenuCheckboxItem
                          value="cat-mascot"
                          checked={catMascotEnabled}
                          onCheckedChange={(checked) => setCatMascotEnabled(Boolean(checked))}
                        >
                          <Cat />
                          Taskbar Cat Mascot
                        </GlassMenuCheckboxItem>
                        <GlassMenuSeparator />
                        <GlassMenuItem onSelect={() => setCommandPaletteOpen(true)}>
                          <Search />
                          Command Palette (⌘K)
                        </GlassMenuItem>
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
                        <GlassMenuSeparator />
                        <GlassMenuItem destructive onSelect={handleOpenFullResetDialog}>
                          <RotateCcw />
                          Full Reset
                        </GlassMenuItem>
                      </GlassMenuContent>
                    </GlassMenu>
                  </GlassButtonGroup>
                </div>
              ) : (
                <div className="flex items-center gap-1.5">
                  <GlassButton
                    size="sm"
                    material="tinted"
                    data-testid="command-palette-trigger-mobile"
                    className="bg-[var(--glass-btn-surface)] text-[var(--label)]"
                    icon={<Search />}
                    aria-label="Open command palette"
                    onClick={() => setCommandPaletteOpen(true)}
                  />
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
                          <GlassMenuRadioItem value="quick">Quick (140 ms)</GlassMenuRadioItem>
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
                      <GlassMenuCheckboxItem
                        value="cat-mascot-mobile"
                        checked={catMascotEnabled}
                        onCheckedChange={(checked) => setCatMascotEnabled(Boolean(checked))}
                      >
                        <Cat />
                        Taskbar Cat Mascot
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
                      <GlassMenuSeparator />
                      <GlassMenuItem destructive onSelect={handleOpenFullResetDialog}>
                        <RotateCcw />
                        Full Reset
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
      <main
        data-glass-skip=""
        className={`relative z-10 flex-1 pt-2.5 px-4 sm:px-6 ${
          catMascotEnabled ? 'pb-36 sm:pb-28 lg:pb-10' : 'pb-28 lg:pb-10'
        }`}
      >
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
              <Suspense fallback={<WorkspaceFallback label="Loading Solutions & KaTeX Renderer…" />}>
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
              </Suspense>
            </div>
          ) : activeTab === 'arena' ? (
            <div key="view-arena" className="view-smooth-enter">
              <Suspense fallback={<WorkspaceFallback label="Loading Test Arena…" />}>
                <UploadManager
                  onTestLoaded={handleTestLoaded}
                  existingTests={tests}
                  paperStatsByTestId={paperStatsByTestId}
                  onSelectExistingTest={handleSelectExistingTest}
                  onDeleteTest={(id) => setTestToDelete(id)}
                  onOpenPromptGenerator={handleOpenPromptGenerator}
                  onNotify={showNotification}
                />
              </Suspense>
            </div>
          ) : (
            <div key="view-analytics" className="view-smooth-enter">
              <AnalyticsDashboard
                attempts={attempts}
                tests={tests}
                initialSelectedAttemptId={latestSubmittedAttemptId}
                requestedSection={requestedSection}
                onReviewAttempt={(att) => setActiveReviewAttempt(att)}
                onDeleteAttempt={(id) => setAttemptToDelete(id)}
                onLaunchPractice={() => setActiveTab('arena')}
                onReattemptTest={handleReattemptTest}
                onAttemptUpdated={handleAttemptUpdated}
                onReportDownloaded={(filename) =>
                  showNotification('success', `Downloaded analysis report: ${filename}`)
                }
              />
            </div>
          )}
        </div>
      </main>

      {/* Functional Layer: Narrow Viewport (< 1024px) Floating Optical Glass Bottom Tab Bar */}
      {!activeReviewAttempt && !isLgViewport && (
        <div className="fixed inset-x-0 bottom-0 z-40 pointer-events-none pb-[max(10px,env(safe-area-inset-bottom))] pt-3 px-4">
          <div className="apple-scroll-edge-bottom absolute inset-x-0 bottom-0 h-20 -z-10" aria-hidden="true" />
          <nav
            ref={mobileTabbarRef}
            aria-label="Mobile navigation"
            className="relative apple-tabbar max-w-sm mx-auto p-1 grid grid-cols-3 gap-1 pointer-events-auto"
          >
            {!isSmViewport && catMascotEnabled && (
              <TaskbarGhibliCat headerRef={mobileTabbarRef} variant="mobile" />
            )}
            <GlassButton
              data-testid="mobile-tab-analytics"
              data-cat-toy="mobile-analysis"
              size="sm"
              material="tinted"
              aria-current={activeTab === 'analytics' ? 'page' : undefined}
              icon={<BarChart3 />}
              iconPosition="start"
              onClick={() => setActiveTab('analytics')}
              className={`w-full min-h-[40px] text-[12px] font-semibold ${
                activeTab === 'analytics'
                  ? 'bg-[var(--accent-fill)] text-white'
                  : 'bg-transparent border-transparent shadow-none text-[var(--label)]'
              }`}
            >
              Analysis
            </GlassButton>
            <GlassButton
              data-testid="mobile-tab-arena"
              data-cat-toy="mobile-arena"
              size="sm"
              material="tinted"
              aria-current={activeTab === 'arena' ? 'page' : undefined}
              icon={<FileCode2 />}
              iconPosition="start"
              onClick={() => setActiveTab('arena')}
              className={`w-full min-h-[40px] text-[12px] font-semibold ${
                activeTab === 'arena'
                  ? 'bg-[var(--accent-fill)] text-white'
                  : 'bg-transparent border-transparent shadow-none text-[var(--label)]'
              }`}
            >
              Arena
            </GlassButton>
            <GlassButton
              data-testid="mobile-tab-prompt"
              data-cat-toy="mobile-prompt"
              size="sm"
              material="tinted"
              icon={<Wand2 />}
              iconPosition="start"
              onClick={() => handleOpenPromptGenerator('jee-main')}
              className="w-full min-h-[40px] text-[12px] font-semibold bg-transparent border-transparent shadow-none text-[var(--label)]"
            >
              Prompt
            </GlassButton>
          </nav>
        </div>
      )}

      {/* Lazy-mounted PDF -> LaTeX Prompt Generator Dialog */}
      {promptModalOpen && (
        <Suspense fallback={null}>
          <PromptGeneratorModal
            isOpen={promptModalOpen}
            onClose={() => setPromptModalOpen(false)}
            defaultPreset={promptDefaultPreset}
          />
        </Suspense>
      )}

      {/* Lazy-mounted Cmd+K Command Palette */}
      {commandPaletteOpen && (
        <Suspense fallback={null}>
          <CommandPalette
            open={commandPaletteOpen}
            onOpenChange={setCommandPaletteOpen}
            commands={paletteCommands}
          />
        </Suspense>
      )}

      {/* Alert Dialog: Delete Attempt */}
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

      {/* Alert Dialog: Delete Test Paper */}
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

      {/* Alert Dialog: Full Workspace Reset */}
      <GlassDialog
        alert
        open={fullResetDialogOpen}
        onOpenChange={(open) => {
          if (!open && !isResettingWorkspace) {
            setFullResetDialogOpen(false);
          }
        }}
      >
        <GlassDialogContent data-testid="full-reset-dialog">
          <GlassDialogIcon className="text-[var(--red)]">
            <AlertTriangle />
          </GlassDialogIcon>
          <GlassDialogTitle>Full Reset Workspace?</GlassDialogTitle>
          <GlassDialogDescription>
            This will permanently clear all your attempt history, custom uploaded papers,
            active-time telemetry, scheduled mocks, and preferences, then relaunch the site cleanly
            with the built-in papers. This cannot be undone.
          </GlassDialogDescription>

          <div className="mt-4 apple-inset-card p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[12.5px] font-semibold text-[var(--label)]">
                Export a backup first
              </div>
              <p className="text-[12px] text-[var(--label-2)] leading-snug mt-0.5">
                Save a JSON backup of your history and papers before clearing everything.
              </p>
            </div>
            <GlassButton
              type="button"
              size="sm"
              material="tinted"
              data-testid="reset-dialog-export-backup-btn"
              className="bg-[var(--glass-btn-surface)] text-[var(--label)] shrink-0"
              icon={
                backupExportedInResetDialog ? (
                  <Check className="text-[var(--green)]" />
                ) : (
                  <Download />
                )
              }
              iconPosition="start"
              disabled={isResettingWorkspace}
              onClick={async () => {
                const ok = await handleExportBackup();
                if (ok) setBackupExportedInResetDialog(true);
              }}
            >
              {backupExportedInResetDialog ? 'Backup Exported' : 'Export Backup'}
            </GlassButton>
          </div>

          <GlassDialogFooter>
            <GlassDialogClose variant="quiet" disabled={isResettingWorkspace}>
              Cancel
            </GlassDialogClose>
            <GlassDialogClose
              variant="destructive"
              data-testid="confirm-full-reset-btn"
              disabled={isResettingWorkspace}
              className="disabled:opacity-60 disabled:cursor-not-allowed"
              onClick={(e) => {
                e.preventDefault();
                void handleFullWorkspaceReset();
              }}
            >
              {isResettingWorkspace ? 'Resetting…' : 'Reset & Relaunch'}
            </GlassDialogClose>
          </GlassDialogFooter>
        </GlassDialogContent>
      </GlassDialog>
    </div>
  );
}

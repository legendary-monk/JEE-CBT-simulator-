/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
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

// Components
import { UploadManager } from './components/UploadManager';
import { CbtExamEngine } from './components/CbtExamEngine';
import { AttemptReview } from './components/AttemptReview';
import { AnalyticsDashboard } from './components/AnalyticsDashboard';
import { PromptGeneratorModal } from './components/PromptGeneratorModal';

import {
  Download,
  Upload as UploadIcon,
  Wand2,
  Trash2,
  CheckCircle2,
  AlertCircle,
  BarChart3,
  FileCode2,
  Play,
  Clock,
} from 'lucide-react';

export default function App() {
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

  // Notifications
  const [notify, setNotify] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Iframe-safe custom confirmation modals
  const [attemptToDelete, setAttemptToDelete] = useState<string | null>(null);
  const [testToDelete, setTestToDelete] = useState<string | null>(null);

  const showNotification = useCallback((type: 'success' | 'error', message: string) => {
    setNotify({ type, message });
    window.setTimeout(() => setNotify(null), 4000);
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
    showNotification('success', 'Exam submitted! Full reconciled analysis is ready.');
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
      <div className="min-h-screen bg-[#0E1117] flex items-center justify-center p-4">
        <div className="flex flex-col items-center gap-3">
          <div className="w-9 h-9 border-2 border-[#89B4FA] border-t-transparent rounded-full animate-spin" />
          <p className="text-xs font-medium text-slate-400">Loading CBT Engine &amp; Local Telemetry…</p>
        </div>
      </div>
    );
  }

  // Fullscreen distraction-free CBT Exam Engine
  if (examTest && examScheme && examConfig && examCandidateName && !activeReviewAttempt) {
    return (
      <div className="min-h-screen bg-slate-100 p-2 md:p-4 flex flex-col items-center justify-center">
        <div className="w-full max-w-[1440px]">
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
    <div className="min-h-screen bg-[#0E1117] text-slate-100 flex flex-col font-sans" id="app-portal-wrapper">
      {/* Clean 3-Zone Top Header Bar */}
      <header className="bg-[#11151E]/90 backdrop-blur-md border-b border-white/[0.08] sticky top-0 z-40">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-15 flex items-center justify-between gap-4">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => {
              setActiveReviewAttempt(null);
              setActiveTab('analytics');
            }}
            className="flex items-center gap-3 text-left cursor-pointer whitespace-nowrap group"
          >
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#89B4FA] to-[#5EEAD4] text-[#0B101A] font-extrabold text-sm flex items-center justify-center tracking-tight shadow-sm group-hover:scale-[1.03] transition-transform">
              Q
            </div>
            <div>
              <span className="text-sm font-extrabold text-white tracking-tight block leading-none">
                JEE CBT Atlas
              </span>
              <span className="text-[10px] text-slate-400 font-mono block mt-1 tracking-wide">
                CBT Engine · 2026 Shift Analytics
              </span>
            </div>
          </button>

          {/* Zone 2: Primary Navigation (instant tab switch, zero animation lag) */}
          {!activeReviewAttempt && (
            <nav
              className="flex items-center gap-1 p-1 rounded-xl bg-[#0B0F17] border border-white/[0.07]"
              aria-label="Primary navigation"
            >
              <button
                type="button"
                data-testid="tab-analytics"
                onClick={() => setActiveTab('analytics')}
                className={`px-4 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-2 transition cursor-pointer whitespace-nowrap ${
                  activeTab === 'analytics'
                    ? 'bg-[#1B2333] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5 text-[#5EEAD4]" />
                Test Analysis
                <span className="font-mono text-[11px] text-slate-400 tabular-nums">({submittedCount})</span>
              </button>
              <button
                type="button"
                data-testid="tab-arena"
                onClick={() => setActiveTab('arena')}
                className={`px-4 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-2 transition cursor-pointer whitespace-nowrap ${
                  activeTab === 'arena'
                    ? 'bg-[#1B2333] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <FileCode2 className="w-3.5 h-3.5 text-[#89B4FA]" />
                Test Arena
                <span className="font-mono text-[11px] text-slate-400 tabular-nums">({tests.length})</span>
              </button>
            </nav>
          )}

          {/* Zone 3: Primary Utility Action + Backup Icons */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="open-prompt-generator-header"
              onClick={() => handleOpenPromptGenerator('jee-main')}
              className="px-3.5 py-1.5 rounded-lg bg-[#161E2E] hover:bg-[#1E283D] border border-[#89B4FA]/30 hover:border-[#89B4FA]/50 text-xs font-semibold text-[#A5C8FF] flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]"
            >
              <Wand2 className="w-3.5 h-3.5 text-[#5EEAD4]" />
              <span className="hidden sm:inline">PDF → LaTeX Prompt</span>
            </button>

            <button
              type="button"
              onClick={handleExportBackup}
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.05] transition cursor-pointer"
              title="Export local IndexedDB backup (JSON)"
              aria-label="Export backup"
            >
              <Download className="w-4 h-4" />
            </button>
            <label
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.05] transition cursor-pointer"
              title="Import IndexedDB backup (JSON)"
              aria-label="Import backup"
            >
              <UploadIcon className="w-4 h-4" />
              <input type="file" onChange={handleImportBackup} accept=".json" className="hidden" />
            </label>
          </div>
        </div>
      </header>

      {/* Toast Notification */}
      {notify && (
        <div className="fixed top-16 right-6 z-50">
          <div
            className={`px-4 py-3 rounded-xl shadow-xl border text-xs font-semibold flex items-center gap-2 ${
              notify.type === 'success'
                ? 'bg-[#11151E] border-emerald-500/40 text-emerald-300'
                : 'bg-[#11151E] border-rose-500/40 text-rose-300'
            }`}
          >
            {notify.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{notify.message}</span>
          </div>
        </div>
      )}

      {/* Main Content Workspace */}
      <main className="flex-1 py-6 px-4 sm:px-6">
        <div className="max-w-[1440px] mx-auto space-y-5">
          {pausedAttempt && !activeReviewAttempt && (
            <div
              data-testid="paused-session-banner"
              className="bg-[#161C29] border border-[#89B4FA]/35 rounded-xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-4 shadow-lg"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-[#89B4FA]/15 text-[#89B4FA] flex items-center justify-center shrink-0">
                  <Clock className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-white truncate">
                    Paused CBT Session: {pausedAttempt.testName}
                  </div>
                  <div className="text-[11px] text-slate-400 font-mono tabular-nums">
                    {pausedAttempt.candidateName} · {Math.floor(pausedAttempt.timeLeftSeconds / 60)}m{' '}
                    {String(pausedAttempt.timeLeftSeconds % 60).padStart(2, '0')}s remaining · Active time paused cleanly
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  data-testid="resume-paused-btn"
                  onClick={() => handleResumePausedAttempt(pausedAttempt)}
                  className="px-4 py-2 rounded-lg bg-[#89B4FA] hover:bg-[#74a5f8] text-slate-950 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  Resume Exam
                </button>
                <button
                  type="button"
                  onClick={() => setAttemptToDelete(pausedAttempt.id)}
                  className="px-3 py-2 rounded-lg bg-[#11151E] border border-white/10 hover:border-rose-500/40 text-slate-300 hover:text-rose-400 text-xs font-semibold transition cursor-pointer whitespace-nowrap"
                >
                  Discard
                </button>
              </div>
            </div>
          )}

          {activeReviewAttempt ? (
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
          ) : activeTab === 'arena' ? (
            <UploadManager
              onTestLoaded={handleTestLoaded}
              existingTests={tests}
              onSelectExistingTest={handleSelectExistingTest}
              onDeleteTest={(id) => setTestToDelete(id)}
              onOpenPromptGenerator={handleOpenPromptGenerator}
            />
          ) : (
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
          )}
        </div>
      </main>

      {/* Built-In PDF -> LaTeX Prompt Generator Modal */}
      <PromptGeneratorModal
        isOpen={promptModalOpen}
        onClose={() => setPromptModalOpen(false)}
        defaultPreset={promptDefaultPreset}
      />

      {/* Custom Iframe-Safe Delete Attempt Modal */}
      {attemptToDelete && (
        <div
          className="fixed inset-0 bg-black/75 backdrop-blur-xs flex items-center justify-center z-50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-[#161B26] border border-white/10 rounded-xl shadow-2xl max-w-md w-full p-6 space-y-5">
            <div className="flex items-start gap-3.5">
              <div className="p-2.5 bg-rose-500/10 text-rose-400 border border-rose-500/20 rounded-lg shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-white">Delete Attempt Record?</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  This permanently removes the attempt and its telemetry log from local IndexedDB storage.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setAttemptToDelete(null)}
                className="px-4 py-2 border border-white/10 rounded-lg bg-[#11151E] text-slate-300 hover:text-white transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  await deleteAttempt(attemptToDelete);
                  await refreshState();
                  setAttemptToDelete(null);
                  showNotification('success', 'Attempt deleted.');
                }}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-lg transition cursor-pointer"
              >
                Delete Attempt
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Custom Iframe-Safe Delete Test Modal */}
      {testToDelete && (
        <div
          className="fixed inset-0 bg-black/75 backdrop-blur-xs flex items-center justify-center z-50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-[#161B26] border border-white/10 rounded-xl shadow-2xl max-w-md w-full p-6 space-y-5">
            <div className="flex items-start gap-3.5">
              <div className="p-2.5 bg-rose-500/10 text-rose-400 border border-rose-500/20 rounded-lg shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-white">Delete Test Paper?</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Deleting this paper also deletes all associated attempts stored in IndexedDB.
                </p>
              </div>
            </div>
            <div className="flex justify-end gap-2.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setTestToDelete(null)}
                className="px-4 py-2 border border-white/10 rounded-lg bg-[#11151E] text-slate-300 hover:text-white transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  await deleteTest(testToDelete);
                  await refreshState();
                  setTestToDelete(null);
                  showNotification('success', 'Test paper deleted.');
                }}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-lg transition cursor-pointer"
              >
                Delete Paper
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Attempt,
  ExamConfig,
  MarkingScheme,
  Question,
  QuestionResponse,
  TelemetryEvent,
  Test,
} from '../types';
import { saveAttempt } from '../db';
import { LatexRenderer } from './LatexRenderer';
import { UgeePaletteGlyph } from './UgeePaletteGlyph';
import {
  applyClearResponse,
  applyMarkForReviewAndNext,
  applyPaletteJump,
  applySaveAndNext,
  applyVirtualNumpadKey,
  computeSectionSummary,
  createInitialResponses,
  formatMmSs,
  gradeUgeeResponses,
  partitionUgeeSections,
  UgeePhase,
  UgeeSectionId,
  VirtualNumpadKey,
  visitUgeeQuestion,
} from '../utils/ugeeEngine';
import { getQuestionMaxMarks, getQuestionPenaltyMagnitude } from '../utils/analyticsEngine';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  FileText,
  Info,
  Lock,
  User,
  X,
} from 'lucide-react';

interface UgeeTcsIonEngineProps {
  test: Test;
  markingScheme: MarkingScheme;
  examConfig: ExamConfig;
  candidateName: string;
  onExamSubmitted: (attempt: Attempt) => void;
  onExit: () => void;
}

function getQueryOverrideSeconds(): { supr?: number; reap?: number } | undefined {
  if (typeof window === 'undefined') return undefined;
  const params = new URLSearchParams(window.location.search);
  const raw = params.get('ugeeSectionSec');
  if (!raw) return undefined;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed <= 0) return undefined;
  return { supr: parsed, reap: parsed };
}

export const UgeeTcsIonEngine: React.FC<UgeeTcsIonEngineProps> = ({
  test,
  markingScheme,
  examConfig,
  candidateName,
  onExamSubmitted,
  onExit,
}) => {
  const overrideSeconds = useMemo(() => getQueryOverrideSeconds(), []);
  const partitioned = useMemo(
    () => partitionUgeeSections(test.questions, examConfig, overrideSeconds),
    [test.questions, examConfig, overrideSeconds]
  );

  const [phase, setPhase] = useState<UgeePhase>('general_instructions');
  const [declarationChecked, setDeclarationChecked] = useState(false);

  // Active section question pointer & uncommitted draft (CRITICAL: discarded on palette jump or 00:00)
  const [currentIdx, setCurrentIdx] = useState(0);
  const [draftAnswer, setDraftAnswer] = useState('');
  const [responses, setResponses] = useState<Record<string, QuestionResponse>>(() =>
    createInitialResponses(test.questions)
  );

  // Strict per-section countdown timer
  const [sectionTimeLeft, setSectionTimeLeft] = useState(partitioned.suprDurationSeconds);
  const [suprTransitionCountdown, setSuprTransitionCountdown] = useState(5);

  // Classic TCS iON UI state
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeModal, setActiveModal] = useState<'none' | 'question_paper' | 'instructions'>('none');
  const [infoHoverSection, setInfoHoverSection] = useState<UgeeSectionId | null>(null);
  const [lockNotice, setLockNotice] = useState<string | null>(null);

  // Post-exam Feedback Survey state
  const [feedbackClarity, setFeedbackClarity] = useState('Good');
  const [feedbackLegibility, setFeedbackLegibility] = useState('Good');
  const [feedbackNavigation, setFeedbackNavigation] = useState('Good');
  const [feedbackComment, setFeedbackComment] = useState('');
  const [isSavingFinal, setIsSavingFinal] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Telemetry & timing refs (zero re-render overhead)
  const attemptIdRef = useRef<string>(
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `ugee-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  );
  const examStartTimeRef = useRef<number>(Date.now());
  const telemetryRef = useRef<TelemetryEvent[]>([]);
  const tabSwitchCountRef = useRef<number>(0);
  const finalAttemptRef = useRef<Attempt | null>(null);
  const autoSavedFinalRef = useRef<boolean>(false);
  const currentIdxRef = useRef<number>(currentIdx);
  currentIdxRef.current = currentIdx;
  const phaseRef = useRef<UgeePhase>(phase);
  phaseRef.current = phase;
  const sectionEndTimestampRef = useRef<number>(0);
  const transitionEndTimestampRef = useRef<number>(0);
  const suprSubmittedRef = useRef<boolean>(false);
  const reapEnteredRef = useRef<boolean>(false);
  const reapSubmittedRef = useRef<boolean>(false);
  const transitionTimeoutRef = useRef<number | null>(null);
  const responsesRef = useRef<Record<string, QuestionResponse>>(responses);
  responsesRef.current = responses;

  const activeSection: UgeeSectionId = phase === 'reap' ? 'REAP' : 'SUPR';
  const activeQuestions: Question[] =
    activeSection === 'SUPR' ? partitioned.suprQuestions : partitioned.reapQuestions;
  const currentQuestion: Question | undefined = activeQuestions[currentIdx];

  const suprSummary = useMemo(
    () => computeSectionSummary('SUPR', partitioned.suprQuestions, responses),
    [partitioned.suprQuestions, responses]
  );
  const reapSummary = useMemo(
    () => computeSectionSummary('REAP', partitioned.reapQuestions, responses),
    [partitioned.reapQuestions, responses]
  );
  const activeSummary = activeSection === 'SUPR' ? suprSummary : reapSummary;

  const pushEvent = useCallback((ev: Omit<TelemetryEvent, 'timestamp'>) => {
    telemetryRef.current.push({ ...ev, timestamp: Date.now() });
  }, []);

  const flashLockNotice = useCallback((message: string) => {
    setLockNotice(message);
    window.setTimeout(() => {
      setLockNotice((prev) => (prev === message ? null : prev));
    }, 3200);
  }, []);

  // Kiosk protections during active exam phases (disable right-click, Ctrl+F/C/V/A, F5)
  useEffect(() => {
    if (phase !== 'supr' && phase !== 'reap') return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (
        e.key === 'F5' ||
        ((e.ctrlKey || e.metaKey) && ['f', 'c', 'v', 'a', 'p', 'r', 's', 'u'].includes(key))
      ) {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    const handleVisibility = () => {
      if (document.hidden) {
        tabSwitchCountRef.current += 1;
        pushEvent({ type: 'tab_hidden' });
      } else {
        pushEvent({ type: 'tab_visible' });
      }
    };

    window.addEventListener('keydown', handleKeyDown, { capture: true });
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('keydown', handleKeyDown, { capture: true });
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [phase, pushEvent]);

  // Close non-blocking exam modals on Escape
  useEffect(() => {
    if (activeModal === 'none') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setActiveModal('none');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeModal]);

  // Enter SUPR section after declaration
  const handleBeginExam = useCallback(() => {
    if (!declarationChecked) return;
    examStartTimeRef.current = Date.now();
    telemetryRef.current = [];
    suprSubmittedRef.current = false;
    reapEnteredRef.current = false;
    reapSubmittedRef.current = false;
    autoSavedFinalRef.current = false;
    setSaveError(null);
    transitionEndTimestampRef.current = 0;
    if (transitionTimeoutRef.current !== null) {
      window.clearTimeout(transitionTimeoutRef.current);
      transitionTimeoutRef.current = null;
    }
    pushEvent({ type: 'exam_start' });

    const firstSupr = partitioned.suprQuestions[0];
    if (firstSupr) {
      setResponses((prev) => visitUgeeQuestion(prev, firstSupr.id));
      pushEvent({ type: 'question_enter', questionId: firstSupr.id, subject: firstSupr.subject });
    }
    setCurrentIdx(0);
    currentIdxRef.current = 0;
    setDraftAnswer('');
    setSectionTimeLeft(partitioned.suprDurationSeconds);
    sectionEndTimestampRef.current = Date.now() + partitioned.suprDurationSeconds * 1000;
    setActiveModal('none');
    phaseRef.current = 'supr';
    setPhase('supr');
  }, [declarationChecked, partitioned.suprQuestions, partitioned.suprDurationSeconds, pushEvent]);

  // Transition SUPR -> SUPR Summary (auto-triggered at 00:00; unsaved draft discarded)
  const triggerSuprAutoSubmit = useCallback(() => {
    if (suprSubmittedRef.current || phaseRef.current !== 'supr') return;
    suprSubmittedRef.current = true;
    const activeQ = partitioned.suprQuestions[currentIdxRef.current];
    if (activeQ) {
      pushEvent({ type: 'question_leave', questionId: activeQ.id, subject: activeQ.subject });
    }
    setActiveModal('none');
    setDraftAnswer('');
    setSuprTransitionCountdown(5);
    transitionEndTimestampRef.current = Date.now() + 5000;
    phaseRef.current = 'supr_summary';
    setPhase('supr_summary');
  }, [partitioned.suprQuestions, pushEvent]);

  // Start REAP section automatically after SUPR summary
  const enterReapSection = useCallback(() => {
    if (transitionTimeoutRef.current !== null) {
      window.clearTimeout(transitionTimeoutRef.current);
      transitionTimeoutRef.current = null;
    }
    if (reapEnteredRef.current || phaseRef.current !== 'supr_summary') return;
    reapEnteredRef.current = true;
    const firstReap = partitioned.reapQuestions[0];
    if (firstReap) {
      setResponses((prev) => visitUgeeQuestion(prev, firstReap.id));
      pushEvent({ type: 'subject_switch', subject: firstReap.subject });
      pushEvent({ type: 'question_enter', questionId: firstReap.id, subject: firstReap.subject });
    }
    setCurrentIdx(0);
    currentIdxRef.current = 0;
    setDraftAnswer('');
    setSectionTimeLeft(partitioned.reapDurationSeconds);
    sectionEndTimestampRef.current = Date.now() + partitioned.reapDurationSeconds * 1000;
    setActiveModal('none');
    phaseRef.current = 'reap';
    setPhase('reap');
  }, [partitioned.reapQuestions, partitioned.reapDurationSeconds, pushEvent]);

  // Final REAP auto-submit at 00:00 -> grades & displays Final Read-Only Exam Summary
  const triggerReapAutoSubmit = useCallback(() => {
    if (reapSubmittedRef.current || phaseRef.current !== 'reap') return;
    reapSubmittedRef.current = true;
    const activeQ = partitioned.reapQuestions[currentIdxRef.current];
    if (activeQ) {
      pushEvent({ type: 'question_leave', questionId: activeQ.id, subject: activeQ.subject });
    }
    pushEvent({ type: 'exam_submit' });

    const gradedResponses = gradeUgeeResponses(test.questions, responsesRef.current, markingScheme);
    const now = Date.now();
    const attempt: Attempt = {
      id: attemptIdRef.current,
      testId: test.id,
      testName: test.name,
      candidateName,
      startTime: examStartTimeRef.current,
      endTime: now,
      timeLeftSeconds: 0,
      examEndTimestamp: now,
      responses: gradedResponses,
      markingScheme,
      examConfig,
      telemetryEvents: [...telemetryRef.current],
      lastActiveQuestionId: activeQ?.id,
      isSubmitted: true,
      tabSwitchCount: tabSwitchCountRef.current,
    };

    finalAttemptRef.current = attempt;
    setResponses(gradedResponses);
    setDraftAnswer('');
    setActiveModal('none');
    phaseRef.current = 'final_summary';
    setPhase('final_summary');
  }, [partitioned.reapQuestions, pushEvent, test, markingScheme, examConfig, candidateName]);

  const triggerSuprAutoSubmitRef = useRef(triggerSuprAutoSubmit);
  triggerSuprAutoSubmitRef.current = triggerSuprAutoSubmit;
  const triggerReapAutoSubmitRef = useRef(triggerReapAutoSubmit);
  triggerReapAutoSubmitRef.current = triggerReapAutoSubmit;
  const enterReapSectionRef = useRef(enterReapSection);
  enterReapSectionRef.current = enterReapSection;

  // Active section strict countdown interval (stable per phase, timestamp-backed)
  useEffect(() => {
    if (phase !== 'supr' && phase !== 'reap') return;

    if (sectionEndTimestampRef.current <= 0) {
      const duration =
        phase === 'supr' ? partitioned.suprDurationSeconds : partitioned.reapDurationSeconds;
      sectionEndTimestampRef.current = Date.now() + duration * 1000;
    }

    const tick = () => {
      const remaining = Math.max(0, Math.ceil((sectionEndTimestampRef.current - Date.now()) / 1000));
      setSectionTimeLeft(remaining);
      if (remaining <= 0) {
        window.clearInterval(timer);
        if (phase === 'supr') {
          triggerSuprAutoSubmitRef.current();
        } else {
          triggerReapAutoSubmitRef.current();
        }
      }
    };

    const timer = window.setInterval(tick, 250);
    tick();

    return () => window.clearInterval(timer);
  }, [phase]);

  // Brief auto-advance countdown on SUPR Transition Summary screen
  useEffect(() => {
    if (phase !== 'supr_summary') return;

    if (transitionEndTimestampRef.current <= 0) {
      transitionEndTimestampRef.current = Date.now() + 5000;
    }

    const tick = () => {
      const remaining = Math.max(
        0,
        Math.ceil((transitionEndTimestampRef.current - Date.now()) / 1000)
      );
      setSuprTransitionCountdown(remaining);
      if (remaining <= 0) {
        window.clearInterval(timer);
        if (transitionTimeoutRef.current !== null) {
          window.clearTimeout(transitionTimeoutRef.current);
        }
        transitionTimeoutRef.current = window.setTimeout(() => {
          transitionTimeoutRef.current = null;
          enterReapSectionRef.current();
        }, 0);
      }
    };

    const timer = window.setInterval(tick, 250);
    tick();

    return () => {
      window.clearInterval(timer);
      if (transitionTimeoutRef.current !== null) {
        window.clearTimeout(transitionTimeoutRef.current);
        transitionTimeoutRef.current = null;
      }
    };
  }, [phase]);

  // Auto-save graded attempt immediately on reaching final_summary (idempotent by attempt ID)
  useEffect(() => {
    if (phase !== 'final_summary' || autoSavedFinalRef.current) return;
    const attemptToSave = finalAttemptRef.current;
    if (!attemptToSave) return;
    autoSavedFinalRef.current = true;
    setSaveError(null);
    saveAttempt(attemptToSave).catch((err) => {
      console.error('Auto-save of UGEE final attempt failed:', err);
      autoSavedFinalRef.current = false;
      setSaveError(
        err instanceof Error
          ? `Could not auto-save your results: ${err.message}. Please retry when proceeding.`
          : 'Could not auto-save your results. Please retry when proceeding.'
      );
    });
  }, [phase]);

  // Question Actions
  const handleSaveAndNext = useCallback(() => {
    if (!currentQuestion) return;
    const prevQ = currentQuestion;
    const transition = applySaveAndNext(responses, activeQuestions, currentIdx, draftAnswer);

    if (transition.newCommitted) {
      pushEvent({
        type: 'answer_save',
        questionId: prevQ.id,
        subject: prevQ.subject,
        value: transition.newCommitted,
        previousValue: transition.previousCommitted || undefined,
      });
    }
    pushEvent({ type: 'question_leave', questionId: prevQ.id, subject: prevQ.subject });

    const nextQ = activeQuestions[transition.nextIndex];
    if (nextQ) {
      pushEvent({ type: 'question_enter', questionId: nextQ.id, subject: nextQ.subject });
    }

    setResponses(transition.responses);
    setCurrentIdx(transition.nextIndex);
    setDraftAnswer(transition.nextDraftAnswer);
  }, [currentQuestion, responses, activeQuestions, currentIdx, draftAnswer, pushEvent]);

  const handleMarkForReviewAndNext = useCallback(() => {
    if (!currentQuestion) return;
    const prevQ = currentQuestion;
    const transition = applyMarkForReviewAndNext(
      responses,
      activeQuestions,
      currentIdx,
      draftAnswer
    );

    if (transition.newCommitted) {
      pushEvent({
        type: 'answer_save',
        questionId: prevQ.id,
        subject: prevQ.subject,
        value: transition.newCommitted,
        previousValue: transition.previousCommitted || undefined,
      });
    }
    pushEvent({ type: 'mark_review', questionId: prevQ.id, subject: prevQ.subject });
    pushEvent({ type: 'question_leave', questionId: prevQ.id, subject: prevQ.subject });

    const nextQ = activeQuestions[transition.nextIndex];
    if (nextQ) {
      pushEvent({ type: 'question_enter', questionId: nextQ.id, subject: nextQ.subject });
    }

    setResponses(transition.responses);
    setCurrentIdx(transition.nextIndex);
    setDraftAnswer(transition.nextDraftAnswer);
  }, [currentQuestion, responses, activeQuestions, currentIdx, draftAnswer, pushEvent]);

  const handleClearResponse = useCallback(() => {
    if (!currentQuestion) return;
    const cleared = applyClearResponse(responses, currentQuestion.id);
    pushEvent({
      type: 'answer_clear',
      questionId: currentQuestion.id,
      subject: currentQuestion.subject,
      previousValue: cleared.previousCommitted || undefined,
    });
    setResponses(cleared.responses);
    setDraftAnswer('');
  }, [currentQuestion, responses, pushEvent]);

  // Critical TCS iON quirk: palette jump DISCARDS any unsaved draft selection
  const handlePaletteJump = useCallback(
    (targetIdx: number) => {
      if (!currentQuestion || targetIdx === currentIdx) return;
      pushEvent({
        type: 'question_leave',
        questionId: currentQuestion.id,
        subject: currentQuestion.subject,
      });
      const jumped = applyPaletteJump(responses, activeQuestions, targetIdx);
      const targetQ = activeQuestions[jumped.nextIndex];
      if (targetQ) {
        pushEvent({
          type: 'question_enter',
          questionId: targetQ.id,
          subject: targetQ.subject,
        });
      }
      setResponses(jumped.responses);
      setCurrentIdx(jumped.nextIndex);
      setDraftAnswer(jumped.nextDraftAnswer);
    },
    [currentQuestion, currentIdx, responses, activeQuestions, pushEvent]
  );

  const handleVirtualNumpad = useCallback((key: VirtualNumpadKey) => {
    setDraftAnswer((prev) => applyVirtualNumpadKey(prev, key));
  }, []);

  const handleFinalizeAndOpenAnalytics = useCallback(async () => {
    if (isSavingFinal) return;
    setIsSavingFinal(true);
    setSaveError(null);
    try {
      const attemptToSave =
        finalAttemptRef.current ||
        ({
          id: attemptIdRef.current,
          testId: test.id,
          testName: test.name,
          candidateName,
          startTime: examStartTimeRef.current,
          endTime: Date.now(),
          timeLeftSeconds: 0,
          examEndTimestamp: Date.now(),
          responses: gradeUgeeResponses(test.questions, responsesRef.current, markingScheme),
          markingScheme,
          examConfig,
          telemetryEvents: [...telemetryRef.current],
          isSubmitted: true,
          tabSwitchCount: tabSwitchCountRef.current,
        } satisfies Attempt);

      finalAttemptRef.current = attemptToSave;
      await saveAttempt(attemptToSave);
      autoSavedFinalRef.current = true;
      onExamSubmitted(attemptToSave);
    } catch (err) {
      console.error('Failed to save UGEE attempt:', err);
      setSaveError(
        err instanceof Error
          ? `Failed to save your results: ${err.message}. Please try again.`
          : 'Failed to save your results. Please try again.'
      );
    } finally {
      setIsSavingFinal(false);
    }
  }, [isSavingFinal, test, candidateName, markingScheme, examConfig, onExamSubmitted]);

  const fontStack = { fontFamily: 'Arial, Verdana, Helvetica, sans-serif' };

  // =========================================================================
  // PRE-EXAM PHASE 1: GENERAL INSTRUCTIONS (Classic TCS iON Layout)
  // =========================================================================
  if (phase === 'general_instructions') {
    return (
      <div
        data-testid="ugee-general-instructions"
        style={fontStack}
        className="fixed inset-0 z-50 bg-[#FFFFFF] text-[#222222] flex flex-col overflow-hidden"
      >
        <header className="h-[42px] bg-[#2F353B] text-white px-4 flex items-center justify-between shrink-0 border-b border-[#1E2328]">
          <div className="flex items-center gap-2.5 text-[14px] font-bold tracking-tight">
            <span>IIITH UGEE</span>
            <span className="text-[12px] font-normal text-[#C8CFD6]">| {test.name}</span>
          </div>
          <button
            type="button"
            onClick={onExit}
            className="text-[12px] px-3 py-1 bg-[#434B54] hover:bg-[#525C66] border border-[#616C78] text-white cursor-pointer"
          >
            Back to Test Arena
          </button>
        </header>

        <div className="flex-1 flex min-h-0">
          {/* Left Instructions Scroll Pane */}
          <div className="flex-1 flex flex-col min-w-0 border-r border-[#D0D5DB]">
            <div className="bg-[#DCE8F5] border-b border-[#B8CCE0] px-5 py-2.5 text-[15px] font-bold text-[#1B3A5C]">
              General Instructions
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5 text-[13px] leading-[1.6] space-y-4">
              <p className="font-bold text-[#111111]">
                Please read the instructions carefully before starting the IIIT Hyderabad UGEE Computer Based Test.
              </p>

              <ol className="list-decimal pl-5 space-y-2.5">
                <li>
                  Total duration of the examination is <strong>180 minutes</strong>, split into two strictly timed sections:
                  <strong> SUPR (60 minutes)</strong> followed by <strong>REAP (120 minutes)</strong>.
                </li>
                <li>
                  The countdown timer at the top right displays the remaining time for the <strong>active section only</strong>.
                  When the timer reaches <strong>00:00</strong>, the section auto-submits immediately with zero grace period.
                </li>
                <li>
                  You cannot switch to REAP early while SUPR is active, and you can never return to SUPR after it ends.
                  Early submission is disabled in both sections.
                </li>
                <li>
                  The Question Palette on the right side of the screen displays the status of each question using one of the following symbols:
                </li>
              </ol>

              <div className="border border-[#D5D9DF] bg-[#FAFAFA] p-4 max-w-2xl">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[12.5px]">
                  <div className="flex items-center gap-3">
                    <UgeePaletteGlyph state="NOT_VISITED" label={1} size="sm" />
                    <span>You have not visited the question yet.</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <UgeePaletteGlyph state="NOT_ANSWERED" label={2} size="sm" />
                    <span>You have not answered the question.</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <UgeePaletteGlyph state="ANSWERED" label={3} size="sm" />
                    <span>You have answered the question.</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <UgeePaletteGlyph state="MARKED_FOR_REVIEW" label={4} size="sm" />
                    <span>Marked for review (not answered, NOT evaluated).</span>
                  </div>
                  <div className="flex items-center gap-3 sm:col-span-2">
                    <UgeePaletteGlyph state="ANSWERED_AND_MARKED_FOR_REVIEW" label={5} size="sm" />
                    <span>
                      Answered and Marked for Review.{' '}
                      <strong>This answer WILL be considered for evaluation.</strong>
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <p className="font-bold text-[#111111]">Navigating and Answering Questions:</p>
                <ul className="list-disc pl-5 space-y-1.5">
                  <li>
                    Click <strong>Save &amp; Next</strong> to save your answer for the current question and move to the next question.
                  </li>
                  <li>
                    Click <strong>Mark for Review &amp; Next</strong> to save your answer (if chosen), flag the question for review, and advance.
                  </li>
                  <li>
                    <strong>Important:</strong> Selecting an option and clicking another question number directly in the palette
                    <strong> discards your unsaved selection</strong>. Always click <strong>Save &amp; Next</strong> or{' '}
                    <strong>Mark for Review &amp; Next</strong> to commit an answer.
                  </li>
                  <li>
                    There is no Previous button; use the numbered Question Palette to revisit any question within the active section.
                  </li>
                </ul>
              </div>
            </div>

            <div className="bg-[#F5F5F5] border-t border-[#D0D5DB] px-6 py-3 flex items-center justify-end shrink-0">
              <button
                type="button"
                data-testid="ugee-general-next-btn"
                onClick={() => setPhase('paper_instructions')}
                className="px-6 py-2 bg-[#337AB7] hover:bg-[#286090] text-white text-[13px] font-bold border border-[#2E6DA4] cursor-pointer"
              >
                Next &rsaquo;
              </button>
            </div>
          </div>

          {/* Right Candidate Profile Strip */}
          <aside className="hidden md:flex w-[240px] shrink-0 bg-[#F8FAFC] flex-col items-center pt-8 px-4">
            <div className="w-[96px] h-[112px] bg-[#E2E8F0] border border-[#CBD5E1] flex items-center justify-center text-[#64748B]">
              <User className="w-12 h-12" />
            </div>
            <div className="mt-3 text-[14px] font-bold text-[#111111] text-center">{candidateName}</div>
            <div className="mt-1 text-[11px] text-[#666666] text-center">TCS iON Digital Zone iDC</div>
          </aside>
        </div>
      </div>
    );
  }

  // =========================================================================
  // PRE-EXAM PHASE 2: PAPER-SPECIFIC INSTRUCTIONS + DECLARATION
  // =========================================================================
  if (phase === 'paper_instructions') {
    const suprMax = partitioned.suprQuestions.reduce(
      (sum, q) => sum + getQuestionMaxMarks(q, markingScheme),
      0
    );
    const reapMax = partitioned.reapQuestions.reduce(
      (sum, q) => sum + getQuestionMaxMarks(q, markingScheme),
      0
    );

    return (
      <div
        data-testid="ugee-paper-instructions"
        style={fontStack}
        className="fixed inset-0 z-50 bg-[#FFFFFF] text-[#222222] flex flex-col overflow-hidden"
      >
        <header className="h-[42px] bg-[#2F353B] text-white px-4 flex items-center justify-between shrink-0 border-b border-[#1E2328]">
          <div className="text-[14px] font-bold">IIITH UGEE | Paper-Specific Instructions</div>
          <button
            type="button"
            onClick={onExit}
            className="text-[12px] px-3 py-1 bg-[#434B54] hover:bg-[#525C66] border border-[#616C78] text-white cursor-pointer"
          >
            Back to Test Arena
          </button>
        </header>

        <div className="flex-1 flex min-h-0">
          <div className="flex-1 flex flex-col min-w-0 border-r border-[#D0D5DB]">
            <div className="bg-[#DCE8F5] border-b border-[#B8CCE0] px-5 py-2.5 text-[15px] font-bold text-[#1B3A5C]">
              Other Important Instructions ({test.name})
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5 text-[13px] leading-[1.6] space-y-5">
              <p className="font-bold text-[#111111]">Section Structure and Marking Scheme:</p>

              <div className="overflow-x-auto">
                <table className="w-full max-w-3xl border-collapse border border-[#C6CCD4] text-[12.5px]">
                  <thead>
                    <tr className="bg-[#EBF2F9] text-[#1B3A5C]">
                      <th className="border border-[#C6CCD4] px-3 py-2 text-left">Section</th>
                      <th className="border border-[#C6CCD4] px-3 py-2 text-center">Questions</th>
                      <th className="border border-[#C6CCD4] px-3 py-2 text-center">Duration</th>
                      <th className="border border-[#C6CCD4] px-3 py-2 text-center">Correct</th>
                      <th className="border border-[#C6CCD4] px-3 py-2 text-center">Wrong (MCQ)</th>
                      <th className="border border-[#C6CCD4] px-3 py-2 text-center">Max Marks</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="border border-[#C6CCD4] px-3 py-2 font-bold">
                        Section 1: SUPR (Subject Proficiency Test)
                      </td>
                      <td className="border border-[#C6CCD4] px-3 py-2 text-center">
                        {partitioned.suprQuestions.length}
                      </td>
                      <td className="border border-[#C6CCD4] px-3 py-2 text-center">
                        {partitioned.suprDurationSeconds < 60
                          ? `${partitioned.suprDurationSeconds} sec`
                          : `${Math.round(partitioned.suprDurationSeconds / 60)} min`}
                      </td>
                      <td className="border border-[#C6CCD4] px-3 py-2 text-center text-[#2B7A2B] font-bold">
                        +1
                      </td>
                      <td className="border border-[#C6CCD4] px-3 py-2 text-center text-[#C9302C] font-bold">
                        -0.25
                      </td>
                      <td className="border border-[#C6CCD4] px-3 py-2 text-center font-bold">
                        {suprMax}
                      </td>
                    </tr>
                    <tr className="bg-[#FAFAFA]">
                      <td className="border border-[#C6CCD4] px-3 py-2 font-bold">
                        Section 2: REAP (Research Aptitude Test)
                      </td>
                      <td className="border border-[#C6CCD4] px-3 py-2 text-center">
                        {partitioned.reapQuestions.length}
                      </td>
                      <td className="border border-[#C6CCD4] px-3 py-2 text-center">
                        {partitioned.reapDurationSeconds < 60
                          ? `${partitioned.reapDurationSeconds} sec`
                          : `${Math.round(partitioned.reapDurationSeconds / 60)} min`}
                      </td>
                      <td className="border border-[#C6CCD4] px-3 py-2 text-center text-[#2B7A2B] font-bold">
                        +2
                      </td>
                      <td className="border border-[#C6CCD4] px-3 py-2 text-center text-[#C9302C] font-bold">
                        -0.5 (NAT: 0)
                      </td>
                      <td className="border border-[#C6CCD4] px-3 py-2 text-center font-bold">
                        {reapMax}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <ul className="list-disc pl-5 space-y-1.5">
                <li>
                  <strong>No Calculator / No Highlighting:</strong> On-screen calculators, text highlighting, and keyboard shortcuts are disabled.
                </li>
                <li>
                  <strong>Virtual Numpad:</strong> For numerical-entry REAP items, enter your value using the clickable on-screen keypad below the input field.
                </li>
                <li>
                  <strong>Split-Pane Comprehension:</strong> REAP linguistics, science comprehension, and data interpretation sets display the passage on the left and the question on the right with independent scrolling.
                </li>
                <li>
                  <strong>Cutoff Notice:</strong> IIIT Hyderabad shortlists candidates for interview based on clearing separate SUPR and REAP cutoffs.
                </li>
              </ul>
            </div>

            {/* Bottom Declaration + I am ready to begin */}
            <div className="bg-[#F5F5F5] border-t border-[#D0D5DB] px-6 py-3.5 space-y-3 shrink-0">
              <label className="flex items-start gap-2.5 text-[12.5px] text-[#222222] cursor-pointer">
                <input
                  type="checkbox"
                  data-testid="ugee-declaration-checkbox"
                  checked={declarationChecked}
                  onChange={(e) => setDeclarationChecked(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-[#337AB7] cursor-pointer"
                />
                <span>
                  I have read and understood the instructions. All computer hardware allotted to me is in proper working condition.
                  I declare that I am not in possession of any prohibited gadgets or materials and agree to abide by the IIITH UGEE examination rules.
                </span>
              </label>

              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  onClick={() => setPhase('general_instructions')}
                  className="px-4 py-1.5 bg-[#FFFFFF] hover:bg-[#EFEFEF] text-[#222222] text-[13px] border border-[#CCCCCC] cursor-pointer"
                >
                  &lsaquo; Previous
                </button>
                <button
                  type="button"
                  data-testid="ugee-begin-exam-btn"
                  disabled={!declarationChecked}
                  onClick={handleBeginExam}
                  className={`px-6 py-2 text-[13px] font-bold border ${
                    declarationChecked
                      ? 'bg-[#337AB7] hover:bg-[#286090] text-white border-[#2E6DA4] cursor-pointer'
                      : 'bg-[#A6C8E5] text-white border-[#95B9D9] cursor-not-allowed'
                  }`}
                >
                  I am ready to begin
                </button>
              </div>
            </div>
          </div>

          <aside className="hidden md:flex w-[240px] shrink-0 bg-[#F8FAFC] flex-col items-center pt-8 px-4">
            <div className="w-[96px] h-[112px] bg-[#E2E8F0] border border-[#CBD5E1] flex items-center justify-center text-[#64748B]">
              <User className="w-12 h-12" />
            </div>
            <div className="mt-3 text-[14px] font-bold text-[#111111] text-center">{candidateName}</div>
            <div className="mt-1 text-[11px] text-[#666666] text-center">IIITH UGEE Terminal</div>
          </aside>
        </div>
      </div>
    );
  }

  // =========================================================================
  // INTER-SECTION TRANSITION SUMMARY (SUPR Ended -> REAP Unlocks)
  // =========================================================================
  if (phase === 'supr_summary') {
    return (
      <div
        data-testid="ugee-supr-summary"
        style={fontStack}
        className="fixed inset-0 z-50 bg-[#F4F6F9] text-[#222222] flex flex-col overflow-hidden"
      >
        <header className="h-[42px] bg-[#2F353B] text-white px-4 flex items-center justify-between shrink-0">
          <div className="text-[14px] font-bold">IIITH UGEE | Section 1 (SUPR) Completed</div>
          <div className="text-[12px] text-[#D1D8E0]">Candidate: {candidateName}</div>
        </header>

        <div className="flex-1 flex items-center justify-center p-6 overflow-y-auto">
          <div className="w-full max-w-3xl bg-white border border-[#C6CCD4] shadow-xs">
            <div className="bg-[#DCE8F5] border-b border-[#B8CCE0] px-5 py-3 text-[15px] font-bold text-[#1B3A5C]">
              SUPR Section Auto-Submitted (Time Expired)
            </div>
            <div className="p-6 space-y-5 text-[13px]">
              <p>
                Your responses for <strong>SUPR (Subject Proficiency Test)</strong> have been saved and locked.
                You can no longer return to SUPR. Section 2 (<strong>REAP</strong>) is now unlocking.
              </p>

              <table className="w-full border-collapse border border-[#C6CCD4] text-[12.5px]">
                <thead>
                  <tr className="bg-[#EBF2F9] text-[#1B3A5C]">
                    <th className="border border-[#C6CCD4] px-3 py-2 text-left">Section Name</th>
                    <th className="border border-[#C6CCD4] px-3 py-2 text-center">No. of Questions</th>
                    <th className="border border-[#C6CCD4] px-3 py-2 text-center">Answered</th>
                    <th className="border border-[#C6CCD4] px-3 py-2 text-center">Not Answered</th>
                    <th className="border border-[#C6CCD4] px-3 py-2 text-center">Marked for Review</th>
                    <th className="border border-[#C6CCD4] px-3 py-2 text-center">Answered &amp; Marked</th>
                    <th className="border border-[#C6CCD4] px-3 py-2 text-center">Not Visited</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border border-[#C6CCD4] px-3 py-2 font-bold">SUPR</td>
                    <td className="border border-[#C6CCD4] px-3 py-2 text-center">{suprSummary.total}</td>
                    <td className="border border-[#C6CCD4] px-3 py-2 text-center font-bold text-[#2B7A2B]">
                      {suprSummary.answered}
                    </td>
                    <td className="border border-[#C6CCD4] px-3 py-2 text-center font-bold text-[#C9302C]">
                      {suprSummary.notAnswered}
                    </td>
                    <td className="border border-[#C6CCD4] px-3 py-2 text-center font-bold text-[#6A4C93]">
                      {suprSummary.markedForReview}
                    </td>
                    <td className="border border-[#C6CCD4] px-3 py-2 text-center font-bold text-[#6A4C93]">
                      {suprSummary.answeredAndMarkedForReview}
                    </td>
                    <td className="border border-[#C6CCD4] px-3 py-2 text-center">{suprSummary.notVisited}</td>
                  </tr>
                </tbody>
              </table>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E1E5EA]">
                <span className="text-[12.5px] text-[#555555]">
                  REAP ({partitioned.reapQuestions.length} Questions,{' '}
                  {partitioned.reapDurationSeconds < 60
                    ? `${partitioned.reapDurationSeconds} sec`
                    : `${Math.round(partitioned.reapDurationSeconds / 60)} min`}
                  ) begins automatically in <strong>{suprTransitionCountdown}s</strong>…
                </span>
                <button
                  type="button"
                  data-testid="ugee-proceed-reap-btn"
                  onClick={enterReapSection}
                  className="px-5 py-2 bg-[#337AB7] hover:bg-[#286090] text-white text-[13px] font-bold border border-[#2E6DA4] cursor-pointer"
                >
                  Start REAP Now
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // POST-EXAM PHASE 1: FINAL READ-ONLY EXAM SUMMARY TABLE
  // =========================================================================
  if (phase === 'final_summary') {
    const totals = {
      total: suprSummary.total + reapSummary.total,
      answered: suprSummary.answered + reapSummary.answered,
      notAnswered: suprSummary.notAnswered + reapSummary.notAnswered,
      markedForReview: suprSummary.markedForReview + reapSummary.markedForReview,
      answeredAndMarked:
        suprSummary.answeredAndMarkedForReview + reapSummary.answeredAndMarkedForReview,
      notVisited: suprSummary.notVisited + reapSummary.notVisited,
    };

    return (
      <div
        data-testid="ugee-final-summary"
        style={fontStack}
        className="fixed inset-0 z-50 bg-[#F4F6F9] text-[#222222] flex flex-col overflow-hidden"
      >
        <header className="h-[42px] bg-[#2F353B] text-white px-4 flex items-center justify-between shrink-0">
          <div className="text-[14px] font-bold">IIITH UGEE | Exam Summary</div>
          <div className="text-[12px] text-[#D1D8E0]">Candidate: {candidateName}</div>
        </header>

        <div className="flex-1 flex items-center justify-center p-6 overflow-y-auto">
          <div className="w-full max-w-4xl bg-white border border-[#C6CCD4]">
            <div className="bg-[#DCE8F5] border-b border-[#B8CCE0] px-5 py-3 text-[15px] font-bold text-[#1B3A5C]">
              Final Exam Summary (Read-Only)
            </div>
            <div className="p-6 space-y-5 text-[13px]">
              <p>
                Your IIIT Hyderabad UGEE examination has been submitted automatically at timer expiry.
                Below is your final section-wise response summary.
              </p>

              <div className="overflow-x-auto">
                <table className="w-full border-collapse border border-[#C6CCD4] text-[12.5px]">
                  <thead>
                    <tr className="bg-[#EBF2F9] text-[#1B3A5C]">
                      <th className="border border-[#C6CCD4] px-3 py-2 text-left">Section Name</th>
                      <th className="border border-[#C6CCD4] px-3 py-2 text-center">No. of Questions</th>
                      <th className="border border-[#C6CCD4] px-3 py-2 text-center">Answered</th>
                      <th className="border border-[#C6CCD4] px-3 py-2 text-center">Not Answered</th>
                      <th className="border border-[#C6CCD4] px-3 py-2 text-center">Marked for Review</th>
                      <th className="border border-[#C6CCD4] px-3 py-2 text-center">
                        Answered &amp; Marked (Evaluated)
                      </th>
                      <th className="border border-[#C6CCD4] px-3 py-2 text-center">Not Visited</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[suprSummary, reapSummary].map((s) => (
                      <tr key={s.sectionId}>
                        <td className="border border-[#C6CCD4] px-3 py-2 font-bold">{s.sectionId}</td>
                        <td className="border border-[#C6CCD4] px-3 py-2 text-center">{s.total}</td>
                        <td className="border border-[#C6CCD4] px-3 py-2 text-center text-[#2B7A2B] font-bold">
                          {s.answered}
                        </td>
                        <td className="border border-[#C6CCD4] px-3 py-2 text-center text-[#C9302C] font-bold">
                          {s.notAnswered}
                        </td>
                        <td className="border border-[#C6CCD4] px-3 py-2 text-center text-[#6A4C93] font-bold">
                          {s.markedForReview}
                        </td>
                        <td className="border border-[#C6CCD4] px-3 py-2 text-center text-[#6A4C93] font-bold">
                          {s.answeredAndMarkedForReview}
                        </td>
                        <td className="border border-[#C6CCD4] px-3 py-2 text-center">{s.notVisited}</td>
                      </tr>
                    ))}
                    <tr className="bg-[#F4F6F9] font-bold">
                      <td className="border border-[#C6CCD4] px-3 py-2">Total</td>
                      <td className="border border-[#C6CCD4] px-3 py-2 text-center">{totals.total}</td>
                      <td className="border border-[#C6CCD4] px-3 py-2 text-center">{totals.answered}</td>
                      <td className="border border-[#C6CCD4] px-3 py-2 text-center">{totals.notAnswered}</td>
                      <td className="border border-[#C6CCD4] px-3 py-2 text-center">{totals.markedForReview}</td>
                      <td className="border border-[#C6CCD4] px-3 py-2 text-center">{totals.answeredAndMarked}</td>
                      <td className="border border-[#C6CCD4] px-3 py-2 text-center">{totals.notVisited}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {saveError && (
                <div
                  role="alert"
                  className="border border-[#D9534F] bg-[#FBEAEA] text-[#A94442] px-3.5 py-2.5 text-[12.5px]"
                >
                  {saveError}
                </div>
              )}

              <div className="flex justify-end pt-2 border-t border-[#E1E5EA]">
                <button
                  type="button"
                  data-testid="ugee-continue-feedback-btn"
                  onClick={() => setPhase('feedback')}
                  className="px-6 py-2 bg-[#337AB7] hover:bg-[#286090] text-white text-[13px] font-bold border border-[#2E6DA4] cursor-pointer"
                >
                  Proceed to Candidate Feedback &rsaquo;
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // POST-EXAM PHASE 2: SHORT CANDIDATE FEEDBACK SURVEY
  // =========================================================================
  if (phase === 'feedback') {
    const ratingChoices = ['Excellent', 'Good', 'Average', 'Needs Improvement'];

    return (
      <div
        data-testid="ugee-feedback-screen"
        style={fontStack}
        className="fixed inset-0 z-50 bg-[#F4F6F9] text-[#222222] flex flex-col overflow-hidden"
      >
        <header className="h-[42px] bg-[#2F353B] text-white px-4 flex items-center justify-between shrink-0">
          <div className="text-[14px] font-bold">IIITH UGEE | Candidate Feedback</div>
          <div className="text-[12px] text-[#D1D8E0]">Candidate: {candidateName}</div>
        </header>

        <div className="flex-1 flex items-center justify-center p-6 overflow-y-auto">
          <div className="w-full max-w-2xl bg-white border border-[#C6CCD4]">
            <div className="bg-[#DCE8F5] border-b border-[#B8CCE0] px-5 py-3 text-[15px] font-bold text-[#1B3A5C]">
              Post-Examination Terminal Feedback
            </div>
            <div className="p-6 space-y-5 text-[13px]">
              <p className="text-[#444444]">
                Thank you for completing IIITH UGEE. Please share brief feedback about your test terminal experience before viewing your detailed analytics.
              </p>

              {[
                {
                  label: '1. Clarity of on-screen question presentation and passage split view:',
                  value: feedbackClarity,
                  setter: setFeedbackClarity,
                },
                {
                  label: '2. Readability of mathematical equations and font sizing:',
                  value: feedbackLegibility,
                  setter: setFeedbackLegibility,
                },
                {
                  label: '3. Comfort of mouse navigation and palette transitions:',
                  value: feedbackNavigation,
                  setter: setFeedbackNavigation,
                },
              ].map((item) => (
                <div key={item.label} className="space-y-2 border-b border-[#ECEFF3] pb-3.5">
                  <div className="font-bold text-[#222222]">{item.label}</div>
                  <div className="flex flex-wrap gap-5">
                    {ratingChoices.map((choice) => (
                      <label key={choice} className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="radio"
                          name={item.label}
                          checked={item.value === choice}
                          onChange={() => item.setter(choice)}
                          className="accent-[#337AB7]"
                        />
                        <span>{choice}</span>
                      </label>
                    ))}
                  </div>
                </div>
              ))}

              <div className="space-y-1.5">
                <label htmlFor="ugee-feedback-note" className="block font-bold text-[#222222]">
                  4. Additional remarks (optional):
                </label>
                <textarea
                  id="ugee-feedback-note"
                  rows={2}
                  value={feedbackComment}
                  onChange={(e) => setFeedbackComment(e.target.value)}
                  placeholder="Optional feedback..."
                  className="w-full border border-[#C6CCD4] px-3 py-2 text-[12.5px] bg-white text-[#222222] focus:outline-none focus:border-[#337AB7]"
                />
              </div>

              {saveError && (
                <div
                  role="alert"
                  className="border border-[#D9534F] bg-[#FBEAEA] text-[#A94442] px-3.5 py-2.5 text-[12.5px]"
                >
                  {saveError}
                </div>
              )}

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  data-testid="ugee-finish-feedback-btn"
                  disabled={isSavingFinal}
                  onClick={handleFinalizeAndOpenAnalytics}
                  className="px-6 py-2 bg-[#337AB7] hover:bg-[#286090] text-white text-[13px] font-bold border border-[#2E6DA4] cursor-pointer disabled:opacity-60"
                >
                  {isSavingFinal ? 'Saving Results...' : 'Submit Feedback & View Analysis'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // ACTIVE EXAM WORKSPACE: 4-ZONE CLASSIC TCS iON DIGITAL ZONE (iDC) LAYOUT
  // =========================================================================
  const qPositive = currentQuestion ? getQuestionMaxMarks(currentQuestion, markingScheme) : 1;
  const qNegative = currentQuestion
    ? getQuestionPenaltyMagnitude(currentQuestion, markingScheme)
    : 0.25;
  const isWarningTime = sectionTimeLeft <= 300;
  const hasPassage = Boolean(currentQuestion?.passage && currentQuestion.passage.trim().length > 0);
  const sectionQuestionNumber = currentIdx + 1;

  return (
    <div
      data-testid="ugee-cbt-workspace"
      data-section={activeSection}
      style={fontStack}
      onContextMenu={(e) => e.preventDefault()}
      className="fixed inset-0 z-50 bg-[#FFFFFF] text-[#222222] flex flex-col select-none overflow-hidden"
    >
      {/* ZONE 1: Top Header Strip (#2F353B, ~4-5% viewport height) */}
      <header className="h-[40px] bg-[#2F353B] text-white px-3.5 flex items-center justify-between shrink-0 border-b border-[#1D2227]">
        <div className="flex items-center gap-2 text-[14px] font-bold tracking-tight truncate">
          <span>IIITH UGEE</span>
          <span className="hidden sm:inline text-[11.5px] font-normal text-[#C2C9D0] truncate">
            | {test.name}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            data-testid="ugee-question-paper-btn"
            onClick={() => setActiveModal('question_paper')}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[12px] font-medium bg-[#3F4750] hover:bg-[#4F5964] border border-[#5C6672] text-white cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Question Paper</span>
          </button>
          <button
            type="button"
            data-testid="ugee-instructions-btn"
            onClick={() => setActiveModal('instructions')}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[12px] font-medium bg-[#3F4750] hover:bg-[#4F5964] border border-[#5C6672] text-white cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Instructions</span>
          </button>
        </div>
      </header>

      {/* BODY: Left Workspace (Zones 2 & 3) + Collapsible Right Sidebar (Zone 4) */}
      <div className="flex-1 flex min-h-0 overflow-hidden relative">
        {/* LEFT WORKSPACE */}
        <div className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
          {/* ZONE 2: Sub-Header / Section Tabs & Active Section Timer Bar */}
          <div className="h-[42px] bg-[#F5F7FA] border-b border-[#D0D5DB] px-3 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="text-[11.5px] font-bold text-[#555555] mr-1 hidden sm:inline">
                Sections
              </span>

              {(['SUPR', 'REAP'] as UgeeSectionId[]).map((secId) => {
                const isActive = activeSection === secId;
                const summary = secId === 'SUPR' ? suprSummary : reapSummary;

                return (
                  <div
                    key={secId}
                    className="relative"
                    onMouseLeave={() => setInfoHoverSection((cur) => (cur === secId ? null : cur))}
                  >
                    <button
                      type="button"
                      data-testid={`ugee-section-tab-${secId}`}
                      aria-current={isActive ? 'page' : undefined}
                      onClick={() => {
                        if (!isActive) {
                          flashLockNotice(
                            activeSection === 'SUPR'
                              ? 'REAP is locked until the 60-minute SUPR timer reaches 00:00.'
                              : 'SUPR is permanently locked and cannot be revisited.'
                          );
                        }
                      }}
                      className={`h-[30px] px-3 text-[12.5px] font-bold border inline-flex items-center gap-1.5 ${
                        isActive
                          ? 'bg-[#337AB7] text-white border-[#2E6DA4]'
                          : 'bg-[#F0F0F0] text-[#7A7A7A] border-[#CCCCCC] cursor-not-allowed'
                      }`}
                    >
                      {!isActive && <Lock className="w-3 h-3 opacity-80" />}
                      <span>{secId}</span>
                      {isActive && (
                        <span
                          role="img"
                          aria-label={`${secId} section status summary`}
                          onMouseEnter={() => setInfoHoverSection(secId)}
                          onClick={(e) => {
                            e.stopPropagation();
                            setInfoHoverSection((cur) => (cur === secId ? null : secId));
                          }}
                          className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-white/20 hover:bg-white/30 cursor-pointer"
                        >
                          <Info className="w-3 h-3 text-white" />
                        </span>
                      )}
                    </button>

                    {/* Hover 'i' Info Popup Table */}
                    {infoHoverSection === secId && isActive && (
                      <div
                        data-testid={`ugee-section-info-popover-${secId}`}
                        className="absolute left-0 top-[34px] z-30 w-[260px] bg-white border border-[#9EB6CF] shadow-md p-2.5 text-[11.5px] text-[#222222]"
                      >
                        <div className="font-bold text-[#1B3A5C] border-b border-[#DCE4EC] pb-1 mb-1.5">
                          {secId} Status Summary
                        </div>
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="inline-flex items-center gap-2">
                              <UgeePaletteGlyph state="ANSWERED" label={summary.answered} size="sm" />
                              Answered
                            </span>
                            <strong>{summary.answered}</strong>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="inline-flex items-center gap-2">
                              <UgeePaletteGlyph state="NOT_ANSWERED" label={summary.notAnswered} size="sm" />
                              Not Answered
                            </span>
                            <strong>{summary.notAnswered}</strong>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="inline-flex items-center gap-2">
                              <UgeePaletteGlyph state="NOT_VISITED" label={summary.notVisited} size="sm" />
                              Not Visited
                            </span>
                            <strong>{summary.notVisited}</strong>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="inline-flex items-center gap-2">
                              <UgeePaletteGlyph state="MARKED_FOR_REVIEW" label={summary.markedForReview} size="sm" />
                              Marked for Review
                            </span>
                            <strong>{summary.markedForReview}</strong>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="inline-flex items-center gap-2">
                              <UgeePaletteGlyph
                                state="ANSWERED_AND_MARKED_FOR_REVIEW"
                                label={summary.answeredAndMarkedForReview}
                                size="sm"
                              />
                              Answered &amp; Marked
                            </span>
                            <strong>{summary.answeredAndMarkedForReview}</strong>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}

              {lockNotice && (
                <span
                  role="status"
                  className="ml-2 text-[11.5px] font-bold text-[#A94442] bg-[#F2DEDE] border border-[#EBCCD1] px-2 py-0.5 truncate"
                >
                  {lockNotice}
                </span>
              )}
            </div>

            {/* Active Section Countdown Timer */}
            <div className="flex items-center gap-1.5 text-[13px] font-bold shrink-0">
              <span className="text-[#333333]">Time Left:</span>
              <span
                data-testid="ugee-section-timer"
                className={`font-mono tabular-nums px-2 py-0.5 border ${
                  isWarningTime
                    ? 'bg-[#F2DEDE] text-[#C9302C] border-[#EBCCD1]'
                    : 'bg-[#FFFFFF] text-[#111111] border-[#CCCCCC]'
                }`}
              >
                {formatMmSs(sectionTimeLeft)}
              </span>
            </div>
          </div>

          {/* ZONE 3A: Question Metadata Bar */}
          <div className="bg-[#F9F9F9] border-b border-[#D8D8D8] px-4 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[12px] shrink-0">
            <div className="flex items-center gap-2">
              <span className="font-bold text-[#222222]">
                Question Type:{' '}
                <span className="text-[#337AB7]">
                  {currentQuestion?.answerType === 'numerical' ? 'Numerical' : 'MCQ'}
                </span>
              </span>
              {currentQuestion?.subject && (
                <span className="text-[#666666] border-l border-[#D0D5DB] pl-2">
                  {currentQuestion.subject}
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5 font-bold" data-testid="ugee-marks-strip">
              <span className="text-[#2B7A2B]">Marks for correct answer: {qPositive}</span>
              <span className="text-[#999999]">|</span>
              <span className="text-[#C9302C]">Negative Marks: {qNegative}</span>
            </div>
          </div>

          {/* ZONE 3B: Question Number Strip */}
          <div className="bg-[#FFFFFF] border-b border-[#E3E6EA] px-4 py-1.5 flex items-center justify-between text-[13px] font-bold text-[#111111] shrink-0">
            <span data-testid="ugee-question-number">Question No. {sectionQuestionNumber}</span>
            {currentQuestion?.passageTitle && (
              <span className="text-[11.5px] font-normal text-[#337AB7] truncate max-w-[60%]">
                Comprehension Set: {currentQuestion.passageTitle}
              </span>
            )}
          </div>

          {/* ZONE 3C: Scrollable White Question Workspace (Single Pane OR Split Pane for REAP Sets) */}
          <div className="flex-1 min-h-0 overflow-hidden bg-[#FFFFFF]">
            {currentQuestion ? (
              hasPassage ? (
                <div
                  data-testid="ugee-split-pane"
                  className="h-full grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#D0D5DB] min-h-0"
                >
                  {/* Left Independently Scrollable Passage / Linguistics / DI Pane */}
                  <div
                    data-testid="ugee-passage-pane"
                    className="h-full overflow-y-auto p-5 bg-[#FCFDFE] text-[13.5px] leading-[1.65] text-[#1F2429]"
                  >
                    {currentQuestion.passageTitle && (
                      <div className="text-[13px] font-bold text-[#1B3A5C] border-b border-[#DCE4EC] pb-1.5 mb-3">
                        {currentQuestion.passageTitle}
                      </div>
                    )}
                    <LatexRenderer
                      text={currentQuestion.passage || ''}
                      className="select-none text-[13.5px] text-[#1F2429]"
                    />
                  </div>

                  {/* Right Independently Scrollable Question + Options / Virtual Numpad Pane */}
                  <div
                    data-testid="ugee-question-pane"
                    className="h-full overflow-y-auto p-5 bg-[#FFFFFF] text-[13.5px] leading-[1.65] text-[#111111] space-y-4"
                  >
                    <LatexRenderer
                      text={currentQuestion.body}
                      className="select-none text-[14px] text-[#111111]"
                    />
                    <QuestionInputArea
                      question={currentQuestion}
                      draftAnswer={draftAnswer}
                      onSelectOption={setDraftAnswer}
                      onNumpadKey={handleVirtualNumpad}
                    />
                  </div>
                </div>
              ) : (
                <div
                  data-testid="ugee-question-pane"
                  className="h-full overflow-y-auto p-5 bg-[#FFFFFF] text-[14px] leading-[1.65] text-[#111111] space-y-5"
                >
                  <div className="max-w-4xl space-y-5">
                    <LatexRenderer
                      text={currentQuestion.body}
                      className="select-none text-[14px] text-[#111111]"
                    />
                    <QuestionInputArea
                      question={currentQuestion}
                      draftAnswer={draftAnswer}
                      onSelectOption={setDraftAnswer}
                      onNumpadKey={handleVirtualNumpad}
                    />
                  </div>
                </div>
              )
            ) : (
              <div className="p-8 text-[13px] text-[#666666]">No questions configured in this section.</div>
            )}
          </div>

          {/* ZONE 3D: Fixed Bottom Action Footer (NO Previous button per TCS iON spec) */}
          <div className="h-[52px] bg-[#F5F5F5] border-t border-[#D0D5DB] px-4 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2">
              <button
                type="button"
                data-testid="ugee-mark-review-next-btn"
                onClick={handleMarkForReviewAndNext}
                className="px-3.5 py-2 bg-[#FFFFFF] hover:bg-[#EFEFEF] text-[#222222] text-[12.5px] font-bold border border-[#CCCCCC] cursor-pointer"
              >
                Mark for Review &amp; Next
              </button>
              <button
                type="button"
                data-testid="ugee-clear-response-btn"
                onClick={handleClearResponse}
                className="px-3.5 py-2 bg-[#FFFFFF] hover:bg-[#EFEFEF] text-[#222222] text-[12.5px] font-bold border border-[#CCCCCC] cursor-pointer"
              >
                Clear Response
              </button>
            </div>

            <button
              type="button"
              data-testid="ugee-save-next-btn"
              onClick={handleSaveAndNext}
              className="px-5 py-2 bg-[#337AB7] hover:bg-[#286090] text-white text-[12.5px] font-bold border border-[#2E6DA4] cursor-pointer"
            >
              Save &amp; Next
            </button>
          </div>
        </div>

        {/* COLLAPSE HANDLE (Centered vertical dark tab '>' / '<' on sidebar border) */}
        <div className="relative w-0 shrink-0 z-20">
          <button
            type="button"
            data-testid="ugee-sidebar-toggle"
            aria-label={sidebarOpen ? 'Collapse question palette sidebar' : 'Expand question palette sidebar'}
            onClick={() => setSidebarOpen((prev) => !prev)}
            className="absolute right-0 top-1/2 -translate-y-1/2 w-[16px] h-[52px] bg-[#2F353B] hover:bg-[#1E2328] text-white flex items-center justify-center border border-r-0 border-[#1D2227] cursor-pointer"
          >
            {sidebarOpen ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
          </button>
        </div>

        {/* ZONE 4: Right Collapsible Sidebar (20-25% width) */}
        {sidebarOpen && (
          <aside
            data-testid="ugee-right-sidebar"
            className="w-[272px] shrink-0 bg-[#FFFFFF] border-l border-[#C6CCD4] flex flex-col min-h-0 overflow-hidden"
          >
            {/* Candidate Profile Box */}
            <div className="px-3 py-2.5 border-b border-[#D8D8D8] bg-[#F8FAFC] flex items-center gap-3 shrink-0">
              <div className="w-[46px] h-[54px] bg-[#E2E8F0] border border-[#CBD5E1] flex items-center justify-center text-[#64748B] shrink-0">
                <User className="w-6 h-6" />
              </div>
              <div className="min-w-0">
                <div className="text-[13px] font-bold text-[#111111] truncate">{candidateName}</div>
                <div className="text-[11px] text-[#666666] truncate">IIITH UGEE Candidate</div>
              </div>
            </div>

            {/* 2-Column Status Legend Box (5 exact shapes with live counts) */}
            <div className="px-2.5 py-2 border-b border-[#D8D8D8] bg-[#FFFFFF] text-[11px] leading-tight shrink-0">
              <div className="grid grid-cols-2 gap-x-2 gap-y-1.5">
                <div className="flex items-center gap-1.5">
                  <UgeePaletteGlyph state="ANSWERED" label={activeSummary.answered} size="sm" />
                  <span>Answered</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <UgeePaletteGlyph state="NOT_ANSWERED" label={activeSummary.notAnswered} size="sm" />
                  <span>Not Answered</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <UgeePaletteGlyph state="NOT_VISITED" label={activeSummary.notVisited} size="sm" />
                  <span>Not Visited</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <UgeePaletteGlyph state="MARKED_FOR_REVIEW" label={activeSummary.markedForReview} size="sm" />
                  <span>Marked for Review</span>
                </div>
                <div className="col-span-2 flex items-center gap-1.5 pt-0.5">
                  <UgeePaletteGlyph
                    state="ANSWERED_AND_MARKED_FOR_REVIEW"
                    label={activeSummary.answeredAndMarkedForReview}
                    size="sm"
                  />
                  <span>Answered &amp; Marked for Review (will be considered for evaluation)</span>
                </div>
              </div>
            </div>

            {/* Slim Blue Section Banner */}
            <div className="bg-[#337AB7] text-white px-3 py-1.5 text-[12.5px] font-bold shrink-0">
              {activeSection}
            </div>
            <div className="bg-[#E8F1FA] px-3 py-1 text-[11.5px] font-bold text-[#1B3A5C] border-b border-[#D0DFEE] shrink-0">
              Choose a Question
            </div>

            {/* 4-Column Scrollable Question Palette */}
            <div
              data-testid="ugee-question-palette"
              className="flex-1 overflow-y-auto bg-[#E8F1FA] p-2.5"
            >
              <div className="grid grid-cols-4 gap-2 justify-items-center">
                {activeQuestions.map((q, idx) => {
                  const qState = responses[q.id]?.state || 'NOT_VISITED';
                  return (
                    <button
                      key={q.id}
                      type="button"
                      data-testid={`ugee-palette-q-${idx + 1}`}
                      data-state={qState}
                      aria-label={`Question ${idx + 1} (${qState.replace(/_/g, ' ').toLowerCase()})`}
                      onClick={() => handlePaletteJump(idx)}
                      className="p-0 bg-transparent border-0 cursor-pointer focus:outline-none"
                    >
                      <UgeePaletteGlyph
                        state={qState}
                        label={idx + 1}
                        size="md"
                        isCurrent={idx === currentIdx}
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Bottom Locked Submit Button (Strictly disabled until 00:00 per TCS iON UGEE rules) */}
            <div className="h-[52px] bg-[#E8F1FA] border-t border-[#C6D8EC] px-3 flex items-center justify-center shrink-0">
              <button
                type="button"
                data-testid="ugee-locked-submit-btn"
                disabled
                title="Early submission is disabled in IIITH UGEE. This section submits automatically at 00:00."
                className="w-full py-2 bg-[#8AB7DE] text-white text-[13px] font-bold border border-[#77A8D3] cursor-not-allowed opacity-75"
              >
                Submit
              </button>
            </div>
          </aside>
        )}
      </div>

      {/* READ-ONLY QUESTION PAPER MODAL (Timer keeps running underneath) */}
      {activeModal === 'question_paper' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Question paper"
          data-testid="ugee-question-paper-modal"
          className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-4xl max-h-[86vh] bg-white border border-[#2F353B] flex flex-col overflow-hidden">
            <div className="bg-[#2F353B] text-white px-4 py-2.5 flex items-center justify-between shrink-0">
              <span className="text-[13.5px] font-bold">
                Question Paper: {activeSection} ({activeQuestions.length} Questions) — Read Only
              </span>
              <button
                type="button"
                aria-label="Close Question Paper modal"
                onClick={() => setActiveModal('none')}
                className="p-1 hover:bg-white/15 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-5 text-[13px]">
              {activeQuestions.map((q, idx) => (
                <div key={q.id} className="border-b border-[#E2E6EB] pb-4 space-y-2">
                  <div className="flex items-center justify-between text-[12px] font-bold text-[#1B3A5C]">
                    <span>
                      Q.{idx + 1} ({q.subject})
                    </span>
                    <span>
                      +{getQuestionMaxMarks(q, markingScheme)} / -
                      {getQuestionPenaltyMagnitude(q, markingScheme)}
                    </span>
                  </div>
                  {q.passage && (
                    <div className="bg-[#F7F9FC] border border-[#DCE3EC] p-3 text-[12.5px]">
                      {q.passageTitle && <div className="font-bold mb-1">{q.passageTitle}</div>}
                      <LatexRenderer text={q.passage} className="text-[12.5px]" />
                    </div>
                  )}
                  <LatexRenderer text={q.body} className="text-[13px]" />
                  {q.answerType === 'mcq' && (
                    <ol className="list-[upper-alpha] pl-5 space-y-1 text-[12.5px] text-[#333333]">
                      {q.options.map((opt) => (
                        <li key={opt.id}>
                          <LatexRenderer text={opt.text} className="inline text-[12.5px]" />
                        </li>
                      ))}
                    </ol>
                  )}
                </div>
              ))}
            </div>
            <div className="bg-[#F5F5F5] border-t border-[#D0D5DB] px-4 py-2.5 flex justify-end shrink-0">
              <button
                type="button"
                onClick={() => setActiveModal('none')}
                className="px-4 py-1.5 bg-[#337AB7] text-white text-[12.5px] font-bold border border-[#2E6DA4] cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* READ-ONLY INSTRUCTIONS MODAL (Timer keeps running underneath) */}
      {activeModal === 'instructions' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Exam instructions"
          data-testid="ugee-instructions-modal"
          className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-3xl max-h-[84vh] bg-white border border-[#2F353B] flex flex-col overflow-hidden">
            <div className="bg-[#2F353B] text-white px-4 py-2.5 flex items-center justify-between shrink-0">
              <span className="text-[13.5px] font-bold">Instructions (IIITH UGEE)</span>
              <button
                type="button"
                aria-label="Close Instructions modal"
                onClick={() => setActiveModal('none')}
                className="p-1 hover:bg-white/15 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 text-[13px] leading-[1.6] space-y-3">
              <p>
                <strong>Active Section:</strong> {activeSection} ({activeQuestions.length} Questions).
                Timer continues running while viewing instructions.
              </p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>SUPR: 40 MCQs, 60 minutes, +1 for correct, -0.25 for incorrect.</li>
                <li>REAP: 50 Questions, 120 minutes, +2 for correct, -0.5 for wrong MCQ, 0 negative for numerical items.</li>
                <li>
                  <strong>Save Rule:</strong> Always click <em>Save &amp; Next</em> or{' '}
                  <em>Mark for Review &amp; Next</em> before switching questions on the palette; otherwise your current selection is discarded.
                </li>
                <li>
                  <em>Answered &amp; Marked for Review</em> responses are graded; unanswered{' '}
                  <em>Marked for Review</em> questions receive 0 marks.
                </li>
              </ul>
            </div>
            <div className="bg-[#F5F5F5] border-t border-[#D0D5DB] px-4 py-2.5 flex items-center justify-between shrink-0">
              <button
                type="button"
                data-testid="ugee-exit-simulation-btn"
                onClick={onExit}
                className="px-3.5 py-1.5 bg-white hover:bg-[#FBEAEA] text-[#A94442] text-[12px] font-bold border border-[#D9534F] cursor-pointer"
              >
                Abandon Practice Sitting
              </button>
              <button
                type="button"
                onClick={() => setActiveModal('none')}
                className="px-4 py-1.5 bg-[#337AB7] text-white text-[12.5px] font-bold border border-[#2E6DA4] cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

interface QuestionInputAreaProps {
  question: Question;
  draftAnswer: string;
  onSelectOption: (val: string) => void;
  onNumpadKey: (key: VirtualNumpadKey) => void;
}

const QuestionInputArea: React.FC<QuestionInputAreaProps> = ({
  question,
  draftAnswer,
  onSelectOption,
  onNumpadKey,
}) => {
  if (question.answerType === 'mcq') {
    return (
      <div className="space-y-2.5 pt-1" role="radiogroup" aria-label={`Options for ${question.id}`}>
        {question.options.map((opt, idx) => {
          const isChecked = draftAnswer === opt.id;
          const letter = String.fromCharCode(65 + idx);
          return (
            <label
              key={opt.id}
              data-testid={`ugee-option-${letter}`}
              className={`flex items-start gap-3 px-3 py-2.5 border cursor-pointer ${
                isChecked
                  ? 'bg-[#EEF5FC] border-[#337AB7]'
                  : 'bg-[#FFFFFF] border-[#E0E4E8] hover:bg-[#F7F9FB]'
              }`}
            >
              <input
                type="radio"
                name={`ugee-mcq-${question.id}`}
                checked={isChecked}
                onChange={() => onSelectOption(opt.id)}
                className="mt-1 w-4 h-4 accent-[#337AB7] shrink-0 cursor-pointer"
              />
              <span className="font-bold text-[13px] text-[#333333] mt-0.5 shrink-0">{letter}.</span>
              <span className="text-[13.5px] text-[#111111] min-w-0 flex-1">
                <LatexRenderer text={opt.text} className="select-none text-[13.5px]" />
              </span>
            </label>
          );
        })}
      </div>
    );
  }

  // REAP Numerical Input + Classic TCS iON On-Screen Virtual Numpad
  const numpadRows: VirtualNumpadKey[][] = [
    ['7', '8', '9'],
    ['4', '5', '6'],
    ['1', '2', '3'],
    ['0', '.', '-'],
  ];

  return (
    <div className="space-y-3 pt-2" data-testid="ugee-virtual-numpad-container">
      <div className="space-y-1">
        <label htmlFor="ugee-numerical-display" className="block text-[12px] font-bold text-[#333333]">
          Enter Numerical Value (use on-screen keypad):
        </label>
        <input
          id="ugee-numerical-display"
          data-testid="ugee-numerical-input"
          type="text"
          readOnly
          value={draftAnswer}
          placeholder="Click keys below..."
          className="w-[240px] h-[34px] px-3 border border-[#8E9AA8] bg-[#FFFFFF] text-[15px] font-mono font-bold text-[#111111] focus:outline-none"
        />
      </div>

      {/* Classic TCS iON Virtual Numpad */}
      <div className="inline-block bg-[#EFEFEF] border border-[#B8B8B8] p-2.5 space-y-1.5">
        <button
          type="button"
          data-testid="ugee-numpad-Backspace"
          onClick={() => onNumpadKey('Backspace')}
          className="w-full py-1.5 bg-[#FFFFFF] hover:bg-[#E4E4E4] border border-[#AAAAAA] text-[12px] font-bold text-[#222222] cursor-pointer"
        >
          Backspace
        </button>

        <div className="grid grid-cols-3 gap-1.5 w-[210px]">
          {numpadRows.flat().map((key) => (
            <button
              key={key}
              type="button"
              data-testid={`ugee-numpad-${key}`}
              onClick={() => onNumpadKey(key)}
              className="h-[34px] bg-[#FFFFFF] hover:bg-[#E4E4E4] border border-[#AAAAAA] text-[14px] font-bold text-[#111111] cursor-pointer"
            >
              {key}
            </button>
          ))}
        </div>

        <button
          type="button"
          data-testid="ugee-numpad-ClearAll"
          onClick={() => onNumpadKey('Clear All')}
          className="w-full py-1.5 bg-[#FFFFFF] hover:bg-[#E4E4E4] border border-[#AAAAAA] text-[12px] font-bold text-[#222222] cursor-pointer"
        >
          Clear All
        </button>
      </div>
    </div>
  );
};

export default UgeeTcsIonEngine;

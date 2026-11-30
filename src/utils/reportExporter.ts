/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Attempt } from '../types';
import { DerivedAttemptAnalytics } from './analyticsEngine';

function escapeHtml(value: string | number | null | undefined): string {
  const str = value === null || value === undefined ? '' : String(value);
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatDuration(sec: number): string {
  const safe = Math.max(0, Math.round(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  if (m === 0) return `${s}s`;
  return `${m}m ${s.toString().padStart(2, '0')}s`;
}

function sanitizeFilename(raw: string): string {
  return (
    raw
      .replace(/[^a-zA-Z0-9._-]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 64) || 'Test_Analysis'
  );
}

/**
 * Generates a self-contained, zero-dependency, print-ready HTML analysis report.
 * Opens cleanly in any browser and supports 1-click "Print / Save as PDF" with clean print media rules.
 */
export function generateAnalysisReportHtml(
  analytics: DerivedAttemptAnalytics,
  attempt?: Pick<Attempt, 'startTime' | 'endTime'>
): string {
  const completedAt = new Date(attempt?.endTime || attempt?.startTime || Date.now());
  const dateLabel = completedAt.toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const isJee = analytics.examType === 'jee-main' && analytics.jeeProjection !== null;
  const jee = analytics.jeeProjection;
  const nonJee = analytics.nonJeeProjection;

  const projectionHeading = isJee
    ? 'Potential Percentile (JEE Main 2026 Atlas)'
    : escapeHtml(nonJee?.headlineLabel || `${analytics.examLabel} Standing`);
  const projectionValue = isJee && jee
    ? escapeHtml(jee.bandDisplay)
    : escapeHtml(nonJee?.headlineValue || `${analytics.scorePercentage.toFixed(1)}%`);
  const projectionDetail = isJee && jee
    ? `Mean: ${jee.meanPercentile.toFixed(2)}%ile · April equiv: ${jee.aprMeanPercentile.toFixed(2)}%ile · Est. AIR ${jee.estimatedAir.toLocaleString('en-IN')} (${escapeHtml(jee.admissionBenchmark)})`
    : escapeHtml(nonJee?.subtext || '');

  const subjectRowsHtml = analytics.subjects
    .map(
      (s) => `
      <tr>
        <td class="strong">${escapeHtml(s.subject)}</td>
        <td class="num strong">${s.score} <span class="muted">/${s.maxScore}</span></td>
        <td class="num">${s.attempted}/${s.totalQuestions}</td>
        <td class="num"><span class="ok">${s.correct}</span> / <span class="bad">${s.incorrect}</span></td>
        <td class="num">${s.accuracy.toFixed(1)}%</td>
        <td class="num">${formatDuration(s.activeTimeSeconds)}</td>
        ${
          isJee
            ? `<td class="num accent">${
                s.predictedSubjectPercentile !== null ? `${s.predictedSubjectPercentile.toFixed(1)}%` : '—'
              }</td>`
            : ''
        }
      </tr>`
    )
    .join('');

  const difficultyRowsHtml = analytics.difficultyBuckets
    .map(
      (d) => `
      <tr>
        <td class="strong">${escapeHtml(d.label)}</td>
        <td class="num">${d.total}</td>
        <td class="num"><span class="ok">${d.correct}</span> / <span class="bad">${d.incorrect}</span> / <span class="muted">${d.unattempted}</span></td>
        <td class="num strong">${d.killRate.toFixed(1)}%</td>
        <td class="num">${d.accuracy.toFixed(1)}%</td>
        <td class="num">${d.netMarks > 0 ? `+${d.netMarks}` : d.netMarks}</td>
        <td class="num">${d.avgTimeSeconds}s</td>
      </tr>`
    )
    .join('');

  const movementRowsHtml = analytics.subjectMovement
    .map(
      (m) => `
      <tr>
        <td class="num muted">#${m.order}</td>
        <td class="strong">${escapeHtml(m.subject)}</td>
        <td class="num">${m.startMinute.toFixed(1)}m – ${m.endMinute.toFixed(1)}m</td>
        <td class="num">${formatDuration(m.durationSeconds)}</td>
        <td class="num">${m.questionsVisited} / ${m.questionsAttempted}</td>
        <td class="num"><span class="ok">${m.correct}</span> / <span class="bad">${m.incorrect}</span></td>
        <td class="num strong">${m.netMarks > 0 ? `+${m.netMarks}` : m.netMarks}</td>
      </tr>`
    )
    .join('');

  const questionRowsHtml = analytics.questions
    .map((q) => {
      const statusCls =
        q.status === 'correct'
          ? 'ok'
          : q.status === 'incorrect'
            ? 'bad'
            : 'muted';
      const statusLabel =
        q.status === 'correct'
          ? 'Correct'
          : q.status === 'incorrect'
            ? 'Wrong'
            : q.status === 'pending'
              ? 'Pending'
              : 'Skipped';
      const marksLabel = q.earnedMarks > 0 ? `+${q.earnedMarks}` : String(q.earnedMarks);
      const exactSec = (q.activeTimeMs / 1000).toFixed(1);
      const overIdeal = q.activeTimeSeconds > q.idealTimeSeconds;
      const errLabel = q.errorTag ? q.errorTag.replace(/_/g, ' ') : '—';
      return `
      <tr>
        <td class="num strong">Q${q.questionNumber}</td>
        <td><strong>${escapeHtml(q.subject)}</strong> <span class="muted">· ${escapeHtml(q.topic)}</span></td>
        <td class="cap">${escapeHtml(q.difficulty === 'medium' ? 'Moderate' : q.difficulty)}</td>
        <td class="${statusCls} strong">${statusLabel}</td>
        <td class="num ${statusCls} strong">${marksLabel}</td>
        <td class="num ${overIdeal ? 'warn' : ''}">${exactSec}s <span class="muted">/ ${q.idealTimeSeconds}s</span></td>
        <td class="num">${q.visitCount}v · ${q.answerChangeCount}f</td>
        <td class="cap muted">${escapeHtml(q.quadrant.replace(/_/g, ' '))}</td>
        <td class="cap">${escapeHtml(errLabel)}</td>
      </tr>`;
    })
    .join('');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(analytics.testName)} — Test Analysis Report</title>
  <style>
    :root {
      --bg: #0e1117;
      --surface: #161c29;
      --surface-alt: #1b2231;
      --border: rgba(255, 255, 255, 0.1);
      --text: #f1f5f9;
      --muted: #94a3b8;
      --accent: #89b4fa;
      --teal: #5eead4;
      --ok: #34d399;
      --bad: #fb7185;
      --warn: #fbbf24;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 32px 20px 56px;
      background: var(--bg);
      color: var(--text);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, sans-serif;
      font-size: 13px;
      line-height: 1.5;
      -webkit-font-smoothing: antialiased;
    }
    .container { max-width: 1120px; margin: 0 auto; }
    header {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: flex-start;
      gap: 16px;
      padding-bottom: 20px;
      border-bottom: 1px solid var(--border);
      margin-bottom: 24px;
    }
    h1 { margin: 0; font-size: 22px; letter-spacing: -0.02em; }
    h2 { margin: 0 0 12px; font-size: 14px; letter-spacing: -0.01em; color: var(--text); }
    .meta { color: var(--muted); font-size: 12px; margin-top: 4px; }
    .print-btn {
      background: var(--accent);
      color: #0b101a;
      border: 0;
      border-radius: 8px;
      padding: 8px 14px;
      font-weight: 700;
      font-size: 12px;
      cursor: pointer;
    }
    .hero-grid {
      display: grid;
      grid-template-columns: 5fr 7fr;
      gap: 16px;
      margin-bottom: 16px;
    }
    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(6, 1fr);
      gap: 12px;
      margin-bottom: 24px;
    }
    .card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 18px;
    }
    .hero-teal {
      background: linear-gradient(125deg, #0b1922 0%, #0e2f36 55%, #135456 100%);
      border-color: rgba(94, 234, 212, 0.25);
    }
    .label {
      font-size: 10px;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: var(--muted);
      font-weight: 700;
    }
    .big-score {
      font-size: 42px;
      font-weight: 800;
      color: var(--accent);
      line-height: 1.05;
      margin-top: 10px;
      font-variant-numeric: tabular-nums;
    }
    .big-score span { font-size: 18px; color: var(--muted); font-weight: 500; }
    .big-teal {
      font-size: 38px;
      font-weight: 800;
      color: var(--teal);
      line-height: 1.05;
      margin-top: 10px;
      font-variant-numeric: tabular-nums;
    }
    .kpi-val {
      font-size: 20px;
      font-weight: 800;
      margin-top: 6px;
      font-variant-numeric: tabular-nums;
    }
    .section { margin-bottom: 24px; }
    .budget-bar {
      height: 12px;
      border-radius: 999px;
      overflow: hidden;
      display: flex;
      background: #0b0f17;
      margin: 10px 0 6px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-variant-numeric: tabular-nums;
      font-size: 12px;
    }
    th, td {
      padding: 8px 10px;
      text-align: left;
      border-bottom: 1px solid var(--border);
    }
    th {
      background: var(--surface-alt);
      color: var(--muted);
      font-weight: 600;
      font-size: 11px;
    }
    .num { text-align: right; font-variant-numeric: tabular-nums; }
    .strong { font-weight: 700; }
    .muted { color: var(--muted); }
    .ok { color: var(--ok); }
    .bad { color: var(--bad); }
    .warn { color: var(--warn); }
    .accent { color: var(--teal); }
    .cap { text-transform: capitalize; }
    footer {
      margin-top: 32px;
      padding-top: 16px;
      border-top: 1px solid var(--border);
      color: var(--muted);
      font-size: 11px;
      display: flex;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 8px;
    }
    @media (max-width: 820px) {
      .hero-grid { grid-template-columns: 1fr; }
      .kpi-grid { grid-template-columns: repeat(2, 1fr); }
    }
    @media print {
      :root {
        --bg: #ffffff;
        --surface: #ffffff;
        --surface-alt: #f8fafc;
        --border: #e2e8f0;
        --text: #0f172a;
        --muted: #475569;
        --accent: #1d4ed8;
        --teal: #0f766e;
        --ok: #047857;
        --bad: #be123c;
        --warn: #b45309;
      }
      body { padding: 0; background: #fff; color: #0f172a; }
      .hero-teal { background: #f0fdfa; border-color: #99f6e4; }
      .print-btn { display: none; }
      .card { break-inside: avoid; }
    }
  </style>
</head>
<body>
  <div class="container">
    <header>
      <div>
        <h1>${escapeHtml(analytics.testName)}</h1>
        <div class="meta">
          Candidate: <strong>${escapeHtml(analytics.candidateName)}</strong> ·
          Exam: <strong>${escapeHtml(analytics.examLabel)}</strong> (${analytics.durationMinutes} min) ·
          Generated: ${escapeHtml(dateLabel)}
        </div>
      </div>
      <button class="print-btn" onclick="window.print()">Print / Save as PDF</button>
    </header>

    <div class="hero-grid">
      <div class="card">
        <div class="label">Overall Reconciled Score</div>
        <div class="big-score">${analytics.totalScore} <span>/${analytics.maxScore}</span></div>
        <div class="meta">
          ${analytics.scorePercentage.toFixed(1)}% score · Positive +${analytics.positiveScore} − Negative ${analytics.marksLost}
        </div>
      </div>
      <div class="card hero-teal">
        <div class="label" style="color: var(--teal);">${projectionHeading}</div>
        <div class="big-teal">${projectionValue}</div>
        <div class="meta" style="color: var(--text); opacity: 0.9;">${projectionDetail}</div>
      </div>
    </div>

    <div class="kpi-grid">
      <div class="card">
        <div class="label">Attempted</div>
        <div class="kpi-val">${analytics.attempted}/${analytics.totalQuestions}</div>
        <div class="meta">${analytics.unattempted} skipped</div>
      </div>
      <div class="card">
        <div class="label">Correct / Wrong</div>
        <div class="kpi-val"><span class="ok">${analytics.correct}</span> / <span class="bad">${analytics.incorrect}</span></div>
        <div class="meta">${analytics.evaluatedAttempted} evaluated</div>
      </div>
      <div class="card">
        <div class="label">Accuracy</div>
        <div class="kpi-val">${analytics.accuracy.toFixed(2)}%</div>
        <div class="meta">${analytics.quadrants.perfect} perfect Qs</div>
      </div>
      <div class="card">
        <div class="label">Active Time</div>
        <div class="kpi-val">${formatDuration(analytics.totalActiveTimeSeconds)}</div>
        <div class="meta">${(analytics.totalActiveTimeMs / 1000).toFixed(1)}s exact</div>
      </div>
      <div class="card">
        <div class="label">Avg / Attempted</div>
        <div class="kpi-val">${analytics.avgTimePerAttemptedSeconds}s</div>
        <div class="meta">Ideal mod: ${analytics.moderateIdealTimeSeconds}s</div>
      </div>
      <div class="card">
        <div class="label">Tab Switches</div>
        <div class="kpi-val">${analytics.tabSwitchCount}</div>
        <div class="meta">${analytics.subjectSwitchCount} subj switches</div>
      </div>
    </div>

    <div class="section card">
      <h2>Active Time Budget Allocation</h2>
      <div class="meta">
        Correct: <strong class="ok">${formatDuration(analytics.timeOnCorrectSeconds)} (${analytics.timeBudgetPct.correct}%)</strong> ·
        Incorrect: <strong class="bad">${formatDuration(analytics.timeOnIncorrectSeconds)} (${analytics.timeBudgetPct.incorrect}%)</strong> ·
        Unattempted: <strong>${formatDuration(analytics.timeOnUnattemptedSeconds)} (${analytics.timeBudgetPct.unattempted}%)</strong>
      </div>
      <div class="budget-bar">
        <div style="width:${analytics.timeBudgetPct.correct}%;background:#34d399;"></div>
        <div style="width:${analytics.timeBudgetPct.incorrect}%;background:#fb7185;"></div>
        <div style="width:${analytics.timeBudgetPct.unattempted}%;background:#64748b;"></div>
      </div>
    </div>

    <div class="section card">
      <h2>Subject-Wise Performance Summary</h2>
      <table>
        <thead>
          <tr>
            <th>Subject</th>
            <th class="num">Score</th>
            <th class="num">Attempted</th>
            <th class="num">Correct / Wrong</th>
            <th class="num">Accuracy</th>
            <th class="num">Active Time</th>
            ${isJee ? '<th class="num">Est. Subj %ile</th>' : ''}
          </tr>
        </thead>
        <tbody>${subjectRowsHtml}</tbody>
      </table>
    </div>

    <div class="section card">
      <h2>Difficulty Breakdown</h2>
      <table>
        <thead>
          <tr>
            <th>Tier</th>
            <th class="num">Questions</th>
            <th class="num">C / W / Sk</th>
            <th class="num">Kill Rate</th>
            <th class="num">Accuracy</th>
            <th class="num">Net Marks</th>
            <th class="num">Avg Time</th>
          </tr>
        </thead>
        <tbody>${difficultyRowsHtml}</tbody>
      </table>
    </div>

    <div class="section card">
      <h2>Chronological Subject Movement (${analytics.subjectMovement.length} Stints)</h2>
      <table>
        <thead>
          <tr>
            <th class="num">Stint</th>
            <th>Subject</th>
            <th class="num">Active Window</th>
            <th class="num">Active Duration</th>
            <th class="num">Visited / Att.</th>
            <th class="num">C / W</th>
            <th class="num">Net Marks</th>
          </tr>
        </thead>
        <tbody>${movementRowsHtml}</tbody>
      </table>
    </div>

    <div class="section card">
      <h2>Question-by-Question Telemetry &amp; Diagnostic Log (${analytics.questions.length} Questions)</h2>
      <table>
        <thead>
          <tr>
            <th class="num">Q#</th>
            <th>Subject · Topic</th>
            <th>Difficulty</th>
            <th>Status</th>
            <th class="num">Marks</th>
            <th class="num">Active / Ideal</th>
            <th class="num">Visits / Flips</th>
            <th>Quadrant</th>
            <th>Error Tag</th>
          </tr>
        </thead>
        <tbody>${questionRowsHtml}</tbody>
      </table>
    </div>

    <footer>
      <span>Generated by JEE CBT Atlas · 100% reconciled against raw CBT event telemetry</span>
      <span>Tip: Click "Print / Save as PDF" above to archive as a PDF document.</span>
    </footer>
  </div>
</body>
</html>`;
}

/**
 * Downloads the generated self-contained HTML report to the user's device.
 */
export function downloadAnalysisReport(
  analytics: DerivedAttemptAnalytics,
  attempt?: Pick<Attempt, 'startTime' | 'endTime'>
): string {
  const html = generateAnalysisReportHtml(analytics, attempt);
  const datePart = new Date(attempt?.endTime || attempt?.startTime || Date.now())
    .toISOString()
    .split('T')[0];
  const filename = `${sanitizeFilename(analytics.testName)}_Analysis_${datePart}.html`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return filename;
}

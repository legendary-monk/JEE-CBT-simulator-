<div align="center">

# JEE CBT Simulator & Analytics Atlas

**A fast, local-first Computer-Based Test (CBT) simulator for JEE Main, JEE Advanced, BITSAT, KCET, IIITH UGEE, and custom LaTeX exams — complete with KaTeX rendering and deep post-test analytics.**

![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-6-646CFF?style=flat-square&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![KaTeX](https://img.shields.io/badge/Math-KaTeX-329894?style=flat-square)
![Storage](https://img.shields.io/badge/Persistence-IndexedDB-orange?style=flat-square)
![PWA](https://img.shields.io/badge/Offline-PWA-5A0FC8?style=flat-square)

<br />

<img src="./assets/feynman-chalkboard-banner.jpg" alt="Feynman-inspired illustration of a physicist solving calculus and quantum diagrams on a chalkboard" width="100%" />

> *"What I cannot create, I do not understand."* — Richard P. Feynman

</div>

---

## Highlights

- **Authentic CBT Exam Engines**
  - Standard NTA-style CBT engine for **JEE Main**, **JEE Advanced**, **BITSAT**, **KCET**, and **Custom** mocks with Save & Next, Mark for Review, Clear Response, virtual numpad / numerical inputs, question paper view, instructions modal, pause/resume, and multi-tab conflict protection.
  - Dedicated **TCS iON–style IIITH UGEE Engine** with strict timed **SUPR** (60 min) → **REAP** (120 min) partitioning, palette glyph states, and automatic transition handling.
- **10 Built-in Full-Length Past Papers (1,076 Questions)** — ready to launch immediately from IndexedDB with zero setup lag.
- **Strict LaTeX / KaTeX Authoring Pipeline** — upload `.tex` files or paste raw LaTeX with live validation for missing answer keys, unbalanced braces, duplicate IDs, scientific notation, and numerical tolerances. Includes a built-in **PDF → LaTeX Prompt Generator** modal for converting mock PDFs with any LLM.
- **Comprehensive Post-Test Analytics** —
  - **Overview** & 2026 JEE Main shift-matrix percentile estimator
  - **Cross-Attempt Trajectory** across repeated attempts and papers
  - **Performance Analysis** with interactive Question Inspector & error tagging
  - **Score Potential Simulator** (what-if recovery for silly errors, overtime wrong answers, and skipped easy questions)
  - **Attempt Analysis** scatter plot (Perfect / Overtime Correct / Wasted / Overtime Wrong / Confused / Skipped)
  - **Time Analysis**, **Difficulty Breakdown**, and **Subject Movement** stint tracking
  - Full **Attempt Review** with subjective self-grading and HTML report export (XSS-escaped)
- **Local-First, Private & Offline-Ready** — all tests, attempts, and telemetry stay in your browser's **IndexedDB**, with one-click JSON backup/restore, service-worker offline caching, `Cmd/Ctrl + K` Command Palette, and zero-FOUC adaptive light/dark Liquid Glass UI.

---

## Built-in Exam Blueprints

| Exam | Built-in Papers | Questions / Paper | Total Questions |
| :--- | :--- | :---: | :---: |
| **JEE Main** | 2024 (27 Jan S1), 2023 (6 Apr S1) | 75 | 150 |
| **BITSAT** | 2024 Session 1, 2023 Session 1 | 142 *(130 + 12 Bonus)* | 284 |
| **KCET** | 2024 Official, 2023 Official | 180 *(60 P + 60 C + 60 M)* | 360 |
| **JEE Advanced** | 2024 Paper 1, 2023 Paper 1 | 51 | 102 |
| **IIITH UGEE** | 2025 Full Paper, 2024 Full Paper | 90 *(40 SUPR + 50 REAP)* | 180 |
| **Total** | **10 full-length papers** | — | **1,076** |

---

## Quick Start

### Prerequisites
- **Node.js 18+** (or 22 LTS recommended)

### Install & Run

```bash
git clone https://github.com/legendary-monk/JEE-CBT-simulator-.git
cd JEE-CBT-simulator-
npm install
npm run dev
```

Open the local URL printed by Vite (defaults to `http://localhost:3000`).

### Useful Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start Vite dev server on port `3000` |
| `npm run build` | Build production bundle into `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run TypeScript typecheck (`tsc --noEmit`) |
| `npx tsx --test src/utils/*.test.ts` | Run the unit test suite (`node:test`) |
| `npm run clean` | Remove `dist/` build artifacts |

> **Tip:** Press `Cmd + K` (macOS) or `Ctrl + K` (Windows/Linux) anywhere in the app to open the Command Palette for quick navigation, backups, and prompt generation.

---

## Custom LaTeX Paper Format

Upload a `.tex` file or paste directly in the **Test Arena**. The parser validates math syntax, braces, answer keys, and marking config before launch:

```latex
\begin{examconfig}
\title{JEE Main 2027 Part Test — PCM}
\examtype{jee-main}
\duration{180}
\mcqpositive{4}
\mcqnegative{-1}
\numericalpositive{4}
\numericalnegative{-1}
\end{examconfig}

\begin{quizquestion}{Q1}
\subject{Physics}
\topic{Electrostatics: Neutral Point}
\section{Section A}
\answertype{mcq}
\difficulty{easy}
\marks{4}
Consider two point charges of equal magnitude and opposite sign separated by a certain distance. The neutral point due to them:
\correctoption{Does not exist}
\option{Will be midway between them}
\option{Lies on the perpendicular bisector of the line joining the two}
\option{Will be closer to the negative charge}
\solution{For equal and opposite charges, electric fields along the joining line either add up (between them) or cannot cancel in magnitude (outside them).}
\end{quizquestion}
```

Numerical questions also support `\tolerance{...}` (including scientific notation and `\pm`, e.g. `\tolerance{\pm 0.05}`).

---

## Project Structure

```text
├── assets/
│   └── feynman-chalkboard-banner.jpg   # README hero illustration
├── public/
│   ├── icon.svg
│   ├── manifest.json                   # PWA manifest
│   └── sw.js                           # Offline service worker
├── src/
│   ├── components/
│   │   ├── CbtExamEngine.tsx           # Standard CBT exam runner
│   │   ├── UgeeTcsIonEngine.tsx        # Timed SUPR/REAP TCS iON engine
│   │   ├── ExamTimer.tsx               # Drift-resistant countdown timer
│   │   ├── AnalyticsDashboard.tsx      # Dashboard shell & attempt switcher
│   │   ├── AttemptReview.tsx           # Review, error tagging & self-grading
│   │   ├── UploadManager.tsx           # Test Arena, .tex upload & live validation
│   │   ├── PromptGeneratorModal.tsx    # PDF → LaTeX LLM prompt builder
│   │   ├── LatexRenderer.tsx           # Safe KaTeX rendering engine
│   │   ├── CommandPalette.tsx          # Cmd/Ctrl+K quick actions
│   │   ├── analytics/                  # Overview, Trajectory, Time, Potential views
│   │   └── liquid-glass/               # Adaptive glass UI primitives & controls
│   ├── data/
│   │   ├── papers/                     # 10 built-in full-length past papers
│   │   ├── jeeAtlasData.ts             # Exam presets & 2026 shift benchmark data
│   │   ├── pastPapers.ts               # Paper registry & seeding helper
│   │   ├── promptGenerator.ts          # Prompt template builder
│   │   └── sampleTex.ts                # Ready-to-try sample mock
│   ├── hooks/
│   │   └── useSystemAppearance.ts      # Live system light/dark sync
│   ├── utils/                          # Core engines, parsers, exporters & tests
│   ├── db.ts                           # IndexedDB persistence & backup/restore
│   ├── types.ts                        # Shared TypeScript interfaces
│   └── App.tsx                         # Root workspace shell
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

---

## Tech Stack

- **UI & Motion:** React 19, Tailwind CSS v4, `@base-ui/react`, `motion`, `lucide-react`
- **Math Rendering:** KaTeX
- **Charts & Analytics:** Recharts
- **Local Storage:** IndexedDB via `idb`
- **Build & Test:** Vite 6, TypeScript 5.8, `tsx` + `node:test`

---

## Note on the Hero Artwork

The banner at the top is an original Feynman-inspired chalkboard illustration created for this README (`assets/feynman-chalkboard-banner.jpg`).

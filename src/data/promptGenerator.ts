/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ExamPreset } from '../types';
import { EXAM_PRESETS } from './jeeAtlasData';

export interface PromptGeneratorOptions {
  examPreset: ExamPreset;
  customDurationMinutes?: number;
  customMcqPos?: number;
  customMcqNeg?: number;
  customNumPos?: number;
  customNumNeg?: number;
  includeDifficultyTags: boolean;
  includeSolutions: boolean;
  includeBonusSection: boolean;
  paperTitleHint: string;
}

/**
 * Generates a strict, one-shot, anti-hallucination prompt that students can copy and paste
 * alongside any coaching test PDF (Allen, FIITJEE, Resonance, PW, MathonGo, BITSAT, KCET)
 * into an AI model to produce LaTeX guaranteed to parse cleanly into this CBT portal.
 */
export function buildPdfToLatexPrompt(opts: PromptGeneratorOptions): string {
  const preset = EXAM_PRESETS[opts.examPreset];
  const duration =
    opts.examPreset === 'custom' && opts.customDurationMinutes
      ? opts.customDurationMinutes
      : preset.config.durationMinutes;
  const mcqPos =
    opts.examPreset === 'custom' && opts.customMcqPos !== undefined
      ? opts.customMcqPos
      : preset.markingScheme.mcqPositive;
  const mcqNeg =
    opts.examPreset === 'custom' && opts.customMcqNeg !== undefined
      ? opts.customMcqNeg
      : preset.markingScheme.mcqNegative;
  const numPos =
    opts.examPreset === 'custom' && opts.customNumPos !== undefined
      ? opts.customNumPos
      : preset.markingScheme.numericalPositive;
  const numNeg =
    opts.examPreset === 'custom' && opts.customNumNeg !== undefined
      ? opts.customNumNeg
      : preset.markingScheme.numericalNegative;

  const bonusLine =
    opts.includeBonusSection || preset.config.hasBonusSection
      ? `\n\\bonusquestions{${preset.config.bonusQuestionCount || 12}}\n\\bonuspositive{${preset.markingScheme.bonusPositive ?? mcqPos}}\n\\bonusnegative{${preset.markingScheme.bonusNegative ?? mcqNeg}}`
      : '';

  const difficultyRule = opts.includeDifficultyTags
    ? `   - Always include \\difficulty{easy}, \\difficulty{medium}, or \\difficulty{hard} based on actual problem complexity.`
    : `   - Include \\difficulty{easy|medium|hard} if indicated in the paper, otherwise estimate fairly.`;

  const solutionRule = opts.includeSolutions
    ? `   - Include a concise step-by-step \\solution{...} inside every question block (only using facts from the PDF or mathematically verified derivations).`
    : `   - Omit \\solution{...} unless the PDF explicitly includes a solution key.`;

  const bonusInstruction =
    opts.includeBonusSection || preset.config.hasBonusSection
      ? `\n6. BONUS QUESTIONS: Mark bonus questions with \\section{Bonus} and \\bonus{true} inside their \\begin{quizquestion} block.`
      : '';

  const ugeeInstruction =
    opts.examPreset === 'ugee'
      ? `\n6. UGEE SECTIONS & PASSAGES: Use \\section{SUPR} with \\marks{1} and \\negativemarks{-0.25} for Section 1 (40 MCQs), and \\section{REAP} with \\marks{2} and \\negativemarks{-0.5} (or \\negativemarks{0} for numericals) for Section 2 (50 Qs). For REAP comprehension/linguistics/DI sets, attach \\passagetitle{...} and \\passage{...} inside each linked question.`
      : '';

  return `You are a strict, zero-hallucination LaTeX exam compiler converting the attached ${preset.label} test PDF/images into a single clean .tex code block for an automated Computer-Based Test (CBT) engine.

=== STRICT ANTI-HALLUCINATION & ACCURACY RULES ===
1. TRANSCRIBE VERBATIM: Convert EVERY question, equation, chemical formula, matrix, and option exactly as written in the attached PDF. Do NOT invent, paraphrase, summarize, or skip any question.
2. NEVER HALLUCINATE MISSING ANSWERS OR DIAGRAMS:
   - If the PDF contains an answer key (at the end or inline), map each question's exact correct option or numerical value.
   - If a question's answer key is NOT present in the PDF, solve it carefully step-by-step internally to verify before marking \\correctoption / \\correctvalue, and add a LaTeX comment \`% [VERIFY ANSWER]\` right above that question.
   - If a question depends on a visual diagram/graph that cannot be written as pure LaTeX text, describe the diagram accurately in bracketed text inside the question body (e.g., "[Diagram: Block of mass m on 30° incline connected via pulley to mass 2m]") — NEVER fabricate numbers not shown in the figure.
3. EXACT COMPILER SCHEMA (DO NOT DEVIATE):
   - Output ONLY a single fenced \`\`\`latex ... \`\`\` block containing the \\begin{examconfig} header followed by all \\begin{quizquestion}{Q1} ... \\end{quizquestion} blocks. No conversational filler before or after.
   - Do NOT wrap the output in \\documentclass, \\begin{document}, or \\usepackage preamble.
   - Every opening brace \`{\` MUST have a matching closing brace \`}\`. Escape literal percent signs as \`\\%\` and literal underscores in plain text as \`\\_\`.
   - Wrap all inline math in \`$ ... $\` and display equations in \`\\[ ... \\]\`. Use standard KaTeX-compatible commands only (\\frac, \\sqrt, \\text, \\begin{vmatrix}, \\begin{pmatrix}, \\begin{cases}, \\vec, \\hat, \\mu, \\Delta, \\rightarrow). Do NOT use TikZ, \\chemfig, or custom macros.
4. QUESTION STRUCTURE RULES:
   - Unique sequential IDs: Q1, Q2, Q3, ...
   - \\subject{...} must use consistent subject names (${preset.subjectsHint}).
   - \\topic{Chapter: Sub-topic} (e.g., \`Electrostatics: Gauss Law\`, \`Coordination Compounds: CFT\`).
   - \\section{Section A} for MCQs and \\section{Section B} for Numericals (or \\section{SUPR} / \\section{REAP} for UGEE).
   - \\answertype{mcq} or \\answertype{numerical} (mandatory for every question).
   - For MCQs: provide EXACTLY 4 options in their original A, B, C, D order. Mark the ONE correct choice using \`\\correctoption{...}\` and the other 3 using \`\\option{...}\`. Do NOT list a 5th separate \`\\correctoption{B}\` tag — mark the correct option directly in place!
   - For Numericals: include \`\\correctvalue{numeric_value}\` (plain number or scientific notation like \`1.5e-3\`, NO units inside \\correctvalue) and \`\\tolerance{0.01}\` (or \`0\` for exact integers).
${difficultyRule}
${solutionRule}${bonusInstruction}${ugeeInstruction}

=== REQUIRED OUTPUT TEMPLATE ===
\`\`\`latex
\\begin{examconfig}
\\title{${opts.paperTitleHint || `${preset.label} Practice Paper`}}
\\examtype{${opts.examPreset}}
\\duration{${duration}}
\\mcqpositive{${mcqPos}}
\\mcqnegative{${mcqNeg}}
\\numericalpositive{${numPos}}
\\numericalnegative{${numNeg}}${bonusLine}
\\end{examconfig}

\\begin{quizquestion}{Q1}
\\subject{Physics}
\\topic{Electrostatics: Gauss Law}
\\section{Section A}
\\answertype{mcq}
\\difficulty{medium}
\\marks{${mcqPos}}
A point charge $q$ is placed at the centre of a cube of side $a$. The electric flux linked with one face of the cube is:
\\option{$\\frac{q}{\\varepsilon_0}$}
\\correctoption{$\\frac{q}{6\\varepsilon_0}$}
\\option{$\\frac{q}{4\\varepsilon_0}$}
\\option{$\\frac{q}{8\\varepsilon_0}$}${opts.includeSolutions ? '\n\\solution{By Gauss Law, total flux through all 6 faces is $\\frac{q}{\\varepsilon_0}$. By symmetry, flux through one face is $\\frac{q}{6\\varepsilon_0}$.}' : ''}
\\end{quizquestion}

\\begin{quizquestion}{Q2}
\\subject{Mathematics}
\\topic{Definite Integration: King's Rule}
\\section{Section B}
\\answertype{numerical}
\\difficulty{hard}
\\marks{${numPos}}
Evaluate the definite integral $I = \\int_{0}^{\\pi/2} \\frac{\\sin^3 x}{\\sin^3 x + \\cos^3 x} \\, dx$. Find the value of $\\frac{4I}{\\pi}$.
\\correctvalue{1}
\\tolerance{0}${opts.includeSolutions ? '\n\\solution{Using King\'s Rule, $I = \\frac{\\pi}{4}$, hence $\\frac{4I}{\\pi} = 1$.}' : ''}
\\end{quizquestion}
\`\`\`

Now convert ALL questions from the attached PDF strictly following this schema.`;
}

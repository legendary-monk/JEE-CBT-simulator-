import test from 'node:test';
import assert from 'node:assert/strict';
import { parseTexFile, parseScientificNumber, isNumericalMatch } from './latexParser';

test('parses complex nested LaTeX with matrices, fractions, comments containing braces, and examconfig', () => {
  const tex = `
% Header comment with stray { brace that must be ignored
\\begin{examconfig}
\\title{BITSAT Full Mock 01}
\\examtype{bitsat}
\\duration{180}
\\mcqpositive{3}
\\mcqnegative{-1}
\\bonusquestions{12}
\\end{examconfig}

\\begin{quizquestion}{Q1}
\\subject{Mathematics}
\\topic{Matrices: Determinants}
\\answertype{mcq}
\\difficulty{hard}
\\marks{3}
% Comment with { unbalanced brace inside question block
Consider $M = \\begin{vmatrix} 1 & 2 \\\\ 3 & 4 \\end{vmatrix}$ and $\\text{option}$ is a word in the text. Find $\\frac{\\sqrt{x^2+1}}{2}$.
\\option{$\\begin{cases} 1 & x > 0 \\\\ 0 & x \\le 0 \\end{cases}$}
\\correctoption{$-2$}
\\option{$\\frac{\\alpha + \\beta}{2}$}
\\option{$0$}
\\end{quizquestion}

\\begin{quizquestion}{Q2}
\\subject{Physics}
\\topic{Kinematics}
\\answertype{numerical}
\\difficulty{easy}
\\section{Section B}
A particle moves with speed $1.5 \\times 10^{-3}\\ \\text{m/s}$.
\\correctvalue{1.5e-3}
\\tolerance{0.0001}
\\end{quizquestion}
`;

  const result = parseTexFile(tex);
  assert.equal(result.errors.length, 0, `Unexpected errors: ${result.errors.join('; ')}`);
  assert.equal(result.title, 'BITSAT Full Mock 01');
  assert.equal(result.examConfig?.examType, 'bitsat');
  assert.equal(result.examConfig?.durationMinutes, 180);
  assert.equal(result.examConfig?.hasBonusSection, true);
  assert.equal(result.markingScheme?.mcqPositive, 3);
  assert.equal(result.markingScheme?.mcqNegative, -1);

  assert.equal(result.questions.length, 2);
  const q1 = result.questions[0];
  assert.equal(q1.options.length, 4);
  assert.equal(q1.correctOptionId, 'Q1-opt-1');
  assert.equal(q1.difficulty, 'hard');
  assert.ok(q1.body.includes('\\text{option}'));

  const q2 = result.questions[1];
  assert.equal(q2.answerType, 'numerical');
  assert.equal(q2.correctValue, 0.0015);
  assert.equal(q2.tolerance, 0.0001);
});

test('handles separate letter \\correctoption{B} without creating a phantom 5th option', () => {
  const tex = `
\\begin{quizquestion}{Q1}
\\subject{Chemistry}
\\topic{GOC}
\\answertype{mcq}
Which compound is aromatic?
\\option{Cyclobutadiene}
\\option{Benzene}
\\option{Cyclooctatetraene}
\\option{Cyclohexane}
\\correctoption{B}
\\end{quizquestion}
`;
  const result = parseTexFile(tex);
  assert.equal(result.errors.length, 0);
  assert.equal(result.questions.length, 1);
  assert.equal(result.questions[0].options.length, 4);
  assert.equal(result.questions[0].correctOptionId, 'Q1-opt-1');
  assert.equal(result.questions[0].options[1].text, 'Benzene');
});

test('never fails silently: surfaces clear pre-test errors for missing answer keys, unbalanced braces, and duplicate IDs', () => {
  const malformed = `
\\begin{quizquestion}{Q1}
\\subject{Physics}
\\answertype{mcq}
Missing correct option key!
\\option{10}
\\option{20}
\\option{30}
\\option{40}
\\end{quizquestion}

\\begin{quizquestion}{Q2}
\\subject{Physics}
\\answertype{mcq}
Unbalanced brace $\\frac{1}{2$
\\option{1}
\\correctoption{2}
\\end{quizquestion}

\\begin{quizquestion}{Q1}
\\subject{Maths}
\\answertype{numerical}
Duplicate ID!
\\correctvalue{5}
\\end{quizquestion}
`;
  const result = parseTexFile(malformed);
  assert.ok(result.errors.length >= 3, `Expected at least 3 errors, got ${result.errors.length}`);
  assert.ok(result.errors.some((e) => e.includes('missing a \\correctoption')));
  assert.ok(result.errors.some((e) => e.includes('unbalanced curly braces')));
  assert.ok(result.errors.some((e) => e.includes("Duplicate question ID 'Q1'")));
});

test('parses scientific notation and checks numerical match with tolerance', () => {
  assert.equal(parseScientificNumber('1.5 \\times 10^{-3}'), 0.0015);
  assert.equal(parseScientificNumber('-4/9'), -4 / 9);
  assert.equal(isNumericalMatch('1.52e-3', 0.0015, 0.00005), true);
  assert.equal(isNumericalMatch('1.6e-3', 0.0015, 0.00005), false);
});

import { REAL_PAST_PAPERS } from '../data/pastPapers';

test('all 8 real past papers (2 per exam) compile cleanly with zero errors and valid KaTeX', () => {
  assert.equal(REAL_PAST_PAPERS.length, 8);

  const countsByExam: Record<string, number> = {};
  for (const seed of REAL_PAST_PAPERS) {
    countsByExam[seed.examPreset] = (countsByExam[seed.examPreset] || 0) + 1;
    const parsed = parseTexFile(seed.tex);

    assert.equal(
      parsed.errors.length,
      0,
      `Paper ${seed.id} had parse errors: ${parsed.errors.join(' | ')}`
    );
    assert.ok(
      parsed.questions.length >= 12,
      `Paper ${seed.id} expected >= 12 questions, got ${parsed.questions.length}`
    );
    assert.equal(
      parsed.examConfig?.examType,
      seed.examPreset,
      `Paper ${seed.id} examType mismatch`
    );

    if (seed.examPreset === 'bitsat') {
      assert.equal(parsed.examConfig?.hasBonusSection, true, `${seed.id} should enable BITSAT bonus section`);
      assert.ok(
        parsed.questions.some((q) => q.isBonus),
        `${seed.id} should contain bonus questions`
      );
    }
    if (seed.examPreset === 'kcet') {
      assert.equal(parsed.markingScheme?.mcqNegative, 0, `${seed.id} KCET must have 0 negative marking`);
    }
  }

  assert.equal(countsByExam['jee-main'], 2);
  assert.equal(countsByExam['bitsat'], 2);
  assert.equal(countsByExam['kcet'], 2);
  assert.equal(countsByExam['jee-advanced'], 2);
});


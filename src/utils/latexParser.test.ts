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

import { FULL_PAST_PAPERS, serializeTestToTex } from '../data/pastPapers';

test('all 10 full-length past papers (1,076 Qs total) match official blueprints, have unique questions, and compile with zero LaTeX/KaTeX errors', () => {
  assert.equal(FULL_PAST_PAPERS.length, 10);

  const expectedCounts: Record<string, number> = {
    'past-jee-main-2024-27s1': 75,
    'past-jee-main-2023-06apr-s1': 75,
    'past-bitsat-2024-s1': 142,
    'past-bitsat-2023-s1': 142,
    'past-kcet-2024': 180,
    'past-kcet-2023': 180,
    'past-jee-adv-2024-p1': 51,
    'past-jee-adv-2023-p1': 51,
    'past-ugee-2025': 90,
    'past-ugee-2024': 90,
  };

  let grandTotal = 0;
  const countsByExam: Record<string, number> = {};

  for (const paper of FULL_PAST_PAPERS) {
    const preset = paper.examConfig?.examType || 'custom';
    countsByExam[preset] = (countsByExam[preset] || 0) + 1;
    grandTotal += paper.questions.length;

    assert.equal(
      paper.questions.length,
      expectedCounts[paper.id],
      `Paper ${paper.id} expected ${expectedCounts[paper.id]} Qs, got ${paper.questions.length}`
    );

    // Ensure zero duplicate question stems inside any paper
    const uniqueBodies = new Set(paper.questions.map((q) => q.body.trim()));
    assert.equal(
      uniqueBodies.size,
      paper.questions.length,
      `Paper ${paper.id} contains duplicate question stems`
    );

    // Subject & section invariants
    if (preset === 'jee-main') {
      assert.equal(paper.questions.filter((q) => q.subject === 'Physics').length, 25);
      assert.equal(paper.questions.filter((q) => q.subject === 'Chemistry').length, 25);
      assert.equal(paper.questions.filter((q) => q.subject === 'Mathematics').length, 25);
      assert.equal(paper.questions.filter((q) => q.answerType === 'numerical').length, 15);
    } else if (preset === 'jee-advanced') {
      assert.equal(paper.questions.filter((q) => q.subject === 'Physics').length, 17);
      assert.equal(paper.questions.filter((q) => q.subject === 'Chemistry').length, 17);
      assert.equal(paper.questions.filter((q) => q.subject === 'Mathematics').length, 17);
      assert.equal(paper.questions.filter((q) => q.answerType === 'numerical').length, 18);
    } else if (preset === 'bitsat') {
      assert.equal(paper.examConfig?.hasBonusSection, true);
      assert.equal(paper.questions.filter((q) => q.isBonus).length, 12);
      assert.equal(paper.questions.filter((q) => !q.isBonus).length, 130);
    } else if (preset === 'kcet') {
      assert.equal(paper.defaultMarkingScheme?.mcqNegative, 0);
      assert.equal(paper.questions.filter((q) => q.subject === 'Physics').length, 60);
      assert.equal(paper.questions.filter((q) => q.subject === 'Chemistry').length, 60);
      assert.equal(paper.questions.filter((q) => q.subject === 'Mathematics').length, 60);
    } else if (preset === 'ugee') {
      const supr = paper.questions.filter((q) => q.section === 'SUPR');
      const reap = paper.questions.filter((q) => q.section === 'REAP');
      assert.equal(supr.length, 40, `Paper ${paper.id} expected 40 SUPR Qs`);
      assert.equal(reap.length, 50, `Paper ${paper.id} expected 50 REAP Qs`);
      assert.ok(
        reap.filter((q) => Boolean(q.passage)).length >= 30,
        `Paper ${paper.id} expected >= 30 passage-linked REAP Qs`
      );
      assert.ok(
        reap.filter((q) => q.answerType === 'numerical').length >= 3,
        `Paper ${paper.id} expected >= 3 numerical REAP Qs`
      );
    }

    // Round-trip strict LaTeX + KaTeX syntax compilation on ALL 1,076 questions
    const tex = serializeTestToTex(paper);
    const parsed = parseTexFile(tex);
    assert.equal(
      parsed.errors.length,
      0,
      `Paper ${paper.id} failed LaTeX/KaTeX strict parse: ${parsed.errors.slice(0, 5).join(' | ')}`
    );
    assert.equal(
      parsed.questions.length,
      paper.questions.length,
      `Round-trip question count mismatch on ${paper.id}`
    );
  }

  assert.equal(grandTotal, 1076);
  assert.equal(countsByExam['jee-main'], 2);
  assert.equal(countsByExam['bitsat'], 2);
  assert.equal(countsByExam['kcet'], 2);
  assert.equal(countsByExam['jee-advanced'], 2);
  assert.equal(countsByExam['ugee'], 2);
});




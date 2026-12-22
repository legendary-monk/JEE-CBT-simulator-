/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import katex from 'katex';
import {
  AnswerType,
  DifficultyLevel,
  ExamConfig,
  ExamPreset,
  MarkingScheme,
  Option,
  ParseResult,
  Question,
  ValidationIssue,
} from '../types';
import { EXAM_PRESETS } from '../data/jeeAtlasData';

/**
 * Parses standard decimal numbers as well as scientific notation (e.g. 1.5e-3, 2.4E5, 1.5*10^-3, 1.5 \times 10^{-3})
 */
export function parseScientificNumber(raw: string | number | null | undefined): number {
  if (raw === null || raw === undefined) return NaN;
  if (typeof raw === 'number') return raw;
  const str = raw.trim().replace(/^\$+|\$+$/g, '').trim();
  if (!str) return NaN;

  const cleanStr = str.replace(/,/g, '');
  const direct = Number(cleanStr);
  if (!Number.isNaN(direct) && Number.isFinite(direct)) {
    return direct;
  }

  const timesPattern = /^([+-]?\d+(?:\.\d+)?)\s*(?:\\times|\*|x|X)\s*10(?:\^\{([+-]?\d+)\}|(?:\^|\*\*)([+-]?\d+))$/i;
  const match = cleanStr.match(timesPattern);
  if (match) {
    const mantissa = parseFloat(match[1]);
    const exponent = parseFloat(match[2] ?? match[3]);
    if (!Number.isNaN(mantissa) && !Number.isNaN(exponent)) {
      return mantissa * Math.pow(10, exponent);
    }
  }

  // Handle simple fractions like -4/9 or \frac{-4}{9}
  const fracLatex = cleanStr.match(/^([+-]?)\\frac\{([+-]?\d+(?:\.\d+)?)\}\{([+-]?\d+(?:\.\d+)?)\}$/);
  if (fracLatex) {
    const sign = fracLatex[1] === '-' ? -1 : 1;
    const num = parseFloat(fracLatex[2]);
    const den = parseFloat(fracLatex[3]);
    if (den !== 0) return sign * (num / den);
  }
  const simpleFrac = cleanStr.match(/^([+-]?\d+(?:\.\d+)?)\s*\/\s*([+-]?\d+(?:\.\d+)?)$/);
  if (simpleFrac) {
    const num = parseFloat(simpleFrac[1]);
    const den = parseFloat(simpleFrac[2]);
    if (den !== 0) return num / den;
  }

  return NaN;
}

/**
 * Checks if a user's answer matches the correct numerical value within allowable tolerance.
 */
export function isNumericalMatch(
  userInput: string | number | null | undefined,
  correctValue: number,
  tolerance: number | null
): boolean {
  if (userInput === null || userInput === undefined) return false;
  const userVal = typeof userInput === 'number' ? userInput : parseScientificNumber(userInput);
  if (Number.isNaN(userVal)) return false;

  const allowedTol = Math.abs(tolerance ?? 0);
  const diff = Math.abs(userVal - correctValue);
  return diff <= allowedTol + 1e-7;
}

/**
 * Checks if position `pos` in `text` is escaped by an odd number of immediately preceding backslashes.
 */
function isEscaped(pos: number, text: string): boolean {
  let count = 0;
  let p = pos - 1;
  while (p >= 0 && text[p] === '\\') {
    count++;
    p--;
  }
  return count % 2 === 1;
}

/**
 * Strips unescaped LaTeX `%` comments while preserving exact line count so line numbers remain accurate.
 */
function stripCommentsPreservingLines(input: string): string {
  const lines = input.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
  return lines
    .map((line) => {
      for (let i = 0; i < line.length; i++) {
        if (line[i] === '%' && !isEscaped(i, line)) {
          return line.slice(0, i);
        }
      }
      return line;
    })
    .join('\n');
}

function getLineNumber(text: string, index: number): number {
  let line = 1;
  for (let i = 0; i < index && i < text.length; i++) {
    if (text[i] === '\n') line++;
  }
  return line;
}

/**
 * Given index of opening `{`, returns index of matching closing `}` respecting escaped braces `\{` `\}`
 * and consecutive backslashes `\\}` (which is an unescaped `}` after a LaTeX newline!).
 */
function findMatchingBrace(text: string, openBraceIdx: number): number {
  if (text[openBraceIdx] !== '{') return -1;
  let depth = 1;
  let pos = openBraceIdx + 1;
  const len = text.length;

  while (pos < len && depth > 0) {
    const ch = text[pos];
    if (ch === '{' && !isEscaped(pos, text)) {
      depth++;
    } else if (ch === '}' && !isEscaped(pos, text)) {
      depth--;
      if (depth === 0) return pos;
    }
    pos++;
  }
  return -1;
}

interface ExtractedCommand {
  name: string; // lowercase command name without backslash
  content: string;
  start: number;
  end: number; // exclusive
}

/**
 * Compiler-style scanner for top-level structural commands inside a block.
 * Only matches commands at brace depth 0 (so commands nested inside math or braces are never mis-parsed as tags!).
 */
function scanTopLevelCommands(block: string, targetTags: Set<string>): ExtractedCommand[] {
  const found: ExtractedCommand[] = [];
  const len = block.length;
  let pos = 0;
  let braceDepth = 0;

  while (pos < len) {
    const ch = block[pos];

    if (ch === '{' && !isEscaped(pos, block)) {
      braceDepth++;
      pos++;
      continue;
    }
    if (ch === '}' && !isEscaped(pos, block)) {
      braceDepth = Math.max(0, braceDepth - 1);
      pos++;
      continue;
    }

    if (braceDepth === 0 && ch === '\\' && !isEscaped(pos, block)) {
      // Read command identifier [a-zA-Z]+
      let cmdEnd = pos + 1;
      while (cmdEnd < len && /[a-zA-Z]/.test(block[cmdEnd])) {
        cmdEnd++;
      }
      const cmdName = block.slice(pos + 1, cmdEnd).toLowerCase();

      if (cmdName && targetTags.has(cmdName)) {
        let bracePos = cmdEnd;
        while (bracePos < len && /\s/.test(block[bracePos])) {
          bracePos++;
        }
        if (block[bracePos] === '{') {
          const closeBrace = findMatchingBrace(block, bracePos);
          if (closeBrace !== -1) {
            found.push({
              name: cmdName,
              content: block.slice(bracePos + 1, closeBrace),
              start: pos,
              end: closeBrace + 1,
            });
            pos = closeBrace + 1;
            continue;
          }
        }
      }
      pos = Math.max(pos + 1, cmdEnd);
      continue;
    }

    pos++;
  }

  return found;
}

/**
 * Validates KaTeX math expressions inside a LaTeX string and returns syntax errors if any.
 */
function validateLatexMathSyntax(text: string): string[] {
  const mathErrors: string[] = [];
  let i = 0;
  const len = text.length;

  const checkKatex = (expr: string, displayMode: boolean) => {
    const trimmed = expr.trim();
    if (!trimmed) return;
    try {
      katex.renderToString(trimmed, { displayMode, throwOnError: true, strict: false });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      mathErrors.push(msg.replace(/^KaTeX parse error:\s*/i, ''));
    }
  };

  const findUnescaped = (needle: string, fromIndex: number): number => {
    let pos = fromIndex;
    while (pos < len) {
      const idx = text.indexOf(needle, pos);
      if (idx === -1) return -1;
      if (!isEscaped(idx, text)) return idx;
      pos = idx + 1;
    }
    return -1;
  };

  while (i < len) {
    if (text.startsWith('\\[', i) && !isEscaped(i, text)) {
      const end = findUnescaped('\\]', i + 2);
      if (end === -1) {
        mathErrors.push('Unclosed display math delimiter \\[ ... \\]');
        break;
      }
      checkKatex(text.slice(i + 2, end), true);
      i = end + 2;
      continue;
    }
    if (text.startsWith('$$', i) && !isEscaped(i, text)) {
      const end = findUnescaped('$$', i + 2);
      if (end === -1) {
        mathErrors.push('Unclosed display math delimiter $$ ... $$');
        break;
      }
      checkKatex(text.slice(i + 2, end), true);
      i = end + 2;
      continue;
    }
    if (text.startsWith('\\(', i) && !isEscaped(i, text)) {
      const end = findUnescaped('\\)', i + 2);
      if (end === -1) {
        mathErrors.push('Unclosed inline math delimiter \\( ... \\)');
        break;
      }
      checkKatex(text.slice(i + 2, end), false);
      i = end + 2;
      continue;
    }
    if (text[i] === '$' && !isEscaped(i, text)) {
      let end = i + 1;
      while (end < len) {
        if (text[end] === '$' && !isEscaped(end, text)) break;
        end++;
      }
      if (end >= len) {
        mathErrors.push('Unclosed inline math delimiter $ ... $');
        break;
      }
      checkKatex(text.slice(i + 1, end), false);
      i = end + 1;
      continue;
    }
    i++;
  }

  return mathErrors;
}

const CONFIG_TAGS = new Set([
  'examtype',
  'examname',
  'title',
  'duration',
  'durationminutes',
  'mcqpositive',
  'mcqnegative',
  'numericalpositive',
  'numericalnegative',
  'numericalnonegative',
  'subjectivepositive',
  'subjectivenegative',
  'bonusquestions',
  'bonuspositive',
  'bonusnegative',
  'sectionalrules',
]);

const QUESTION_TAGS = new Set([
  'subject',
  'topic',
  'section',
  'answertype',
  'marks',
  'negativemarks',
  'option',
  'correctoption',
  'correctvalue',
  'tolerance',
  'modelanswer',
  'solution',
  'difficulty',
  'bonus',
  'passage',
  'passagetitle',
]);

function normalizeExamPreset(raw: string): ExamPreset {
  const v = raw.trim().toLowerCase().replace(/[\s_]+/g, '-');
  if (v === 'jee-main' || v === 'jeemain' || v === 'jee-mains' || v === 'mains') return 'jee-main';
  if (v === 'bitsat' || v === 'bits') return 'bitsat';
  if (v === 'kcet' || v === 'cet') return 'kcet';
  if (v === 'jee-advanced' || v === 'jee-adv' || v === 'jeeadv' || v === 'advanced') return 'jee-advanced';
  if (v === 'ugee' || v === 'iiith-ugee' || v === 'iiith') return 'ugee';
  return 'custom';
}

function parseExamConfigBlock(
  rawContent: string,
  issues: ValidationIssue[]
): { title?: string; examConfig?: Partial<ExamConfig>; markingScheme?: Partial<MarkingScheme> } {
  const beginRegex = /\\begin\s*\{\s*examconfig\s*\}/i;
  const endRegex = /\\end\s*\{\s*examconfig\s*\}/i;

  const beginMatch = beginRegex.exec(rawContent);
  if (!beginMatch) return {};

  const endMatch = endRegex.exec(rawContent.slice(beginMatch.index + beginMatch[0].length));
  if (!endMatch) {
    issues.push({
      severity: 'error',
      line: getLineNumber(rawContent, beginMatch.index),
      message: 'Unclosed \\begin{examconfig} block: missing \\end{examconfig}.',
      hint: 'Add \\end{examconfig} after your exam metadata tags.',
    });
    return {};
  }

  const blockStart = beginMatch.index + beginMatch[0].length;
  const blockEnd = blockStart + endMatch.index;
  const blockBody = rawContent.slice(blockStart, blockEnd);
  const commands = scanTopLevelCommands(blockBody, CONFIG_TAGS);

  let title: string | undefined;
  let examType: ExamPreset | undefined;
  const examConfig: Partial<ExamConfig> = {};
  const markingScheme: Partial<MarkingScheme> = {};

  for (const cmd of commands) {
    const val = cmd.content.trim();
    switch (cmd.name) {
      case 'title':
      case 'examname':
        if (val) title = val;
        break;
      case 'examtype':
        examType = normalizeExamPreset(val);
        examConfig.examType = examType;
        examConfig.examLabel = EXAM_PRESETS[examType].config.examLabel;
        markingScheme.preset = examType;
        break;
      case 'duration':
      case 'durationminutes': {
        const mins = parseInt(val, 10);
        if (!Number.isNaN(mins) && mins > 0) examConfig.durationMinutes = mins;
        break;
      }
      case 'mcqpositive': {
        const n = parseFloat(val);
        if (!Number.isNaN(n)) markingScheme.mcqPositive = n;
        break;
      }
      case 'mcqnegative': {
        const n = parseFloat(val);
        if (!Number.isNaN(n)) markingScheme.mcqNegative = n === 0 ? 0 : -Math.abs(n);
        break;
      }
      case 'numericalpositive': {
        const n = parseFloat(val);
        if (!Number.isNaN(n)) markingScheme.numericalPositive = n;
        break;
      }
      case 'numericalnegative': {
        const n = parseFloat(val);
        if (!Number.isNaN(n)) {
          markingScheme.numericalNegative = n === 0 ? 0 : -Math.abs(n);
          markingScheme.numericalNoNegative = n === 0;
        }
        break;
      }
      case 'numericalnonegative': {
        const boolVal = val.toLowerCase() === 'true' || val === '1' || val.toLowerCase() === 'yes';
        markingScheme.numericalNoNegative = boolVal;
        if (boolVal) markingScheme.numericalNegative = 0;
        break;
      }
      case 'subjectivepositive': {
        const n = parseFloat(val);
        if (!Number.isNaN(n)) markingScheme.subjectivePositive = n;
        break;
      }
      case 'subjectivenegative': {
        const n = parseFloat(val);
        if (!Number.isNaN(n)) markingScheme.subjectiveNegative = n === 0 ? 0 : -Math.abs(n);
        break;
      }
      case 'bonusquestions': {
        const n = parseInt(val, 10);
        if (!Number.isNaN(n) && n > 0) {
          examConfig.hasBonusSection = true;
          examConfig.bonusQuestionCount = n;
        }
        break;
      }
      case 'bonuspositive': {
        const n = parseFloat(val);
        if (!Number.isNaN(n)) markingScheme.bonusPositive = n;
        break;
      }
      case 'bonusnegative': {
        const n = parseFloat(val);
        if (!Number.isNaN(n)) markingScheme.bonusNegative = n === 0 ? 0 : -Math.abs(n);
        break;
      }
      case 'sectionalrules':
        if (val) examConfig.sectionalRulesNote = val;
        break;
    }
  }

  // Merge preset defaults for any unspecified fields when examType is set
  if (examType) {
    const base = EXAM_PRESETS[examType];
    return {
      title,
      examConfig: { ...base.config, ...examConfig },
      markingScheme: { ...base.markingScheme, ...markingScheme },
    };
  }

  return { title, examConfig, markingScheme };
}

/**
 * Strict, compiler-grade LaTeX parser for CBT exams.
 * Never fails silently: surfaces exact line numbers, question IDs, option/key mismatches, and KaTeX syntax issues.
 */
export function parseTexFile(rawInput: string): ParseResult {
  const issues: ValidationIssue[] = [];
  const questions: Question[] = [];

  if (!rawInput || !rawInput.trim()) {
    issues.push({
      severity: 'error',
      message: 'Input is empty. Upload a .tex file or paste LaTeX containing \\begin{quizquestion} blocks.',
    });
    return buildResult([], issues);
  }

  const content = stripCommentsPreservingLines(rawInput);

  // 1. Parse optional \begin{examconfig}...\end{examconfig}
  const { title, examConfig, markingScheme } = parseExamConfigBlock(content, issues);

  // 2. Scan all \begin{quizquestion} and \end{quizquestion} tokens
  const beginRe = /\\begin\s*\{\s*quizquestion\s*\}/gi;
  const endRe = /\\end\s*\{\s*quizquestion\s*\}/gi;

  const beginMatches = [...content.matchAll(beginRe)];
  const endMatches = [...content.matchAll(endRe)];

  if (beginMatches.length === 0) {
    issues.push({
      severity: 'error',
      message: 'No \\begin{quizquestion}{ID} blocks found in the LaTeX input.',
      hint: 'Use the built-in "PDF → LaTeX Prompt" generator to format any test paper into the exact schema.',
    });
    return buildResult([], issues, title, examConfig, markingScheme);
  }

  if (beginMatches.length !== endMatches.length) {
    issues.push({
      severity: 'error',
      message: `Mismatched question environments: found ${beginMatches.length} \\begin{quizquestion} but ${endMatches.length} \\end{quizquestion}.`,
      hint: 'Check that every question block is properly closed with \\end{quizquestion}.',
    });
  }

  const seenIds = new Set<string>();
  const len = content.length;

  for (let mIdx = 0; mIdx < beginMatches.length; mIdx++) {
    const bMatch = beginMatches[mIdx];
    const bIndex = bMatch.index ?? 0;
    const bLine = getLineNumber(content, bIndex);
    const afterBegin = bIndex + bMatch[0].length;

    // Locate {ID} right after \begin{quizquestion}
    let idOpenBrace = afterBegin;
    while (idOpenBrace < len && /\s/.test(content[idOpenBrace])) {
      idOpenBrace++;
    }

    if (content[idOpenBrace] !== '{') {
      issues.push({
        severity: 'error',
        line: bLine,
        message: `Malformed \\begin{quizquestion} at line ${bLine}: missing required {QuestionID} argument.`,
        hint: 'Example: \\begin{quizquestion}{Q1}',
      });
      continue;
    }

    const idCloseBrace = findMatchingBrace(content, idOpenBrace);
    if (idCloseBrace === -1) {
      issues.push({
        severity: 'error',
        line: bLine,
        message: `Unclosed question ID brace at line ${bLine}.`,
      });
      continue;
    }

    const questionId = content.slice(idOpenBrace + 1, idCloseBrace).trim();
    if (!questionId) {
      issues.push({
        severity: 'error',
        line: bLine,
        message: `Empty question ID at line ${bLine}. Provide a unique identifier like {Q${mIdx + 1}}.`,
      });
      continue;
    }

    if (seenIds.has(questionId)) {
      issues.push({
        severity: 'error',
        questionId,
        line: bLine,
        message: `Duplicate question ID '${questionId}' at line ${bLine}. Every question must have a unique ID.`,
      });
      continue;
    }
    seenIds.add(questionId);

    // Find matching \end{quizquestion} before the next \begin{quizquestion}
    const nextBeginIndex = mIdx + 1 < beginMatches.length ? (beginMatches[mIdx + 1].index ?? len) : len;
    const endMatch = endMatches.find((em) => {
      const idx = em.index ?? -1;
      return idx > idCloseBrace && idx < nextBeginIndex;
    });

    if (!endMatch || endMatch.index === undefined) {
      issues.push({
        severity: 'error',
        questionId,
        line: bLine,
        message: `Question ${questionId} (line ${bLine}) is missing its closing \\end{quizquestion}.`,
      });
      continue;
    }

    const rawBlock = content.slice(idCloseBrace + 1, endMatch.index);

    // Verify brace balance inside this question block (comments already stripped!)
    let braceBalance = 0;
    let unbalancedEarly = false;
    for (let j = 0; j < rawBlock.length; j++) {
      const ch = rawBlock[j];
      if (ch === '{' && !isEscaped(j, rawBlock)) braceBalance++;
      else if (ch === '}' && !isEscaped(j, rawBlock)) {
        braceBalance--;
        if (braceBalance < 0) {
          unbalancedEarly = true;
          break;
        }
      }
    }

    if (braceBalance !== 0 || unbalancedEarly) {
      issues.push({
        severity: 'error',
        questionId,
        line: bLine,
        message: `Question ${questionId} (line ${bLine}) has unbalanced curly braces (net balance: ${braceBalance}).`,
        hint: 'Check all \\frac{}{}, \\text{}, and \\option{} braces inside this question.',
      });
      continue;
    }

    const parsed = parseSingleQuestion(questionId, rawBlock, bLine, issues);
    if (parsed) {
      questions.push(parsed);
    }
  }

  return buildResult(questions, issues, title, examConfig, markingScheme);
}

function parseSingleQuestion(
  id: string,
  rawBlock: string,
  startLine: number,
  issues: ValidationIssue[]
): Question | null {
  const commands = scanTopLevelCommands(rawBlock, QUESTION_TAGS);

  const getFirst = (name: string): string | null => {
    const hit = commands.find((c) => c.name === name);
    return hit ? hit.content.trim() : null;
  };

  // Answer type (mandatory)
  const answerTypeRaw = getFirst('answertype')?.toLowerCase();
  if (!answerTypeRaw) {
    issues.push({
      severity: 'error',
      questionId: id,
      line: startLine,
      message: `Question ${id} is missing \\answertype{mcq|numerical|subjective}.`,
    });
    return null;
  }

  if (answerTypeRaw !== 'mcq' && answerTypeRaw !== 'numerical' && answerTypeRaw !== 'subjective') {
    issues.push({
      severity: 'error',
      questionId: id,
      line: startLine,
      message: `Question ${id} has invalid \\answertype{${answerTypeRaw}}. Expected 'mcq', 'numerical', or 'subjective'.`,
    });
    return null;
  }
  const answerType = answerTypeRaw as AnswerType;

  // Build clean question body by splicing out top-level metadata/option commands
  let body = '';
  let cursor = 0;
  for (const cmd of commands) {
    body += rawBlock.slice(cursor, cmd.start);
    cursor = cmd.end;
  }
  body += rawBlock.slice(cursor);
  body = body.trim();

  if (!body) {
    issues.push({
      severity: 'error',
      questionId: id,
      line: startLine,
      message: `Question ${id} has an empty question body.`,
    });
    return null;
  }

  // Validate math syntax in question body
  const bodyMathErrors = validateLatexMathSyntax(body);
  for (const mErr of bodyMathErrors) {
    issues.push({
      severity: 'warning',
      questionId: id,
      line: startLine,
      message: `Question ${id} math warning: ${mErr}`,
    });
  }

  // Subject, Topic, Section, Bonus
  const subject = getFirst('subject') || 'Unclassified';
  const topic = getFirst('topic') || 'Unclassified';
  const section = getFirst('section') || undefined;
  const bonusTag = getFirst('bonus')?.toLowerCase();
  const isBonus =
    bonusTag === 'true' ||
    bonusTag === '1' ||
    bonusTag === 'yes' ||
    (section ? section.toLowerCase().includes('bonus') : false);

  if (subject === 'Unclassified') {
    issues.push({
      severity: 'warning',
      questionId: id,
      line: startLine,
      message: `Question ${id} has no \\subject{...} tag; defaulted to 'Unclassified'.`,
    });
  }

  // Marks & Negative Marks overrides
  const marksRaw = getFirst('marks');
  let marks: number | null = null;
  if (marksRaw !== null) {
    const parsedMarks = parseFloat(marksRaw);
    if (!Number.isNaN(parsedMarks)) marks = parsedMarks;
  }

  const negMarksRaw = getFirst('negativemarks');
  let negativeMarks: number | null = null;
  if (negMarksRaw !== null) {
    const parsedNeg = parseFloat(negMarksRaw);
    if (!Number.isNaN(parsedNeg)) negativeMarks = parsedNeg === 0 ? 0 : -Math.abs(parsedNeg);
  }

  // Difficulty
  const diffRaw = getFirst('difficulty')?.toLowerCase();
  let difficulty: DifficultyLevel | null = null;
  if (diffRaw === 'easy' || diffRaw === 'medium' || diffRaw === 'hard') {
    difficulty = diffRaw;
  } else if (diffRaw === 'moderate') {
    difficulty = 'medium';
  } else if (diffRaw === 'tough' || diffRaw === 'difficult') {
    difficulty = 'hard';
  }

  const solution = getFirst('solution') || getFirst('modelanswer') || null;

  let parsedOptions: Option[] = [];
  let correctOptionId: string | null = null;
  let correctValue: number | null = null;
  let tolerance: number | null = null;
  let modelAnswer: string | null = solution;

  if (answerType === 'mcq') {
    const optionCmds = commands.filter((c) => c.name === 'option' || c.name === 'correctoption');
    const plainOptions = optionCmds.filter((c) => c.name === 'option');
    const correctCmds = optionCmds.filter((c) => c.name === 'correctoption');

    if (optionCmds.length === 0) {
      issues.push({
        severity: 'error',
        questionId: id,
        line: startLine,
        message: `MCQ ${id} has no \\option{...} or \\correctoption{...} tags.`,
      });
      return null;
    }

    if (correctCmds.length === 0) {
      issues.push({
        severity: 'error',
        questionId: id,
        line: startLine,
        message: `MCQ ${id} is missing a \\correctoption{...} answer key.`,
        hint: 'Mark the right option with \\correctoption{...} or append \\correctoption{A|B|C|D} after the four \\option{} tags.',
      });
      return null;
    }

    // Detect pattern:
    // Pattern A (Inline correctoption): e.g. 3 \option{} + 1 \correctoption{...} -> 4 options total
    // Pattern B (Separate answer key): e.g. 4 \option{} + 1 \correctoption{B} or \correctoption{exact text match}
    const lastOptionStart = plainOptions.length > 0 ? plainOptions[plainOptions.length - 1].start : -1;
    const separateKeyMatch =
      plainOptions.length >= 2 &&
      correctCmds.length === 1 &&
      (() => {
        const keyText = correctCmds[0].content.trim();
        const isLetterKey = /^[a-dA-D]$/.test(keyText) || /^[1-4]$/.test(keyText);
        const isAfterAllOptions = correctCmds[0].start > lastOptionStart;
        const matchesPlainOption = plainOptions.some(
          (o) => o.content.trim() === keyText
        );
        // Only treat positional letter/digit keys as pointers when there are >= 4 plain options and the key appears after them
        if (isLetterKey) return plainOptions.length >= 4 && isAfterAllOptions;
        return matchesPlainOption;
      })();

    if (separateKeyMatch) {
      parsedOptions = plainOptions.map((opt, index) => ({
        id: `${id}-opt-${index}`,
        questionId: id,
        text: opt.content.trim(),
        orderIndex: index,
      }));

      const keyText = correctCmds[0].content.trim();
      const exactMatch = parsedOptions.find((o) => o.text === keyText);
      const ciMatch = parsedOptions.find((o) => o.text.toLowerCase() === keyText.toLowerCase());

      if (exactMatch) {
        correctOptionId = exactMatch.id;
      } else if (ciMatch) {
        correctOptionId = ciMatch.id;
      } else if (/^[a-dA-D]$/.test(keyText)) {
        const idx = keyText.toUpperCase().charCodeAt(0) - 65;
        if (idx >= 0 && idx < parsedOptions.length) {
          correctOptionId = parsedOptions[idx].id;
        }
      } else if (/^[1-4]$/.test(keyText)) {
        const idx = parseInt(keyText, 10) - 1;
        if (idx >= 0 && idx < parsedOptions.length) {
          correctOptionId = parsedOptions[idx].id;
        }
      }

      if (!correctOptionId) {
        issues.push({
          severity: 'error',
          questionId: id,
          line: startLine,
          message: `MCQ ${id}: \\correctoption{${keyText}} does not match any of the ${parsedOptions.length} options.`,
        });
        return null;
      }
    } else {
      // Inline pattern: preserve exact source order of \option and \correctoption
      const merged: { text: string; isCorrect: boolean }[] = [];
      for (const cmd of optionCmds) {
        const text = cmd.content.trim();
        const isCorrect = cmd.name === 'correctoption';
        const existing = merged.find((m) => m.text === text);
        if (existing) {
          if (isCorrect) existing.isCorrect = true;
        } else {
          merged.push({ text, isCorrect });
        }
      }

      parsedOptions = merged.map((opt, index) => ({
        id: `${id}-opt-${index}`,
        questionId: id,
        text: opt.text,
        orderIndex: index,
      }));

      const correctIndices = merged
        .map((m, i) => (m.isCorrect ? i : -1))
        .filter((i) => i !== -1);

      if (correctIndices.length === 0) {
        issues.push({
          severity: 'error',
          questionId: id,
          line: startLine,
          message: `MCQ ${id} has no valid \\correctoption{...}.`,
        });
        return null;
      }
      if (correctIndices.length > 1) {
        issues.push({
          severity: 'warning',
          questionId: id,
          line: startLine,
          message: `MCQ ${id} has ${correctIndices.length} \\correctoption tags; using the first one for single-choice grading.`,
        });
      }
      correctOptionId = parsedOptions[correctIndices[0]].id;
    }

    if (parsedOptions.length < 2) {
      issues.push({
        severity: 'error',
        questionId: id,
        line: startLine,
        message: `MCQ ${id} has only ${parsedOptions.length} option(s). At least 2 options are required.`,
      });
      return null;
    }

    if (parsedOptions.length > 5) {
      issues.push({
        severity: 'warning',
        questionId: id,
        line: startLine,
        message: `MCQ ${id} parsed ${parsedOptions.length} options (expected 4). Verify \\correctoption formatting.`,
      });
    }

    // Validate math syntax inside each option
    parsedOptions.forEach((opt, idx) => {
      const optMathErrs = validateLatexMathSyntax(opt.text);
      for (const mErr of optMathErrs) {
        issues.push({
          severity: 'warning',
          questionId: id,
          line: startLine,
          message: `Question ${id} Option ${String.fromCharCode(65 + idx)} math warning: ${mErr}`,
        });
      }
    });
  } else if (answerType === 'numerical') {
    const rawCorrect = getFirst('correctvalue');
    if (rawCorrect === null || rawCorrect === '') {
      issues.push({
        severity: 'error',
        questionId: id,
        line: startLine,
        message: `Numerical question ${id} is missing \\correctvalue{...}.`,
      });
      return null;
    }
    const parsedVal = parseScientificNumber(rawCorrect);
    if (Number.isNaN(parsedVal)) {
      issues.push({
        severity: 'error',
        questionId: id,
        line: startLine,
        message: `Numerical question ${id} has invalid \\correctvalue{${rawCorrect}}. Expected a number or scientific notation.`,
      });
      return null;
    }
    correctValue = parsedVal;

    const rawTol = getFirst('tolerance');
    if (rawTol) {
      const cleanedTol = rawTol
        .trim()
        .replace(/^\$+|\$+$/g, '')
        .trim()
        .replace(/^(?:\\pm(?![a-zA-Z])|[±+])\s*/, '')
        .trim();
      const parsedTol = parseScientificNumber(cleanedTol);
      if (!Number.isNaN(parsedTol)) {
        tolerance = Math.abs(parsedTol);
      } else {
        issues.push({
          severity: 'warning',
          questionId: id,
          line: startLine,
          message: `Numerical question ${id} has invalid \\tolerance{${rawTol}}. Ignored tolerance value.`,
        });
      }
    }
  } else if (answerType === 'subjective') {
    if (!modelAnswer) {
      issues.push({
        severity: 'error',
        questionId: id,
        line: startLine,
        message: `Subjective question ${id} is missing \\modelanswer{...} (or \\solution{...}).`,
      });
      return null;
    }
  }

  const passage = getFirst('passage') || undefined;
  const passageTitle = getFirst('passagetitle') || undefined;

  return {
    id,
    subject,
    topic,
    section,
    isBonus,
    answerType,
    marks,
    negativeMarks,
    passageTitle,
    passage,
    body,
    options: parsedOptions,
    correctOptionId,
    correctValue,
    tolerance,
    modelAnswer,
    difficulty,
  };
}

function buildResult(
  questions: Question[],
  issues: ValidationIssue[],
  title?: string,
  examConfig?: Partial<ExamConfig>,
  markingScheme?: Partial<MarkingScheme>
): ParseResult {
  const subjects: Record<string, number> = {};
  let mcqCount = 0;
  let numericalCount = 0;
  let subjectiveCount = 0;
  let bonusCount = 0;

  for (const q of questions) {
    subjects[q.subject] = (subjects[q.subject] || 0) + 1;
    if (q.answerType === 'mcq') mcqCount++;
    else if (q.answerType === 'numerical') numericalCount++;
    else subjectiveCount++;
    if (q.isBonus) bonusCount++;
  }

  return {
    questions,
    title,
    examConfig,
    markingScheme,
    issues,
    errors: issues.filter((i) => i.severity === 'error').map((i) => i.message),
    warnings: issues.filter((i) => i.severity === 'warning').map((i) => i.message),
    summary: {
      totalQuestions: questions.length,
      mcqCount,
      numericalCount,
      subjectiveCount,
      bonusCount,
      subjects,
    },
  };
}

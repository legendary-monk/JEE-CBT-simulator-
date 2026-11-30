/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Attempt, ErrorTag, QuestionResponse, TelemetryEvent, Test } from '../types';
import { EXAM_PRESETS } from './jeeAtlasData';

export const SAMPLE_TEX_CONTENT = `% JEE Main 2027 Full-Pattern Diagnostic Mock (Section A MCQs + Section B Mandatory Numericals)
\\begin{examconfig}
\\title{JEE Main 2027 Part Test — PCM (Sec A + Sec B)}
\\examtype{jee-main}
\\duration{180}
\\mcqpositive{4}
\\mcqnegative{-1}
\\numericalpositive{4}
\\numericalnegative{-1}
\\end{examconfig}

\\begin{quizquestion}{Q1}
\\subject{Physics}
\\topic{Electrostatics: Neutral Point}
\\section{Section A}
\\answertype{mcq}
\\difficulty{easy}
\\marks{4}
Consider two point charges of equal magnitude and opposite sign separated by a certain distance. The neutral point due to them:
\\correctoption{Does not exist}
\\option{Will be midway between them}
\\option{Lies on the perpendicular bisector of the line joining the two}
\\option{Will be closer to the negative charge}
\\solution{For equal and opposite charges, electric fields at any point on the line joining them either add up (between them) or cannot cancel in magnitude (outside them, since the closer charge always exerts a stronger field).}
\\end{quizquestion}

\\begin{quizquestion}{Q2}
\\subject{Physics}
\\topic{Electrostatics: Coulomb's Law}
\\section{Section A}
\\answertype{mcq}
\\difficulty{medium}
\\marks{4}
Two free point charges $+q$ and $+4q$ are placed at distance $x$ apart. A third charge is so placed that all three charges are in equilibrium. Then:
\\correctoption{unknown charge is $-\\frac{4q}{9}$}
\\option{unknown charge is $-\\frac{9q}{4}$}
\\option{it should be at $\\frac{x}{6}$ from smaller charge between them}
\\option{it should be placed at $\\frac{2x}{3}$ from smaller charge between them}
\\solution{Null point lies at $r = \\frac{x}{1 + \\sqrt{4}} = \\frac{x}{3}$ from $+q$. Balancing force on $+q$ gives $q_0 = -\\frac{4q}{9}$.}
\\end{quizquestion}

\\begin{quizquestion}{Q3}
\\subject{Physics}
\\topic{Electrostatics: Electric Field Intensity}
\\section{Section A}
\\answertype{mcq}
\\difficulty{easy}
\\marks{4}
A point charge of $100\\ \\mu\\text{C}$ is placed at $(3\\hat{i}+4\\hat{j})\\ \\text{m}$. Find the electric field intensity due to this charge at a point located at $(9\\hat{i}+12\\hat{j})\\ \\text{m}$.
\\option{$8000\\ \\text{V/m}$}
\\correctoption{$9000\\ \\text{V/m}$}
\\option{$2250\\ \\text{V/m}$}
\\option{$4500\\ \\text{V/m}$}
\\solution{Displacement $\\vec{r} = 6\\hat{i} + 8\\hat{j}\\ \\text{m}$, so $r = 10\\ \\text{m}$. Hence $E = \\frac{9\\times 10^9 \\times 100\\times 10^{-6}}{10^2} = 9000\\ \\text{V/m}$.}
\\end{quizquestion}

\\begin{quizquestion}{Q4}
\\subject{Physics}
\\topic{Electrostatics: Electric Field Suspension}
\\section{Section A}
\\answertype{mcq}
\\difficulty{medium}
\\marks{4}
The intensity of the electric field required to keep a water drop of radius $10^{-5}\\ \\text{cm}$ just suspended in air when charged with one electron is approximately ($g=10\\ \\text{N/kg}$, $e=1.6\\times10^{-19}\\ \\text{C}$):
\\option{$260\\ \\text{V/cm}$}
\\correctoption{$260\\ \\text{N/C}$}
\\option{$130\\ \\text{V/cm}$}
\\option{$130\\ \\text{N/C}$}
\\solution{Equating $eE = mg = \\frac{4}{3}\\pi r^3 \\rho g$ with $r = 10^{-7}\\ \\text{m}$ yields $E \\approx 261.8\\ \\text{N/C}$.}
\\end{quizquestion}

\\begin{quizquestion}{Q5}
\\subject{Physics}
\\topic{Electrostatics: Dielectric Medium}
\\section{Section A}
\\answertype{mcq}
\\difficulty{easy}
\\marks{4}
When air is replaced by a dielectric medium of constant $K$, the maximum force of attraction between two charges separated by a distance:
\\option{increases $K$ times}
\\option{remains unchanged}
\\correctoption{decreases $K$ times}
\\option{increases $2K$ times}
\\solution{Force in medium $F_m = F_{\\text{air}} / K$.}
\\end{quizquestion}

\\begin{quizquestion}{Q6}
\\subject{Physics}
\\topic{Electrostatics: Infinite Series Force}
\\section{Section A}
\\answertype{mcq}
\\difficulty{medium}
\\marks{4}
An infinite number of charges, each of charge $1\\ \\mu\\text{C}$, are placed on the x-axis with coordinates $x=1,2,4,8,\\dots\\infty$ (in metres). If a charge of $1\\ \\text{C}$ is kept at the origin, what is the net force acting on the $1\\ \\text{C}$ charge?
\\option{$9000\\ \\text{N}$}
\\correctoption{$12000\\ \\text{N}$}
\\option{$24000\\ \\text{N}$}
\\option{$36000\\ \\text{N}$}
\\solution{$F = k q Q \\sum_{n=0}^{\\infty} \\frac{1}{4^n} = 9000 \\times \\frac{1}{1 - 1/4} = 12000\\ \\text{N}$.}
\\end{quizquestion}

\\begin{quizquestion}{Q7}
\\subject{Physics}
\\topic{Electrostatics: Ring with Small Gap}
\\section{Section A}
\\answertype{mcq}
\\difficulty{hard}
\\marks{4}
A ring of charge with radius $0.5\\ \\text{m}$ has a $0.002\\pi\\ \\text{m}$ gap. If the ring carries a charge of $+1\\ \\text{C}$, the electric field at the centre is:
\\option{$7.5\\times10^{7}\\ \\text{N/C}$}
\\correctoption{$7.2\\times10^{7}\\ \\text{N/C}$}
\\option{$6.2\\times10^{7}\\ \\text{N/C}$}
\\option{$6.5\\times10^{7}\\ \\text{N/C}$}
\\solution{Field equals that of missing element $dq = \\frac{Q}{2\\pi R} \\Delta l = 0.002\\ \\text{C}$: $E = \\frac{k\\,dq}{R^2} = 7.2 \\times 10^7\\ \\text{N/C}$.}
\\end{quizquestion}

\\begin{quizquestion}{Q8}
\\subject{Physics}
\\topic{Electrostatics: Regular Hexagon Symmetry}
\\section{Section B}
\\answertype{numerical}
\\difficulty{medium}
\\marks{4}
Six charges are kept at the vertices of a regular hexagon. Starting from top and moving clockwise they are $+q$, $-2q$, $-3q$, $-4q$, $+3q$, and $+q$, with a charge $+Q$ at the centre. The magnitude of force applied by $+Q$ on $+q$ is $F$. If the net electric force on $+Q$ is $nF$, find the integer value of $n$.
\\correctvalue{9}
\\tolerance{0}
\\solution{Pairing opposite vertices gives three force vectors of magnitudes $5F$, $5F$, and $4F$ symmetrically at $60^\\circ$ intervals, yielding net magnitude $9F$.}
\\end{quizquestion}

\\begin{quizquestion}{Q9}
\\subject{Physics}
\\topic{Current Electricity: Meter Bridge}
\\section{Section B}
\\answertype{numerical}
\\difficulty{hard}
\\marks{4}
In a meter bridge experiment, a resistance of $10\\ \\Omega$ is connected in the left gap and an unknown resistance $R$ in the right gap. The null point is obtained at $40\\ \\text{cm}$ from the left end. Find the value of $R$ (in $\\Omega$).
\\correctvalue{15}
\\tolerance{0}
\\solution{Using $\\frac{10}{R} = \\frac{40}{100 - 40} = \\frac{2}{3} \\implies R = 15\\ \\Omega$.}
\\end{quizquestion}

\\begin{quizquestion}{Q10}
\\subject{Chemistry}
\\topic{Solutions: Binary Solution}
\\section{Section A}
\\answertype{mcq}
\\difficulty{easy}
\\marks{4}
Which of the following is NOT a binary solution?
\\option{Pure water + Sugar}
\\correctoption{Air}
\\option{Mixture of benzene and toluene}
\\option{Mixture of ethanol and methanol}
\\solution{Air is a multicomponent mixture of $\\text{N}_2, \\text{O}_2, \\text{Ar}, \\text{CO}_2$, etc., not a two-component binary solution.}
\\end{quizquestion}

\\begin{quizquestion}{Q11}
\\subject{Chemistry}
\\topic{Solutions: Henry's Law Constant}
\\section{Section A}
\\answertype{mcq}
\\difficulty{easy}
\\marks{4}
$K_{H}$ values for $\\text{He}$, $\\text{H}_{2}$, $\\text{N}_{2}$, $\\text{O}_{2}$ at $293\\ \\text{K}$ are $144.97$, $69.16$, $76.48$ and $34.86\\ \\text{kbar}$ respectively. Which gas is least soluble in water?
\\correctoption{$\\text{He}$}
\\option{$\\text{H}_{2}$}
\\option{$\\text{N}_{2}$}
\\option{$\\text{O}_{2}$}
\\solution{Higher $K_H$ corresponds to lower gas solubility ($x = p / K_H$). $\\text{He}$ has the highest $K_H$.}
\\end{quizquestion}

\\begin{quizquestion}{Q12}
\\subject{Chemistry}
\\topic{Solutions: Solubility & Temperature}
\\section{Section A}
\\answertype{mcq}
\\difficulty{easy}
\\marks{4}
Aquatic species feel more comfortable in cold water than in warm water primarily due to:
\\option{Lower viscosity of cold water}
\\option{Higher concentration of dissolved salts in warm water}
\\correctoption{Higher solubility of dissolved oxygen at lower temperature}
\\option{Lower density of warm water}
\\solution{Gas dissolution is exothermic, so $K_H$ increases with temperature, lowering dissolved $\\text{O}_2$ in warm water.}
\\end{quizquestion}

\\begin{quizquestion}{Q13}
\\subject{Chemistry}
\\topic{Solutions: Concentration Terms}
\\section{Section A}
\\answertype{mcq}
\\difficulty{medium}
\\marks{4}
The molarity of a solution of sodium chloride (molar mass $58.5\\ \\text{g/mol}$) in water containing $5.85\\ \\text{g}$ of $\\text{NaCl}$ in $500\\ \\text{mL}$ of solution is:
\\option{$0.25\\ \\text{M}$}
\\option{$2.0\\ \\text{M}$}
\\option{$1.0\\ \\text{M}$}
\\correctoption{$0.2\\ \\text{M}$}
\\solution{Moles $= 5.85 / 58.5 = 0.1\\ \\text{mol}$; Volume $= 0.5\\ \\text{L}$; $M = 0.1 / 0.5 = 0.2\\ \\text{M}$.}
\\end{quizquestion}

\\begin{quizquestion}{Q14}
\\subject{Chemistry}
\\topic{Solutions: Henry's Law Applications}
\\section{Section A}
\\answertype{mcq}
\\difficulty{easy}
\\marks{4}
Scuba divers may experience a painful condition called \\_\\_\\_\\_\\_\\_\\_\\_. To avoid this, tanks used by scuba divers are filled with air diluted with \\_\\_\\_\\_\\_\\_\\_\\_.
\\option{Migraine, Hydrogen}
\\option{Cramps, Nitrogen}
\\option{Anoxia, Oxygen}
\\correctoption{Bends, Helium}
\\solution{Rapid decompression releases $\\text{N}_2$ bubbles causing Bends; tanks use $\\text{He}$ dilution (11.7\\% He, 56.2\\% N2, 32.1\\% O2).}
\\end{quizquestion}

\\begin{quizquestion}{Q15}
\\subject{Chemistry}
\\topic{Solutions: Raoult's Law}
\\section{Section A}
\\answertype{mcq}
\\difficulty{medium}
\\marks{4}
The vapour pressures of two pure liquids A and B are $180\\ \\text{torr}$ and $240\\ \\text{torr}$ respectively. The total vapour pressure of an ideal solution obtained by mixing $2\\ \\text{moles}$ of A and $4\\ \\text{moles}$ of B is:
\\correctoption{$220\\ \\text{torr}$}
\\option{$200\\ \\text{torr}$}
\\option{$260\\ \\text{torr}$}
\\option{$160\\ \\text{torr}$}
\\solution{$P_{\\text{total}} = x_A P_A^0 + x_B P_B^0 = \\frac{2}{6}(180) + \\frac{4}{6}(240) = 60 + 160 = 220\\ \\text{torr}$.}
\\end{quizquestion}

\\begin{quizquestion}{Q16}
\\subject{Chemistry}
\\topic{Solutions: Assertion-Reason}
\\section{Section A}
\\answertype{mcq}
\\difficulty{medium}
\\marks{4}
Given below are two statements: One is labelled as Assertion A and the other is labelled as Reason R. \\\\
Assertion A: Helium is used to dilute oxygen in diving apparatus. \\\\
Reason R: Helium has very high solubility in blood compared to nitrogen. \\\\
In the light of the above statements, choose the correct option:
\\option{A is false but R is true}
\\option{Both A and R are true and R is the correct explanation of A}
\\option{Both A and R are true and R is NOT the correct explanation of A}
\\correctoption{A is true but R is false}
\\solution{Helium is used precisely because it has much LOWER solubility in blood than nitrogen.}
\\end{quizquestion}

\\begin{quizquestion}{Q17}
\\subject{Chemistry}
\\topic{Solutions: Temperature Dependence}
\\section{Section A}
\\answertype{mcq}
\\difficulty{easy}
\\marks{4}
Which of the following concentration terms are temperature dependent? \\\\
(A) \\% w/V \\\\
(B) Mole fraction \\\\
(C) Molality \\\\
(D) Molarity
\\option{A and B}
\\option{B and C}
\\option{B and D}
\\correctoption{A and D}
\\solution{Volume-based terms (\\% w/V and Molarity) depend on temperature; mass/mole ratio terms (molality, mole fraction) do not.}
\\end{quizquestion}

\\begin{quizquestion}{Q18}
\\subject{Chemistry}
\\topic{Electrochemistry: Nernst Equation}
\\section{Section B}
\\answertype{numerical}
\\difficulty{hard}
\\marks{4}
For the cell reaction $\\text{Zn}(s) + \\text{Cu}^{2+}(aq) \\rightarrow \\text{Zn}^{2+}(aq) + \\text{Cu}(s)$, $E^\\circ_{\\text{cell}} = 1.10\\ \\text{V}$ at $298\\ \\text{K}$. Using $\\frac{2.303RT}{F} = 0.06\\ \\text{V}$, find the equilibrium constant exponent $x$ if $K_c = 10^x$ (round to nearest integer).
\\correctvalue{37}
\\tolerance{0}
\\solution{$\\log_{10} K_c = \\frac{n E^\\circ}{0.06} = \\frac{2 \\times 1.10}{0.06} = 36.67 \\approx 37$.}
\\end{quizquestion}

\\begin{quizquestion}{Q19}
\\subject{Mathematics}
\\topic{Determinants: Row & Column Operations}
\\section{Section A}
\\answertype{mcq}
\\difficulty{easy}
\\marks{4}
If $D = \\begin{vmatrix} 1 & 2 & 3 \\\\ 2 & -1 & 0 \\\\ 3 & 4 & 5 \\end{vmatrix}$, then $\\begin{vmatrix} 1 & 6 & 3 \\\\ 4 & -6 & 0 \\\\ 3 & 12 & 5 \\end{vmatrix}$ is equal to:
\\option{$2D$}
\\option{$3D$}
\\correctoption{$6D$}
\\option{$0$}
\\solution{Column 2 is scaled by 3 and Row 2 is scaled by 2, so the determinant becomes $3 \\times 2 \\times D = 6D$.}
\\end{quizquestion}

\\begin{quizquestion}{Q20}
\\subject{Mathematics}
\\topic{Determinants: Collinearity of Points}
\\section{Section A}
\\answertype{mcq}
\\difficulty{easy}
\\marks{4}
If the points $L(0, k)$, $M(2,-1)$, $N(-4,5)$ are collinear, then $k$ is equal to:
\\option{$\\frac{1}{2}$}
\\option{$-\\frac{11}{6}$}
\\correctoption{$1$}
\\option{$-\\frac{1}{2}$}
\\solution{Slope $MN = \\frac{5 - (-1)}{-4 - 2} = -1$. Line through $(2,-1)$ with slope $-1$ is $x + y = 1$, so at $x=0$, $k = 1$.}
\\end{quizquestion}

\\begin{quizquestion}{Q21}
\\subject{Mathematics}
\\topic{Determinants: Minors and Cofactors}
\\section{Section A}
\\answertype{mcq}
\\difficulty{easy}
\\marks{4}
In the determinant $\\begin{vmatrix} 2 & -3 & 5 \\\\ 6 & 0 & 4 \\\\ 1 & 5 & -7 \\end{vmatrix}$, $M_{23}$ (the minor of element $a_{23}$) is:
\\option{$7$}
\\option{$-13$}
\\correctoption{$13$}
\\option{$-7$}
\\solution{$M_{23} = \\begin{vmatrix} 2 & -3 \\\\ 1 & 5 \\end{vmatrix} = 10 - (-3) = 13$.}
\\end{quizquestion}

\\begin{quizquestion}{Q22}
\\subject{Mathematics}
\\topic{Determinants: Symmetric Expansion}
\\section{Section A}
\\answertype{mcq}
\\difficulty{hard}
\\marks{4}
If $\\begin{vmatrix} y+z & y-z & z-y \\\\ x-z & z+x & z-x \\\\ x-y & y-x & x+y \\end{vmatrix} = kxyz$, then the value of $k$ is:
\\option{$2$}
\\option{$4$}
\\option{$6$}
\\correctoption{$8$}
\\solution{Substituting $x=y=z=1$ directly gives $\\begin{vmatrix} 2 & 0 & 0 \\\\ 0 & 2 & 0 \\\\ 0 & 0 & 2 \\end{vmatrix} = 8$, so $k = 8$.}
\\end{quizquestion}

\\begin{quizquestion}{Q23}
\\subject{Mathematics}
\\topic{Determinants: Roots of Cubic}
\\section{Section A}
\\answertype{mcq}
\\difficulty{hard}
\\marks{4}
If $\\alpha$, $\\beta$, and $\\gamma$ are the roots of $x^2(px+q)=r(x+1)$, then the value of $\\begin{vmatrix} 1+\\alpha & 1 & 1 \\\\ 1 & 1+\\beta & 1 \\\\ 1 & 1 & 1+\\gamma \\end{vmatrix}$ is:
\\option{$\\alpha\\beta\\gamma$}
\\option{$\\frac{1}{\\alpha}+\\frac{1}{\\beta}+\\frac{1}{\\gamma}$}
\\correctoption{$0$}
\\option{$\\frac{1}{\\alpha\\beta\\gamma}$}
\\solution{Determinant expands to $\\alpha\\beta\\gamma + \\sum\\alpha\\beta$. From $px^3 + qx^2 - rx - r = 0$, $\\sum\\alpha\\beta = -r/p$ and $\\alpha\\beta\\gamma = r/p$, so their sum is $0$.}
\\end{quizquestion}

\\begin{quizquestion}{Q24}
\\subject{Mathematics}
\\topic{Determinants: Cramer's Rule & Systems}
\\section{Section A}
\\answertype{mcq}
\\difficulty{medium}
\\marks{4}
The homogeneous system $6x+5y+\\lambda z=0$, $3x-y+4z=0$, $x+2y-3z=0$ has non-trivial solutions for:
\\option{$\\lambda=0$}
\\option{$\\lambda=1$}
\\correctoption{$\\lambda=-5$}
\\option{$\\lambda=2$}
\\solution{Setting the coefficient determinant to $0$: $6(3-8) - 5(-9-4) + \\lambda(6+1) = -30 + 65 + 7\\lambda = 0 \\implies \\lambda = -5$.}
\\end{quizquestion}

\\begin{quizquestion}{Q25}
\\subject{Mathematics}
\\topic{Determinants: Factor Theorem}
\\section{Section A}
\\answertype{mcq}
\\difficulty{medium}
\\marks{4}
The determinant $\\begin{vmatrix} -a+b+c & -2b & -2c \\\\ -2a & -b+c+a & -2c \\\\ -2a & -2b & -c+a+b \\end{vmatrix}$ is always:
\\option{$0$}
\\option{a perfect square}
\\correctoption{a perfect cube}
\\option{none of these}
\\solution{Row operation $R_1 \\to R_1 + R_2 + R_3$ factors out $(a+b+c)$, reducing to $(a+b+c)^3$.}
\\end{quizquestion}

\\begin{quizquestion}{Q26}
\\subject{Mathematics}
\\topic{Determinants: Trigonometric Series}
\\section{Section A}
\\answertype{mcq}
\\difficulty{medium}
\\marks{4}
If $f(\\theta)=\\begin{vmatrix} \\cos^2\\theta & \\cos\\theta\\sin\\theta & -\\sin\\theta \\\\ \\cos\\theta\\sin\\theta & \\sin^2\\theta & \\cos\\theta \\\\ \\sin\\theta & -\\cos\\theta & 0 \\end{vmatrix}$, then $f(\\frac{\\pi}{3})+f(\\frac{2\\pi}{3})+f(\\pi)+\\dots+f(\\frac{n\\pi}{3})$ equals:
\\correctoption{$n$}
\\option{$\\frac{n(n+1)}{2}$}
\\option{$n^2+2n$}
\\option{$2n^2-n$}
\\solution{Expanding along row 3 gives $f(\\theta) = (\\cos^2\\theta + \\sin^2\\theta)^2 = 1$ for all $\\theta$, so the sum of $n$ terms is $n$.}
\\end{quizquestion}

\\begin{quizquestion}{Q27}
\\subject{Mathematics}
\\topic{3D Geometry: Shortest Distance}
\\section{Section B}
\\answertype{numerical}
\\difficulty{hard}
\\marks{4}
Find the square of the shortest distance between the skew lines $\\frac{x-1}{2} = \\frac{y-2}{3} = \\frac{z-3}{4}$ and $\\frac{x-2}{3} = \\frac{y-4}{4} = \\frac{z-5}{5}$, multiplied by $6$.
\\correctvalue{1}
\\tolerance{0}
\\solution{Cross product $\\vec{b}_1 \\times \\vec{b}_2 = (-1, 2, -1)$ has magnitude $\\sqrt{6}$, and $(\\vec{a}_2 - \\vec{a}_1) \\cdot (\\vec{b}_1 \\times \\vec{b}_2) = 1$, so $d^2 = 1/6 \\implies 6d^2 = 1$.}
\\end{quizquestion}
`;

/**
 * Generates a realistic, mathematically reconciled seeded Attempt for the primary demo paper
 * with genuine chronological TelemetryEvents (Chemistry -> Physics -> Maths -> Physics revisit),
 * revisits, answer changes, and root-cause error tags so users immediately experience full analytics depth.
 */
export function createSeedDemoAttempt(test: Test): Attempt {
  const startTime = Date.now() - 4 * 60 * 60 * 1000; // 4 hours ago
  const scheme = test.defaultMarkingScheme || EXAM_PRESETS['jee-main'].markingScheme;
  const examConfig = test.examConfig || EXAM_PRESETS['jee-main'].config;

  // Deterministic realistic student attempt script across 27 questions (Chemistry -> Physics -> Maths -> Physics revisit)
  // Targets ~62/108 (~172/300 scaled -> ~99.2%ile Jan / ~98.3%ile Apr) with realistic mix of Perfect, Overtime, Wasted, Confused!
  interface ScriptStep {
    qId: string;
    durationSec: number;
    outcome: 'correct' | 'wrong' | 'skip';
    errorTag?: ErrorTag;
    revisitSec?: number;
    changedAnswer?: boolean;
  }

  const order: ScriptStep[] = [
    // Stint 1: Chemistry (0m -> ~24m)
    { qId: 'Q10', durationSec: 42, outcome: 'correct' },
    { qId: 'Q11', durationSec: 55, outcome: 'correct' },
    { qId: 'Q12', durationSec: 48, outcome: 'correct' },
    { qId: 'Q13', durationSec: 118, outcome: 'wrong', errorTag: 'calculation_error', changedAnswer: true },
    { qId: 'Q14', durationSec: 36, outcome: 'correct' },
    { qId: 'Q15', durationSec: 165, outcome: 'correct' }, // overtime correct
    { qId: 'Q16', durationSec: 110, outcome: 'wrong', errorTag: 'misread_question' },
    { qId: 'Q17', durationSec: 52, outcome: 'correct' },
    { qId: 'Q18', durationSec: 215, outcome: 'skip' }, // confused high time
    // Stint 2: Physics (~24m -> ~54m)
    { qId: 'Q1', durationSec: 38, outcome: 'correct' },
    { qId: 'Q2', durationSec: 122, outcome: 'correct', changedAnswer: true },
    { qId: 'Q3', durationSec: 68, outcome: 'wrong', errorTag: 'silly_mistake' }, // Painful easy error!
    { qId: 'Q4', durationSec: 190, outcome: 'wrong', errorTag: 'calculation_error' }, // overtime wrong
    { qId: 'Q5', durationSec: 32, outcome: 'correct' },
    { qId: 'Q6', durationSec: 148, outcome: 'correct' },
    { qId: 'Q7', durationSec: 245, outcome: 'skip' }, // confused
    { qId: 'Q8', durationSec: 110, outcome: 'correct', revisitSec: 55 },
    { qId: 'Q9', durationSec: 95, outcome: 'skip', revisitSec: 70 },
    // Stint 3: Mathematics (~54m -> ~94m)
    { qId: 'Q19', durationSec: 58, outcome: 'correct' },
    { qId: 'Q20', durationSec: 64, outcome: 'correct' },
    { qId: 'Q21', durationSec: 50, outcome: 'skip' }, // Painful easy skip!
    { qId: 'Q22', durationSec: 185, outcome: 'correct' },
    { qId: 'Q23', durationSec: 260, outcome: 'wrong', errorTag: 'concept_gap' },
    { qId: 'Q24', durationSec: 172, outcome: 'correct', changedAnswer: true },
    { qId: 'Q25', durationSec: 125, outcome: 'correct' },
    { qId: 'Q26', durationSec: 195, outcome: 'wrong', errorTag: 'forgot_formula' },
    { qId: 'Q27', durationSec: 230, outcome: 'skip' },
  ];

  const qById = new Map(test.questions.map((q) => [q.id, q]));
  const events: TelemetryEvent[] = [{ type: 'exam_start', timestamp: startTime }];
  const responses: Record<string, QuestionResponse> = {};

  let cursorTs = startTime;
  const revisitQueue: { qId: string; durationSec: number }[] = [];

  for (const step of order) {
    const q = qById.get(step.qId);
    if (!q) continue;

    events.push({
      type: 'question_enter',
      timestamp: cursorTs,
      questionId: q.id,
      subject: q.subject,
    });

    const durMs = step.durationSec * 1000;
    let selectedAnswer = '';
    let isCorrect: boolean | null = false;
    let earnedMarks = 0;

    if (step.outcome === 'correct') {
      if (q.answerType === 'mcq') {
        selectedAnswer = q.correctOptionId || q.options[0]?.id || '';
      } else {
        selectedAnswer = String(q.correctValue ?? 0);
      }
      isCorrect = true;
      earnedMarks = q.marks ?? scheme.mcqPositive;
    } else if (step.outcome === 'wrong') {
      if (q.answerType === 'mcq') {
        const wrongOpt = q.options.find((o) => o.id !== q.correctOptionId) || q.options[0];
        selectedAnswer = wrongOpt?.id || '';
      } else {
        selectedAnswer = String((q.correctValue ?? 0) + 2);
      }
      isCorrect = false;
      earnedMarks = q.answerType === 'numerical' ? scheme.numericalNegative : scheme.mcqNegative;
    }

    if (step.changedAnswer && selectedAnswer && q.answerType === 'mcq') {
      const altOpt = q.options.find((o) => o.id !== selectedAnswer)?.id || selectedAnswer;
      events.push({
        type: 'answer_select',
        timestamp: cursorTs + Math.round(durMs * 0.45),
        questionId: q.id,
        value: altOpt,
      });
      events.push({
        type: 'answer_select',
        timestamp: cursorTs + Math.round(durMs * 0.8),
        questionId: q.id,
        value: selectedAnswer,
        previousValue: altOpt,
      });
    }

    if (selectedAnswer) {
      events.push({
        type: 'answer_save',
        timestamp: cursorTs + durMs - 1000,
        questionId: q.id,
        value: selectedAnswer,
      });
    }

    cursorTs += durMs;
    events.push({
      type: 'question_leave',
      timestamp: cursorTs,
      questionId: q.id,
      subject: q.subject,
    });

    if (step.revisitSec) {
      revisitQueue.push({ qId: q.id, durationSec: step.revisitSec });
    }

    responses[q.id] = {
      questionId: q.id,
      answer: selectedAnswer,
      timeSpentSeconds: step.durationSec + (step.revisitSec || 0),
      activeTimeMs: (step.durationSec + (step.revisitSec || 0)) * 1000,
      visitCount: step.revisitSec ? 2 : 1,
      answerChangeCount: step.changedAnswer ? 1 : 0,
      isMarkedForReview: step.qId === 'Q8' || step.qId === 'Q9',
      isAnswered: Boolean(selectedAnswer),
      state: selectedAnswer
        ? step.qId === 'Q8'
          ? 'ANSWERED_AND_MARKED_FOR_REVIEW'
          : 'ANSWERED'
        : step.qId === 'Q9'
          ? 'MARKED_FOR_REVIEW'
          : 'NOT_ANSWERED',
      isCorrect: selectedAnswer ? isCorrect : false,
      earnedMarks: selectedAnswer ? earnedMarks : 0,
      selfAssessment: null,
      errorTag: step.errorTag || null,
    };
  }

  // Final Physics revisit stint (demonstrating Subject Movement round 2!)
  for (const rev of revisitQueue) {
    const q = qById.get(rev.qId);
    if (!q) continue;
    events.push({ type: 'question_enter', timestamp: cursorTs, questionId: q.id, subject: q.subject });
    cursorTs += rev.durationSec * 1000;
    events.push({ type: 'question_leave', timestamp: cursorTs, questionId: q.id, subject: q.subject });
  }

  events.push({ type: 'exam_submit', timestamp: cursorTs });

  const totalElapsedSec = Math.round((cursorTs - startTime) / 1000);
  const durationSec = examConfig.durationMinutes * 60;

  return {
    id: 'demo-seeded-attempt-v3',
    testId: test.id,
    testName: test.name,
    candidateName: 'Aarav Sharma',
    startTime,
    endTime: cursorTs,
    timeLeftSeconds: Math.max(0, durationSec - totalElapsedSec),
    examEndTimestamp: startTime + durationSec * 1000,
    responses,
    markingScheme: scheme,
    examConfig,
    telemetryEvents: events,
    isSubmitted: true,
    tabSwitchCount: 1,
  };
}

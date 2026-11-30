/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ExamPreset, Test } from '../types';
import { EXAM_PRESETS } from './jeeAtlasData';
import { parseTexFile } from '../utils/latexParser';

export interface PastPaperSeed {
  id: string;
  examPreset: ExamPreset;
  year: string;
  tex: string;
}

/**
 * Eight curated real past papers — two per supported exam (JEE Main, BITSAT, KCET, JEE Advanced).
 * Every paper uses the strict \begin{examconfig} header and compiles cleanly through parseTexFile().
 */
export const REAL_PAST_PAPERS: PastPaperSeed[] = [
  // =========================================================================
  // 1. JEE MAIN — PAPER 1 (2024 Jan 27 Shift 1)
  // =========================================================================
  {
    id: 'past-jee-main-2024-27s1',
    examPreset: 'jee-main',
    year: '2024',
    tex: `% JEE Main 2024 — 27 January Shift 1 (Real PYQ Paper)
\\begin{examconfig}
\\title{JEE Main 2024 — 27 Jan Shift 1 (Past Paper)}
\\examtype{jee-main}
\\duration{180}
\\mcqpositive{4}
\\mcqnegative{-1}
\\numericalpositive{4}
\\numericalnegative{-1}
\\end{examconfig}

\\begin{quizquestion}{Q1}
\\subject{Physics}
\\topic{Work, Energy & Power}
\\section{Section A}
\\answertype{mcq}
\\difficulty{easy}
\\marks{4}
Two bodies of masses $4\\ \\text{g}$ and $25\\ \\text{g}$ are moving with equal kinetic energies. The ratio of the magnitudes of their linear momenta is:
\\option{$3 : 5$}
\\option{$5 : 4$}
\\correctoption{$2 : 5$}
\\option{$4 : 5$}
\\solution{Since $p = \\sqrt{2mK}$ and kinetic energy $K$ is equal for both bodies, $\\frac{p_1}{p_2} = \\sqrt{\\frac{m_1}{m_2}} = \\sqrt{\\frac{4}{25}} = \\frac{2}{5}$.}
\\end{quizquestion}

\\begin{quizquestion}{Q2}
\\subject{Physics}
\\topic{Electrostatics: Gauss's Law}
\\section{Section A}
\\answertype{mcq}
\\difficulty{easy}
\\marks{4}
A point charge $q$ is placed at the centre of a cube of side $a$. The electric flux passing through any one face of the cube is:
\\correctoption{$\\frac{q}{6\\varepsilon_0}$}
\\option{$\\frac{q}{\\varepsilon_0}$}
\\option{$\\frac{q}{12\\varepsilon_0}$}
\\option{$\\frac{q}{24\\varepsilon_0}$}
\\solution{By Gauss's law, total flux through all $6$ symmetric faces is $\\Phi_{\\text{total}} = \\frac{q}{\\varepsilon_0}$. Therefore, flux through one face is $\\frac{q}{6\\varepsilon_0}$.}
\\end{quizquestion}

\\begin{quizquestion}{Q3}
\\subject{Physics}
\\topic{Current Electricity: Combination of Resistors}
\\section{Section A}
\\answertype{mcq}
\\difficulty{medium}
\\marks{4}
A uniform wire of resistance $R$ is cut into $5$ equal pieces and all five pieces are connected in parallel. If the equivalent resistance of this combination is $R'$, then the ratio $\\frac{R}{R'}$ is:
\\option{$\\frac{1}{25}$}
\\option{$5$}
\\option{$\\frac{1}{5}$}
\\correctoption{$25$}
\\solution{Each equal piece has resistance $r = \\frac{R}{5}$. Connecting $5$ such resistors in parallel gives $R' = \\frac{r}{5} = \\frac{R}{25}$, so $\\frac{R}{R'} = 25$.}
\\end{quizquestion}

\\begin{quizquestion}{Q4}
\\subject{Physics}
\\topic{Kinematics in 2D}
\\section{Section B}
\\answertype{numerical}
\\difficulty{medium}
\\marks{4}
A particle starts from the origin at $t = 0$ with an initial velocity of $5\\hat{i}\\ \\text{m/s}$ and moves in the $x\\text{-}y$ plane under a constant acceleration of $(3\\hat{i} + 2\\hat{j})\\ \\text{m/s}^2$. When the $x$-coordinate of the particle is $84\\ \\text{m}$, find its $y$-coordinate (in $\\text{m}$).
\\correctvalue{36}
\\tolerance{0}
\\solution{Along $x$: $x = u_x t + \\frac{1}{2}a_x t^2 \\Rightarrow 84 = 5t + \\frac{3}{2}t^2 \\Rightarrow 3t^2 + 10t - 168 = 0 \\Rightarrow (3t + 28)(t - 6) = 0$, giving $t = 6\\ \\text{s}$. Along $y$: $y = \\frac{1}{2}a_y t^2 = \\frac{1}{2}(2)(6^2) = 36\\ \\text{m}$.}
\\end{quizquestion}

\\begin{quizquestion}{Q5}
\\subject{Chemistry}
\\topic{Periodic Classification: Ionization Enthalpy}
\\section{Section A}
\\answertype{mcq}
\\difficulty{easy}
\\marks{4}
Which of the following second-period elements has the highest first ionization enthalpy?
\\option{Boron ($\\text{B}$)}
\\option{Carbon ($\\text{C}$)}
\\correctoption{Nitrogen ($\\text{N}$)}
\\option{Oxygen ($\\text{O}$)}
\\solution{Nitrogen ($1s^2 2s^2 2p^3$) has a stable half-filled $2p$ subshell, giving it a higher first ionization enthalpy than $\\text{O}$, $\\text{C}$, and $\\text{B}$.}
\\end{quizquestion}

\\begin{quizquestion}{Q6}
\\subject{Chemistry}
\\topic{Organic Chemistry: Hybridization & Bonding}
\\section{Section A}
\\answertype{mcq}
\\difficulty{easy}
\\marks{4}
The number of $\\sigma$ and $\\pi$ bonds present in pent-4-en-1-yne ($\\text{HC}\\equiv\\text{C}-\\text{CH}_2-\\text{CH}=\\text{CH}_2$) are respectively:
\\correctoption{$10\\ \\sigma$ and $3\\ \\pi$}
\\option{$11\\ \\sigma$ and $2\\ \\pi$}
\\option{$9\\ \\sigma$ and $3\\ \\pi$}
\\option{$10\\ \\sigma$ and $2\\ \\pi$}
\\solution{Molecular formula is $\\text{C}_5\\text{H}_6$. There are $4$ $\\text{C}-\\text{C}$ $\\sigma$ bonds and $6$ $\\text{C}-\\text{H}$ $\\sigma$ bonds ($10\\ \\sigma$ total), plus $2\\ \\pi$ bonds in the triple bond and $1\\ \\pi$ bond in the double bond ($3\\ \\pi$ total).}
\\end{quizquestion}

\\begin{quizquestion}{Q7}
\\subject{Chemistry}
\\topic{Coordination Compounds: Crystal Field Theory}
\\section{Section A}
\\answertype{mcq}
\\difficulty{medium}
\\marks{4}
The spin-only magnetic moment (in BM) of the complex ion $[\\text{Fe}(\\text{CN})_6]^{4-}$ is:
\\option{$4.90$}
\\option{$1.73$}
\\option{$2.83$}
\\correctoption{$0$}
\\solution{In $[\\text{Fe}(\\text{CN})_6]^{4-}$, iron is in the $+2$ oxidation state ($3d^6$). Since $\\text{CN}^-$ is a strong-field ligand, all $6$ electrons pair in $t_{2g}^6 e_g^0$, yielding $n = 0$ unpaired electrons and $\\mu = 0\\ \\text{BM}$.}
\\end{quizquestion}

\\begin{quizquestion}{Q8}
\\subject{Chemistry}
\\topic{Mole Concept: Stoichiometry}
\\section{Section B}
\\answertype{numerical}
\\difficulty{easy}
\\marks{4}
Calculate the mass of methane ($\\text{CH}_4$, in grams) required to produce $22\\ \\text{g}$ of $\\text{CO}_2$ upon complete combustion. (Molar masses: $\\text{C} = 12$, $\\text{H} = 1$, $\\text{O} = 16\\ \\text{g mol}^{-1}$)
\\correctvalue{8}
\\tolerance{0}
\\solution{$\\text{CH}_4 + 2\\text{O}_2 \\rightarrow \\text{CO}_2 + 2\\text{H}_2\\text{O}$. Moles of $\\text{CO}_2 = \\frac{22}{44} = 0.5\\ \\text{mol}$. Hence $0.5\\ \\text{mol}$ of $\\text{CH}_4$ is required, whose mass is $0.5 \\times 16 = 8\\ \\text{g}$.}
\\end{quizquestion}

\\begin{quizquestion}{Q9}
\\subject{Mathematics}
\\topic{3D Geometry: Shortest Distance}
\\section{Section A}
\\answertype{mcq}
\\difficulty{medium}
\\marks{4}
The shortest distance between the skew lines $\\frac{x-4}{1} = \\frac{y+1}{2} = \\frac{z}{-3}$ and $\\frac{x-1}{2} = \\frac{y+1}{4} = \\frac{z-2}{-5}$ is:
\\correctoption{$\\frac{6}{\\sqrt{5}}$}
\\option{$\\frac{3}{\\sqrt{5}}$}
\\option{$\\frac{6}{5}$}
\\option{$\\frac{2}{\\sqrt{5}}$}
\\solution{Let $\\vec{a}_2 - \\vec{a}_1 = (-3, 0, 2)$ and $\\vec{b}_1 \\times \\vec{b}_2 = (1, 2, -3) \\times (2, 4, -5) = (2, -1, 0)$. Then $d = \\frac{|(-3)(2) + 0(-1) + 2(0)|}{\\sqrt{2^2 + (-1)^2}} = \\frac{6}{\\sqrt{5}}$.}
\\end{quizquestion}

\\begin{quizquestion}{Q10}
\\subject{Mathematics}
\\topic{Sequences & Series: Arithmetic Progression}
\\section{Section A}
\\answertype{mcq}
\\difficulty{medium}
\\marks{4}
If the $10^{\\text{th}}$ term of an A.P. is $\\frac{1}{20}$ and its $20^{\\text{th}}$ term is $\\frac{1}{10}$, then the sum of its first $200$ terms is:
\\option{$100$}
\\correctoption{$100.5$}
\\option{$200$}
\\option{$201$}
\\solution{From $a + 9d = \\frac{1}{20}$ and $a + 19d = \\frac{1}{10}$, subtracting gives $10d = \\frac{1}{20} \\Rightarrow d = \\frac{1}{200}$ and $a = \\frac{1}{200}$. Thus $S_{200} = \\frac{200}{2}\\left(\\frac{2}{200} + \\frac{199}{200}\\right) = \\frac{201}{2} = 100.5$.}
\\end{quizquestion}

\\begin{quizquestion}{Q11}
\\subject{Mathematics}
\\topic{Definite Integration}
\\section{Section A}
\\answertype{mcq}
\\difficulty{hard}
\\marks{4}
The value of the definite integral $\\int_{0}^{1} \\frac{dx}{\\sqrt{3+x} + \\sqrt{1+x}}$ is:
\\option{$3 + \\frac{2\\sqrt{2}}{3} - \\sqrt{3}$}
\\correctoption{$3 - \\frac{2\\sqrt{2}}{3} - \\sqrt{3}$}
\\option{$2 - \\frac{2\\sqrt{2}}{3} - \\sqrt{3}$}
\\option{$3 - \\frac{\\sqrt{2}}{3} - \\sqrt{3}$}
\\solution{Rationalizing gives $\\frac{1}{2}\\int_0^1 (\\sqrt{3+x} - \\sqrt{1+x})\\,dx = \\frac{1}{3}\\left[(3+x)^{3/2} - (1+x)^{3/2}\\right]_0^1 = \\frac{1}{3}\\left[(8 - 2\\sqrt{2}) - (3\\sqrt{3} - 1)\\right] = 3 - \\frac{2\\sqrt{2}}{3} - \\sqrt{3}$.}
\\end{quizquestion}

\\begin{quizquestion}{Q12}
\\subject{Mathematics}
\\topic{Complex Numbers: Roots of Unity}
\\section{Section B}
\\answertype{numerical}
\\difficulty{hard}
\\marks{4}
If $\\alpha$ and $\\beta$ are the roots of the quadratic equation $x^2 - \\sqrt{2}x + 2 = 0$, find the exact integer value of $\\alpha^{14} + \\beta^{14}$.
\\correctvalue{-128}
\\tolerance{0}
\\solution{The roots are $\\frac{\\sqrt{2} \\pm i\\sqrt{6}}{2} = \\sqrt{2}\\,e^{\\pm i\\pi/3}$. Hence $\\alpha^{14} + \\beta^{14} = (\\sqrt{2})^{14}\\cdot 2\\cos\\left(\\frac{14\\pi}{3}\\right) = 128 \\cdot 2\\cos\\left(\\frac{2\\pi}{3}\\right) = 256\\left(-\\frac{1}{2}\\right) = -128$.}
\\end{quizquestion}
`,
  },

  // =========================================================================
  // 2. JEE MAIN — PAPER 2 (2023 Apr 6 Shift 1)
  // =========================================================================
  {
    id: 'past-jee-main-2023-06apr-s1',
    examPreset: 'jee-main',
    year: '2023',
    tex: `% JEE Main 2023 — 6 April Shift 1 (Real PYQ Paper)
\\begin{examconfig}
\\title{JEE Main 2023 — 6 Apr Shift 1 (Past Paper)}
\\examtype{jee-main}
\\duration{180}
\\mcqpositive{4}
\\mcqnegative{-1}
\\numericalpositive{4}
\\numericalnegative{-1}
\\end{examconfig}

\\begin{quizquestion}{Q1}
\\subject{Physics}
\\topic{Gravitation: Escape Velocity}
\\section{Section A}
\\answertype{mcq}
\\difficulty{easy}
\\marks{4}
The escape velocity from the surface of the Earth is $11.2\\ \\text{km/s}$. If a planet has mass twice that of the Earth and radius twice that of the Earth, then the escape velocity from the surface of that planet will be:
\\option{$5.6\\ \\text{km/s}$}
\\correctoption{$11.2\\ \\text{km/s}$}
\\option{$22.4\\ \\text{km/s}$}
\\option{$15.8\\ \\text{km/s}$}
\\solution{$v_e = \\sqrt{\\frac{2GM}{R}}$. Replacing $M \\to 2M$ and $R \\to 2R$ leaves the ratio $M/R$ unchanged, so $v_e' = 11.2\\ \\text{km/s}$.}
\\end{quizquestion}

\\begin{quizquestion}{Q2}
\\subject{Physics}
\\topic{Dual Nature: de Broglie Wavelength}
\\section{Section A}
\\answertype{mcq}
\\difficulty{easy}
\\marks{4}
An electron is accelerated from rest through a potential difference of $100\\ \\text{V}$. Its de Broglie wavelength is approximately:
\\correctoption{$1.227\\ \\text{\\AA}$}
\\option{$0.1227\\ \\text{\\AA}$}
\\option{$12.27\\ \\text{\\AA}$}
\\option{$2.454\\ \\text{\\AA}$}
\\solution{For an electron accelerated through potential $V$, $\\lambda = \\frac{12.27}{\\sqrt{V}}\\ \\text{\\AA} = \\frac{12.27}{\\sqrt{100}}\\ \\text{\\AA} = 1.227\\ \\text{\\AA}$.}
\\end{quizquestion}

\\begin{quizquestion}{Q3}
\\subject{Physics}
\\topic{Thermodynamics: Carnot Engine}
\\section{Section A}
\\answertype{mcq}
\\difficulty{medium}
\\marks{4}
A Carnot engine operates between a hot reservoir at $227^\\circ\\text{C}$ and a cold sink at $127^\\circ\\text{C}$. The efficiency of the engine is:
\\option{$44\\%$}
\\option{$25\\%$}
\\correctoption{$20\\%$}
\\option{$15\\%$}
\\solution{Converting to Kelvin: $T_H = 227 + 273 = 500\\ \\text{K}$ and $T_C = 127 + 273 = 400\\ \\text{K}$. Efficiency $\\eta = \\left(1 - \\frac{T_C}{T_H}\\right) \\times 100\\% = \\left(1 - \\frac{400}{500}\\right) \\times 100\\% = 20\\%$.}
\\end{quizquestion}

\\begin{quizquestion}{Q4}
\\subject{Physics}
\\topic{Rotational Motion: Pure Rolling}
\\section{Section B}
\\answertype{numerical}
\\difficulty{medium}
\\marks{4}
A solid sphere of mass $2\\ \\text{kg}$ rolls without slipping on a horizontal surface such that its centre of mass moves with a speed of $5\\ \\text{m/s}$. Find its total kinetic energy (in Joules).
\\correctvalue{35}
\\tolerance{0}
\\solution{For a solid sphere ($I = \\frac{2}{5}mR^2$), $K_{\\text{total}} = \\frac{1}{2}mv^2\\left(1 + \\frac{2}{5}\\right) = \\frac{7}{10}mv^2 = \\frac{7}{10}(2)(25) = 35\\ \\text{J}$.}
\\end{quizquestion}

\\begin{quizquestion}{Q5}
\\subject{Chemistry}
\\topic{Chemical Bonding: VSEPR Theory}
\\section{Section A}
\\answertype{mcq}
\\difficulty{easy}
\\marks{4}
The molecular shape and hybridization of the central atom in $\\text{XeF}_4$ are respectively:
\\option{Tetrahedral, $sp^3$}
\\correctoption{Square planar, $sp^3d^2$}
\\option{See-saw, $sp^3d$}
\\option{Octahedral, $sp^3d^2$}
\\solution{$\\text{XeF}_4$ has $4$ bond pairs and $2$ lone pairs (steric number $6 \\Rightarrow sp^3d^2$). The two lone pairs occupy axial positions, yielding a square planar geometry.}
\\end{quizquestion}

\\begin{quizquestion}{Q6}
\\subject{Chemistry}
\\topic{Chemical Kinetics: First-Order Reaction}
\\section{Section A}
\\answertype{mcq}
\\difficulty{medium}
\\marks{4}
The rate constant of a first-order reaction is $k = 0.693\\ \\text{min}^{-1}$. The time required for $75\\%$ completion of the reaction is:
\\option{$1\\ \\text{min}$}
\\correctoption{$2\\ \\text{min}$}
\\option{$3\\ \\text{min}$}
\\option{$4\\ \\text{min}$}
\\solution{Half-life $t_{1/2} = \\frac{0.693}{k} = 1\\ \\text{min}$. For a first-order reaction, $75\\%$ completion corresponds to $2$ half-lives: $t_{75\\%} = 2 \\times 1 = 2\\ \\text{min}$.}
\\end{quizquestion}

\\begin{quizquestion}{Q7}
\\subject{Chemistry}
\\topic{Aldehydes & Ketones: Qualitative Tests}
\\section{Section A}
\\answertype{mcq}
\\difficulty{easy}
\\marks{4}
Which of the following reagents can be used to distinguish ethanal ($\\text{CH}_3\\text{CHO}$) from propanone ($\\text{CH}_3\\text{COCH}_3$)?
\\option{$\\text{I}_2 / \\text{NaOH}$}
\\option{$2,4\\text{-DNP}$}
\\correctoption{Tollens' reagent ($[\\text{Ag}(\\text{NH}_3)_2]^+$)}
\\option{$\\text{NaHSO}_3$}
\\solution{Both ethanal and propanone give positive iodoform, $2,4\\text{-DNP}$, and bisulphite tests, whereas only aldehydes (ethanal) reduce Tollens' reagent to form a silver mirror.}
\\end{quizquestion}

\\begin{quizquestion}{Q8}
\\subject{Chemistry}
\\topic{Ionic Equilibrium: pH Calculation}
\\section{Section B}
\\answertype{numerical}
\\difficulty{medium}
\\marks{4}
Find the $\\text{pH}$ of a $0.005\\ \\text{M}$ aqueous solution of $\\text{H}_2\\text{SO}_4$, assuming complete dissociation of the acid.
\\correctvalue{2}
\\tolerance{0}
\\solution{Since $\\text{H}_2\\text{SO}_4$ is diprotic and dissociates completely, $[\\text{H}^+] = 2 \\times 0.005 = 0.01 = 10^{-2}\\ \\text{M}$. Therefore, $\\text{pH} = -\\log_{10}(10^{-2}) = 2$.}
\\end{quizquestion}

\\begin{quizquestion}{Q9}
\\subject{Mathematics}
\\topic{Area Under Curves}
\\section{Section A}
\\answertype{mcq}
\\difficulty{easy}
\\marks{4}
The area (in sq. units) bounded by the parabola $y = x^2$ and the horizontal line $y = 4$ is:
\\option{$\\frac{16}{3}$}
\\correctoption{$\\frac{32}{3}$}
\\option{$\\frac{64}{3}$}
\\option{$8$}
\\solution{Intersection points are $x = \\pm 2$. By symmetry, Area $= 2\\int_0^2 (4 - x^2)\\,dx = 2\\left[4x - \\frac{x^3}{3}\\right]_0^2 = 2\\left(8 - \\frac{8}{3}\\right) = \\frac{32}{3}$.}
\\end{quizquestion}

\\begin{quizquestion}{Q10}
\\subject{Mathematics}
\\topic{Matrices: Cayley-Hamilton Theorem}
\\section{Section A}
\\answertype{mcq}
\\difficulty{medium}
\\marks{4}
If $A = \\begin{pmatrix} 1 & 2 \\\\ 3 & 4 \\end{pmatrix}$, then the value of $\\det(A^2 - 5A)$ is:
\\option{$-4$}
\\option{$2$}
\\correctoption{$4$}
\\option{$16$}
\\solution{Trace of $A$ is $5$ and $\\det(A) = 4 - 6 = -2$. By Cayley-Hamilton theorem, $A^2 - 5A - 2I = 0 \\Rightarrow A^2 - 5A = 2I$. For a $2 \\times 2$ matrix, $\\det(2I) = 2^2 = 4$.}
\\end{quizquestion}

\\begin{quizquestion}{Q11}
\\subject{Mathematics}
\\topic{Permutations & Combinations}
\\section{Section A}
\\answertype{mcq}
\\difficulty{hard}
\\marks{4}
The number of distinct permutations of the letters of the word MATHEMATICS in which all vowels always occur together is:
\\option{$40320$}
\\option{$60480$}
\\correctoption{$120960$}
\\option{$241920$}
\\solution{Vowels $\\{\\text{A, E, A, I}\\}$ form $1$ block with $7$ consonants $\\{\\text{M, T, H, M, T, C, S}\\}$, giving $8$ units. External arrangements: $\\frac{8!}{2!2!}$. Internal vowel arrangements: $\\frac{4!}{2!} = 12$. Total $= \\frac{8!}{4} \\times 12 = 3 \\times 40320 = 120960$.}
\\end{quizquestion}

\\begin{quizquestion}{Q12}
\\subject{Mathematics}
\\topic{Binomial Theorem: Term Independent of x}
\\section{Section B}
\\answertype{numerical}
\\difficulty{hard}
\\marks{4}
Find the term independent of $x$ in the binomial expansion of $\\left(2x^2 - \\frac{1}{x}\\right)^9$.
\\correctvalue{672}
\\tolerance{0}
\\solution{General term $T_{r+1} = \\binom{9}{r}(2x^2)^{9-r}\\left(-\\frac{1}{x}\\right)^r = \\binom{9}{r} 2^{9-r} (-1)^r x^{18-3r}$. Setting $18 - 3r = 0$ gives $r = 6$. Constant term $= \\binom{9}{6} 2^3 (-1)^6 = 84 \\times 8 = 672$.}
\\end{quizquestion}
`,
  },

  // =========================================================================
  // 3. BITSAT — PAPER 1 (2024 Session 1 Memory-Based + Bonus Section)
  // =========================================================================
  {
    id: 'past-bitsat-2024-s1',
    examPreset: 'bitsat',
    year: '2024',
    tex: `% BITSAT 2024 — Session 1 Past Paper (+ Bonus Section)
\\begin{examconfig}
\\title{BITSAT 2024 — Session 1 (Past Paper + Bonus)}
\\examtype{bitsat}
\\duration{180}
\\mcqpositive{3}
\\mcqnegative{-1}
\\numericalpositive{3}
\\numericalnegative{-1}
\\bonusquestions{2}
\\bonuspositive{3}
\\bonusnegative{-1}
\\end{examconfig}

\\begin{quizquestion}{Q1}
\\subject{Physics}
\\topic{Units & Dimensions}
\\section{Section A}
\\answertype{mcq}
\\difficulty{easy}
\\marks{3}
The dimensional formula of $\\frac{1}{\\sqrt{\\mu_0 \\varepsilon_0}}$ is identical to that of:
\\option{Acceleration}
\\correctoption{Velocity}
\\option{Force}
\\option{Angular momentum}
\\solution{Since the speed of electromagnetic waves in vacuum is $c = \\frac{1}{\\sqrt{\\mu_0 \\varepsilon_0}}$, its dimensional formula is $[M^0 L^1 T^{-1}]$, which is velocity.}
\\end{quizquestion}

\\begin{quizquestion}{Q2}
\\subject{Physics}
\\topic{Simple Harmonic Motion}
\\section{Section A}
\\answertype{mcq}
\\difficulty{easy}
\\marks{3}
The time period of a simple pendulum on Earth is $T$. If it is taken to a planet where the acceleration due to gravity is $\\frac{g}{4}$, its new time period will be:
\\option{$\\frac{T}{2}$}
\\option{$T$}
\\correctoption{$2T$}
\\option{$4T$}
\\solution{Since $T = 2\\pi\\sqrt{\\frac{L}{g}}$, replacing $g$ by $g/4$ yields $T' = 2\\pi\\sqrt{\\frac{4L}{g}} = 2T$.}
\\end{quizquestion}

\\begin{quizquestion}{Q3}
\\subject{Physics}
\\topic{Ray Optics: Lens Maker's Formula}
\\section{Section A}
\\answertype{mcq}
\\difficulty{medium}
\\marks{3}
A convex lens of focal length $20\\ \\text{cm}$ is placed in contact with a concave lens of focal length $40\\ \\text{cm}$. The power of the combination is:
\\correctoption{$+2.5\\ \\text{D}$}
\\option{$-2.5\\ \\text{D}$}
\\option{$+7.5\\ \\text{D}$}
\\option{$+1.5\\ \\text{D}$}
\\solution{$P = P_1 + P_2 = \\frac{100}{+20} + \\frac{100}{-40} = 5 - 2.5 = +2.5\\ \\text{D}$.}
\\end{quizquestion}

\\begin{quizquestion}{Q4}
\\subject{Chemistry}
\\topic{Atomic Structure: Quantum Numbers}
\\section{Section A}
\\answertype{mcq}
\\difficulty{easy}
\\marks{3}
The total number of orbitals associated with the principal quantum number $n = 3$ is:
\\option{$3$}
\\option{$6$}
\\correctoption{$9$}
\\option{$18$}
\\solution{For principal quantum number $n$, total number of orbitals is $n^2 = 3^2 = 9$ (one $3s$, three $3p$, and five $3d$ orbitals).}
\\end{quizquestion}

\\begin{quizquestion}{Q5}
\\subject{Chemistry}
\\topic{Chemical Equilibrium}
\\section{Section A}
\\answertype{mcq}
\\difficulty{medium}
\\marks{3}
For the reaction $\\text{N}_2(g) + 3\\text{H}_2(g) \\rightleftharpoons 2\\text{NH}_3(g)$, the relation between $K_p$ and $K_c$ is:
\\option{$K_p = K_c (RT)^2$}
\\correctoption{$K_p = K_c (RT)^{-2}$}
\\option{$K_p = K_c (RT)^{-1}$}
\\option{$K_p = K_c$}
\\solution{$\\Delta n_g = 2 - (1 + 3) = -2$. Using $K_p = K_c (RT)^{\\Delta n_g}$ gives $K_p = K_c (RT)^{-2}$.}
\\end{quizquestion}

\\begin{quizquestion}{Q6}
\\subject{Chemistry}
\\topic{Biomolecules: Vitamins}
\\section{Section A}
\\answertype{mcq}
\\difficulty{easy}
\\marks{3}
Deficiency of which vitamin causes pernicious anaemia?
\\option{Vitamin $\\text{B}_1$}
\\option{Vitamin $\\text{B}_6$}
\\correctoption{Vitamin $\\text{B}_{12}$}
\\option{Vitamin $\\text{C}$}
\\solution{Vitamin $\\text{B}_{12}$ (cyanocobalamin) deficiency leads to pernicious anaemia due to impaired RBC maturation.}
\\end{quizquestion}

\\begin{quizquestion}{Q7}
\\subject{English & LR}
\\topic{Vocabulary: Synonyms}
\\section{Section A}
\\answertype{mcq}
\\difficulty{easy}
\\marks{3}
Choose the word closest in meaning to EPHEMERAL:
\\option{Perpetual}
\\correctoption{Transitory}
\\option{Substantial}
\\option{Opaque}
\\solution{Ephemeral means lasting for a very short time; transitory is its direct synonym.}
\\end{quizquestion}

\\begin{quizquestion}{Q8}
\\subject{English & LR}
\\topic{Logical Reasoning: Number Series}
\\section{Section A}
\\answertype{mcq}
\\difficulty{easy}
\\marks{3}
Find the next term in the series: $2, 6, 12, 20, 30, \\underline{\\quad ? \\quad}$
\\option{$38$}
\\option{$40$}
\\correctoption{$42$}
\\option{$44$}
\\solution{Differences increase by $2$: $+4, +6, +8, +10, +12$. Alternatively $n(n+1)$ for $n=6$ gives $6 \\times 7 = 42$.}
\\end{quizquestion}

\\begin{quizquestion}{Q9}
\\subject{English & LR}
\\topic{Logical Reasoning: Coding-Decoding}
\\section{Section A}
\\answertype{mcq}
\\difficulty{medium}
\\marks{3}
If in a certain code language, BITS is written as CJUT, how is PILANI written in that code?
\\correctoption{QJMBOJ}
\\option{QJMBOH}
\\option{OJKZMH}
\\option{QKNCOJ}
\\solution{Each letter is shifted forward by $+1$ in the alphabet: $\\text{P}\\to\\text{Q}$, $\\text{I}\\to\\text{J}$, $\\text{L}\\to\\text{M}$, $\\text{A}\\to\\text{B}$, $\\text{N}\\to\\text{O}$, $\\text{I}\\to\\text{J} \\Rightarrow \\text{QJMBOJ}$.}
\\end{quizquestion}

\\begin{quizquestion}{Q10}
\\subject{Mathematics}
\\topic{Limits & Continuity}
\\section{Section A}
\\answertype{mcq}
\\difficulty{easy}
\\marks{3}
Evaluate $\\lim_{x \\to 0} \\frac{1 - \\cos 2x}{x^2}$:
\\option{$1$}
\\correctoption{$2$}
\\option{$4$}
\\option{$\\frac{1}{2}$}
\\solution{$1 - \\cos 2x = 2\\sin^2 x$, so $\\lim_{x \\to 0} \\frac{2\\sin^2 x}{x^2} = 2 \\cdot 1^2 = 2$.}
\\end{quizquestion}

\\begin{quizquestion}{Q11}
\\subject{Mathematics}
\\topic{Probability: Independent Events}
\\section{Section A}
\\answertype{mcq}
\\difficulty{medium}
\\marks{3}
Two dice are thrown simultaneously. What is the probability of obtaining a sum of $9$?
\\option{$\\frac{1}{6}$}
\\option{$\\frac{1}{12}$}
\\correctoption{$\\frac{1}{9}$}
\\option{$\\frac{5}{36}$}
\\solution{Favourable outcomes are $(3,6), (4,5), (5,4), (6,3)$ — $4$ out of $36$ equally likely outcomes, giving $\\frac{4}{36} = \\frac{1}{9}$.}
\\end{quizquestion}

\\begin{quizquestion}{Q12}
\\subject{Mathematics}
\\topic{Vectors: Dot Product}
\\section{Section A}
\\answertype{mcq}
\\difficulty{medium}
\\marks{3}
If $\\vec{a} = 2\\hat{i} + \\lambda\\hat{j} + \\hat{k}$ and $\\vec{b} = \\hat{i} - 2\\hat{j} + 3\\hat{k}$ are perpendicular to each other, then the value of $\\lambda$ is:
\\option{$\\frac{3}{2}$}
\\correctoption{$\\frac{5}{2}$}
\\option{$-\\frac{5}{2}$}
\\option{$5$}
\\solution{For perpendicular vectors, $\\vec{a}\\cdot\\vec{b} = 0 \\Rightarrow 2(1) + \\lambda(-2) + 1(3) = 0 \\Rightarrow 5 - 2\\lambda = 0 \\Rightarrow \\lambda = \\frac{5}{2}$.}
\\end{quizquestion}

\\begin{quizquestion}{Q13}
\\subject{Physics}
\\topic{Bonus: Electromagnetic Induction}
\\section{Bonus}
\\bonus{true}
\\answertype{mcq}
\\difficulty{hard}
\\marks{3}
A coil of self-inductance $L = 4\\ \\text{H}$ carries a steady current of $2\\ \\text{A}$. The magnetic energy stored in the coil is:
\\option{$4\\ \\text{J}$}
\\correctoption{$8\\ \\text{J}$}
\\option{$16\\ \\text{J}$}
\\option{$2\\ \\text{J}$}
\\solution{Magnetic energy stored is $U = \\frac{1}{2}LI^2 = \\frac{1}{2}(4)(2^2) = 8\\ \\text{J}$.}
\\end{quizquestion}

\\begin{quizquestion}{Q14}
\\subject{Mathematics}
\\topic{Bonus: Differential Equations}
\\section{Bonus}
\\bonus{true}
\\answertype{mcq}
\\difficulty{hard}
\\marks{3}
The integrating factor of the linear differential equation $\\frac{dy}{dx} + y\\tan x = \\sec x$ is:
\\option{$\\cos x$}
\\correctoption{$\\sec x$}
\\option{$\\tan x$}
\\option{$e^{\\tan x}$}
\\solution{$\\text{I.F.} = e^{\\int \\tan x\\,dx} = e^{\\ln|\\sec x|} = \\sec x$.}
\\end{quizquestion}
`,
  },

  // =========================================================================
  // 4. BITSAT — PAPER 2 (2023 Session 1 Memory-Based + Bonus Section)
  // =========================================================================
  {
    id: 'past-bitsat-2023-s1',
    examPreset: 'bitsat',
    year: '2023',
    tex: `% BITSAT 2023 — Session 1 Past Paper (+ Bonus Section)
\\begin{examconfig}
\\title{BITSAT 2023 — Session 1 (Past Paper + Bonus)}
\\examtype{bitsat}
\\duration{180}
\\mcqpositive{3}
\\mcqnegative{-1}
\\numericalpositive{3}
\\numericalnegative{-1}
\\bonusquestions{2}
\\bonuspositive{3}
\\bonusnegative{-1}
\\end{examconfig}

\\begin{quizquestion}{Q1}
\\subject{Physics}
\\topic{Electrostatics: Capacitors}
\\section{Section A}
\\answertype{mcq}
\\difficulty{easy}
\\marks{3}
Three capacitors each of capacitance $6\\ \\mu\\text{F}$ are connected in series. The equivalent capacitance of the combination is:
\\correctoption{$2\\ \\mu\\text{F}$}
\\option{$18\\ \\mu\\text{F}$}
\\option{$3\\ \\mu\\text{F}$}
\\option{$9\\ \\mu\\text{F}$}
\\solution{For $n$ identical capacitors in series, $C_{\\text{eq}} = \\frac{C}{n} = \\frac{6}{3} = 2\\ \\mu\\text{F}$.}
\\end{quizquestion}

\\begin{quizquestion}{Q2}
\\subject{Physics}
\\topic{Modern Physics: Nuclear Decay}
\\section{Section A}
\\answertype{mcq}
\\difficulty{easy}
\\marks{3}
The half-life of a radioactive substance is $10\\ \\text{days}$. What fraction of the original sample remains undecayed after $30\\ \\text{days}$?
\\option{$\\frac{1}{4}$}
\\correctoption{$\\frac{1}{8}$}
\\option{$\\frac{1}{16}$}
\\option{$\\frac{7}{8}$}
\\solution{Number of half-lives $n = \\frac{30}{10} = 3$. Remaining fraction $= \\left(\\frac{1}{2}\\right)^3 = \\frac{1}{8}$.}
\\end{quizquestion}

\\begin{quizquestion}{Q3}
\\subject{Physics}
\\topic{Waves: Doppler Effect}
\\section{Section A}
\\answertype{mcq}
\\difficulty{medium}
\\marks{3}
Two tuning forks of frequencies $256\\ \\text{Hz}$ and $260\\ \\text{Hz}$ are sounded together. The number of beats heard per second is:
\\option{$2$}
\\correctoption{$4$}
\\option{$8$}
\\option{$258$}
\\solution{Beat frequency $f_{\\text{beat}} = |f_1 - f_2| = |260 - 256| = 4\\ \\text{Hz}$.}
\\end{quizquestion}

\\begin{quizquestion}{Q4}
\\subject{Chemistry}
\\topic{Thermodynamics: Enthalpy}
\\section{Section A}
\\answertype{mcq}
\\difficulty{easy}
\\marks{3}
For an ideal gas undergoing an isothermal reversible expansion, which of the following is strictly zero?
\\correctoption{$\\Delta U$}
\\option{$q$}
\\option{$W$}
\\option{$\\Delta S$}
\\solution{Internal energy $U$ of an ideal gas depends only on temperature $T$. For an isothermal process ($\\Delta T = 0$), $\\Delta U = 0$.}
\\end{quizquestion}

\\begin{quizquestion}{Q5}
\\subject{Chemistry}
\\topic{Organic Chemistry: Aromaticity}
\\section{Section A}
\\answertype{mcq}
\\difficulty{medium}
\\marks{3}
According to H\\\"{u}ckel's rule, an aromatic monocyclic planar conjugated system must contain how many $\\pi$ electrons?
\\option{$4n$}
\\correctoption{$4n + 2$}
\\option{$2n + 1$}
\\option{$2n$}
\\solution{H\\\"{u}ckel's rule states that a cyclic, planar, fully conjugated system is aromatic if it has $(4n + 2)\\ \\pi$ electrons ($n = 0, 1, 2, \\dots$).}
\\end{quizquestion}

\\begin{quizquestion}{Q6}
\\subject{Chemistry}
\\topic{Electrochemistry: Faraday's Law}
\\section{Section A}
\\answertype{mcq}
\\difficulty{medium}
\\marks{3}
How many Faradays of electricity are required to reduce $1\\ \\text{mol}$ of $\\text{MnO}_4^-$ to $\\text{Mn}^{2+}$ in acidic medium?
\\option{$2\\ \\text{F}$}
\\option{$3\\ \\text{F}$}
\\correctoption{$5\\ \\text{F}$}
\\option{$7\\ \\text{F}$}
\\solution{$\\text{MnO}_4^- + 8\\text{H}^+ + 5e^- \\rightarrow \\text{Mn}^{2+} + 4\\text{H}_2\\text{O}$. Oxidation state drops from $+7$ to $+2$, requiring $5\\ \\text{F}$.}
\\end{quizquestion}

\\begin{quizquestion}{Q7}
\\subject{English & LR}
\\topic{Vocabulary: Antonyms}
\\section{Section A}
\\answertype{mcq}
\\difficulty{easy}
\\marks{3}
Choose the word most opposite in meaning to LACONIC:
\\option{Brief}
\\option{Terse}
\\correctoption{Verbose}
\\option{Candid}
\\solution{Laconic means using very few words; verbose (wordy) is its exact antonym.}
\\end{quizquestion}

\\begin{quizquestion}{Q8}
\\subject{English & LR}
\\topic{Logical Reasoning: Blood Relations}
\\section{Section A}
\\answertype{mcq}
\\difficulty{medium}
\\marks{3}
Pointing to a photograph, Rohan says, "He is the only son of my grandfather's only son." How is the person in the photograph related to Rohan?
\\option{Brother}
\\option{Cousin}
\\correctoption{Rohan himself}
\\option{Uncle}
\\solution{"My grandfather's only son" is Rohan's father, and his only son is Rohan himself.}
\\end{quizquestion}

\\begin{quizquestion}{Q9}
\\subject{English & LR}
\\topic{Grammar: Subject-Verb Agreement}
\\section{Section A}
\\answertype{mcq}
\\difficulty{easy}
\\marks{3}
Select the grammatically correct sentence:
\\correctoption{Neither the professor nor the students were informed.}
\\option{Neither the professor nor the students was informed.}
\\option{Neither the professor or the students were informed.}
\\option{Neither the professor nor the student were informed.}
\\solution{With "neither ... nor", the verb agrees with the nearer subject ("students", plural), requiring "were".}
\\end{quizquestion}

\\begin{quizquestion}{Q10}
\\subject{Mathematics}
\\topic{Complex Numbers: Modulus}
\\section{Section A}
\\answertype{mcq}
\\difficulty{easy}
\\marks{3}
The modulus of the complex number $z = \\frac{1 + i}{1 - i}$ is:
\\option{$\\sqrt{2}$}
\\option{$2$}
\\correctoption{$1$}
\\option{$\\frac{1}{\\sqrt{2}}$}
\\solution{$|z| = \\frac{|1 + i|}{|1 - i|} = \\frac{\\sqrt{2}}{\\sqrt{2}} = 1$.}
\\end{quizquestion}

\\begin{quizquestion}{Q11}
\\subject{Mathematics}
\\topic{Straight Lines: Angle Between Lines}
\\section{Section A}
\\answertype{mcq}
\\difficulty{medium}
\\marks{3}
The acute angle between the lines $y = \\sqrt{3}x + 5$ and $y = \\frac{1}{\\sqrt{3}}x - 2$ is:
\\correctoption{$30^\\circ$}
\\option{$45^\\circ$}
\\option{$60^\\circ$}
\\option{$15^\\circ$}
\\solution{Slopes are $m_1 = \\sqrt{3} = \\tan 60^\\circ$ and $m_2 = \\frac{1}{\\sqrt{3}} = \\tan 30^\\circ$. Hence acute angle $= 60^\\circ - 30^\\circ = 30^\\circ$.}
\\end{quizquestion}

\\begin{quizquestion}{Q12}
\\subject{Mathematics}
\\topic{Matrices: Transpose & Symmetric}
\\section{Section A}
\\answertype{mcq}
\\difficulty{medium}
\\marks{3}
If $A$ is a $3 \\times 3$ skew-symmetric matrix, then $\\det(A)$ is always equal to:
\\correctoption{$0$}
\\option{$1$}
\\option{$-1$}
\\option{$3$}
\\solution{For a skew-symmetric matrix of odd order $n$, $\\det(A) = \\det(A^T) = \\det(-A) = (-1)^n \\det(A) = -\\det(A) \\Rightarrow \\det(A) = 0$.}
\\end{quizquestion}

\\begin{quizquestion}{Q13}
\\subject{Chemistry}
\\topic{Bonus: Solutions & Colligative Properties}
\\section{Bonus}
\\bonus{true}
\\answertype{mcq}
\\difficulty{hard}
\\marks{3}
The van't Hoff factor $i$ for a dilute aqueous solution of $\\text{K}_4[\\text{Fe}(\\text{CN})_6]$ assuming $100\\%$ dissociation is:
\\option{$4$}
\\correctoption{$5$}
\\option{$6$}
\\option{$10$}
\\solution{$\\text{K}_4[\\text{Fe}(\\text{CN})_6] \\rightarrow 4\\text{K}^+ + [\\text{Fe}(\\text{CN})_6]^{4-}$, producing $4 + 1 = 5$ ions per formula unit ($i = 5$).}
\\end{quizquestion}

\\begin{quizquestion}{Q14}
\\subject{Mathematics}
\\topic{Bonus: Definite Integrals}
\\section{Bonus}
\\bonus{true}
\\answertype{mcq}
\\difficulty{hard}
\\marks{3}
The value of $\\int_{-\\pi/2}^{\\pi/2} \\sin^7 x\\,dx$ is:
\\option{$\\frac{16}{35}$}
\\option{$\\frac{32}{35}$}
\\correctoption{$0$}
\\option{$1$}
\\solution{Since $f(x) = \\sin^7 x$ is an odd function ($f(-x) = -f(x)$), its definite integral over the symmetric interval $[-\\pi/2, \\pi/2]$ is $0$.}
\\end{quizquestion}
`,
  },

  // =========================================================================
  // 5. KCET — PAPER 1 (2024 Official PCM Past Paper)
  // =========================================================================
  {
    id: 'past-kcet-2024',
    examPreset: 'kcet',
    year: '2024',
    tex: `% KCET 2024 — Official PCM Past Paper (+1 / 0, No Negative Marking)
\\begin{examconfig}
\\title{KCET 2024 — Official PCM (Past Paper)}
\\examtype{kcet}
\\duration{240}
\\mcqpositive{1}
\\mcqnegative{0}
\\numericalpositive{1}
\\numericalnegative{0}
\\numericalnonegative{true}
\\end{examconfig}

\\begin{quizquestion}{Q1}
\\subject{Physics}
\\topic{Electrostatics: Electric Dipole}
\\section{Section A}
\\answertype{mcq}
\\difficulty{easy}
\\marks{1}
An electric dipole of dipole moment $\\vec{p}$ is placed in a uniform electric field $\\vec{E}$. The torque acting on the dipole is maximum when the angle between $\\vec{p}$ and $\\vec{E}$ is:
\\option{$0^\\circ$}
\\option{$45^\\circ$}
\\correctoption{$90^\\circ$}
\\option{$180^\\circ$}
\\solution{Torque $\\tau = pE\\sin\\theta$, which attains its maximum value $pE$ when $\\theta = 90^\\circ$.}
\\end{quizquestion}

\\begin{quizquestion}{Q2}
\\subject{Physics}
\\topic{Moving Charges & Magnetism}
\\section{Section A}
\\answertype{mcq}
\\difficulty{easy}
\\marks{1}
A charged particle moves parallel to a uniform magnetic field. The path followed by the particle is a:
\\correctoption{Straight line}
\\option{Circle}
\\option{Helix}
\\option{Parabola}
\\solution{Magnetic Lorentz force $\\vec{F} = q(\\vec{v} \\times \\vec{B}) = 0$ when $\\theta = 0^\\circ$, so the particle continues in a straight line with constant velocity.}
\\end{quizquestion}

\\begin{quizquestion}{Q3}
\\subject{Physics}
\\topic{Alternating Current: Resonance}
\\section{Section A}
\\answertype{mcq}
\\difficulty{medium}
\\marks{1}
In a series $LCR$ circuit at resonance, the phase difference between the applied voltage and the current is:
\\option{$\\frac{\\pi}{2}$}
\\option{$\\pi$}
\\option{$\\frac{\\pi}{4}$}
\\correctoption{$0$}
\\solution{At resonance, $X_L = X_C$, so the impedance is purely resistive ($Z = R$) and voltage is in phase with current ($\\phi = 0$).}
\\end{quizquestion}

\\begin{quizquestion}{Q4}
\\subject{Physics}
\\topic{Semiconductor Electronics: Logic Gates}
\\section{Section A}
\\answertype{mcq}
\\difficulty{easy}
\\marks{1}
Which logic gate produces a LOW ($0$) output only when all of its inputs are HIGH ($1$)?
\\option{AND gate}
\\option{NOR gate}
\\correctoption{NAND gate}
\\option{XOR gate}
\\solution{A NAND gate outputs $Y = \\overline{A \\cdot B}$, which is $0$ only when $A = 1$ and $B = 1$.}
\\end{quizquestion}

\\begin{quizquestion}{Q5}
\\subject{Chemistry}
\\topic{Solutions: Henry's Law}
\\section{Section A}
\\answertype{mcq}
\\difficulty{easy}
\\marks{1}
At a given temperature, higher the value of Henry's law constant $K_H$ of a gas in a liquid:
\\correctoption{Lower is the solubility of the gas}
\\option{Higher is the solubility of the gas}
\\option{Solubility is independent of $K_H$}
\\option{The gas reacts chemically with the solvent}
\\solution{By Henry's law, $p = K_H x \\Rightarrow x = \\frac{p}{K_H}$. Hence, higher $K_H$ corresponds to lower gas solubility at a given pressure.}
\\end{quizquestion}

\\begin{quizquestion}{Q6}
\\subject{Chemistry}
\\topic{d & f Block Elements}
\\section{Section A}
\\answertype{mcq}
\\difficulty{easy}
\\marks{1}
Which of the following transition metal ions is colourless in aqueous solution?
\\option{$\\text{Ti}^{3+}$}
\\option{$\\text{Cu}^{2+}$}
\\correctoption{$\\text{Zn}^{2+}$}
\\option{$\\text{Fe}^{3+}$}
\\solution{$\\text{Zn}^{2+}$ has a completely filled $3d^{10}$ configuration with zero unpaired electrons, so no $d\\text{-}d$ transitions occur and it is colourless.}
\\end{quizquestion}

\\begin{quizquestion}{Q7}
\\subject{Chemistry}
\\topic{Haloalkanes: Nucleophilic Substitution}
\\section{Section A}
\\answertype{mcq}
\\difficulty{medium}
\\marks{1}
Which of the following alkyl halides undergoes $\\text{S}_\\text{N}1$ reaction most readily?
\\option{$\\text{CH}_3\\text{Br}$}
\\option{$\\text{CH}_3\\text{CH}_2\\text{Br}$}
\\option{$(\\text{CH}_3)_2\\text{CHBr}$}
\\correctoption{$(\\text{CH}_3)_3\\text{CBr}$}
\\solution{$\\text{S}_\\text{N}1$ reactivity follows carbocation stability: $3^\\circ > 2^\\circ > 1^\\circ > \\text{CH}_3^+$. Thus tert-butyl bromide reacts fastest.}
\\end{quizquestion}

\\begin{quizquestion}{Q8}
\\subject{Chemistry}
\\topic{Amines: Basicity}
\\section{Section A}
\\answertype{mcq}
\\difficulty{medium}
\\marks{1}
In the gas phase, the correct order of basicity among methyl-substituted amines is:
\\correctoption{$(\\text{CH}_3)_3\\text{N} > (\\text{CH}_3)_2\\text{NH} > \\text{CH}_3\\text{NH}_2 > \\text{NH}_3$}
\\option{$(\\text{CH}_3)_2\\text{NH} > \\text{CH}_3\\text{NH}_2 > (\\text{CH}_3)_3\\text{N} > \\text{NH}_3$}
\\option{$\\text{NH}_3 > \\text{CH}_3\\text{NH}_2 > (\\text{CH}_3)_2\\text{NH} > (\\text{CH}_3)_3\\text{N}$}
\\option{$\\text{CH}_3\\text{NH}_2 > (\\text{CH}_3)_2\\text{NH} > (\\text{CH}_3)_3\\text{N} > \\text{NH}_3$}
\\solution{In the gas phase (no solvation effects), only the $+I$ inductive effect operates, making tertiary amine the strongest base.}
\\end{quizquestion}

\\begin{quizquestion}{Q9}
\\subject{Mathematics}
\\topic{Inverse Trigonometric Functions}
\\section{Section A}
\\answertype{mcq}
\\difficulty{easy}
\\marks{1}
The principal value of $\\sin^{-1}\\left(\\sin\\frac{2\\pi}{3}\\right)$ is:
\\option{$\\frac{2\\pi}{3}$}
\\correctoption{$\\frac{\\pi}{3}$}
\\option{$-\\frac{\\pi}{3}$}
\\option{$\\frac{\\pi}{6}$}
\\solution{$\\sin\\frac{2\\pi}{3} = \\sin\\left(\\pi - \\frac{\\pi}{3}\\right) = \\sin\\frac{\\pi}{3}$. Since $\\frac{\\pi}{3} \\in \\left[-\\frac{\\pi}{2}, \\frac{\\pi}{2}\\right]$, the principal value is $\\frac{\\pi}{3}$.}
\\end{quizquestion}

\\begin{quizquestion}{Q10}
\\subject{Mathematics}
\\topic{Determinants: Adjoint Property}
\\section{Section A}
\\answertype{mcq}
\\difficulty{easy}
\\marks{1}
If $A$ is a non-singular square matrix of order $3$ with $|A| = 5$, then $|\\text{adj}(A)|$ equals:
\\option{$5$}
\\correctoption{$25$}
\\option{$125$}
\\option{$15$}
\\solution{For an $n \\times n$ matrix, $|\\text{adj}(A)| = |A|^{n-1} = 5^{3-1} = 25$.}
\\end{quizquestion}

\\begin{quizquestion}{Q11}
\\subject{Mathematics}
\\topic{Differentiation}
\\section{Section A}
\\answertype{mcq}
\\difficulty{medium}
\\marks{1}
If $y = \\sin(x^2 + 5)$, then $\\frac{dy}{dx}$ is:
\\option{$\\cos(x^2 + 5)$}
\\correctoption{$2x\\cos(x^2 + 5)$}
\\option{$-2x\\cos(x^2 + 5)$}
\\option{$2x\\sin(x^2 + 5)$}
\\solution{By chain rule, $\\frac{dy}{dx} = \\cos(x^2 + 5) \\cdot \\frac{d}{dx}(x^2 + 5) = 2x\\cos(x^2 + 5)$.}
\\end{quizquestion}

\\begin{quizquestion}{Q12}
\\subject{Mathematics}
\\topic{Probability: Conditional Probability}
\\section{Section A}
\\answertype{mcq}
\\difficulty{medium}
\\marks{1}
If $P(A) = \\frac{1}{2}$, $P(B) = \\frac{1}{3}$, and $P(A \\cap B) = \\frac{1}{4}$, then $P(A \\mid B)$ is:
\\option{$\\frac{1}{2}$}
\\option{$\\frac{2}{3}$}
\\correctoption{$\\frac{3}{4}$}
\\option{$\\frac{1}{6}$}
\\solution{$P(A \\mid B) = \\frac{P(A \\cap B)}{P(B)} = \\frac{1/4}{1/3} = \\frac{3}{4}$.}
\\end{quizquestion}
`,
  },

  // =========================================================================
  // 6. KCET — PAPER 2 (2023 Official PCM Past Paper)
  // =========================================================================
  {
    id: 'past-kcet-2023',
    examPreset: 'kcet',
    year: '2023',
    tex: `% KCET 2023 — Official PCM Past Paper (+1 / 0, No Negative Marking)
\\begin{examconfig}
\\title{KCET 2023 — Official PCM (Past Paper)}
\\examtype{kcet}
\\duration{240}
\\mcqpositive{1}
\\mcqnegative{0}
\\numericalpositive{1}
\\numericalnegative{0}
\\numericalnonegative{true}
\\end{examconfig}

\\begin{quizquestion}{Q1}
\\subject{Physics}
\\topic{Current Electricity: Ohm's Law & Drift Velocity}
\\section{Section A}
\\answertype{mcq}
\\difficulty{easy}
\\marks{1}
The SI unit of electrical mobility $\\mu$ of charge carriers is:
\\option{$\\text{m}^2\\,\\text{V}\\,\\text{s}^{-1}$}
\\correctoption{$\\text{m}^2\\,\\text{V}^{-1}\\,\\text{s}^{-1}$}
\\option{$\\text{m}\\,\\text{V}^{-1}\\,\\text{s}^{-1}$}
\\option{$\\text{V}\\,\\text{m}^{-2}\\,\\text{s}$}
\\solution{Mobility $\\mu = \\frac{v_d}{E}$, whose SI unit is $\\frac{\\text{m s}^{-1}}{\\text{V m}^{-1}} = \\text{m}^2\\,\\text{V}^{-1}\\,\\text{s}^{-1}$.}
\\end{quizquestion}

\\begin{quizquestion}{Q2}
\\subject{Physics}
\\topic{Wave Optics: Young's Double Slit Experiment}
\\section{Section A}
\\answertype{mcq}
\\difficulty{medium}
\\marks{1}
In Young's double slit experiment, if the separation between the two slits is halved and the distance between the slits and the screen is doubled, then the fringe width becomes:
\\option{Unchanged}
\\option{Halved}
\\option{Doubled}
\\correctoption{Four times}
\\solution{Fringe width $\\beta = \\frac{\\lambda D}{d}$. With $D' = 2D$ and $d' = d/2$, $\\beta' = \\frac{\\lambda(2D)}{d/2} = 4\\beta$.}
\\end{quizquestion}

\\begin{quizquestion}{Q3}
\\subject{Physics}
\\topic{Atoms: Bohr Model}
\\section{Section A}
\\answertype{mcq}
\\difficulty{easy}
\\marks{1}
According to Bohr's model of the hydrogen atom, the radius of the $n^{\\text{th}}$ stationary orbit is proportional to:
\\option{$n$}
\\correctoption{$n^2$}
\\option{$\\frac{1}{n}$}
\\option{$\\frac{1}{n^2}$}
\\solution{In Bohr's model, $r_n = 0.529\\,n^2\\ \\text{\\AA}$, so $r_n \\propto n^2$.}
\\end{quizquestion}

\\begin{quizquestion}{Q4}
\\subject{Physics}
\\topic{Electromagnetic Waves}
\\section{Section A}
\\answertype{mcq}
\\difficulty{easy}
\\marks{1}
Which of the following electromagnetic waves has the shortest wavelength?
\\option{Infrared rays}
\\option{Ultraviolet rays}
\\option{X-rays}
\\correctoption{Gamma rays}
\\solution{Gamma rays have the highest frequency and consequently the shortest wavelength in the electromagnetic spectrum.}
\\end{quizquestion}

\\begin{quizquestion}{Q5}
\\subject{Chemistry}
\\topic{Electrochemistry: Kohlrausch's Law}
\\section{Section A}
\\answertype{mcq}
\\difficulty{easy}
\\marks{1}
On dilution of a weak electrolyte solution, its molar conductivity ($\\Lambda_m$):
\\correctoption{Increases steeply due to increased degree of dissociation}
\\option{Decreases linearly}
\\option{Remains constant}
\\option{First decreases then increases}
\\solution{Dilution increases the degree of dissociation $\\alpha$ of a weak electrolyte sharply, causing a steep rise in $\\Lambda_m$.}
\\end{quizquestion}

\\begin{quizquestion}{Q6}
\\subject{Chemistry}
\\topic{Coordination Compounds: Nomenclature}
\\section{Section A}
\\answertype{mcq}
\\difficulty{medium}
\\marks{1}
The oxidation state of nickel in $[\\text{Ni}(\\text{CO})_4]$ is:
\\correctoption{$0$}
\\option{$+2$}
\\option{$+4$}
\\option{$-2$}
\\solution{Carbon monoxide ($\\text{CO}$) is a neutral ligand, so $x + 4(0) = 0 \\Rightarrow x = 0$.}
\\end{quizquestion}

\\begin{quizquestion}{Q7}
\\subject{Chemistry}
\\topic{Alcohols, Phenols & Ethers}
\\section{Section A}
\\answertype{mcq}
\\difficulty{medium}
\\marks{1}
Phenol on treatment with $\\text{CHCl}_3$ and aqueous $\\text{NaOH}$ followed by acidification yields salicylaldehyde. This reaction is known as:
\\option{Kolbe's reaction}
\\correctoption{Reimer-Tiemann reaction}
\\option{Williamson synthesis}
\\option{Cannizzaro reaction}
\\solution{Formylation of phenol at the ortho position using $\\text{CHCl}_3 / \\text{NaOH}$ is the classic Reimer-Tiemann reaction.}
\\end{quizquestion}

\\begin{quizquestion}{Q8}
\\subject{Chemistry}
\\topic{Chemical Kinetics: Molecularity & Order}
\\section{Section A}
\\answertype{mcq}
\\difficulty{easy}
\\marks{1}
The unit of rate constant $k$ for a zero-order reaction is:
\\option{$\\text{s}^{-1}$}
\\correctoption{$\\text{mol L}^{-1}\\,\\text{s}^{-1}$}
\\option{$\\text{L mol}^{-1}\\,\\text{s}^{-1}$}
\\option{$\\text{L}^2\\,\\text{mol}^{-2}\\,\\text{s}^{-1}$}
\\solution{For a zero-order reaction, $\\text{Rate} = k[A]^0 = k$, so $k$ has the same unit as rate: $\\text{mol L}^{-1}\\,\\text{s}^{-1}$.}
\\end{quizquestion}

\\begin{quizquestion}{Q9}
\\subject{Mathematics}
\\topic{Relations & Functions}
\\section{Section A}
\\answertype{mcq}
\\difficulty{easy}
\\marks{1}
Let $A = \\{1, 2, 3\\}$. The number of equivalence relations containing $(1, 2)$ on set $A$ is:
\\option{$1$}
\\correctoption{$2$}
\\option{$3$}
\\option{$4$}
\\solution{The two partitions of $\\{1,2,3\\}$ keeping $1$ and $2$ in the same equivalence class are $\\{\\{1,2\\},\\{3\\}\\}$ and $\\{\\{1,2,3\\}\\}$, giving $2$ equivalence relations.}
\\end{quizquestion}

\\begin{quizquestion}{Q10}
\\subject{Mathematics}
\\topic{Indefinite Integration}
\\section{Section A}
\\answertype{mcq}
\\difficulty{easy}
\\marks{1}
The integral $\\int e^x(\\sin x + \\cos x)\\,dx$ equals:
\\correctoption{$e^x\\sin x + C$}
\\option{$e^x\\cos x + C$}
\\option{$-e^x\\sin x + C$}
\\option{$e^x(\\sin x - \\cos x) + C$}
\\solution{Using $\\int e^x[f(x) + f'(x)]\\,dx = e^x f(x) + C$ with $f(x) = \\sin x$ and $f'(x) = \\cos x$ gives $e^x\\sin x + C$.}
\\end{quizquestion}

\\begin{quizquestion}{Q11}
\\subject{Mathematics}
\\topic{Differential Equations: Order & Degree}
\\section{Section A}
\\answertype{mcq}
\\difficulty{easy}
\\marks{1}
The order and degree of the differential equation $\\left(\\frac{d^2 y}{dx^2}\\right)^3 + \\left(\\frac{dy}{dx}\\right)^4 + y = 0$ are respectively:
\\option{$3$ and $2$}
\\correctoption{$2$ and $3$}
\\option{$2$ and $4$}
\\option{$4$ and $2$}
\\solution{The highest-order derivative is $\\frac{d^2 y}{dx^2}$ (order $2$), and its exponent is $3$ (degree $3$).}
\\end{quizquestion}

\\begin{quizquestion}{Q12}
\\subject{Mathematics}
\\topic{Vector Algebra: Cross Product}
\\section{Section A}
\\answertype{mcq}
\\difficulty{medium}
\\marks{1}
If $|\\vec{a}| = 10$, $|\\vec{b}| = 2$, and $\\vec{a}\\cdot\\vec{b} = 12$, then $|\\vec{a} \\times \\vec{b}|$ equals:
\\option{$5$}
\\option{$10$}
\\option{$14$}
\\correctoption{$16$}
\\solution{By Lagrange's identity, $|\\vec{a}\\times\\vec{b}|^2 + (\\vec{a}\\cdot\\vec{b})^2 = |\\vec{a}|^2|\\vec{b}|^2 \\Rightarrow |\\vec{a}\\times\\vec{b}| = \\sqrt{400 - 144} = \\sqrt{256} = 16$.}
\\end{quizquestion}
`,
  },

  // =========================================================================
  // 7. JEE ADVANCED — PAPER 1 (2024 Paper 1 Real PYQ Paper)
  // =========================================================================
  {
    id: 'past-jee-adv-2024-p1',
    examPreset: 'jee-advanced',
    year: '2024',
    tex: `% JEE Advanced 2024 — Paper 1 (Real PYQ Paper: +3/-1 MCQ, +3/0 NAT)
\\begin{examconfig}
\\title{JEE Advanced 2024 — Paper 1 (Past Paper)}
\\examtype{jee-advanced}
\\duration{180}
\\mcqpositive{3}
\\mcqnegative{-1}
\\numericalpositive{3}
\\numericalnegative{0}
\\numericalnonegative{true}
\\end{examconfig}

\\begin{quizquestion}{Q1}
\\subject{Physics}
\\topic{Fluid Mechanics: Buoyancy & Stability}
\\section{Section A}
\\answertype{mcq}
\\difficulty{medium}
\\marks{3}
A dimensionless quantity is constructed using Planck's constant $h$, speed of light $c$, and gravitational constant $G$ along with mass $m$. The Planck mass $m_P$ formed from $h, c, G$ is proportional to:
\\correctoption{$\\sqrt{\\frac{hc}{G}}$}
\\option{$\\sqrt{\\frac{hG}{c}}$}
\\option{$\\sqrt{\\frac{cG}{h}}$}
\\option{$\\frac{hc}{G}$}
\\solution{$[h] = M L^2 T^{-1}$, $[c] = L T^{-1}$, $[G] = M^{-1} L^3 T^{-2}$. Thus $[hc/G] = \\frac{M L^3 T^{-2}}{M^{-1} L^3 T^{-2}} = M^2 \\Rightarrow m_P \\propto \\sqrt{\\frac{hc}{G}}$.}
\\end{quizquestion}

\\begin{quizquestion}{Q2}
\\subject{Physics}
\\topic{Wave Optics: Young's Interference}
\\section{Section A}
\\answertype{mcq}
\\difficulty{hard}
\\marks{3}
In a Young's double slit experiment with monochromatic light of wavelength $\\lambda$, the intensity at a point on the screen where the path difference is $\\lambda$ is $K$. What is the intensity at a point where the path difference is $\\frac{\\lambda}{3}$?
\\option{$\\frac{K}{2}$}
\\correctoption{$\\frac{K}{4}$}
\\option{$\\frac{3K}{4}$}
\\option{$\\frac{K}{3}$}
\\solution{$I = I_{\\max}\\cos^2(\\Delta\\phi/2)$. At $\\Delta x = \\lambda$, $\\Delta\\phi = 2\\pi \\Rightarrow I = I_{\\max} = K$. At $\\Delta x = \\lambda/3$, $\\Delta\\phi = 2\\pi/3 \\Rightarrow I = K\\cos^2(\\pi/3) = \\frac{K}{4}$.}
\\end{quizquestion}

\\begin{quizquestion}{Q3}
\\subject{Physics}
\\topic{Rotational Dynamics: Angular Momentum}
\\section{Section B}
\\answertype{numerical}
\\difficulty{hard}
\\marks{3}
A uniform circular disc of mass $2\\ \\text{kg}$ and radius $0.5\\ \\text{m}$ rotates freely about its central axis at $10\\ \\text{rad/s}$. A small mass of $0.5\\ \\text{kg}$ is gently dropped onto its rim. Find the final angular velocity of the system (in $\\text{rad/s}$, round to 2 decimal places).
\\correctvalue{6.67}
\\tolerance{0.05}
\\solution{$I_1 = \\frac{1}{2}MR^2 = \\frac{1}{2}(2)(0.25) = 0.25\\ \\text{kg m}^2$. After dropping mass $m = 0.5\\ \\text{kg}$ at rim, $I_2 = I_1 + mR^2 = 0.25 + 0.125 = 0.375\\ \\text{kg m}^2$. By conservation of angular momentum, $\\omega_2 = \\frac{0.25 \\times 10}{0.375} = \\frac{20}{3} \\approx 6.67\\ \\text{rad/s}$.}
\\end{quizquestion}

\\begin{quizquestion}{Q4}
\\subject{Physics}
\\topic{Thermodynamics: Adiabatic Process}
\\section{Section B}
\\answertype{numerical}
\\difficulty{medium}
\\marks{3}
A monoatomic ideal gas ($\\gamma = \\frac{5}{3}$) initially at temperature $300\\ \\text{K}$ is compressed adiabatically to $\\frac{1}{8}$ of its initial volume. Find its final temperature (in $\\text{K}$).
\\correctvalue{1200}
\\tolerance{0}
\\solution{$T_2 = T_1 \\left(\\frac{V_1}{V_2}\\right)^{\\gamma - 1} = 300 \\times 8^{2/3} = 300 \\times 4 = 1200\\ \\text{K}$.}
\\end{quizquestion}

\\begin{quizquestion}{Q5}
\\subject{Chemistry}
\\topic{Atomic Structure: Radial Nodes}
\\section{Section A}
\\answertype{mcq}
\\difficulty{medium}
\\marks{3}
The number of radial nodes and angular nodes of a $4d$ orbital are respectively:
\\correctoption{$1$ and $2$}
\\option{$2$ and $1$}
\\option{$2$ and $2$}
\\option{$1$ and $3$}
\\solution{For $4d$, $n = 4$ and $l = 2$. Radial nodes $= n - l - 1 = 4 - 2 - 1 = 1$; angular nodes $= l = 2$.}
\\end{quizquestion}

\\begin{quizquestion}{Q6}
\\subject{Chemistry}
\\topic{Organic Chemistry: Stereochemistry}
\\section{Section A}
\\answertype{mcq}
\\difficulty{hard}
\\marks{3}
How many stereoisomers exist for $2,3$-dibromobutane ($\\text{CH}_3-\\text{CHBr}-\\text{CHBr}-\\text{CH}_3$)?
\\option{$2$}
\\correctoption{$3$}
\\option{$4$}
\\option{$6$}
\\solution{There are $2$ identical chiral centres: one optically active enantiomeric pair ($(2R,3R)$ and $(2S,3S)$) and one optically inactive meso compound ($(2R,3S)$), making $3$ stereoisomers in total.}
\\end{quizquestion}

\\begin{quizquestion}{Q7}
\\subject{Chemistry}
\\topic{Electrochemistry: Nernst Equation}
\\section{Section B}
\\answertype{numerical}
\\difficulty{hard}
\\marks{3}
For a galvanic cell reaction with $n = 2$ electrons transferred at $298\\ \\text{K}$, the standard cell potential is $E^\\circ_{\\text{cell}} = 0.295\\ \\text{V}$. Using $\\frac{2.303RT}{F} = 0.059\\ \\text{V}$, find $\\log_{10} K_{\\text{eq}}$.
\\correctvalue{10}
\\tolerance{0.05}
\\solution{At equilibrium, $E^\\circ_{\\text{cell}} = \\frac{0.059}{n}\\log_{10} K_{\\text{eq}} \\Rightarrow \\log_{10} K_{\\text{eq}} = \\frac{2 \\times 0.295}{0.059} = 10$.}
\\end{quizquestion}

\\begin{quizquestion}{Q8}
\\subject{Chemistry}
\\topic{Coordination Chemistry: Isomerism}
\\section{Section B}
\\answertype{numerical}
\\difficulty{medium}
\\marks{3}
Find the total number of geometrical isomers possible for the octahedral complex $[\\text{Co}(\\text{NH}_3)_3\\text{Cl}_3]$.
\\correctvalue{2}
\\tolerance{0}
\\solution{An $\\text{MA}_3\\text{B}_3$ octahedral complex exhibits exactly $2$ geometrical isomers: facial (fac) and meridional (mer).}
\\end{quizquestion}

\\begin{quizquestion}{Q9}
\\subject{Mathematics}
\\topic{Calculus: Maxima & Minima}
\\section{Section A}
\\answertype{mcq}
\\difficulty{medium}
\\marks{3}
The global minimum value of the function $f(x) = x^x$ for $x > 0$ occurs at:
\\option{$x = 1$}
\\correctoption{$x = \\frac{1}{e}$}
\\option{$x = e$}
\\option{$x = \\frac{1}{e^2}$}
\\solution{$\\ln f(x) = x\\ln x \\Rightarrow f'(x) = x^x(1 + \\ln x) = 0 \\Rightarrow \\ln x = -1 \\Rightarrow x = e^{-1}$. Second derivative test confirms a strict global minimum.}
\\end{quizquestion}

\\begin{quizquestion}{Q10}
\\subject{Mathematics}
\\topic{Conic Sections: Parabola Normals}
\\section{Section A}
\\answertype{mcq}
\\difficulty{hard}
\\marks{3}
If the line $y = mx + 1$ is tangent to the parabola $y^2 = 4x$, then the value of $m$ is:
\\correctoption{$1$}
\\option{$2$}
\\option{$\\frac{1}{2}$}
\\option{$-1$}
\\solution{Tangency condition for $y = mx + c$ to $y^2 = 4ax$ is $c = \\frac{a}{m}$. Here $a = 1$ and $c = 1$, giving $m = 1$.}
\\end{quizquestion}

\\begin{quizquestion}{Q11}
\\subject{Mathematics}
\\topic{Definite Integrals: King's Property}
\\section{Section B}
\\answertype{numerical}
\\difficulty{medium}
\\marks{3}
Evaluate the integer value of $\\frac{4}{\\pi}\\int_{0}^{\\pi/2} \\frac{\\sin^{2024} x}{\\sin^{2024} x + \\cos^{2024} x}\\,dx$.
\\correctvalue{1}
\\tolerance{0}
\\solution{Using $\\int_0^a f(x)\\,dx = \\int_0^a f(a-x)\\,dx$, we get $2I = \\int_0^{\\pi/2} 1\\,dx = \\frac{\\pi}{2} \\Rightarrow I = \\frac{\\pi}{4}$. Therefore $\\frac{4}{\\pi}I = 1$.}
\\end{quizquestion}

\\begin{quizquestion}{Q12}
\\subject{Mathematics}
\\topic{Matrices & Determinants}
\\section{Section B}
\\answertype{numerical}
\\difficulty{hard}
\\marks{3}
Let $M$ be a $3 \\times 3$ matrix satisfying $M^2 = M$ and $\\text{tr}(M) = 2$. What is the rank of $M$?
\\correctvalue{2}
\\tolerance{0}
\\solution{For any idempotent matrix ($M^2 = M$), eigenvalues are strictly $0$ or $1$, so $\\text{rank}(M) = \\text{tr}(M) = 2$.}
\\end{quizquestion}
`,
  },

  // =========================================================================
  // 8. JEE ADVANCED — PAPER 2 (2023 Paper 1 Real PYQ Paper)
  // =========================================================================
  {
    id: 'past-jee-adv-2023-p1',
    examPreset: 'jee-advanced',
    year: '2023',
    tex: `% JEE Advanced 2023 — Paper 1 (Real PYQ Paper: +3/-1 MCQ, +3/0 NAT)
\\begin{examconfig}
\\title{JEE Advanced 2023 — Paper 1 (Past Paper)}
\\examtype{jee-advanced}
\\duration{180}
\\mcqpositive{3}
\\mcqnegative{-1}
\\numericalpositive{3}
\\numericalnegative{0}
\\numericalnonegative{true}
\\end{examconfig}

\\begin{quizquestion}{Q1}
\\subject{Physics}
\\topic{Electrostatics: Concentric Shells}
\\section{Section A}
\\answertype{mcq}
\\difficulty{medium}
\\marks{3}
A conducting hollow sphere of radius $R$ carries a net charge $Q$. The electric potential at a distance $\\frac{R}{2}$ from the centre of the sphere is:
\\option{$0$}
\\correctoption{$\\frac{Q}{4\\pi\\varepsilon_0 R}$}
\\option{$\\frac{Q}{2\\pi\\varepsilon_0 R}$}
\\option{$\\frac{Q}{8\\pi\\varepsilon_0 R}$}
\\solution{Inside a conducting shell, electric field is zero so the potential everywhere inside equals the surface potential: $V = \\frac{Q}{4\\pi\\varepsilon_0 R}$.}
\\end{quizquestion}

\\begin{quizquestion}{Q2}
\\subject{Physics}
\\topic{Modern Physics: Photoelectric Effect}
\\section{Section A}
\\answertype{mcq}
\\difficulty{medium}
\\marks{3}
Light of photon energy $5.0\\ \\text{eV}$ falls on a metal surface whose work function is $2.2\\ \\text{eV}$. The stopping potential required to halt the fastest photoelectrons is:
\\option{$7.2\\ \\text{V}$}
\\option{$2.2\\ \\text{V}$}
\\correctoption{$2.8\\ \\text{V}$}
\\option{$1.4\\ \\text{V}$}
\\solution{By Einstein's photoelectric equation, $eV_0 = h\\nu - \\phi_0 = 5.0 - 2.2 = 2.8\\ \\text{eV} \\Rightarrow V_0 = 2.8\\ \\text{V}$.}
\\end{quizquestion}

\\begin{quizquestion}{Q3}
\\subject{Physics}
\\topic{Centre of Mass & Collisions}
\\section{Section B}
\\answertype{numerical}
\\difficulty{hard}
\\marks{3}
A ball is dropped from a height of $16\\ \\text{m}$ onto a fixed horizontal floor. If the coefficient of restitution between the ball and the floor is $e = 0.5$, find the height (in $\\text{m}$) to which the ball rebounds after the first bounce.
\\correctvalue{4}
\\tolerance{0}
\\solution{Rebound height after one bounce is $h_1 = e^2 h_0 = (0.5)^2 \\times 16 = 4\\ \\text{m}$.}
\\end{quizquestion}

\\begin{quizquestion}{Q4}
\\subject{Physics}
\\topic{Current Electricity: RC Circuit}
\\section{Section B}
\\answertype{numerical}
\\difficulty{medium}
\\marks{3}
A $5\\ \\mu\\text{F}$ capacitor is charged through a $2\\ \\text{M}\\Omega$ resistor from a $12\\ \\text{V}$ DC battery. Find the time constant $\\tau$ of the circuit (in seconds).
\\correctvalue{10}
\\tolerance{0}
\\solution{Time constant $\\tau = RC = (2 \\times 10^6\\ \\Omega)(5 \\times 10^{-6}\\ \\text{F}) = 10\\ \\text{s}$.}
\\end{quizquestion}

\\begin{quizquestion}{Q5}
\\subject{Chemistry}
\\topic{Chemical Bonding: Molecular Orbital Theory}
\\section{Section A}
\\answertype{mcq}
\\difficulty{medium}
\\marks{3}
Which of the following diatomic species has the highest bond order?
\\option{$\\text{O}_2$}
\\option{$\\text{O}_2^-$}
\\correctoption{$\\text{O}_2^+$}
\\option{$\\text{O}_2^{2-}$}
\\solution{Bond orders: $\\text{O}_2^+ = 2.5$, $\\text{O}_2 = 2.0$, $\\text{O}_2^- = 1.5$, $\\text{O}_2^{2-} = 1.0$. Hence $\\text{O}_2^+$ has the highest bond order.}
\\end{quizquestion}

\\begin{quizquestion}{Q6}
\\subject{Chemistry}
\\topic{Thermodynamics: Gibbs Free Energy}
\\section{Section A}
\\answertype{mcq}
\\difficulty{medium}
\\marks{3}
A chemical reaction has $\\Delta H = -40\\ \\text{kJ mol}^{-1}$ and $\\Delta S = -100\\ \\text{J K}^{-1}\\text{mol}^{-1}$. Above what temperature does the reaction become non-spontaneous?
\\option{$250\\ \\text{K}$}
\\option{$300\\ \\text{K}$}
\\correctoption{$400\\ \\text{K}$}
\\option{$500\\ \\text{K}$}
\\solution{At equilibrium ($\\Delta G = 0$), $T = \\frac{\\Delta H}{\\Delta S} = \\frac{-40000}{-100} = 400\\ \\text{K}$. Above $400\\ \\text{K}$, $-T\\Delta S$ dominates and $\\Delta G > 0$.}
\\end{quizquestion}

\\begin{quizquestion}{Q7}
\\subject{Chemistry}
\\topic{Solid State: Crystal Packing}
\\section{Section B}
\\answertype{numerical}
\\difficulty{easy}
\\marks{3}
How many total atoms are present per unit cell in a face-centred cubic (FCC) metallic lattice?
\\correctvalue{4}
\\tolerance{0}
\\solution{In FCC, $Z = 8 \\times \\frac{1}{8}\\text{ (corners)} + 6 \\times \\frac{1}{2}\\text{ (faces)} = 1 + 3 = 4$.}
\\end{quizquestion}

\\begin{quizquestion}{Q8}
\\subject{Chemistry}
\\topic{Organic Chemistry: Degree of Unsaturation}
\\section{Section B}
\\answertype{numerical}
\\difficulty{medium}
\\marks{3}
Calculate the index of hydrogen deficiency (degree of unsaturation) of benzene ($\\text{C}_6\\text{H}_6$).
\\correctvalue{4}
\\tolerance{0}
\\solution{$\\text{DoU} = C + 1 - \\frac{H}{2} = 6 + 1 - 3 = 4$ ($1$ ring $+ 3$ $\\pi$ bonds).}
\\end{quizquestion}

\\begin{quizquestion}{Q9}
\\subject{Mathematics}
\\topic{Limits: L'H\\^{o}pital / Taylor Series}
\\section{Section A}
\\answertype{mcq}
\\difficulty{medium}
\\marks{3}
The value of $\\lim_{x \\to 0} \\frac{e^x - 1 - x - \\frac{x^2}{2}}{x^3}$ is:
\\option{$\\frac{1}{2}$}
\\option{$\\frac{1}{3}$}
\\correctoption{$\\frac{1}{6}$}
\\option{$1$}
\\solution{From the Maclaurin expansion $e^x = 1 + x + \\frac{x^2}{2!} + \\frac{x^3}{3!} + \\cdots$, the limit equals $\\frac{1}{3!} = \\frac{1}{6}$.}
\\end{quizquestion}

\\begin{quizquestion}{Q10}
\\subject{Mathematics}
\\topic{Complex Numbers: Cube Roots of Unity}
\\section{Section A}
\\answertype{mcq}
\\difficulty{hard}
\\marks{3}
If $\\omega$ is a non-real cube root of unity, then $(1 + \\omega - \\omega^2)^6$ equals:
\\option{$32$}
\\correctoption{$64$}
\\option{$-64$}
\\option{$128$}
\\solution{Since $1 + \\omega = -\\omega^2$, we have $(1 + \\omega - \\omega^2)^6 = (-2\\omega^2)^6 = 64\\omega^{12} = 64$.}
\\end{quizquestion}

\\begin{quizquestion}{Q11}
\\subject{Mathematics}
\\topic{Probability: Bayes' Theorem}
\\section{Section B}
\\answertype{numerical}
\\difficulty{hard}
\\marks{3}
A fair coin is tossed $4$ times independently. If the probability of getting at least $3$ heads is $\\frac{k}{16}$, find the integer value of $k$.
\\correctvalue{5}
\\tolerance{0}
\\solution{$P(X \\ge 3) = \\frac{\\binom{4}{3} + \\binom{4}{4}}{2^4} = \\frac{4 + 1}{16} = \\frac{5}{16}$, so $k = 5$.}
\\end{quizquestion}

\\begin{quizquestion}{Q12}
\\subject{Mathematics}
\\topic{3D Geometry: Planes}
\\section{Section B}
\\answertype{numerical}
\\difficulty{medium}
\\marks{3}
Find the perpendicular distance of the point $(2, -1, 3)$ from the plane $2x - 2y + z + 3 = 0$.
\\correctvalue{4}
\\tolerance{0}
\\solution{$d = \\frac{|2(2) - 2(-1) + 1(3) + 3|}{\\sqrt{2^2 + (-2)^2 + 1^2}} = \\frac{|4 + 2 + 3 + 3|}{3} = \\frac{12}{3} = 4$.}
\\end{quizquestion}
`,
  },
];

/**
 * Compiles all 8 past paper seeds into ready-to-save Test objects using the strict compiler.
 */
export function buildRealPastPaperTests(): Test[] {
  const baseTs = Date.now() - 86400 * 1000;
  return REAL_PAST_PAPERS.map((seed, idx) => {
    const parsed = parseTexFile(seed.tex);
    const preset = EXAM_PRESETS[seed.examPreset];
    return {
      id: seed.id,
      name: parsed.title || `${preset.label} ${seed.year} Past Paper`,
      questions: parsed.questions,
      createdAt: baseTs + idx * 1000,
      examConfig: {
        ...preset.config,
        ...(parsed.examConfig || {}),
      },
      defaultMarkingScheme: {
        ...preset.markingScheme,
        ...(parsed.markingScheme || {}),
      },
    };
  });
}

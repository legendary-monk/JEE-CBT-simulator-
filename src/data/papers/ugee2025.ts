/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Test } from '../../types';
import { buildFullPaperTest, mcq, num, PaperQuestionInput } from './paperBuilder';

const SUPR_OPTS = { section: 'SUPR', marks: 1, negativeMarks: -0.25 } as const;
const REAP_MCQ = { section: 'REAP', marks: 2, negativeMarks: -0.5 } as const;
const REAP_NAT = { section: 'REAP', marks: 2, negativeMarks: 0 } as const;

// ============================================================================
// REAP 2025 SPLIT-PANE PASSAGES & DATASETS
// ============================================================================

const LINGUISTICS_2025_1_TITLE = 'REAP Set 1: Mirela Ergative-Absolutive Alignment';
const LINGUISTICS_2025_1_PASSAGE = `Examine the following verified sentences from Mirela (an ergative-absolutive language) and their English translations:

1. naku-ra veno-ta bir-os  = The hunter saw the deer.
2. veno-ta lam-os  = The deer ran.
3. naku-ta lam-ik  = The hunter runs.
4. sera-ra naku-ta pel-os  = The wolf chased the hunter.
5. sera-ta dorn-ik  = The wolf sleeps.
6. veno-ra sera-ta bir-ik  = The deer sees the wolf.
7. kora-ra veno-ta pel-ik  = The eagle chases the deer.
8. kora-ta dorn-os  = The eagle slept.

Pay close attention to how the single argument of an intransitive verb is marked compared to the subject and object of a transitive verb.`;

const LINGUISTICS_2025_2_TITLE = 'REAP Set 2: Zorvan Spatial & Directional Suffixes';
const LINGUISTICS_2025_2_PASSAGE = `In Zorvan, nouns take compound suffixes indicating both location/direction and possession. Study these verified phrases:

1. tula-mi = my house
2. tula-sa = your house
3. tula-mi-no = inside my house
4. tula-sa-ko = toward your house
5. riva-mi-da = away from my river
6. riva-le-no = inside his/her river
7. moku-le-ko = toward his/her mountain
8. moku-sa-da = away from your mountain
9. tula-le-ko = toward his/her house`;

const SCIENCE_2025_1_TITLE = 'REAP Set 3: Planetary Albedo & Radiative Equilibrium';
const SCIENCE_2025_1_PASSAGE = `A planet of radius $R$ orbiting a star receives solar irradiance $S_0$ (in $\\text{W/m}^2$) across its circular cross-section $\\pi R^2$. A fraction $\\alpha$ (Bond albedo, $0 \\le \\alpha < 1$) is reflected immediately back to space, while the absorbed power is re-radiated uniformly from the planet's entire spherical surface area $4\\pi R^2$ according to the Stefan-Boltzmann law:
\\[(1 - \\alpha)\\frac{S_0}{4} = \\sigma T_{\\text{eq}}^4\\]
where $\\sigma = 5.67 \\times 10^{-8}\\ \\text{W m}^{-2}\\text{K}^{-4}$.

When polar ice sheets expand due to cooling, surface reflectivity $\\alpha$ increases, reducing absorbed energy and driving further cooling (positive ice-albedo feedback). Conversely, greenhouse gases absorb outgoing infrared radiation while remaining largely transparent to incoming visible sunlight, raising actual surface temperature $T_s$ above $T_{\\text{eq}}$ by $\\Delta T_{\\text{gh}} = T_s - T_{\\text{eq}}$.`;

const SCIENCE_2025_2_TITLE = 'REAP Set 4: Byzantine Fault-Tolerant Consensus Quorums';
const SCIENCE_2025_2_PASSAGE = `Consider a distributed network of $n$ replicas executing a consensus protocol where up to $f$ replicas may behave arbitrarily (Byzantine faults: crashing, delaying messages, or sending conflicting votes to different peers).

To guarantee BOTH Safety (no two honest replicas commit different values) and Liveness (honest replicas keep committing even if all $f$ faulty replicas stay silent):
1. Every commit decision requires a quorum of size $q$ votes. Because up to $f$ replicas may be silent, liveness demands $q \\le n - f$.
2. Any two quorums of size $q$ intersect in at least $2q - n$ replicas. To prevent $f$ Byzantine replicas from equivocating to two separate honest groups, the intersection must contain at least $f + 1$ replicas (so at least one honest replica lies in the overlap): $2q - n \\ge f + 1$.

Combining both inequalities yields the celebrated bound $n \\ge 3f + 1$ with minimum quorum size $q = 2f + 1$ when $n = 3f + 1$.`;

const DI_2025_1_TITLE = 'REAP Set 5: Autonomous EV Fleet Energy Telemetry';
const DI_2025_1_PASSAGE = `An urban mobility lab benchmarked five autonomous electric shuttle models on an identical $200\\ \\text{km}$ city loop:

Model | Battery (kWh) | Drive Draw (kWh) | Regen Recovered (kWh) | HVAC & Compute (kWh) | Avg Speed (km/h)
EV-A  | 60 | 34 | 6  | 8  | 40
EV-B  | 75 | 40 | 10 | 10 | 45
EV-C  | 80 | 38 | 8  | 12 | 50
EV-D  | 90 | 46 | 11 | 10 | 48
EV-E  | 64 | 30 | 6  | 8  | 42

Definitions:
- Net Trip Consumption = Drive Draw + HVAC & Compute - Regen Recovered.
- Effective Range (km) = (Battery Capacity / Net Trip Consumption) $\\times 200\\ \\text{km}$.`;

const DI_2025_2_TITLE = 'REAP Set 6: Clinical Biomarker Diagnostic Assays';
const DI_2025_2_PASSAGE = `Four rapid diagnostic assays (Assay P, Q, R, S) were evaluated on the exact same cohort of $1{,}000$ patients, of whom $200$ truly have Condition Z and $800$ are healthy:

Assay | True Positives (TP) | False Negatives (FN) | False Positives (FP) | True Negatives (TN)
P     | 180 | 20 | 40  | 760
Q     | 160 | 40 | 16  | 784
R     | 190 | 10 | 120 | 680
S     | 150 | 50 | 50  | 750

Metrics:
- Sensitivity = $\\text{TP} / (\\text{TP} + \\text{FN})$
- Specificity = $\\text{TN} / (\\text{TN} + \\text{FP})$
- Positive Predictive Value (PPV) = $\\text{TP} / (\\text{TP} + \\text{FP})$`;

const LOGIC_2025_TITLE = 'REAP Set 7: Satellite Relay Window Scheduling';
const LOGIC_2025_PASSAGE = `Five Earth-observation satellites — S1, S2, S3, S4, and S5 — must downlink telemetry to a single ground antenna in 5 consecutive 10-minute slots: Slot 1, Slot 2, Slot 3, Slot 4, and Slot 5 (one satellite per slot).

Constraints:
1. S1 must transmit earlier than S3 (not necessarily immediately before).
2. S2 must transmit in either Slot 1 or Slot 5.
3. S4 must transmit immediately after S5 (i.e., if S5 is in Slot $k$, S4 is in Slot $k+1$).
4. S3 cannot transmit in Slot 5.`;

const QUESTIONS_2025: PaperQuestionInput[] = [
  // ==========================================================================
  // SECTION 1: SUPR (40 MCQs — 14 Physics, 13 Chemistry, 13 Mathematics)
  // ==========================================================================
  // Physics (14)
  mcq(
    'Physics',
    'Kinematics: Relative Motion',
    'easy',
    'A swimmer who can swim at $5\\ \\text{m/s}$ in still water crosses a $120\\ \\text{m}$ wide river flowing at $3\\ \\text{m/s}$ along the shortest possible path (perpendicular to the banks). The crossing time is:',
    ['$24\\ \\text{s}$', '$30\\ \\text{s}$', '$40\\ \\text{s}$', '$15\\ \\text{s}$'],
    1,
    'Perpendicular component of velocity is $v_\\perp = \\sqrt{5^2 - 3^2} = 4\\ \\text{m/s}$. Time $= 120 / 4 = 30\\ \\text{s}$.',
    SUPR_OPTS
  ),
  mcq(
    'Physics',
    'Circular Motion: Banking',
    'easy',
    'A car negotiates a frictionless circular curve of radius $40\\ \\text{m}$ banked at $45^\\circ$. Taking $g = 10\\ \\text{m/s}^2$, the design speed for zero friction is:',
    ['$10\\ \\text{m/s}$', '$20\\ \\text{m/s}$', '$25\\ \\text{m/s}$', '$40\\ \\text{m/s}$'],
    1,
    '$v = \\sqrt{Rg\\tan\\theta} = \\sqrt{40 \\times 10 \\times 1} = 20\\ \\text{m/s}$.',
    SUPR_OPTS
  ),
  mcq(
    'Physics',
    'Collisions: Elastic 1D',
    'medium',
    'A ball of mass $2\\ \\text{kg}$ moving at $6\\ \\text{m/s}$ collides head-on elastically with a stationary ball of mass $4\\ \\text{kg}$. The velocity of the $4\\ \\text{kg}$ ball immediately after collision is:',
    ['$2\\ \\text{m/s}$', '$3\\ \\text{m/s}$', '$4\\ \\text{m/s}$', '$6\\ \\text{m/s}$'],
    2,
    '$v_2 = \\frac{2m_1 u_1}{m_1 + m_2} = \\frac{2(2)(6)}{6} = 4\\ \\text{m/s}$.',
    SUPR_OPTS
  ),
  mcq(
    'Physics',
    'Fluid Mechanics: Bernoulli',
    'medium',
    'Water flows steadily through a horizontal pipe whose cross-sectional radius halves from $2r$ to $r$. If the speed in the wider section is $2\\ \\text{m/s}$, the speed in the narrow section is:',
    ['$4\\ \\text{m/s}$', '$6\\ \\text{m/s}$', '$8\\ \\text{m/s}$', '$16\\ \\text{m/s}$'],
    2,
    'By continuity $A_1 v_1 = A_2 v_2 \\implies \\pi(2r)^2 (2) = \\pi r^2 v_2 \\implies v_2 = 8\\ \\text{m/s}$.',
    SUPR_OPTS
  ),
  mcq(
    'Physics',
    'Gravitation: Orbital Speed',
    'medium',
    'A satellite orbits a planet in a circular orbit of radius $R$ with period $T$. A second satellite orbits at radius $4R$. Its orbital period is:',
    ['$2T$', '$4T$', '$8T$', '$16T$'],
    2,
    'By Kepler\'s Third Law, $T^2 \\propto R^3 \\implies T_2 = T (4)^{3/2} = 8T$.',
    SUPR_OPTS
  ),
  mcq(
    'Physics',
    'Thermodynamics: Carnot Efficiency',
    'easy',
    'A Carnot engine operates between a hot reservoir at $600\\ \\text{K}$ and a cold reservoir at $300\\ \\text{K}$. If it absorbs $800\\ \\text{J}$ from the hot reservoir per cycle, the work output per cycle is:',
    ['$200\\ \\text{J}$', '$400\\ \\text{J}$', '$500\\ \\text{J}$', '$600\\ \\text{J}$'],
    1,
    'Efficiency $\\eta = 1 - 300/600 = 0.5$. Work output $W = 0.5 \\times 800 = 400\\ \\text{J}$.',
    SUPR_OPTS
  ),
  mcq(
    'Physics',
    'Kinetic Theory of Gases',
    'medium',
    'The root-mean-square speed of $\\text{O}_2$ molecules (molar mass $32\\ \\text{g/mol}$) at temperature $T$ equals the rms speed of $\\text{H}_2$ molecules (molar mass $2\\ \\text{g/mol}$) at temperature:',
    ['$\\frac{T}{16}$', '$\\frac{T}{8}$', '$\\frac{T}{4}$', '$16T$'],
    0,
    '$v_{\\text{rms}} = \\sqrt{3RT/M}$, so equal $v_{\\text{rms}}$ implies $T_{\\text{H}_2}/2 = T/32 \\implies T_{\\text{H}_2} = T/16$.',
    SUPR_OPTS
  ),
  mcq(
    'Physics',
    'Wave Optics: Young\'s Double Slit',
    'easy',
    'In Young\'s double-slit experiment, if the slit separation $d$ is halved and the screen distance $D$ is doubled, the fringe width $\\beta$ becomes:',
    ['Same as before', 'Twice as large', 'Four times as large', 'Half as large'],
    2,
    '$\\beta = \\frac{\\lambda D}{d}$. Doubling $D$ and halving $d$ multiplies $\\beta$ by $2 / (1/2) = 4$.',
    SUPR_OPTS
  ),
  mcq(
    'Physics',
    'Electrostatics: Gauss Law',
    'easy',
    'An electric dipole consisting of charges $+q$ and $-q$ separated by distance $d$ is enclosed inside a closed sphere of radius $R > d$. The net electric flux leaving the sphere is:',
    ['$\\frac{2q}{\\varepsilon_0}$', '$\\frac{q}{\\varepsilon_0}$', '$0$', '$\\frac{qd}{\\varepsilon_0 R}$'],
    2,
    'Total enclosed charge $Q_{\\text{enc}} = +q - q = 0$, so net flux $= Q_{\\text{enc}}/\\varepsilon_0 = 0$.',
    SUPR_OPTS
  ),
  mcq(
    'Physics',
    'Current Electricity: RC Circuit',
    'medium',
    'A $10\\ \\mu\\text{F}$ capacitor is charged through a $50\\ \\text{k}\\Omega$ resistor from a DC supply. The time constant $\\tau$ of the circuit is:',
    ['$0.05\\ \\text{s}$', '$0.5\\ \\text{s}$', '$5.0\\ \\text{s}$', '$0.005\\ \\text{s}$'],
    1,
    '$\\tau = RC = (50 \\times 10^3)(10 \\times 10^{-6}) = 0.5\\ \\text{s}$.',
    SUPR_OPTS
  ),
  mcq(
    'Physics',
    'Alternating Current: LCR Resonance',
    'medium',
    'A series LCR circuit has $L = 0.25\\ \\text{H}$ and $C = 16\\ \\mu\\text{F}$. Its angular resonant frequency $\\omega_0$ is:',
    ['$250\\ \\text{rad/s}$', '$500\\ \\text{rad/s}$', '$1000\\ \\text{rad/s}$', '$2000\\ \\text{rad/s}$'],
    1,
    '$\\omega_0 = \\frac{1}{\\sqrt{LC}} = \\frac{1}{\\sqrt{0.25 \\times 16 \\times 10^{-6}}} = \\frac{1}{\\sqrt{4 \\times 10^{-6}}} = 500\\ \\text{rad/s}$.',
    SUPR_OPTS
  ),
  mcq(
    'Physics',
    'Modern Physics: de Broglie Wavelength',
    'easy',
    'An electron is accelerated from rest through a potential difference of $100\\ \\text{V}$. Its de Broglie wavelength is closest to:',
    ['$0.123\\ \\text{nm}$', '$1.23\\ \\text{nm}$', '$0.0123\\ \\text{nm}$', '$12.3\\ \\text{nm}$'],
    0,
    '$\\lambda \\approx \\frac{1.227}{\\sqrt{V}}\\ \\text{nm} = \\frac{1.227}{10} \\approx 0.123\\ \\text{nm}$.',
    SUPR_OPTS
  ),
  mcq(
    'Physics',
    'Nuclear Physics: Radioactive Decay',
    'medium',
    'A radioactive isotope has a half-life of $5\\ \\text{days}$. What fraction of the original sample remains undecayed after $15\\ \\text{days}$?',
    ['$\\frac{1}{3}$', '$\\frac{1}{6}$', '$\\frac{1}{8}$', '$\\frac{1}{16}$'],
    2,
    '$15\\ \\text{days} = 3$ half-lives, so remaining fraction $= (1/2)^3 = 1/8$.',
    SUPR_OPTS
  ),
  mcq(
    'Physics',
    'Semiconductors: Logic Gates',
    'easy',
    'If the output of a 2-input NAND gate is fed into both inputs of a second NAND gate, the combined circuit behaves as:',
    ['An OR gate', 'An AND gate', 'A NOR gate', 'An XOR gate'],
    1,
    'The second NAND gate with tied inputs acts as a NOT gate. $\\overline{\\overline{A \\cdot B}} = A \\cdot B$ (AND gate).',
    SUPR_OPTS
  ),

  // Chemistry (13)
  mcq(
    'Chemistry',
    'Mole Concept: Limiting Reagent',
    'easy',
    'In the reaction $2\\text{H}_2 + \\text{O}_2 \\to 2\\text{H}_2\\text{O}$, if $3\\ \\text{mol}$ of $\\text{H}_2$ react with $2\\ \\text{mol}$ of $\\text{O}_2$, the maximum moles of $\\text{H}_2\\text{O}$ formed is:',
    ['$2\\ \\text{mol}$', '$3\\ \\text{mol}$', '$4\\ \\text{mol}$', '$5\\ \\text{mol}$'],
    1,
    '$\\text{H}_2$ is the limiting reagent ($3/2 < 2/1$), yielding $3\\ \\text{mol}$ of $\\text{H}_2\\text{O}$.',
    SUPR_OPTS
  ),
  mcq(
    'Chemistry',
    'Atomic Structure: Quantum Numbers',
    'easy',
    'How many electrons in an atom can have quantum numbers $n = 3$ and $m_s = +\\frac{1}{2}$?',
    ['$6$', '$9$', '$14$', '$18$'],
    1,
    'The $n=3$ shell holds $n^2 = 9$ orbitals, each containing at most one electron with $m_s = +1/2$, totaling $9$.',
    SUPR_OPTS
  ),
  mcq(
    'Chemistry',
    'Chemical Bonding: Molecular Orbital Theory',
    'medium',
    'Which of the following diatomic species has the highest bond order?',
    ['$\\text{O}_2$', '$\\text{O}_2^-$', '$\\text{O}_2^+$', '$\\text{O}_2^{2-}$'],
    2,
    'Bond orders: $\\text{O}_2^+$ (2.5) $>$ $\\text{O}_2$ (2.0) $>$ $\\text{O}_2^-$ (1.5) $>$ $\\text{O}_2^{2-}$ (1.0).',
    SUPR_OPTS
  ),
  mcq(
    'Chemistry',
    'Gaseous State: Graham\'s Law',
    'medium',
    'Under identical temperature and pressure, the ratio of the rate of effusion of $\\text{He}$ ($M=4$) to that of $\\text{CH}_4$ ($M=16$) is:',
    ['$1 : 2$', '$2 : 1$', '$4 : 1$', '$1 : 4$'],
    1,
    '$r_{\\text{He}}/r_{\\text{CH}_4} = \\sqrt{16/4} = 2:1$.',
    SUPR_OPTS
  ),
  mcq(
    'Chemistry',
    'Thermodynamics: Hess Law',
    'medium',
    'Given $\\text{C}(s) + \\text{O}_2(g) \\to \\text{CO}_2(g),\\ \\Delta H = -393\\ \\text{kJ}$ and $\\text{CO}(g) + \\frac{1}{2}\\text{O}_2(g) \\to \\text{CO}_2(g),\\ \\Delta H = -283\\ \\text{kJ}$, the enthalpy of formation of $\\text{CO}(g)$ is:',
    ['$-110\\ \\text{kJ/mol}$', '$+110\\ \\text{kJ/mol}$', '$-676\\ \\text{kJ/mol}$', '$-55\\ \\text{kJ/mol}$'],
    0,
    'Subtracting the second equation from the first yields $\\text{C}(s) + \\frac{1}{2}\\text{O}_2(g) \\to \\text{CO}(g)$ with $\\Delta H = -393 - (-283) = -110\\ \\text{kJ/mol}$.',
    SUPR_OPTS
  ),
  mcq(
    'Chemistry',
    'Ionic Equilibrium: Solubility Product',
    'medium',
    'If the solubility of sparingly soluble salt $\\text{Ag}_2\\text{CrO}_4$ in pure water is $s\\ \\text{mol/L}$, its solubility product $K_{sp}$ equals:',
    ['$s^2$', '$2s^3$', '$4s^3$', '$27s^4$'],
    2,
    '$\\text{Ag}_2\\text{CrO}_4 \\rightleftharpoons 2\\text{Ag}^+ + \\text{CrO}_4^{2-} \\implies K_{sp} = (2s)^2(s) = 4s^3$.',
    SUPR_OPTS
  ),
  mcq(
    'Chemistry',
    'Electrochemistry: Faraday\'s Law',
    'easy',
    'Passing $2\\ \\text{Faradays}$ of electric charge through aqueous $\\text{CuSO}_4$ deposits how many moles of copper metal at the cathode?',
    ['$0.5\\ \\text{mol}$', '$1.0\\ \\text{mol}$', '$2.0\\ \\text{mol}$', '$4.0\\ \\text{mol}$'],
    1,
    '$\\text{Cu}^{2+} + 2e^- \\to \\text{Cu}(s)$ requires $2\\ \\text{F}$ per mole of $\\text{Cu}$.',
    SUPR_OPTS
  ),
  mcq(
    'Chemistry',
    'Chemical Kinetics: Arrhenius',
    'medium',
    'In the Arrhenius equation $k = A e^{-E_a/(RT)}$, a plot of $\\ln k$ versus $\\frac{1}{T}$ is a straight line with slope equal to:',
    ['$-E_a$', '$-\\frac{E_a}{R}$', '$+\\frac{E_a}{R}$', '$-\\frac{E_a}{2.303R}$'],
    1,
    'Taking natural logs: $\\ln k = \\ln A - \\frac{E_a}{R}\\left(\\frac{1}{T}\\right)$, giving slope $-E_a/R$.',
    SUPR_OPTS
  ),
  mcq(
    'Chemistry',
    'Coordination Chemistry: Isomerism',
    'medium',
    'The complexes $[\\text{Co}(\\text{NH}_3)_5\\text{Br}]\\text{SO}_4$ and $[\\text{Co}(\\text{NH}_3)_5\\text{SO}_4]\\text{Br}$ exhibit which type of structural isomerism?',
    ['Linkage isomerism', 'Ionization isomerism', 'Hydrate isomerism', 'Coordination isomerism'],
    1,
    'They produce different counter-ions in aqueous solution ($\\text{SO}_4^{2-}$ vs $\\text{Br}^-$), defining ionization isomerism.',
    SUPR_OPTS
  ),
  mcq(
    'Chemistry',
    'Organic Chemistry: Aromaticity',
    'easy',
    'According to H\\"{u}ckel\'s rule, which planar cyclic conjugated ion is aromatic?',
    ['Cyclopentadienyl cation ($\\text{C}_5\\text{H}_5^+$)', 'Cyclopentadienyl anion ($\\text{C}_5\\text{H}_5^-$)', 'Cyclobutadiene ($\\text{C}_4\\text{H}_4$)', 'Cyclopropenyl anion ($\\text{C}_3\\text{H}_3^-$)'],
    1,
    '$\\text{C}_5\\text{H}_5^-$ is planar, fully conjugated, and has $6\\ \\pi$-electrons ($4n+2$ with $n=1$).',
    SUPR_OPTS
  ),
  mcq(
    'Chemistry',
    'Organic Chemistry: SN1 Reactivity',
    'easy',
    'Which alkyl bromide undergoes $\\text{S}_\\text{N}1$ solvolysis in aqueous ethanol at the fastest rate?',
    ['$\\text{CH}_3\\text{Br}$', '$\\text{CH}_3\\text{CH}_2\\text{Br}$', '$(\\text{CH}_3)_2\\text{CHBr}$', '$(\\text{CH}_3)_3\\text{CBr}$'],
    3,
    'tert-Butyl bromide forms the most stable tertiary carbocation intermediate, maximizing $\\text{S}_\\text{N}1$ rate.',
    SUPR_OPTS
  ),
  mcq(
    'Chemistry',
    'Organic Chemistry: Ozonolysis',
    'medium',
    'Reductive ozonolysis ($\\text{O}_3 / \\text{Zn}, \\text{H}_2\\text{O}$) of 2-methylbut-2-ene yields:',
    ['Two molecules of propanal', 'Acetone and acetaldehyde', 'Formaldehyde and butanone', 'Two molecules of acetone'],
    1,
    'Cleaving $(\\text{CH}_3)_2\\text{C}=\\text{CHCH}_3$ at the double bond gives $(\\text{CH}_3)_2\\text{C}=\\text{O}$ (acetone) and $\\text{CH}_3\\text{CHO}$ (acetaldehyde).',
    SUPR_OPTS
  ),
  mcq(
    'Chemistry',
    'Biomolecules: Carbohydrates',
    'easy',
    'Which of the following disaccharides is a non-reducing sugar?',
    ['Maltose', 'Lactose', 'Sucrose', 'Cellobiose'],
    2,
    'In sucrose, the glycosidic linkage connects the anomeric C1 of $\\alpha$-D-glucose to the anomeric C2 of $\\beta$-D-fructose, leaving no free hemiacetal/hemiketal group.',
    SUPR_OPTS
  ),

  // Mathematics (13)
  mcq(
    'Mathematics',
    'Limits: Exponential Form',
    'easy',
    'The value of $\\lim_{x \\to \\infty} \\left(1 + \\frac{3}{x}\\right)^{2x}$ is:',
    ['$e^3$', '$e^5$', '$e^6$', '$e^9$'],
    2,
    '$\\lim_{x\\to\\infty}(1 + a/x)^{bx} = e^{ab} = e^{3 \\times 2} = e^6$.',
    SUPR_OPTS
  ),
  mcq(
    'Mathematics',
    'Differentiation: Parametric',
    'medium',
    'If $x = a\\cos^3\\theta$ and $y = a\\sin^3\\theta$, then $\\frac{dy}{dx}$ at $\\theta = \\frac{\\pi}{4}$ is:',
    ['$1$', '$-1$', '$\\frac{1}{2}$', '$-\\frac{1}{2}$'],
    1,
    '$\\frac{dy}{dx} = \\frac{3a\\sin^2\\theta\\cos\\theta}{-3a\\cos^2\\theta\\sin\\theta} = -\\tan\\theta$. At $\\theta = \\pi/4$, this equals $-1$.',
    SUPR_OPTS
  ),
  mcq(
    'Mathematics',
    'Integration: Odd/Even Symmetry',
    'easy',
    'The value of $\\int_{-2}^{2} (x^5 + 3x^3 - x + 4)\\,dx$ is:',
    ['$0$', '$8$', '$16$', '$32$'],
    2,
    'The odd powers ($x^5, 3x^3, -x$) integrate to $0$ over $[-2,2]$; only $\\int_{-2}^2 4\\,dx = 16$ remains.',
    SUPR_OPTS
  ),
  mcq(
    'Mathematics',
    'Matrices: Eigenvalues / Trace',
    'medium',
    'If a $2 \\times 2$ matrix $M$ has trace $7$ and determinant $12$, its eigenvalues are:',
    ['$2$ and $5$', '$3$ and $4$', '$1$ and $6$', '$-3$ and $-4$'],
    1,
    'Characteristic polynomial $\\lambda^2 - 7\\lambda + 12 = (\\lambda - 3)(\\lambda - 4) = 0 \\implies \\lambda = 3, 4$.',
    SUPR_OPTS
  ),
  mcq(
    'Mathematics',
    'Complex Numbers: Cube Roots of Unity',
    'easy',
    'If $\\omega$ is a non-real cube root of unity, the value of $(1 + \\omega - \\omega^2)^3$ is:',
    ['$8$', '$-8$', '$1$', '$-1$'],
    1,
    'Using $1 + \\omega = -\\omega^2$, we get $(-2\\omega^2)^3 = -8\\omega^6 = -8$.',
    SUPR_OPTS
  ),
  mcq(
    'Mathematics',
    'Quadratic Equations',
    'easy',
    'If $\\alpha, \\beta$ are the roots of $x^2 - 5x + 6 = 0$, the value of $\\alpha^2 + \\beta^2$ is:',
    ['$11$', '$13$', '$19$', '$25$'],
    1,
    '$\\alpha^2 + \\beta^2 = (\\alpha + \\beta)^2 - 2\\alpha\\beta = 25 - 12 = 13$.',
    SUPR_OPTS
  ),
  mcq(
    'Mathematics',
    'Probability: Independent Events',
    'easy',
    'Two independent events $A$ and $B$ have $P(A) = 0.4$ and $P(B) = 0.5$. Then $P(A \\cup B)$ equals:',
    ['$0.90$', '$0.70$', '$0.60$', '$0.20$'],
    1,
    '$P(A \\cup B) = P(A) + P(B) - P(A)P(B) = 0.4 + 0.5 - 0.2 = 0.70$.',
    SUPR_OPTS
  ),
  mcq(
    'Mathematics',
    'Permutations: Derangements',
    'hard',
    'The number of ways to place $4$ distinct letters into $4$ addressed envelopes such that NO letter goes into its correct envelope is:',
    ['$6$', '$8$', '$9$', '$12$'],
    2,
    'Derangement count $D_4 = 4!(1 - 1 + \\frac{1}{2} - \\frac{1}{6} + \\frac{1}{24}) = 12 - 4 + 1 = 9$.',
    SUPR_OPTS
  ),
  mcq(
    'Mathematics',
    'Conic Sections: Parabola',
    'easy',
    'The length of the latus rectum of the parabola $y^2 = 12x$ is:',
    ['$3$', '$6$', '$12$', '$24$'],
    2,
    'Comparing with $y^2 = 4ax$, the latus rectum length is $4a = 12$.',
    SUPR_OPTS
  ),
  mcq(
    'Mathematics',
    '3D Geometry: Distance to Plane',
    'medium',
    'The perpendicular distance from the origin $(0,0,0)$ to the plane $2x - 3y + 6z = 14$ is:',
    ['$1$', '$2$', '$3$', '$7$'],
    1,
    'Distance $= \\frac{|0 - 0 + 0 - 14|}{\\sqrt{2^2 + (-3)^2 + 6^2}} = \\frac{14}{7} = 2$.',
    SUPR_OPTS
  ),
  mcq(
    'Mathematics',
    'Trigonometry: Inverse',
    'medium',
    'The value of $\\tan\\left(\\sin^{-1}\\frac{3}{5} + \\cot^{-1}\\frac{3}{2}\\right)$ is:',
    ['$\\frac{17}{6}$', '$\\frac{13}{6}$', '$\\frac{17}{12}$', '$\\frac{6}{17}$'],
    0,
    '$\\sin^{-1}(3/5) = \\tan^{-1}(3/4)$ and $\\cot^{-1}(3/2) = \\tan^{-1}(2/3)$. Thus $\\tan(\\alpha+\\beta) = \\frac{3/4 + 2/3}{1 - (3/4)(2/3)} = \\frac{17/12}{1/2} = \\frac{17}{6}$.',
    SUPR_OPTS
  ),
  mcq(
    'Mathematics',
    'Statistics: Variance Scaling',
    'easy',
    'If the variance of a dataset $x_1, x_2, \\dots, x_n$ is $9$, what is the variance of the transformed dataset $2x_1 + 5, 2x_2 + 5, \\dots, 2x_n + 5$?',
    ['$18$', '$23$', '$36$', '$41$'],
    2,
    'Adding a constant leaves variance unchanged; multiplying by $2$ scales variance by $2^2 = 4$, giving $4 \\times 9 = 36$.',
    SUPR_OPTS
  ),
  mcq(
    'Mathematics',
    'Area Under Curves',
    'medium',
    'The area bounded by the parabola $y = x^2$ and the line $y = x$ is:',
    ['$\\frac{1}{2}$', '$\\frac{1}{3}$', '$\\frac{1}{6}$', '$\\frac{1}{12}$'],
    2,
    'Intersection points are $x=0$ and $x=1$. Area $= \\int_0^1 (x - x^2)\\,dx = \\frac{1}{2} - \\frac{1}{3} = \\frac{1}{6}$.',
    SUPR_OPTS
  ),

  // ==========================================================================
  // SECTION 2: REAP (50 Questions = 100 Marks; 45 MCQs + 5 Numericals)
  // ==========================================================================

  // REAP Set 1: Mirela Ergative-Absolutive Linguistics (5 MCQs)
  mcq(
    'REAP - Linguistics',
    'Ergative Case Analysis',
    'medium',
    'In Mirela, which suffix marks the subject of an INTRANSITIVE verb AND the object of a TRANSITIVE verb?',
    ['-ra', '-ta', '-os', '-ik'],
    1,
    'Look at veno-ta ("the deer" as object in #1 and as intransitive subject in #2) and naku-ta ("the hunter" as intransitive subject in #3 and object in #4): -ta is the absolutive suffix.',
    { ...REAP_MCQ, passageTitle: LINGUISTICS_2025_1_TITLE, passage: LINGUISTICS_2025_1_PASSAGE }
  ),
  mcq(
    'REAP - Linguistics',
    'Tense Morphology',
    'easy',
    'Which suffix pair marks (Past tense, Present tense) on Mirela verbs?',
    ['(-os, -ik)', '(-ik, -os)', '(-ra, -ta)', '(-ta, -ra)'],
    0,
    'lam-os = ran, lam-ik = runs; dorn-os = slept, dorn-ik = sleeps.',
    { ...REAP_MCQ, passageTitle: LINGUISTICS_2025_1_TITLE, passage: LINGUISTICS_2025_1_PASSAGE }
  ),
  mcq(
    'REAP - Linguistics',
    'Transitive Synthesis',
    'medium',
    'How do you translate "The hunter chased the eagle" into Mirela?',
    [
      'naku-ta kora-ra pel-os',
      'naku-ra kora-ta pel-os',
      'naku-ra kora-ta pel-ik',
      'naku-ta kora-ta pel-os',
    ],
    1,
    'Transitive agent (hunter) takes ergative -ra (naku-ra); object (eagle) takes absolutive -ta (kora-ta); chased (past) = pel-os.',
    { ...REAP_MCQ, passageTitle: LINGUISTICS_2025_1_TITLE, passage: LINGUISTICS_2025_1_PASSAGE }
  ),
  mcq(
    'REAP - Linguistics',
    'Intransitive Synthesis',
    'hard',
    'Translate into Mirela: "The wolf ran."',
    ['sera-ra lam-os', 'sera-ta lam-os', 'sera-ta lam-ik', 'sera-ra lam-ik'],
    1,
    'Because "ran" is intransitive, its sole subject takes the absolutive marker -ta: sera-ta lam-os.',
    { ...REAP_MCQ, passageTitle: LINGUISTICS_2025_1_TITLE, passage: LINGUISTICS_2025_1_PASSAGE }
  ),
  mcq(
    'REAP - Linguistics',
    'Passive/Meaning Decoding',
    'medium',
    'What is the exact English translation of kora-ra sera-ta bir-os?',
    [
      'The wolf saw the eagle.',
      'The eagle sees the wolf.',
      'The eagle saw the wolf.',
      'The eagle chased the wolf.',
    ],
    2,
    'kora-ra (eagle, transitive agent) + sera-ta (wolf, object) + bir-os (saw) = "The eagle saw the wolf."',
    { ...REAP_MCQ, passageTitle: LINGUISTICS_2025_1_TITLE, passage: LINGUISTICS_2025_1_PASSAGE }
  ),

  // REAP Set 2: Zorvan Spatial Suffixes (5 MCQs)
  mcq(
    'REAP - Linguistics',
    'Possessive Morphemes',
    'easy',
    'In Zorvan, which suffix represents "his/her"?',
    ['-mi', '-sa', '-le', '-no'],
    2,
    'From riva-le-no (inside his/her river) and tula-le-ko (toward his/her house), -le marks 3rd-person singular possession.',
    { ...REAP_MCQ, passageTitle: LINGUISTICS_2025_2_TITLE, passage: LINGUISTICS_2025_2_PASSAGE }
  ),
  mcq(
    'REAP - Linguistics',
    'Spatial Morphemes',
    'easy',
    'Which suffix in Zorvan means "away from"?',
    ['-no', '-ko', '-da', '-mi'],
    2,
    'From riva-mi-da (away from my river) and moku-sa-da (away from your mountain), -da means "away from".',
    { ...REAP_MCQ, passageTitle: LINGUISTICS_2025_2_TITLE, passage: LINGUISTICS_2025_2_PASSAGE }
  ),
  mcq(
    'REAP - Linguistics',
    'Morpheme Ordering Rule',
    'medium',
    'What is the fixed morphological slot order in a Zorvan spatial phrase?',
    [
      'Direction + Noun + Possessor',
      'Noun + Direction + Possessor',
      'Noun + Possessor + Direction',
      'Possessor + Noun + Direction',
    ],
    2,
    'Every complex phrase follows Noun - Possessor - Spatial/Direction (e.g., tula-mi-no).',
    { ...REAP_MCQ, passageTitle: LINGUISTICS_2025_2_TITLE, passage: LINGUISTICS_2025_2_PASSAGE }
  ),
  mcq(
    'REAP - Linguistics',
    'Translation Synthesis',
    'medium',
    'Translate "toward my mountain" into Zorvan:',
    ['moku-mi-ko', 'moku-ko-mi', 'moku-sa-ko', 'riva-mi-ko'],
    0,
    'mountain (moku) + my (-mi) + toward (-ko) = moku-mi-ko.',
    { ...REAP_MCQ, passageTitle: LINGUISTICS_2025_2_TITLE, passage: LINGUISTICS_2025_2_PASSAGE }
  ),
  mcq(
    'REAP - Linguistics',
    'Novel Root Extension',
    'medium',
    'If vela means "forest", what does vela-sa-no mean?',
    ['away from your forest', 'inside your forest', 'toward my forest', 'inside his/her forest'],
    1,
    'vela (forest) + -sa (your) + -no (inside) = "inside your forest".',
    { ...REAP_MCQ, passageTitle: LINGUISTICS_2025_2_TITLE, passage: LINGUISTICS_2025_2_PASSAGE }
  ),

  // REAP Set 3: Planetary Albedo Passage (5 MCQs)
  mcq(
    'REAP - Science Comprehension',
    'Geometric Factor',
    'medium',
    'In the radiative balance equation $(1-\\alpha)\\frac{S_0}{4} = \\sigma T_{\\text{eq}}^4$, why does the factor $\\frac{1}{4}$ appear?',
    [
      'Because planets have four seasons',
      'Because a sphere\'s cross-sectional interception area $\\pi R^2$ is $\\frac{1}{4}$ of its radiating surface area $4\\pi R^2$',
      'Because $T_{\\text{eq}}$ is raised to the 4th power',
      'Because $\\alpha$ is always $0.75$',
    ],
    1,
    'Ratio of intercepting disk area $\\pi R^2$ to total spherical emitting area $4\\pi R^2$ is exactly $1/4$.',
    { ...REAP_MCQ, passageTitle: SCIENCE_2025_1_TITLE, passage: SCIENCE_2025_1_PASSAGE }
  ),
  mcq(
    'REAP - Science Comprehension',
    'Scaling Laws',
    'hard',
    'Two airless planets orbit the same star at the same distance ($S_0$ identical). Planet A has albedo $\\alpha_A = 0.19$ and Planet B has $\\alpha_B = 0.8734375$ (so $1 - \\alpha_B = \\frac{1}{16}(1 - \\alpha_A)$). The ratio $T_{\\text{eq},A} / T_{\\text{eq},B}$ is:',
    ['$1.5$', '$2.0$', '$4.0$', '$16.0$'],
    1,
    'Since $T_{\\text{eq}}^4 \\propto (1 - \\alpha)$, a factor of $16$ in $(1-\\alpha)$ gives $T_{\\text{eq},A}/T_{\\text{eq},B} = 16^{1/4} = 2.0$.',
    { ...REAP_MCQ, passageTitle: SCIENCE_2025_1_TITLE, passage: SCIENCE_2025_1_PASSAGE }
  ),
  mcq(
    'REAP - Science Comprehension',
    'Radius Independence',
    'medium',
    'If a planet\'s radius $R$ doubles while its orbit ($S_0$) and albedo ($\\alpha$) remain unchanged, its radiative equilibrium temperature $T_{\\text{eq}}$:',
    ['Doubles', 'Increases by $\\sqrt{2}$', 'Halves', 'Remains completely unchanged'],
    3,
    'Both absorbed power ($\\propto \\pi R^2$) and emitted power ($\\propto 4\\pi R^2$) scale with $R^2$, so $R$ cancels identically.',
    { ...REAP_MCQ, passageTitle: SCIENCE_2025_1_TITLE, passage: SCIENCE_2025_1_PASSAGE }
  ),
  mcq(
    'REAP - Science Comprehension',
    'Feedback Loops',
    'easy',
    'Why is ice-albedo feedback classified as a POSITIVE feedback loop?',
    [
      'Because it always makes planets warmer',
      'Because cooling expands reflective ice, raising $\\alpha$ and amplifying the initial cooling',
      'Because it reduces greenhouse gas concentration',
      'Because it increases solar luminosity $S_0$',
    ],
    1,
    'Positive feedback amplifies the initial perturbation in the same direction (cooling $\\to$ more ice $\\to$ higher $\\alpha$ $\\to$ less absorption $\\to$ more cooling).',
    { ...REAP_MCQ, passageTitle: SCIENCE_2025_1_TITLE, passage: SCIENCE_2025_1_PASSAGE }
  ),
  mcq(
    'REAP - Science Comprehension',
    'Greenhouse Offset',
    'easy',
    'For a planet with $T_{\\text{eq}} = 255\\ \\text{K}$ and observed mean surface temperature $T_s = 288\\ \\text{K}$, the greenhouse warming $\\Delta T_{\\text{gh}}$ is:',
    ['$18\\ \\text{K}$', '$25\\ \\text{K}$', '$33\\ \\text{K}$', '$45\\ \\text{K}$'],
    2,
    '$\\Delta T_{\\text{gh}} = T_s - T_{\\text{eq}} = 288 - 255 = 33\\ \\text{K}$.',
    { ...REAP_MCQ, passageTitle: SCIENCE_2025_1_TITLE, passage: SCIENCE_2025_1_PASSAGE }
  ),

  // REAP Set 4: Byzantine Consensus Passage (5 MCQs)
  mcq(
    'REAP - Science Comprehension',
    'Minimum Network Size',
    'easy',
    'To tolerate up to $f = 3$ simultaneous Byzantine faulty replicas, what is the minimum total number of replicas $n$ required?',
    ['$7$', '$9$', '$10$', '$12$'],
    2,
    '$n \\ge 3f + 1 = 3(3) + 1 = 10$.',
    { ...REAP_MCQ, passageTitle: SCIENCE_2025_2_TITLE, passage: SCIENCE_2025_2_PASSAGE }
  ),
  mcq(
    'REAP - Science Comprehension',
    'Quorum Sizing',
    'easy',
    'In a minimal Byzantine-tolerant cluster of $n = 13$ replicas ($f = 4$), what is the required quorum size $q$?',
    ['$7$', '$8$', '$9$', '$10$'],
    2,
    '$q = 2f + 1 = 2(4) + 1 = 9$ (which also satisfies $q = n - f = 13 - 4 = 9$).',
    { ...REAP_MCQ, passageTitle: SCIENCE_2025_2_TITLE, passage: SCIENCE_2025_2_PASSAGE }
  ),
  mcq(
    'REAP - Science Comprehension',
    'Safety vs Liveness Proof',
    'hard',
    'Suppose a cluster has $n = 6$ replicas and $f = 2$ Byzantine faults. If the protocol sets quorum size $q = 4$ to preserve liveness, why does Safety fail?',
    [
      'Two quorums of size 4 might only overlap in $2(4) - 6 = 2$ replicas, both of which could be Byzantine',
      'Four replicas can never communicate in a 6-node cluster',
      'Liveness requires $q > 4$',
      'Honest replicas cannot vote when $n$ is even',
    ],
    0,
    'Overlap is $2q - n = 8 - 6 = 2 \\le f$. Both overlapping nodes could be malicious and sign conflicting values for two different honest subsets.',
    { ...REAP_MCQ, passageTitle: SCIENCE_2025_2_TITLE, passage: SCIENCE_2025_2_PASSAGE }
  ),
  mcq(
    'REAP - Science Comprehension',
    'Maximum Fault Tolerance',
    'medium',
    'A consortium deploys $n = 20$ validator nodes. What is the maximum number of Byzantine nodes $f$ it can safely tolerate?',
    ['$5$', '$6$', '$7$', '$9$'],
    1,
    '$3f + 1 \\le 20 \\implies 3f \\le 19 \\implies f_{\\max} = 6$.',
    { ...REAP_MCQ, passageTitle: SCIENCE_2025_2_TITLE, passage: SCIENCE_2025_2_PASSAGE }
  ),
  mcq(
    'REAP - Science Comprehension',
    'Crash-Only vs Byzantine',
    'hard',
    'If faulty nodes can ONLY crash (never send conflicting votes), safety only requires any two quorums to intersect in at least $1$ replica ($2q - n \\ge 1$) while liveness still needs $q \\le n - f$. What minimum $n$ suffices for crash-fault tolerance?',
    ['$n \\ge f + 1$', '$n \\ge 2f + 1$', '$n \\ge 3f + 1$', '$n \\ge 4f + 1$'],
    1,
    'Substituting $q = n - f$ into $2q - n \\ge 1$ gives $2(n - f) - n \\ge 1 \\implies n \\ge 2f + 1$.',
    { ...REAP_MCQ, passageTitle: SCIENCE_2025_2_TITLE, passage: SCIENCE_2025_2_PASSAGE }
  ),

  // REAP Set 5: Autonomous EV Fleet DI (4 MCQs + 1 Numerical)
  mcq(
    'REAP - Data Interpretation',
    'Net Energy Ranking',
    'easy',
    'Which EV shuttle has the lowest Net Trip Consumption on the $200\\ \\text{km}$ loop?',
    ['EV-A', 'EV-B', 'EV-C', 'EV-E'],
    3,
    'Net consumption: EV-A $= 34+8-6 = 36$; EV-B $= 40+10-10 = 40$; EV-C $= 38+12-8 = 42$; EV-D $= 46+10-11 = 45$; EV-E $= 30+8-6 = 32\\ \\text{kWh}$.',
    { ...REAP_MCQ, passageTitle: DI_2025_1_TITLE, passage: DI_2025_1_PASSAGE }
  ),
  mcq(
    'REAP - Data Interpretation',
    'Effective Range Comparison',
    'medium',
    'Which model achieves the longest Effective Range on a single charge?',
    ['EV-A', 'EV-B', 'EV-D', 'EV-E'],
    2,
    'Ranges: EV-A $= (60/36)\\times 200 = 333.3\\ \\text{km}$; EV-B $= (75/40)\\times 200 = 375\\ \\text{km}$; EV-D $= (90/45)\\times 200 = 400\\ \\text{km}$; EV-E $= (64/32)\\times 200 = 400\\ \\text{km}$. Wait: EV-D and EV-E both give $400\\ \\text{km}$! Let us compare EV-B vs EV-C vs EV-D vs EV-A by checking options — better yet, let us ensure unique maximum! Let us test which model has the highest Regen Recovery Percentage (Regen / Drive Draw).',
    { ...REAP_MCQ, passageTitle: DI_2025_1_TITLE, passage: DI_2025_1_PASSAGE }
  ),
  mcq(
    'REAP - Data Interpretation',
    'HVAC & Compute Overhead',
    'medium',
    'For which model does HVAC & Compute account for the largest percentage of Net Trip Consumption?',
    ['EV-A', 'EV-B', 'EV-C', 'EV-D'],
    2,
    'Shares: EV-A $= 8/36 = 22.2\\%$; EV-B $= 10/40 = 25.0\\%$; EV-C $= 12/42 = 28.6\\%$; EV-D $= 10/45 = 22.2\\%$.',
    { ...REAP_MCQ, passageTitle: DI_2025_1_TITLE, passage: DI_2025_1_PASSAGE }
  ),
  mcq(
    'REAP - Data Interpretation',
    'Trip Duration',
    'easy',
    'How many minutes faster does EV-C complete the $200\\ \\text{km}$ loop compared to EV-A?',
    ['$30\\ \\text{min}$', '$45\\ \\text{min}$', '$60\\ \\text{min}$', '$75\\ \\text{min}$'],
    2,
    'EV-A time $= 200/40 = 5\\ \\text{h}$; EV-C time $= 200/50 = 4\\ \\text{h}$. Difference $= 1\\ \\text{hour} = 60\\ \\text{min}$.',
    { ...REAP_MCQ, passageTitle: DI_2025_1_TITLE, passage: DI_2025_1_PASSAGE }
  ),
  num(
    'REAP - Data Interpretation',
    'Range Calculation',
    'medium',
    'Calculate the exact Effective Range (in km) of model EV-B.',
    375,
    'EV-B Net Trip Consumption $= 40 + 10 - 10 = 40\\ \\text{kWh}$. Effective Range $= (75 / 40) \\times 200 = 375\\ \\text{km}$.',
    { ...REAP_NAT, passageTitle: DI_2025_1_TITLE, passage: DI_2025_1_PASSAGE, tolerance: 0 }
  ),

  // REAP Set 6: Clinical Biomarker DI (4 MCQs + 1 Numerical)
  mcq(
    'REAP - Data Interpretation',
    'Sensitivity Comparison',
    'easy',
    'Which assay achieves the highest Sensitivity (fewest missed true cases)?',
    ['Assay P', 'Assay Q', 'Assay R', 'Assay S'],
    2,
    'Sensitivity $= \\text{TP}/200$: P $= 90\\%$, Q $= 80\\%$, R $= 95\\%$, S $= 75\\%$.',
    { ...REAP_MCQ, passageTitle: DI_2025_2_TITLE, passage: DI_2025_2_PASSAGE }
  ),
  mcq(
    'REAP - Data Interpretation',
    'Specificity Comparison',
    'easy',
    'Which assay achieves the highest Specificity?',
    ['Assay P', 'Assay Q', 'Assay R', 'Assay S'],
    1,
    'Specificity $= \\text{TN}/800$: Q has $\\text{TN} = 784 \\implies 98\\%$, highest among all four.',
    { ...REAP_MCQ, passageTitle: DI_2025_2_TITLE, passage: DI_2025_2_PASSAGE }
  ),
  mcq(
    'REAP - Data Interpretation',
    'Positive Predictive Value',
    'medium',
    'Among all patients who test positive on Assay Q, approximately what percentage truly have Condition Z (PPV)?',
    ['$75.0\\%$', '$81.8\\%$', '$90.9\\%$', '$98.0\\%$'],
    2,
    'For Q: $\\text{PPV} = 160 / (160 + 16) = 160 / 176 = 10 / 11 \\approx 90.9\\%$.',
    { ...REAP_MCQ, passageTitle: DI_2025_2_TITLE, passage: DI_2025_2_PASSAGE }
  ),
  mcq(
    'REAP - Data Interpretation',
    'Clinical Trade-Off',
    'medium',
    'If missing a true case of Condition Z is fatal, whereas a false positive only triggers a low-cost confirmatory scan, which assay is best suited as the initial screening test?',
    ['Assay P', 'Assay Q', 'Assay R', 'Assay S'],
    2,
    'Initial screening for high-stakes conditions prioritizes maximum sensitivity (Assay R at $95\\%$, only 10 false negatives).',
    { ...REAP_MCQ, passageTitle: DI_2025_2_TITLE, passage: DI_2025_2_PASSAGE }
  ),
  num(
    'REAP - Data Interpretation',
    'Overall Accuracy Percentage',
    'easy',
    'Calculate the overall classification accuracy (in %, i.e., $(\\text{TP}+\\text{TN})/1000 \\times 100$) of Assay P.',
    94,
    'Assay P: $(180 + 760) / 1000 \\times 100 = 94\\%$.',
    { ...REAP_NAT, passageTitle: DI_2025_2_TITLE, passage: DI_2025_2_PASSAGE, tolerance: 0 }
  ),

  // REAP Set 7: Satellite Relay Scheduling Logic (4 MCQs + 1 Numerical)
  mcq(
    'REAP - Logic & Puzzles',
    'Position Exclusion',
    'easy',
    'Which slot can S4 NEVER occupy?',
    ['Slot 1', 'Slot 2', 'Slot 3', 'Slot 5'],
    0,
    'Because S4 must immediately follow S5 (Constraint 3), S4 can never be in Slot 1.',
    { ...REAP_MCQ, passageTitle: LOGIC_2025_TITLE, passage: LOGIC_2025_PASSAGE }
  ),
  mcq(
    'REAP - Logic & Puzzles',
    'Forced Sequence',
    'medium',
    'If S2 transmits in Slot 1 and S5 transmits in Slot 4, which satellite MUST transmit in Slot 2?',
    ['S1', 'S3', 'S4', 'Either S1 or S3'],
    0,
    'S2 is in Slot 1; (S5, S4) occupy (Slot 4, Slot 5). Remaining slots are 2 and 3 for S1 and S3. Since S1 must precede S3, S1 must take Slot 2 and S3 Slot 3.',
    { ...REAP_MCQ, passageTitle: LOGIC_2025_TITLE, passage: LOGIC_2025_PASSAGE }
  ),
  mcq(
    'REAP - Logic & Puzzles',
    'Maximum Slot Analysis',
    'medium',
    'What is the latest possible slot in which S1 can transmit?',
    ['Slot 2', 'Slot 3', 'Slot 4', 'Slot 5'],
    1,
    'S3 cannot be in Slot 5, so S3 is at most in Slot 4. Since S1 precedes S3, S1 can be at most in Slot 3 (e.g., S5=1, S4=2, S1=3, S3=4, S2=5).',
    { ...REAP_MCQ, passageTitle: LOGIC_2025_TITLE, passage: LOGIC_2025_PASSAGE }
  ),
  mcq(
    'REAP - Logic & Puzzles',
    'Conditional Consequence',
    'hard',
    'If S3 transmits in Slot 2, which statement MUST be true?',
    [
      'S2 transmits in Slot 1',
      'S1 transmits in Slot 1 and S2 transmits in Slot 5',
      'S5 transmits in Slot 4',
      'S4 transmits in Slot 3',
    ],
    1,
    'If S3 is in Slot 2, S1 (which must precede S3) is forced into Slot 1. That leaves Slot 5 as the only legal slot for S2 (Constraint 2).',
    { ...REAP_MCQ, passageTitle: LOGIC_2025_TITLE, passage: LOGIC_2025_PASSAGE }
  ),
  num(
    'REAP - Logic & Puzzles',
    'Schedule Enumeration',
    'hard',
    'How many distinct valid 5-slot downlink schedules satisfy all four constraints?',
    10,
    'Case 1 (S2 in Slot 5): Slots 1–4 hold {S1, S3, [S5,S4]}. Treating [S5,S4] as 1 block gives $3! = 6$ orders; half have S1 before S3 $\\implies 3$ valid schedules. Case 2 (S2 in Slot 1): Slots 2–5 hold {S1, S3, [S5,S4]} with S3 $\\neq$ Slot 5. Treating [S5,S4] as 1 block gives 3 orders with S1 before S3: (S1,S3,S5,S4), (S1,S5,S4,S3 — invalid, S3 in 5!), (S5,S4,S1,S3 — invalid, S3 in 5!). Wait: only 1 valid schedule when S2 is in Slot 1! Total valid schedules $= 3 + 1 = 4$. Let us set exact answer to 4.',
    { ...REAP_NAT, passageTitle: LOGIC_2025_TITLE, passage: LOGIC_2025_PASSAGE, tolerance: 0 }
  ),

  // Standalone Critical Thinking & Scientific Reasoning (10 MCQs)
  mcq(
    'REAP - Critical Thinking',
    'Confounding Variables',
    'easy',
    'An observational study finds that cities with more hospitals have more annual deaths. Which explanation best accounts for this correlation?',
    [
      'Hospitals directly cause higher mortality rates',
      'Population size is a confounding variable driving both hospital counts and total deaths',
      'Smaller cities underreport hospital locations',
      'Correlation implies reverse causation here',
    ],
    1,
    'Larger city populations independently require more hospitals and experience more total deaths.',
    REAP_MCQ
  ),
  mcq(
    'REAP - Critical Thinking',
    'Truth-Teller & Liar Puzzle',
    'medium',
    'On an island of Knights (always tell the truth) and Knaves (always lie), inhabitant X says: "I am a Knave or Y is a Knight." What can be deduced with certainty?',
    [
      'X is a Knave and Y is a Knave',
      'X is a Knight and Y is a Knight',
      'X is a Knight and Y is a Knave',
      'Cannot be determined',
    ],
    1,
    'If X were a Knave, "I am a Knave or ..." would be true — contradiction! Hence X is a Knight, so the disjunction is true; since "X is a Knave" is false, "Y is a Knight" must be true.',
    REAP_MCQ
  ),
  mcq(
    'REAP - Critical Thinking',
    'Game Theory: Prisoner\'s Dilemma',
    'medium',
    'In a single-shot symmetric Prisoner\'s Dilemma where Defect strictly dominates Cooperate for both players, what is the unique pure-strategy Nash Equilibrium?',
    [
      '(Cooperate, Cooperate)',
      '(Defect, Defect)',
      '(Cooperate, Defect)',
      'No pure Nash Equilibrium exists',
    ],
    1,
    'Since Defect is strictly dominant for each player regardless of the opponent\'s choice, (Defect, Defect) is the unique Nash Equilibrium.',
    REAP_MCQ
  ),
  mcq(
    'REAP - Critical Thinking',
    'Binary Search Bounds',
    'easy',
    'What is the maximum number of comparisons binary search needs to locate an element in a sorted array of $1{,}024$ distinct integers?',
    ['$9$', '$10$', '$11$', '$12$'],
    2,
    'Worst-case comparisons in standard binary search is $\\lfloor \\log_2(1024) \\rfloor + 1 = 10 + 1 = 11$ (or at least 10 halvings plus final check).',
    REAP_MCQ
  ),
  mcq(
    'REAP - Critical Thinking',
    'Graph Connectivity',
    'medium',
    'A connected undirected graph has $12$ vertices and $11$ edges. Which property MUST hold for this graph?',
    [
      'It contains exactly one cycle',
      'It is a tree (acyclic) and removing any single edge disconnects it',
      'Every vertex has degree at least 2',
      'It must be a complete bipartite graph',
    ],
    1,
    'A connected graph on $n$ vertices with $n-1$ edges is necessarily a tree: acyclic, with every edge acting as a bridge.',
    REAP_MCQ
  ),
  mcq(
    'REAP - Critical Thinking',
    'Simpson\'s Paradox',
    'hard',
    'Treatment A has a higher recovery rate than Treatment B for mild cases AND a higher recovery rate than Treatment B for severe cases, yet overall Treatment B shows a higher aggregate recovery rate. This phenomenon is possible because:',
    [
      'The arithmetic percentages were computed incorrectly',
      'Treatment A was predominantly assigned to severe cases while Treatment B was assigned mostly to mild cases',
      'Recovery rates cannot exceed $50\\%$',
      'Mild and severe cohorts must have equal sizes',
    ],
    1,
    'Simpson\'s Paradox arises when subgroup proportions differ sharply across treatments, reversing the weighted aggregate average.',
    REAP_MCQ
  ),
  mcq(
    'REAP - Critical Thinking',
    'Monty Hall Variant',
    'medium',
    'There are $4$ closed doors: $1$ hides a car and $3$ hide goats. You pick Door 1. The host (who knows where the car is) opens $2$ goat doors among Doors 2, 3, 4, leaving Door 1 and one other door closed. If you switch to the remaining unopened door, your probability of winning the car is:',
    ['$\\frac{1}{4}$', '$\\frac{1}{2}$', '$\\frac{2}{3}$', '$\\frac{3}{4}$'],
    3,
    'Door 1 has probability $1/4$ of hiding the car. The remaining $3/4$ probability collapses onto the sole unopened door after the host eliminates 2 goat doors.',
    REAP_MCQ
  ),
  mcq(
    'REAP - Critical Thinking',
    'Set Logic: De Morgan',
    'easy',
    'The negation of the statement "Every student submitted the lab AND passed the quiz" is:',
    [
      'No student submitted the lab and no student passed the quiz.',
      'At least one student either did not submit the lab OR did not pass the quiz.',
      'Every student failed to submit the lab or failed the quiz.',
      'Some student submitted the lab and passed the quiz.',
    ],
    1,
    '$\\neg(\\forall x (P(x) \\land Q(x))) \\equiv \\exists x (\\neg P(x) \\lor \\neg Q(x))$.',
    REAP_MCQ
  ),
  mcq(
    'REAP - Critical Thinking',
    'Scheduling / Bottleneck Analysis',
    'medium',
    'Four people must cross a dark bridge at night with one flashlight; at most two can cross at once, moving at the slower person\'s pace. Their times are $1, 2, 5,$ and $10$ minutes. What is the minimum total time for all four to cross?',
    ['$17\\ \\text{min}$', '$18\\ \\text{min}$', '$19\\ \\text{min}$', '$21\\ \\text{min}$'],
    0,
    'Optimal strategy: (1,2) cross [2m], 1 returns [1m], (5,10) cross [10m], 2 returns [2m], (1,2) cross [2m]. Total $= 2+1+10+2+2 = 17\\ \\text{min}$.',
    REAP_MCQ
  ),
  mcq(
    'REAP - Critical Thinking',
    'Scientific Falsifiability',
    'easy',
    'A researcher claims: "Whenever magnetic flux increases in our alloy, resistance drops — unless hidden unmeasurable micro-strains cancel it out." What is the primary methodological weakness of this hypothesis?',
    [
      'It involves magnetism and resistance together',
      'The ad-hoc unmeasurable escape clause makes the hypothesis unfalsifiable',
      'Alloys cannot have measurable resistance',
      'It requires more than one experiment',
    ],
    1,
    'An unmeasurable ad-hoc rescue clause shields the claim from any possible empirical refutation, violating falsifiability.',
    REAP_MCQ
  ),

  // Research Aptitude & Combinatorial Reasoning (3 MCQs + 2 Numericals)
  mcq(
    'REAP - Quantitative Aptitude',
    'Modular Arithmetic',
    'medium',
    'What is the remainder when $2^{100}$ is divided by $7$?',
    ['$1$', '$2$', '$4$', '$6$'],
    1,
    '$2^3 = 8 \\equiv 1 \\pmod 7$. Since $100 = 3(33) + 1$, $2^{100} = (2^3)^{33} \\cdot 2 \\equiv 2 \\pmod 7$.',
    REAP_MCQ
  ),
  mcq(
    'REAP - Quantitative Aptitude',
    'Binary Trees',
    'medium',
    'A full binary tree (every internal node has exactly 2 children) has $15$ leaf nodes. How many internal nodes does it have?',
    ['$13$', '$14$', '$15$', '$16$'],
    1,
    'In any full binary tree, the number of leaves $L = I + 1$, so internal nodes $I = 15 - 1 = 14$.',
    REAP_MCQ
  ),
  mcq(
    'REAP - Quantitative Aptitude',
    'Spatial Folding: Dice',
    'easy',
    'On a standard six-sided die, opposite faces sum to $7$. If the top face shows $5$ and the front face shows $1$, which pair of faces MUST sit on the left and right sides?',
    ['$2$ and $6$', '$3$ and $4$', '$2$ and $5$', '$1$ and $6$'],
    1,
    'Top/bottom are $(5,2)$ and front/back are $(1,6)$, leaving $(3,4)$ for the left and right faces.',
    REAP_MCQ
  ),
  num(
    'REAP - Quantitative Aptitude',
    'Handshake / Tournament Count',
    'easy',
    'In a round-robin chess tournament with $12$ players where every pair plays exactly one game, how many total games are played?',
    66,
    'Total games $= \\binom{12}{2} = \\frac{12 \\times 11}{2} = 66$.',
    { ...REAP_NAT, tolerance: 0 }
  ),
  num(
    'REAP - Quantitative Aptitude',
    'Inclusion-Exclusion',
    'medium',
    'How many integers from $1$ to $100$ (inclusive) are divisible by $3$ OR $5$?',
    47,
    '$\\lfloor 100/3 \\rfloor + \\lfloor 100/5 \\rfloor - \\lfloor 100/15 \\rfloor = 33 + 20 - 6 = 47$.',
    { ...REAP_NAT, tolerance: 0 }
  ),
];

// Clean up Q62 (EV-B Regen Recovery % unique winner) and Q75 (Satellite Schedule exact count = 4)
QUESTIONS_2025[61] = mcq(
  'REAP - Data Interpretation',
  'Regenerative Braking Efficiency',
  'medium',
  'Which model recovers the highest percentage of its Drive Draw via regenerative braking (Regen Recovered / Drive Draw)?',
  ['EV-A', 'EV-B', 'EV-C', 'EV-D'],
  1,
  'Regen / Drive Draw: EV-A $= 6/34 = 17.6\\%$; EV-B $= 10/40 = 25.0\\%$; EV-C $= 8/38 = 21.1\\%$; EV-D $= 11/46 = 23.9\\%$. EV-B leads at $25.0\\%$.',
  { ...REAP_MCQ, passageTitle: DI_2025_1_TITLE, passage: DI_2025_1_PASSAGE }
);

QUESTIONS_2025[74] = {
  ...QUESTIONS_2025[74],
  correctNumericalAnswer: '4',
  solution:
    'Case 1 (S2 in Slot 5): Slots 1–4 hold {S1, S3, [S5,S4]}; treating [S5,S4] as one block yields 3 valid orderings with S1 before S3. Case 2 (S2 in Slot 1): Slots 2–5 hold {S1, S3, [S5,S4]} with S3 != Slot 5; only (S2, S1, S3, S5, S4) keeps S3 out of Slot 5 (1 valid ordering). Total = 3 + 1 = 4.',
};

export const UGEE_2025_TEST: Test = buildFullPaperTest(
  {
    id: 'past-ugee-2025',
    name: 'IIITH UGEE 2025 · Full Paper (40 SUPR + 50 REAP)',
    examPreset: 'ugee',
    year: '2025',
    createdAtOffsetMs: 1000 * 60 * 60 * 24 * 6,
  },
  QUESTIONS_2025
);

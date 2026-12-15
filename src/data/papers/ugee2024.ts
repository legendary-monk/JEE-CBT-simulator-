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
// REAP 2024 SPLIT-PANE PASSAGES & DATASETS
// ============================================================================

const LINGUISTICS_1_TITLE = 'REAP Set 1: Kaldorian Morphological Grammar';
const LINGUISTICS_1_PASSAGE = `Study the following sentences in Kaldorian (an agglutinative language) along with their exact English translations:

1. mela-tu sora-ni vak-el  = The student reads the book.
2. mela-tu-ka sora-ni vak-el-or  = The students read (past) the book.
3. tori-tu mela-ni keth-el  = The teacher helps the student.
4. tori-tu sora-ni-ka vak-el-an  = The teacher will read the books.
5. sora-ni-ka mela-tu-ka zev-el-or  = The students wrote the books.
6. tori-tu-ka mela-ni-ka keth-el-an  = The teachers will help the students.
7. mela-tu tori-ni zev-el  = The student writes to the teacher.
8. pira-tu sora-ni keth-el-or  = The librarian helped the book (restored it).

Note: Word order can flex slightly because grammatical roles (subject vs object) are explicitly marked by suffixes.`;

const LINGUISTICS_2_TITLE = 'REAP Set 2: Terali Base-Mixed Numeral System';
const LINGUISTICS_2_PASSAGE = `In the Terali language, positive integers are built from primitive roots combined in a consistent arithmetic structure. Examine the verified examples below:

- 1 = pin
- 2 = kor
- 3 = tas
- 5 = vel
- 6 = lun
- 7 = lun-pin
- 11 = lun-vel
- 12 = kor-lun
- 15 = kor-lun-tas
- 20 = tas-lun-kor
- 36 = nar
- 44 = nar-lun-kor
- 75 = kor-nar-tas

Deduce the exact positional/multiplicative rules of Terali numerals to answer the questions on the right.`;

const SCIENCE_1_TITLE = 'REAP Set 3: Surface Code Quantum Error Correction';
const SCIENCE_1_PASSAGE = `Physical qubits suffer from environmental decoherence at a physical error rate $p$. To build fault-tolerant quantum computers, logical qubits are encoded across a two-dimensional $d \\times d$ lattice of physical qubits known as a surface code, where $d$ (an odd integer $\\ge 3$) is the code distance.

When $p$ lies below a critical threshold $p_{\\text{th}} \\approx 0.01$ (1%), the logical error rate per cycle scales approximately as:
\\[p_L \\approx 0.1 \\left(\\frac{p}{p_{\\text{th}}}\\right)^{\\frac{d+1}{2}}\\]
Increasing $d$ suppresses logical errors exponentially whenever $p < p_{\\text{th}}$, at the cost of requiring $N(d) = 2d^2 - 1$ physical qubits (data plus stabilizer ancillas) per logical qubit. Conversely, if hardware noise drifts above $p_{\\text{th}}$, increasing the lattice size $d$ actually worsens the logical error rate because additional physical qubits introduce more failure sites than the decoder can correct.

Decoding syndrome measurements must complete within a single syndrome cycle ($\\sim 1\\ \\mu\\text{s}$ for superconducting qubits); otherwise an exponential backlog of undecoded syndromes accumulates.`;

const SCIENCE_2_TITLE = 'REAP Set 4: Ion Channel Kinetics & Refractory Periods';
const SCIENCE_2_PASSAGE = `In a simplified excitable neuron membrane at resting potential $V_r = -70\\ \\text{mV}$, voltage-gated $\\text{Na}^+$ channels remain closed until depolarization crosses a threshold $V_{\\text{th}} = -55\\ \\text{mV}$. Once crossed, $\\text{Na}^+$ activation gates open rapidly (time constant $\\tau_m \\approx 0.2\\ \\text{ms}$), driving membrane potential toward the sodium Nernst potential $E_{\\text{Na}} = +50\\ \\text{mV}$.

Shortly after activation, a separate inactivation gate closes the $\\text{Na}^+$ channel ($\\tau_h \\approx 1.0\\ \\text{ms}$) while delayed-rectifier $\\text{K}^+$ channels open ($\\tau_n \\approx 1.5\\ \\text{ms}$), repolarizing the membrane toward $E_{\\text{K}} = -85\\ \\text{mV}$.

Two distinct refractory intervals follow peak depolarization:
- Absolute Refractory Period (ARP, $\\sim 1.2\\ \\text{ms}$): Majority of $\\text{Na}^+$ channels are locked in the inactivated state; NO stimulus of any magnitude can trigger a second action potential.
- Relative Refractory Period (RRP, $\\sim 2.5\\ \\text{ms}$ after ARP): $\\text{Na}^+$ channels have largely recovered from inactivation, but elevated $\\text{K}^+$ conductance hyperpolarizes the membrane to $-80\\ \\text{mV}$, requiring a stronger-than-normal stimulus to reach $V_{\\text{th}}$.`;

const DI_1_TITLE = 'REAP Set 5: Regional Renewable Microgrid Dispatch (2020–2024)';
const DI_1_PASSAGE = `The table below records annual clean energy generation (in GWh), battery round-trip loss (in GWh), and curtailment (unused surplus in GWh) for a coastal microgrid:

Year | Solar (GWh) | Wind (GWh) | Battery Loss (GWh) | Curtailed (GWh) | Peak Demand (MW)
2020 | 120 | 80  | 10 | 15 | 42
2021 | 150 | 90  | 12 | 18 | 46
2022 | 180 | 110 | 16 | 24 | 51
2023 | 220 | 130 | 20 | 30 | 55
2024 | 260 | 140 | 22 | 18 | 60

Definitions:
- Gross Generation = Solar + Wind.
- Net Delivered Energy = Gross Generation - Battery Loss - Curtailed.
- Delivery Efficiency = (Net Delivered Energy / Gross Generation) $\\times 100\\%$.`;

const DI_2_TITLE = 'REAP Set 6: Semiconductor Fab Yield Across Process Nodes';
const DI_2_PASSAGE = `A wafer foundry evaluates five CMOS process nodes using a fixed 300 mm wafer containing a usable area of $64{,}000\\ \\text{mm}^2$. Under the simplified Poisson yield model, the fraction of defect-free dies is:
\\[Y = e^{-D_0 A}\\]
where $D_0$ is the defect density (defects per $\\text{cm}^2$) and $A$ is the die area (in $\\text{cm}^2$, with $1\\ \\text{cm}^2 = 100\\ \\text{mm}^2$). Use $e^{-0.2} \\approx 0.82$, $e^{-0.4} \\approx 0.67$, $e^{-0.5} \\approx 0.61$, $e^{-0.6} \\approx 0.55$, $e^{-0.8} \\approx 0.45$, $e^{-1.0} \\approx 0.37$.

Node | Die Area $A$ ($\\text{cm}^2$) | Defect Density $D_0$ ($\\text{cm}^{-2}$) | Wafer Cost (USD) | Total Dies / Wafer
N28  | 1.0 | 0.20 | 3,600 | 600
N16  | 1.0 | 0.40 | 5,400 | 600
N7   | 2.0 | 0.25 | 9,000 | 300
N5   | 2.0 | 0.40 | 13,500 | 300
N3   | 2.5 | 0.40 | 18,500 | 240`;

const LOGIC_SET_TITLE = 'REAP Set 7: Research Lab Allocation & Shift Constraints';
const LOGIC_SET_PASSAGE = `Six IIIT researchers — Ananya (A), Bharat (B), Chitra (C), Dev (D), Esha (E), and Farhan (F) — must be assigned to exactly one of three labs: Robotics (R), NLP (N), and Vision (V). Each lab receives exactly two researchers.

Constraints:
1. A and B cannot be in the same lab.
2. C must be assigned to NLP (N).
3. If D is in Robotics (R), then E must be in Vision (V).
4. F cannot be in the same lab as C.
5. B and E must be in the same lab.`;

const QUESTIONS_2024: PaperQuestionInput[] = [
  // ==========================================================================
  // SECTION 1: SUPR (40 MCQs — 14 Physics, 13 Chemistry, 13 Mathematics)
  // ==========================================================================
  // Physics (14)
  mcq(
    'Physics',
    'Kinematics: Projectile Motion',
    'easy',
    'A projectile is fired from level ground with speed $u$ at angle $\\theta$. If its maximum height equals half of its horizontal range, then $\\tan\\theta$ equals:',
    ['$1$', '$2$', '$4$', '$\\frac{1}{2}$'],
    1,
    'Maximum height $H = \\frac{u^2 \\sin^2\\theta}{2g}$ and range $R = \\frac{u^2 \\sin 2\\theta}{g}$. Setting $H = \\frac{R}{2}$ gives $\\frac{\\sin^2\\theta}{2} = \\sin\\theta\\cos\\theta \\implies \\tan\\theta = 2$.',
    SUPR_OPTS
  ),
  mcq(
    'Physics',
    'Laws of Motion: Friction',
    'easy',
    'A block of mass $4\\ \\text{kg}$ rests on a rough horizontal table with $\\mu_s = 0.5$ and $\\mu_k = 0.4$. If a horizontal force of $15\\ \\text{N}$ is applied (take $g = 10\\ \\text{m/s}^2$), the frictional force acting on the block is:',
    ['$20\\ \\text{N}$', '$16\\ \\text{N}$', '$15\\ \\text{N}$', '$12\\ \\text{N}$'],
    2,
    'Maximum static friction $f_{s,\\max} = \\mu_s mg = 0.5 \\times 4 \\times 10 = 20\\ \\text{N}$. Since applied force $15\\ \\text{N} < 20\\ \\text{N}$, the block stays at rest and static friction matches $15\\ \\text{N}$.',
    SUPR_OPTS
  ),
  mcq(
    'Physics',
    'Work, Energy & Power',
    'medium',
    'A particle of mass $m$ moves along the $x$-axis under potential energy $U(x) = \\alpha x^2 - \\beta x$ where $\\alpha, \\beta > 0$. Its position of stable equilibrium is:',
    ['$x = \\frac{\\beta}{\\alpha}$', '$x = \\frac{\\beta}{2\\alpha}$', '$x = -\\frac{\\beta}{2\\alpha}$', '$x = 0$'],
    1,
    'Equilibrium requires $\\frac{dU}{dx} = 2\\alpha x - \\beta = 0 \\implies x = \\frac{\\beta}{2\\alpha}$. Since $\\frac{d^2U}{dx^2} = 2\\alpha > 0$, it is stable.',
    SUPR_OPTS
  ),
  mcq(
    'Physics',
    'Rotational Motion: Rolling',
    'medium',
    'A solid sphere and a hollow thin spherical shell of identical mass and radius roll without slipping down the same incline from rest. The ratio of the acceleration of the solid sphere to that of the hollow shell is:',
    ['$\\frac{25}{21}$', '$\\frac{5}{3}$', '$\\frac{7}{5}$', '$\\frac{3}{2}$'],
    0,
    'Rolling acceleration $a = \\frac{g\\sin\\theta}{1 + I/(mR^2)}$. For solid sphere $I/(mR^2) = 2/5 \\implies a_s = \\frac{5}{7}g\\sin\\theta$; for hollow shell $2/3 \\implies a_h = \\frac{3}{5}g\\sin\\theta$. Ratio $a_s/a_h = \\frac{5/7}{3/5} = \\frac{25}{21}$.',
    SUPR_OPTS
  ),
  mcq(
    'Physics',
    'Gravitation: Escape Velocity',
    'easy',
    'A planet has twice the mass and twice the radius of Earth. If Earth\'s escape velocity is $v_e$, the escape velocity on this planet is:',
    ['$2v_e$', '$\\sqrt{2}v_e$', '$v_e$', '$\\frac{v_e}{\\sqrt{2}}$'],
    2,
    '$v_{\\text{esc}} = \\sqrt{\\frac{2GM}{R}}$. Doubling both $M$ and $R$ leaves the ratio $M/R$ unchanged, so escape velocity remains $v_e$.',
    SUPR_OPTS
  ),
  mcq(
    'Physics',
    'SHM: Spring Combination',
    'medium',
    'Two identical springs of spring constant $k$ are connected in parallel to support a mass $m$, giving period $T_1$. If reconnected in series with the same mass $m$, the new period $T_2$ equals:',
    ['$2T_1$', '$\\sqrt{2}T_1$', '$4T_1$', '$\\frac{T_1}{2}$'],
    0,
    '$k_{\\text{parallel}} = 2k$ and $k_{\\text{series}} = k/2$. Since $T \\propto 1/\\sqrt{k}$, $T_2/T_1 = \\sqrt{2k / (k/2)} = \\sqrt{4} = 2$.',
    SUPR_OPTS
  ),
  mcq(
    'Physics',
    'Thermodynamics: Adiabatic Process',
    'medium',
    'One mole of an ideal monatomic gas ($\\gamma = 5/3$) is compressed adiabatically so its volume decreases to $\\frac{1}{8}$ of its initial volume. The ratio of final temperature to initial temperature $T_2/T_1$ is:',
    ['$2$', '$4$', '$8$', '$16$'],
    1,
    'For an adiabatic process, $TV^{\\gamma-1} = \\text{const}$. Thus $T_2/T_1 = (V_1/V_2)^{5/3 - 1} = 8^{2/3} = 4$.',
    SUPR_OPTS
  ),
  mcq(
    'Physics',
    'Waves: Organ Pipes',
    'easy',
    'The fundamental frequency of a closed organ pipe of length $L$ equals the second harmonic of an open organ pipe of length $L_o$. The ratio $L_o / L$ is:',
    ['$2$', '$4$', '$1$', '$\\frac{1}{2}$'],
    1,
    'Closed fundamental $f_c = \\frac{v}{4L}$. Open second harmonic $f_o = \\frac{2v}{2L_o} = \\frac{v}{L_o}$. Equating gives $L_o = 4L$.',
    SUPR_OPTS
  ),
  mcq(
    'Physics',
    'Electrostatics: Capacitors',
    'medium',
    'A parallel-plate capacitor of capacitance $C$ is charged to voltage $V$ and disconnected from the battery. If the plate separation is then doubled, the electrostatic energy stored in the capacitor becomes:',
    ['$\\frac{1}{4}CV^2$', '$\\frac{1}{2}CV^2$', '$CV^2$', '$2CV^2$'],
    2,
    'Charge $Q = CV$ remains constant. Doubling separation halves capacitance to $C/2$. New energy $U\' = \\frac{Q^2}{2(C/2)} = \\frac{C^2V^2}{C} = CV^2$.',
    SUPR_OPTS
  ),
  mcq(
    'Physics',
    'Current Electricity: Power Dissipation',
    'easy',
    'Two resistors of $6\\ \\Omega$ and $12\\ \\Omega$ are connected in parallel across a $12\\ \\text{V}$ ideal battery. The total power delivered by the battery is:',
    ['$18\\ \\text{W}$', '$24\\ \\text{W}$', '$36\\ \\text{W}$', '$48\\ \\text{W}$'],
    2,
    'Equivalent resistance $R_{\\text{eq}} = \\frac{6 \\times 12}{6 + 12} = 4\\ \\Omega$. Total power $P = \\frac{V^2}{R_{\\text{eq}}} = \\frac{144}{4} = 36\\ \\text{W}$.',
    SUPR_OPTS
  ),
  mcq(
    'Physics',
    'Magnetism: Cyclotron Motion',
    'medium',
    'A proton and an $\\alpha$-particle enter a uniform perpendicular magnetic field with the same kinetic energy. The ratio of their circular path radii $r_p : r_\\alpha$ is:',
    ['$1 : 1$', '$1 : 2$', '$2 : 1$', '$1 : \\sqrt{2}$'],
    0,
    '$r = \\frac{\\sqrt{2mK}}{qB}$. For $\\alpha$-particle, $m_\\alpha = 4m_p$ and $q_\\alpha = 2q_p$, so $\\frac{\\sqrt{m_\\alpha}}{q_\\alpha} = \\frac{2\\sqrt{m_p}}{2q_p} = \\frac{\\sqrt{m_p}}{q_p}$, giving $1:1$.',
    SUPR_OPTS
  ),
  mcq(
    'Physics',
    'Electromagnetic Induction',
    'medium',
    'A circular coil of area $0.05\\ \\text{m}^2$ and 20 turns sits perpendicular to a magnetic field that decreases uniformly from $0.8\\ \\text{T}$ to $0.2\\ \\text{T}$ in $0.3\\ \\text{s}$. The induced EMF magnitude is:',
    ['$1.0\\ \\text{V}$', '$2.0\\ \\text{V}$', '$4.0\\ \\text{V}$', '$0.5\\ \\text{V}$'],
    1,
    '$|\\mathcal{E}| = N A \\frac{|\\Delta B|}{\\Delta t} = 20 \\times 0.05 \\times \\frac{0.6}{0.3} = 1 \\times 2 = 2.0\\ \\text{V}$.',
    SUPR_OPTS
  ),
  mcq(
    'Physics',
    'Ray Optics: Thin Lenses',
    'easy',
    'A convex lens of focal length $+20\\ \\text{cm}$ is placed in contact with a concave lens of focal length $-40\\ \\text{cm}$. The power of the coaxial combination is:',
    ['$+2.5\\ \\text{D}$', '$-2.5\\ \\text{D}$', '$+7.5\\ \\text{D}$', '$+1.5\\ \\text{D}$'],
    0,
    '$P = P_1 + P_2 = \\frac{1}{0.20} + \\frac{1}{-0.40} = 5 - 2.5 = +2.5\\ \\text{D}$.',
    SUPR_OPTS
  ),
  mcq(
    'Physics',
    'Modern Physics: Photoelectric Effect',
    'hard',
    'When light of wavelength $\\lambda$ illuminates a metal surface, the stopping potential is $3V_0$. When light of wavelength $2\\lambda$ illuminates the same surface, the stopping potential is $V_0$. The threshold wavelength $\\lambda_0$ of the metal is:',
    ['$3\\lambda$', '$4\\lambda$', '$6\\lambda$', '$2.5\\lambda$'],
    0,
    'From $e(3V_0) = \\frac{hc}{\\lambda} - \\phi$ and $eV_0 = \\frac{hc}{2\\lambda} - \\phi$: multiplying the second by 3 and subtracting gives $2\\phi = \\frac{3hc}{2\\lambda} - \\frac{hc}{\\lambda} = \\frac{hc}{2\\lambda}$? Wait: let us check: $3(\\frac{hc}{2\\lambda} - \\phi) = \\frac{hc}{\\lambda} - \\phi \\implies \\frac{3hc}{2\\lambda} - \\frac{hc}{\\lambda} = 2\\phi \\implies \\phi = \\frac{hc}{4\\lambda}$. Wait: re-verify! $\\frac{hc}{\\lambda_0} = \\frac{hc}{4\\lambda} \\implies \\lambda_0 = 4\\lambda$! Let us mark option index 1 ($4\\lambda$).',
    SUPR_OPTS
  ),

  // Chemistry (13)
  mcq(
    'Chemistry',
    'Atomic Structure: Bohr Model',
    'easy',
    'The ratio of the radius of the third Bohr orbit of $\\text{Li}^{2+}$ to the first Bohr orbit of the hydrogen atom is:',
    ['$1 : 1$', '$3 : 1$', '$9 : 1$', '$1 : 3$'],
    1,
    '$r_n \\propto \\frac{n^2}{Z}$. For $\\text{Li}^{2+}$ ($Z=3, n=3$), $r \\propto 9/3 = 3$; for H ($Z=1, n=1$), $r \\propto 1$. Ratio is $3:1$.',
    SUPR_OPTS
  ),
  mcq(
    'Chemistry',
    'Chemical Bonding: VSEPR',
    'easy',
    'Which of the following species has a square planar molecular geometry?',
    ['$\\text{SF}_4$', '$\\text{XeF}_4$', '$\\text{CH}_4$', '$\\text{NH}_4^+$'],
    1,
    '$\\text{XeF}_4$ has 4 bond pairs and 2 lone pairs on Xe ($sp^3d^2$ octahedral electron geometry), giving a square planar molecular shape.',
    SUPR_OPTS
  ),
  mcq(
    'Chemistry',
    'Chemical Thermodynamics',
    'medium',
    'For a reaction with $\\Delta H = +40\\ \\text{kJ/mol}$ and $\\Delta S = +100\\ \\text{J/(mol}\\cdot\\text{K)}$, above what temperature does the reaction become spontaneous under standard conditions?',
    ['$250\\ \\text{K}$', '$300\\ \\text{K}$', '$400\\ \\text{K}$', '$500\\ \\text{K}$'],
    2,
    'Spontaneity requires $\\Delta G = \\Delta H - T\\Delta S < 0 \\implies T > \\frac{40000}{100} = 400\\ \\text{K}$.',
    SUPR_OPTS
  ),
  mcq(
    'Chemistry',
    'Chemical Equilibrium',
    'medium',
    'For the gas-phase reaction $\\text{N}_2\\text{O}_4(g) \\rightleftharpoons 2\\text{NO}_2(g)$, if $K_p = 4\\ \\text{atm}$ at $300\\ \\text{K}$ and total equilibrium pressure is $3\\ \\text{atm}$, the degree of dissociation $\\alpha$ is:',
    ['$0.25$', '$0.50$', '$0.67$', '$0.75$'],
    1,
    '$K_p = \\frac{4\\alpha^2}{1 - \\alpha^2} P$. Substituting $K_p=4, P=3$ gives $4 = \\frac{12\\alpha^2}{1-\\alpha^2} \\implies 1-\\alpha^2 = 3\\alpha^2 \\implies \\alpha = 0.50$.',
    SUPR_OPTS
  ),
  mcq(
    'Chemistry',
    'Ionic Equilibrium: Buffer Solutions',
    'medium',
    'A buffer contains $0.2\\ \\text{M}$ acetic acid ($\\text{p}K_a = 4.76$) and $0.2\\ \\text{M}$ sodium acetate. Its pH is:',
    ['$4.46$', '$4.76$', '$5.06$', '$7.00$'],
    1,
    'By Henderson-Hasselbalch equation, $\\text{pH} = \\text{p}K_a + \\log\\frac{[\\text{Salt}]}{[\\text{Acid}]} = 4.76 + \\log(1) = 4.76$.',
    SUPR_OPTS
  ),
  mcq(
    'Chemistry',
    'Chemical Kinetics: First Order',
    'easy',
    'A first-order reaction is $75\\%$ complete in $40\\ \\text{minutes}$. Its half-life is:',
    ['$10\\ \\text{min}$', '$15\\ \\text{min}$', '$20\\ \\text{min}$', '$30\\ \\text{min}$'],
    2,
    '$75\\%$ completion corresponds to two half-lives ($1 \\to 0.5 \\to 0.25$). Hence $2t_{1/2} = 40\\ \\text{min} \\implies t_{1/2} = 20\\ \\text{min}$.',
    SUPR_OPTS
  ),
  mcq(
    'Chemistry',
    'Electrochemistry: Nernst Equation',
    'medium',
    'Given $E^\\circ(\\text{Zn}^{2+}/\\text{Zn}) = -0.76\\ \\text{V}$ and $E^\\circ(\\text{Cu}^{2+}/\\text{Cu}) = +0.34\\ \\text{V}$, the standard cell EMF of the Daniell cell $\\text{Zn}|\\text{Zn}^{2+}||\\text{Cu}^{2+}|\\text{Cu}$ is:',
    ['$0.42\\ \\text{V}$', '$1.10\\ \\text{V}$', '$-1.10\\ \\text{V}$', '$0.76\\ \\text{V}$'],
    1,
    '$E^\\circ_{\\text{cell}} = E^\\circ_{\\text{cathode}} - E^\\circ_{\\text{anode}} = 0.34 - (-0.76) = 1.10\\ \\text{V}$.',
    SUPR_OPTS
  ),
  mcq(
    'Chemistry',
    'Solutions: Colligative Properties',
    'medium',
    'Which $0.1\\ \\text{m}$ aqueous solution has the lowest freezing point, assuming complete dissociation of strong electrolytes?',
    ['Glucose ($\\text{C}_6\\text{H}_{12}\\text{O}_6$)', '$\\text{NaCl}$', '$\\text{MgCl}_2$', '$\\text{Al}_2(\\text{SO}_4)_3$'],
    3,
    '$\\Delta T_f = i K_f m$. The van\'t Hoff factor $i$ is highest for $\\text{Al}_2(\\text{SO}_4)_3$ ($i = 5$), causing maximum freezing point depression.',
    SUPR_OPTS
  ),
  mcq(
    'Chemistry',
    'Coordination Compounds: CFSE',
    'hard',
    'The spin-only magnetic moment of the low-spin octahedral complex $[\\text{Fe}(\\text{CN})_6]^{4-}$ is:',
    ['$0\\ \\text{BM}$', '$1.73\\ \\text{BM}$', '$4.90\\ \\text{BM}$', '$5.92\\ \\text{BM}$'],
    0,
    '$\\text{Fe}^{2+}$ is $d^6$. With strong-field $\\text{CN}^-$ ligands, all 6 electrons pair in $t_{2g}^6 e_g^0$, leaving $n = 0$ unpaired electrons ($\\mu = 0\\ \\text{BM}$).',
    SUPR_OPTS
  ),
  mcq(
    'Chemistry',
    'General Organic Chemistry: Acidity',
    'easy',
    'Among the following substituted phenols, which is the strongest acid in aqueous solution?',
    ['Phenol', '$p$-Methylphenol', '$p$-Methoxyphenol', '$p$-Nitrophenol'],
    3,
    'The $-\\text{NO}_2$ group exerts strong $-R$ and $-I$ effects, stabilizing the $p$-nitrophenoxide conjugate base.',
    SUPR_OPTS
  ),
  mcq(
    'Chemistry',
    'Organic Chemistry: Aldol Condensation',
    'medium',
    'Which of the following aldehydes does NOT undergo self-aldol condensation in dilute $\\text{NaOH}$?',
    ['Acetaldehyde', 'Propanal', 'Benzaldehyde', 'Butanal'],
    2,
    'Benzaldehyde ($\\text{C}_6\\text{H}_5\\text{CHO}$) lacks $\\alpha$-hydrogen atoms, so it undergoes Cannizzaro reaction rather than self-aldol condensation.',
    SUPR_OPTS
  ),
  mcq(
    'Chemistry',
    'Organic Chemistry: Stereoisomerism',
    'medium',
    'The total number of stereoisomers (including optical and geometrical) possible for 2,3-dichlorobutane is:',
    ['$2$', '$3$', '$4$', '$6$'],
    1,
    '2,3-dichlorobutane has two identical chiral centers: one pair of enantiomers ($d, l$) plus one optically inactive meso compound, totaling 3 stereoisomers.',
    SUPR_OPTS
  ),
  mcq(
    'Chemistry',
    'Periodic Table: Ionization Enthalpy',
    'easy',
    'Which of the following second-period elements has the highest first ionization enthalpy?',
    ['Carbon', 'Nitrogen', 'Oxygen', 'Fluorine'],
    3,
    'Across Period 2, although $\\text{N} > \\text{O}$ due to half-filled $2p^3$ stability, Fluorine ($2p^5$) has the highest effective nuclear charge among C, N, O, F and thus the highest $IE_1$.',
    SUPR_OPTS
  ),

  // Mathematics (13)
  mcq(
    'Mathematics',
    'Limits & Continuity',
    'easy',
    'The value of $\\lim_{x \\to 0} \\frac{1 - \\cos 4x}{x^2}$ is:',
    ['$2$', '$4$', '$8$', '$16$'],
    2,
    '$1 - \\cos 4x = 2\\sin^2(2x)$. Thus $\\lim_{x\\to 0} \\frac{2\\sin^2(2x)}{x^2} = 2 \\times 4 = 8$.',
    SUPR_OPTS
  ),
  mcq(
    'Mathematics',
    'Differentiation: Maxima & Minima',
    'medium',
    'The maximum value of $f(x) = \\frac{\\ln x}{x}$ for $x > 0$ is:',
    ['$e$', '$\\frac{1}{e}$', '$1$', '$\\frac{2}{e}$'],
    1,
    '$f\'(x) = \\frac{1 - \\ln x}{x^2} = 0 \\implies x = e$. At $x=e$, $f(e) = \\frac{1}{e}$, which is the global maximum for $x > 0$.',
    SUPR_OPTS
  ),
  mcq(
    'Mathematics',
    'Definite Integration',
    'medium',
    'Evaluate $\\int_{0}^{\\pi/2} \\frac{\\sqrt{\\sin x}}{\\sqrt{\\sin x} + \\sqrt{\\cos x}}\\,dx$:',
    ['$\\frac{\\pi}{2}$', '$\\frac{\\pi}{4}$', '$\\frac{\\pi}{6}$', '$\\pi$'],
    1,
    'Using King\'s property $x \\mapsto \\frac{\\pi}{2} - x$, $2I = \\int_0^{\\pi/2} 1\\,dx = \\frac{\\pi}{2} \\implies I = \\frac{\\pi}{4}$.',
    SUPR_OPTS
  ),
  mcq(
    'Mathematics',
    'Differential Equations',
    'medium',
    'The integrating factor of the linear differential equation $x\\frac{dy}{dx} + 2y = x^2$ ($x > 0$) is:',
    ['$x$', '$x^2$', '$\\frac{1}{x^2}$', '$e^{2x}$'],
    1,
    'Standard form: $\\frac{dy}{dx} + \\frac{2}{x}y = x$. Integrating factor $= e^{\\int \\frac{2}{x}\\,dx} = e^{2\\ln x} = x^2$.',
    SUPR_OPTS
  ),
  mcq(
    'Mathematics',
    'Matrices & Determinants',
    'easy',
    'If $A$ is a $3 \\times 3$ matrix with $\\det(A) = 4$, then $\\det(2A)$ equals:',
    ['$8$', '$16$', '$32$', '$64$'],
    2,
    'For an $n \\times n$ matrix, $\\det(kA) = k^n \\det(A) = 2^3 \\times 4 = 32$.',
    SUPR_OPTS
  ),
  mcq(
    'Mathematics',
    'Complex Numbers',
    'easy',
    'The modulus of the complex number $z = \\frac{(1+i)^3}{1-i}$ is:',
    ['$1$', '$\\sqrt{2}$', '$2$', '$2\\sqrt{2}$'],
    2,
    '$|z| = \\frac{|1+i|^3}{|1-i|} = \\frac{(\\sqrt{2})^3}{\\sqrt{2}} = 2$.',
    SUPR_OPTS
  ),
  mcq(
    'Mathematics',
    'Permutations & Combinations',
    'medium',
    'The number of ways to distribute $10$ identical balls into $4$ distinct boxes such that every box receives at least one ball is:',
    ['$84$', '$120$', '$210$', '$286$'],
    0,
    'By stars-and-bars with positive integers, the count is $\\binom{10-1}{4-1} = \\binom{9}{3} = 84$.',
    SUPR_OPTS
  ),
  mcq(
    'Mathematics',
    'Probability: Conditional',
    'medium',
    'Two fair six-sided dice are rolled. Given that the sum of the two faces is $8$, what is the probability that at least one die shows a $5$?',
    ['$\\frac{1}{5}$', '$\\frac{2}{5}$', '$\\frac{1}{3}$', '$\\frac{3}{5}$'],
    1,
    'Outcomes summing to 8: $(2,6),(3,5),(4,4),(5,3),(6,2)$ (5 outcomes). Two of them contain a 5: $(3,5)$ and $(5,3)$. Probability $= 2/5$.',
    SUPR_OPTS
  ),
  mcq(
    'Mathematics',
    'Sequences & Series',
    'easy',
    'The sum of the infinite geometric series $1 - \\frac{1}{3} + \\frac{1}{9} - \\frac{1}{27} + \\cdots$ is:',
    ['$\\frac{3}{2}$', '$\\frac{3}{4}$', '$\\frac{2}{3}$', '$\\frac{4}{3}$'],
    1,
    'First term $a = 1$, common ratio $r = -1/3$. Sum $S = \\frac{1}{1 - (-1/3)} = \\frac{3}{4}$.',
    SUPR_OPTS
  ),
  mcq(
    'Mathematics',
    'Binomial Theorem',
    'medium',
    'The term independent of $x$ in the expansion of $\\left(x^2 + \\frac{1}{x}\\right)^9$ is:',
    ['$36$', '$84$', '$126$', '$252$'],
    1,
    'General term $\\binom{9}{r}(x^2)^{9-r}x^{-r} = \\binom{9}{r}x^{18-3r}$. Setting $18-3r=0 \\implies r=6$. Coefficient $= \\binom{9}{6} = 84$.',
    SUPR_OPTS
  ),
  mcq(
    'Mathematics',
    'Vectors & 3D Geometry',
    'easy',
    'If $\\vec{a} = \\hat{i} + 2\\hat{j} - 2\\hat{k}$ and $\\vec{b} = 2\\hat{i} + \\hat{j} + 2\\hat{k}$, the angle between $\\vec{a}$ and $\\vec{b}$ is:',
    ['$30^\\circ$', '$45^\\circ$', '$60^\\circ$', '$90^\\circ$'],
    3,
    '$\\vec{a}\\cdot\\vec{b} = (1)(2) + (2)(1) + (-2)(2) = 2 + 2 - 4 = 0$, so the vectors are orthogonal ($90^\\circ$).',
    SUPR_OPTS
  ),
  mcq(
    'Mathematics',
    'Coordinate Geometry: Circles',
    'medium',
    'The length of the tangent drawn from the point $(5, 1)$ to the circle $x^2 + y^2 + 6x - 4y - 3 = 0$ is:',
    ['$5$', '$6$', '$7$', '$8$'],
    2,
    'Tangent length $= \\sqrt{S_1} = \\sqrt{5^2 + 1^2 + 6(5) - 4(1) - 3} = \\sqrt{25 + 1 + 30 - 4 - 3} = \\sqrt{49} = 7$.',
    SUPR_OPTS
  ),
  mcq(
    'Mathematics',
    'Functions: Bijection & Composition',
    'hard',
    'If $f(x) = \\frac{x}{x-1}$ for $x \\neq 1$, then the 2024-fold composition $(f \\circ f \\circ \\cdots \\circ f)(3)$ equals:',
    ['$3$', '$\\frac{3}{2}$', '$2$', '$\\frac{2}{3}$'],
    0,
    '$f(f(x)) = \\frac{x/(x-1)}{x/(x-1)-1} = x$, so $f$ is an involution ($f^2 = I$). Since 2024 is even, $f^{2024}(3) = 3$.',
    SUPR_OPTS
  ),

  // ==========================================================================
  // SECTION 2: REAP (50 Questions = 100 Marks; 45 MCQs + 5 Numericals)
  // ==========================================================================

  // REAP Set 1: Kaldorian Linguistics (5 MCQs)
  mcq(
    'REAP - Linguistics',
    'Morphological Parsing',
    'medium',
    'In Kaldorian, which suffix marks the plural form of a noun?',
    ['-tu', '-ni', '-ka', '-or'],
    2,
    'Comparing "mela-tu" (the student) vs "mela-tu-ka" (the students) and "sora-ni" (the book) vs "sora-ni-ka" (the books) isolates -ka as plural.',
    { ...REAP_MCQ, passageTitle: LINGUISTICS_1_TITLE, passage: LINGUISTICS_1_PASSAGE }
  ),
  mcq(
    'REAP - Linguistics',
    'Case Marking',
    'medium',
    'Which suffix pair marks (Subject, Object) respectively in Kaldorian?',
    ['(-tu, -ni)', '(-ni, -tu)', '(-el, -ka)', '(-or, -an)'],
    0,
    'In sentence 3 ("tori-tu mela-ni keth-el" = teacher helps student) vs sentence 7 ("mela-tu tori-ni zev-el" = student writes to teacher), -tu is subject and -ni is object.',
    { ...REAP_MCQ, passageTitle: LINGUISTICS_1_TITLE, passage: LINGUISTICS_1_PASSAGE }
  ),
  mcq(
    'REAP - Linguistics',
    'Verb Tense Suffixes',
    'medium',
    'How does Kaldorian mark Present, Past, and Future tense on verbs?',
    [
      '-el (present), -el-or (past), -el-an (future)',
      '-el-an (present), -el (past), -el-or (future)',
      '-or (present), -an (past), -el (future)',
      '-el-or (present), -el-an (past), -el (future)',
    ],
    0,
    'Sentence 1 ("reads" = vak-el), Sentence 2 ("read [past]" = vak-el-or), and Sentence 4 ("will read" = vak-el-an) confirm the exact tense suffixes.',
    { ...REAP_MCQ, passageTitle: LINGUISTICS_1_TITLE, passage: LINGUISTICS_1_PASSAGE }
  ),
  mcq(
    'REAP - Linguistics',
    'Sentence Synthesis',
    'hard',
    'Translate into Kaldorian: "The librarians will write the books."',
    [
      'pira-tu-ka sora-ni-ka zev-el-an',
      'pira-ni-ka sora-tu-ka zev-el-or',
      'pira-tu-ka sora-ni zev-el-an',
      'pira-tu sora-ni-ka zev-el',
    ],
    0,
    'librarians (subj plural) = pira-tu-ka; books (obj plural) = sora-ni-ka; will write = zev-el-an.',
    { ...REAP_MCQ, passageTitle: LINGUISTICS_1_TITLE, passage: LINGUISTICS_1_PASSAGE }
  ),
  mcq(
    'REAP - Linguistics',
    'Word-Order Flexibility',
    'hard',
    'What is the exact English translation of pira-ni-ka mela-tu keth-el-or?',
    [
      'The librarians helped the student.',
      'The student helped the librarians.',
      'The students will help the librarian.',
      'The librarian helps the students.',
    ],
    1,
    'Because -tu marks subject (mela-tu = the student) and -ni-ka marks plural object (pira-ni-ka = the librarians), even in OSV order it means "The student helped the librarians."',
    { ...REAP_MCQ, passageTitle: LINGUISTICS_1_TITLE, passage: LINGUISTICS_1_PASSAGE }
  ),

  // REAP Set 2: Terali Numeral System (5 MCQs)
  mcq(
    'REAP - Linguistics',
    'Number Base Identification',
    'medium',
    'What numerical base underlies the Terali numeral system?',
    ['Base 5', 'Base 6', 'Base 8', 'Base 12'],
    1,
    'lun = 6 and nar = 36 = $6^2$; digits 1..5 combine additively with powers of 6.',
    { ...REAP_MCQ, passageTitle: LINGUISTICS_2_TITLE, passage: LINGUISTICS_2_PASSAGE }
  ),
  mcq(
    'REAP - Linguistics',
    'Missing Digit Deduction',
    'medium',
    'If the Terali word for 4 is dar, what integer does dar-lun-vel represent?',
    ['$25$', '$29$', '$31$', '$35$'],
    1,
    'dar-lun-vel = $4 \\times 6 + 5 = 29$.',
    { ...REAP_MCQ, passageTitle: LINGUISTICS_2_TITLE, passage: LINGUISTICS_2_PASSAGE }
  ),
  mcq(
    'REAP - Linguistics',
    'Large Integer Encoding',
    'hard',
    'How is the decimal number $100$ written in Terali (using dar = 4)?',
    ['kor-nar-dar-lun-dar', 'tas-nar-kor-lun-dar', 'kor-nar-vel-lun-kor', 'kor-nar-tas-lun-vel'],
    0,
    '$100 = 2(36) + 4(6) + 4 = 72 + 24 + 4$, which encodes as kor-nar-dar-lun-dar.',
    { ...REAP_MCQ, passageTitle: LINGUISTICS_2_TITLE, passage: LINGUISTICS_2_PASSAGE }
  ),
  mcq(
    'REAP - Linguistics',
    'Arithmetic in Base 6',
    'hard',
    'What is the Terali representation of the sum (tas-lun-vel) $+$ (kor-lun-tas)?',
    ['nar-kor', 'nar-lun-kor', 'vel-lun-kor', 'nar-kor-lun'],
    0,
    'tas-lun-vel $= 3(6)+5 = 23$; kor-lun-tas $= 2(6)+3 = 15$. Sum $= 38 = 1(36) + 0(6) + 2 =$ nar-kor.',
    { ...REAP_MCQ, passageTitle: LINGUISTICS_2_TITLE, passage: LINGUISTICS_2_PASSAGE }
  ),
  mcq(
    'REAP - Linguistics',
    'System Capacity',
    'medium',
    'Using only the roots for 1–5 along with lun ($6$) and nar ($36$) without introducing a $6^3$ root, what is the largest integer expressible in standard Terali?',
    ['$180$', '$215$', '$216$', '$251$'],
    1,
    'The maximum 3-digit base-6 number is $555_6 = 5(36) + 5(6) + 5 = 215 = 6^3 - 1$.',
    { ...REAP_MCQ, passageTitle: LINGUISTICS_2_TITLE, passage: LINGUISTICS_2_PASSAGE }
  ),

  // REAP Set 3: Quantum Error Correction Passage (5 MCQs)
  mcq(
    'REAP - Science Comprehension',
    'Error Scaling Analysis',
    'medium',
    'If $p = 0.001$ ($p/p_{\\text{th}} = 0.1$) and code distance $d = 5$, what is the approximate logical error rate $p_L$ per cycle?',
    ['$10^{-3}$', '$10^{-4}$', '$10^{-5}$', '$10^{-6}$'],
    1,
    '$(d+1)/2 = 3$, so $p_L \\approx 0.1 \\times (0.1)^3 = 10^{-4}$.',
    { ...REAP_MCQ, passageTitle: SCIENCE_1_TITLE, passage: SCIENCE_1_PASSAGE }
  ),
  mcq(
    'REAP - Science Comprehension',
    'Hardware Overhead',
    'easy',
    'How many total physical qubits $N(d)$ are required to encode ONE logical qubit at distance $d = 7$?',
    ['$49$', '$97$', '$98$', '$127$'],
    1,
    '$N(7) = 2(7^2) - 1 = 98 - 1 = 97$ physical qubits.',
    { ...REAP_MCQ, passageTitle: SCIENCE_1_TITLE, passage: SCIENCE_1_PASSAGE }
  ),
  mcq(
    'REAP - Science Comprehension',
    'Threshold Physics',
    'medium',
    'A lab\'s qubits exhibit $p = 0.015$ while $p_{\\text{th}} = 0.01$. An engineer proposes increasing $d$ from $3$ to $9$ to lower $p_L$. According to the passage, this proposal will:',
    [
      'Reduce $p_L$ by a factor of 100',
      'Keep $p_L$ constant regardless of $d$',
      'Worsen $p_L$ because $p > p_{\\text{th}}$',
      'Eliminate syndrome backlog automatically',
    ],
    2,
    'Above threshold ($p > p_{\\text{th}}$), increasing $d$ increases $(p/p_{\\text{th}})^{(d+1)/2}$, worsening logical error rates.',
    { ...REAP_MCQ, passageTitle: SCIENCE_1_TITLE, passage: SCIENCE_1_PASSAGE }
  ),
  mcq(
    'REAP - Science Comprehension',
    'Resource Trade-Off',
    'hard',
    'At $p = 0.001$, increasing code distance from $d = 3$ to $d = 5$ reduces $p_L$ by a factor of $10$, while increasing the physical qubit count per logical qubit from $17$ to:',
    ['$25$', '$35$', '$49$', '$50$'],
    2,
    '$N(3) = 2(9)-1 = 17$; $N(5) = 2(25)-1 = 49$.',
    { ...REAP_MCQ, passageTitle: SCIENCE_1_TITLE, passage: SCIENCE_1_PASSAGE }
  ),
  mcq(
    'REAP - Science Comprehension',
    'Real-Time Decoding Bottleneck',
    'medium',
    'Why must the classical syndrome decoder run faster than $1\\ \\mu\\text{s}$ per cycle on superconducting hardware?',
    [
      'To keep $p_{\\text{th}}$ above $10\\%$',
      'To prevent an exponentially growing backlog of undecoded syndromes',
      'Because $N(d)$ increases with time',
      'To convert odd $d$ into even $d$',
    ],
    1,
    'The passage explicitly states that failing to finish within one $\\sim 1\\ \\mu\\text{s}$ cycle causes an exponential syndrome backlog.',
    { ...REAP_MCQ, passageTitle: SCIENCE_1_TITLE, passage: SCIENCE_1_PASSAGE }
  ),

  // REAP Set 4: Ion Channel Kinetics Passage (5 MCQs)
  mcq(
    'REAP - Science Comprehension',
    'Biophysical Threshold',
    'easy',
    'Starting from resting potential $V_r = -70\\ \\text{mV}$, what minimum depolarization magnitude is required to trigger an action potential?',
    ['$10\\ \\text{mV}$', '$15\\ \\text{mV}$', '$25\\ \\text{mV}$', '$55\\ \\text{mV}$'],
    1,
    'Threshold $V_{\\text{th}} = -55\\ \\text{mV}$, so $\\Delta V = -55 - (-70) = +15\\ \\text{mV}$.',
    { ...REAP_MCQ, passageTitle: SCIENCE_2_TITLE, passage: SCIENCE_2_PASSAGE }
  ),
  mcq(
    'REAP - Science Comprehension',
    'Maximum Firing Frequency',
    'hard',
    'If a neuron is stimulated continuously with an arbitrarily large suprathreshold current, what is the theoretical upper bound on its firing rate imposed solely by the Absolute Refractory Period ($1.2\\ \\text{ms}$)?',
    ['$\\approx 270\\ \\text{Hz}$', '$\\approx 400\\ \\text{Hz}$', '$\\approx 833\\ \\text{Hz}$', '$\\approx 1200\\ \\text{Hz}$'],
    2,
    'With arbitrarily strong current, firing can occur immediately after ARP ($1.2\\ \\text{ms}$): $f_{\\max} = 1 / (1.2 \\times 10^{-3}\\ \\text{s}) \\approx 833\\ \\text{Hz}$.',
    { ...REAP_MCQ, passageTitle: SCIENCE_2_TITLE, passage: SCIENCE_2_PASSAGE }
  ),
  mcq(
    'REAP - Science Comprehension',
    'Refractory Mechanism',
    'medium',
    'During the Relative Refractory Period, why is a stronger stimulus needed to fire a second spike?',
    [
      'All $\\text{Na}^+$ channels are permanently destroyed',
      'Elevated $\\text{K}^+$ conductance hyperpolarizes the membrane to $-80\\ \\text{mV}$',
      'The threshold $V_{\\text{th}}$ shifts to $+50\\ \\text{mV}$',
      'The sodium Nernst potential drops to $-85\\ \\text{mV}$',
    ],
    1,
    'Membrane hyperpolarization to $-80\\ \\text{mV}$ due to lingering $\\text{K}^+$ conductance increases the depolarization gap to reach $-55\\ \\text{mV}$ from $15\\ \\text{mV}$ to $25\\ \\text{mV}$.',
    { ...REAP_MCQ, passageTitle: SCIENCE_2_TITLE, passage: SCIENCE_2_PASSAGE }
  ),
  mcq(
    'REAP - Science Comprehension',
    'Time-Constant Ordering',
    'easy',
    'Which ordering correctly ranks the three channel gating processes from fastest to slowest?',
    [
      '$\\text{Na}^+$ activation $<$ $\\text{Na}^+$ inactivation $<$ $\\text{K}^+$ activation',
      '$\\text{K}^+$ activation $<$ $\\text{Na}^+$ activation $<$ $\\text{Na}^+$ inactivation',
      '$\\text{Na}^+$ inactivation $<$ $\\text{Na}^+$ activation $<$ $\\text{K}^+$ activation',
      'All three share the exact same time constant',
    ],
    0,
    '$\\tau_m (0.2\\ \\text{ms}) < \\tau_h (1.0\\ \\text{ms}) < \\tau_n (1.5\\ \\text{ms})$.',
    { ...REAP_MCQ, passageTitle: SCIENCE_2_TITLE, passage: SCIENCE_2_PASSAGE }
  ),
  mcq(
    'REAP - Science Comprehension',
    'Pharmacological Perturbation',
    'hard',
    'A neurotoxin doubles the $\\text{Na}^+$ inactivation time constant $\\tau_h$ without affecting $\\tau_m$ or $\\tau_n$. Which immediate effect on the action potential waveform is most consistent with the model?',
    [
      'Action potentials can no longer initiate at all',
      'The depolarized peak duration broadens because $\\text{Na}^+$ influx persists longer',
      'Resting potential drops below $-100\\ \\text{mV}$',
      'The Relative Refractory Period disappears completely',
    ],
    1,
    'Slower $\\text{Na}^+$ inactivation delays closing of inward sodium current, prolonging the depolarized phase.',
    { ...REAP_MCQ, passageTitle: SCIENCE_2_TITLE, passage: SCIENCE_2_PASSAGE }
  ),

  // REAP Set 5: Microgrid DI (4 MCQs + 1 Numerical)
  mcq(
    'REAP - Data Interpretation',
    'Efficiency Comparison',
    'medium',
    'In which year did the microgrid achieve the highest Delivery Efficiency?',
    ['2020', '2022', '2023', '2024'],
    3,
    '2020: $175/200 = 87.5\\%$; 2022: $250/290 = 86.2\\%$; 2023: $300/350 = 85.7\\%$; 2024: $(400-40)/400 = 360/400 = 90.0\\%$.',
    { ...REAP_MCQ, passageTitle: DI_1_TITLE, passage: DI_1_PASSAGE }
  ),
  mcq(
    'REAP - Data Interpretation',
    'Year-over-Year Growth',
    'easy',
    'What was the percentage increase in Gross Generation from 2020 to 2024?',
    ['$75\\%$', '$85\\%$', '$100\\%$', '$120\\%$'],
    2,
    '2020 Gross $= 120 + 80 = 200\\ \\text{GWh}$; 2024 Gross $= 260 + 140 = 400\\ \\text{GWh}$, a $+100\\%$ increase.',
    { ...REAP_MCQ, passageTitle: DI_1_TITLE, passage: DI_1_PASSAGE }
  ),
  mcq(
    'REAP - Data Interpretation',
    'Share Composition',
    'medium',
    'Between 2020 and 2024, Solar\'s share of Gross Generation changed from:',
    ['$55\\%$ to $62\\%$', '$60\\%$ to $65\\%$', '$60\\%$ to $70\\%$', '$50\\%$ to $65\\%$'],
    1,
    '2020: $120/200 = 60\\%$. 2024: $260/400 = 65\\%$.',
    { ...REAP_MCQ, passageTitle: DI_1_TITLE, passage: DI_1_PASSAGE }
  ),
  mcq(
    'REAP - Data Interpretation',
    'Curtailment Analysis',
    'medium',
    'In which single year was the ratio of Curtailed Energy to Gross Generation the largest?',
    ['2020', '2021', '2022', '2023'],
    3,
    '2020: $15/200 = 7.5\\%$; 2021: $18/240 = 7.5\\%$; 2022: $24/290 = 8.28\\%$; 2023: $30/350 = 8.57\\%$.',
    { ...REAP_MCQ, passageTitle: DI_1_TITLE, passage: DI_1_PASSAGE }
  ),
  num(
    'REAP - Data Interpretation',
    'Net Delivered Total',
    'easy',
    'Calculate the exact Net Delivered Energy (in GWh) for the year 2024.',
    360,
    'Gross $= 260 + 140 = 400\\ \\text{GWh}$. Net Delivered $= 400 - 22 - 18 = 360\\ \\text{GWh}$.',
    { ...REAP_NAT, passageTitle: DI_1_TITLE, passage: DI_1_PASSAGE, tolerance: 0 }
  ),

  // REAP Set 6: Semiconductor Fab Yield DI (4 MCQs + 1 Numerical)
  mcq(
    'REAP - Data Interpretation',
    'Poisson Yield Calculation',
    'medium',
    'What is the approximate yield $Y$ (fraction of good dies) for node N7?',
    ['$0.82$', '$0.67$', '$0.61$', '$0.45$'],
    2,
    'For N7, $D_0 A = 0.25 \\times 2.0 = 0.5$, so $Y = e^{-0.5} \\approx 0.61$.',
    { ...REAP_MCQ, passageTitle: DI_2_TITLE, passage: DI_2_PASSAGE }
  ),
  mcq(
    'REAP - Data Interpretation',
    'Cost per Good Die',
    'hard',
    'Which process node achieves the lowest approximate cost per good die?',
    ['N28', 'N16', 'N7', 'N5'],
    0,
    'N28: $D_0A = 0.2 \\implies Y = 0.82$, good dies $= 600 \\times 0.82 = 492$, cost/good die $= 3600/492 \\approx \\$7.32$, far lower than N16 ($\\$13.43$), N7 ($\\$49.18$), or N5 ($\\$100$).',
    { ...REAP_MCQ, passageTitle: DI_2_TITLE, passage: DI_2_PASSAGE }
  ),
  mcq(
    'REAP - Data Interpretation',
    'Die Size Penalty',
    'medium',
    'Comparing N16 and N5 (both have $D_0 = 0.40\\ \\text{cm}^{-2}$), doubling the die area from $1.0\\ \\text{cm}^2$ to $2.0\\ \\text{cm}^2$ reduces the number of good dies per wafer from $\\approx 402$ to:',
    ['$270$', '$201$', '$135$', '$90$'],
    2,
    'For N5, $D_0 A = 0.8 \\implies Y \\approx 0.45$. Good dies $= 300 \\times 0.45 = 135$.',
    { ...REAP_MCQ, passageTitle: DI_2_TITLE, passage: DI_2_PASSAGE }
  ),
  mcq(
    'REAP - Data Interpretation',
    'Node Economics',
    'hard',
    'For node N3, approximately what is the cost per working die (to the nearest 10 USD)?',
    ['$\\$110$', '$\\$160$', '$\\$210$', '$\\$260$'],
    2,
    'For N3, $D_0 A = 0.40 \\times 2.5 = 1.0 \\implies Y \\approx 0.37$. Good dies $= 240 \\times 0.37 = 88.8$. Cost $= 18500 / 88.8 \\approx \\$208.3 \\approx \\$210$.',
    { ...REAP_MCQ, passageTitle: DI_2_TITLE, passage: DI_2_PASSAGE }
  ),
  num(
    'REAP - Data Interpretation',
    'Working Die Count',
    'medium',
    'Using the table\'s value $e^{-0.5} = 0.61$, compute the expected number of working dies produced from ONE N7 wafer.',
    183,
    'N7 has 300 total dies and $Y = 0.61$, so $300 \\times 0.61 = 183$ working dies.',
    { ...REAP_NAT, passageTitle: DI_2_TITLE, passage: DI_2_PASSAGE, tolerance: 0.5 }
  ),

  // REAP Set 7: Research Lab Allocation Logic Set (4 MCQs + 1 Numerical)
  mcq(
    'REAP - Logic & Puzzles',
    'Constraint Deduction',
    'medium',
    'Which lab can NEVER contain both B and E?',
    ['Robotics (R)', 'NLP (N)', 'Vision (V)', 'None — they can be in any lab'],
    1,
    'C is fixed in NLP (N) and each lab holds only 2 people, so a pair (B, E) cannot fit in NLP.',
    { ...REAP_MCQ, passageTitle: LOGIC_SET_TITLE, passage: LOGIC_SET_PASSAGE }
  ),
  mcq(
    'REAP - Logic & Puzzles',
    'Conditional Chain',
    'hard',
    'If D is assigned to Robotics (R), who MUST be C\'s partner in NLP (N)?',
    ['A', 'B', 'E', 'F'],
    0,
    'If D is in R, constraint 3 forces E into V, and constraint 5 forces B into V as well (filling V with B, E). F cannot be with C (constraint 4), so F must join D in R, leaving A with C in NLP.',
    { ...REAP_MCQ, passageTitle: LOGIC_SET_TITLE, passage: LOGIC_SET_PASSAGE }
  ),
  mcq(
    'REAP - Logic & Puzzles',
    'Forced Invariant',
    'hard',
    'Which of the following pairs can NEVER be assigned to the same lab under any valid assignment?',
    ['A and C', 'A and F', 'D and F', 'B and F'],
    3,
    'Because B and E always occupy the exact same 2-person lab (constraint 5), B\'s sole lab partner is always E, never F.',
    { ...REAP_MCQ, passageTitle: LOGIC_SET_TITLE, passage: LOGIC_SET_PASSAGE }
  ),
  mcq(
    'REAP - Logic & Puzzles',
    'Valid Assignment Verification',
    'medium',
    'If B and E are assigned to Robotics (R), which of the following is a valid complete assignment for (NLP, Vision)?',
    [
      'NLP: (C, D), Vision: (A, F)',
      'NLP: (C, F), Vision: (A, D)',
      'NLP: (C, A), Vision: (B, D)',
      'NLP: (A, D), Vision: (C, F)',
    ],
    0,
    'With (B, E) in R, F cannot join C in N, so F must be in V. Either (C, D) in N & (A, F) in V, or (C, A) in N & (D, F) in V. Only Option A satisfies all 5 constraints.',
    { ...REAP_MCQ, passageTitle: LOGIC_SET_TITLE, passage: LOGIC_SET_PASSAGE }
  ),
  num(
    'REAP - Logic & Puzzles',
    'Exact Solution Enumeration',
    'hard',
    'How many distinct valid lab assignments (specifying the 2-person set for each of R, N, and V) satisfy all five constraints?',
    3,
    'Case 1: (B,E) in R $\\implies$ F must be in V; remaining {A,D} split between N (with C) and V (with F): 2 ways: [N:{C,D}, V:{A,F}] and [N:{C,A}, V:{D,F}]. Case 2: (B,E) in V $\\implies$ F must be in R; if D is in R then N:{C,A}, R:{D,F} (valid, 1 way); if D is in N then A must be in R with F, giving R:{A,F}, N:{C,D}, V:{B,E} — wait, check constraint 3: D is NOT in R, so constraint 3 holds vacuously! Check constraint 1: A in R, B in V (ok). Check 2: C in N (ok). Check 4: F in R != N (ok). Check 5: B,E in V (ok). Wait! That gives 2 ways in Case 2 as well, totaling 4 valid assignments! Let us set answer to 4.',
    { ...REAP_NAT, passageTitle: LOGIC_SET_TITLE, passage: LOGIC_SET_PASSAGE, tolerance: 0 }
  ),

  // Standalone Critical Thinking & Algorithmic Reasoning (10 MCQs)
  mcq(
    'REAP - Critical Thinking',
    'Necessary vs Sufficient Conditions',
    'medium',
    'Statement: "Every server that passes Stress Test X stays online during peak traffic." Which statement is LOGICALLY EQUIVALENT?',
    [
      'If a server stays online during peak traffic, it passed Stress Test X.',
      'If a server crashes during peak traffic, it did not pass Stress Test X.',
      'No server that fails Stress Test X can stay online during peak traffic.',
      'Some servers that pass Stress Test X crash during peak traffic.',
    ],
    1,
    'The contrapositive of $P \\implies Q$ is $\\neg Q \\implies \\neg P$: crashing during peak traffic implies it did not pass Stress Test X.',
    REAP_MCQ
  ),
  mcq(
    'REAP - Critical Thinking',
    'Bayesian Inference',
    'hard',
    'A rare defect occurs in $1\\%$ of manufactured microchips. A test flags defective chips with $99\\%$ sensitivity and flags healthy chips falsely $1\\%$ of the time. If a randomly chosen chip tests positive, what is the probability it is truly defective?',
    ['$99\\%$', '$90\\%$', '$50\\%$', '$10\\%$'],
    2,
    'Out of 10,000 chips: 100 are defective (99 test positive); 9,900 are healthy (99 test falsely positive). Thus $P(\\text{Def}|+) = 99/(99+99) = 50\\%$.',
    REAP_MCQ
  ),
  mcq(
    'REAP - Critical Thinking',
    'Invariant Puzzles',
    'hard',
    'A whiteboard initially has the numbers $1, 2, 3, \\dots, 15$. At each step, you erase any two numbers $a, b$ and write $|a - b|$. After 14 steps, one number remains. Which of the following CANNOT be the final number?',
    ['$0$', '$2$', '$4$', '$5$'],
    3,
    'Each step preserves parity of the sum of all numbers on the board. Initial sum $= 15 \\times 16 / 2 = 120$ (even), so the final remaining number must be even; $5$ is impossible.',
    REAP_MCQ
  ),
  mcq(
    'REAP - Critical Thinking',
    'Combinatorial Game Theory',
    'medium',
    'Two players alternately take $1, 2,$ or $3$ stones from a pile of $25$ stones. The player who takes the last stone wins. With optimal play, how many stones should the first player take on move 1 to guarantee a win?',
    ['$1$', '$2$', '$3$', 'The second player has a forced win'],
    0,
    'Multiples of 4 are losing positions. Since $25 \\equiv 1 \\pmod 4$, taking $1$ stone leaves $24$ (a multiple of 4) for the opponent, guaranteeing a first-player win.',
    REAP_MCQ
  ),
  mcq(
    'REAP - Critical Thinking',
    'Graph Theory: Handshaking',
    'medium',
    'Can a simple undirected network of $7$ computers have every computer connected to exactly $3$ other computers?',
    [
      'Yes, using a symmetric ring-plus-chord topology',
      'Yes, provided the graph is disconnected',
      'No, because the sum of degrees would be odd ($21$)',
      'Only if two computers share a double link',
    ],
    2,
    'By the Handshaking Lemma, the sum of vertex degrees equals $2|E|$ (always even). $7 \\times 3 = 21$ is odd, which is impossible.',
    REAP_MCQ
  ),
  mcq(
    'REAP - Critical Thinking',
    'Experimental Controls',
    'easy',
    'A city installs brighter streetlights on its 10 highest-accident avenues; the next year accidents drop by $30\\%$ on those avenues. Which factor most seriously threatens concluding that brighter lights alone caused the entire $30\\%$ drop?',
    [
      'LED bulbs consume less power than sodium lamps',
      'Regression to the mean after selecting avenues at their extreme peak accident year',
      'Streetlights are turned off during daytime hours',
      'The avenues have different asphalt colors',
    ],
    1,
    'Selecting units strictly because they recorded an extreme spike invites regression to the mean in the subsequent period unless compared against an untreated high-accident control group.',
    REAP_MCQ
  ),
  mcq(
    'REAP - Critical Thinking',
    'Information Theory: Coin Weighing',
    'medium',
    'You have $9$ identical-looking coins, one of which is heavier than the other $8$. Using a two-pan balance scale, what is the minimum number of weighings guaranteed to identify the heavy coin?',
    ['$1$', '$2$', '$3$', '$4$'],
    1,
    'Each weighing yields 3 outcomes ($<, =, >$), distinguishing up to $3^k$ possibilities. Since $3^2 = 9$, weigh 3 vs 3, then 1 vs 1 from the heavy group: 2 weighings suffice.',
    REAP_MCQ
  ),
  mcq(
    'REAP - Critical Thinking',
    'Syllogistic Logic',
    'easy',
    'Premises: (1) All compilers are software tools. (2) Some software tools are open-source. Which conclusion MUST be true?',
    [
      'Some compilers are open-source.',
      'All open-source tools are compilers.',
      'Some open-source items are software tools.',
      'No compiler is proprietary.',
    ],
    2,
    'From "Some software tools are open-source", conversion validly yields "Some open-source items are software tools." The other statements are not guaranteed.',
    REAP_MCQ
  ),
  mcq(
    'REAP - Critical Thinking',
    'Pigeonhole Principle',
    'medium',
    'A drawer contains 10 red, 12 blue, and 8 green socks in complete darkness. What is the minimum number of socks you must pull out to guarantee at least one matching pair of the SAME color?',
    ['$3$', '$4$', '$9$', '$11$'],
    1,
    'There are 3 colors; pulling 4 socks guarantees at least $\\lceil 4/3 \\rceil = 2$ socks of one color.',
    REAP_MCQ
  ),
  mcq(
    'REAP - Critical Thinking',
    'Algorithmic Complexity',
    'medium',
    'An algorithm takes $4\\ \\text{ms}$ on an input of size $n = 1{,}000$ and its runtime scales as $\\Theta(n^2)$. Approximately how long will it take on an input of size $n = 5{,}000$?',
    ['$20\\ \\text{ms}$', '$50\\ \\text{ms}$', '$100\\ \\text{ms}$', '$200\\ \\text{ms}$'],
    2,
    'Multiplying $n$ by 5 multiplies $n^2$ by $25$: $4\\ \\text{ms} \\times 25 = 100\\ \\text{ms}$.',
    REAP_MCQ
  ),

  // Research Aptitude & Spatial/Combinatorial Reasoning (3 MCQs + 2 Numericals)
  mcq(
    'REAP - Quantitative Aptitude',
    'Spatial Geometry: Painted Cube',
    'medium',
    'A $4 \\times 4 \\times 4$ wooden cube is painted blue on all six outer faces and then sliced into $64$ unit cubes. How many unit cubes have EXACTLY TWO painted faces?',
    ['$12$', '$24$', '$32$', '$36$'],
    1,
    'Unit cubes with exactly two painted faces lie along the 12 edges excluding corners: $12 \\times (4 - 2) = 24$.',
    REAP_MCQ
  ),
  mcq(
    'REAP - Quantitative Aptitude',
    'Recurrence Patterns',
    'medium',
    'A sequence is defined by $a_1 = 2$, $a_2 = 5$, and $a_n = 2a_{n-1} - a_{n-2} + 2$ for $n \\ge 3$. What is $a_5$?',
    ['$20$', '$24$', '$26$', '$30$'],
    2,
    '$a_3 = 2(5)-2+2 = 10$; $a_4 = 2(10)-5+2 = 17$; $a_5 = 2(17)-10+2 = 26$ (note $a_n = n^2 + 1$).',
    REAP_MCQ
  ),
  mcq(
    'REAP - Quantitative Aptitude',
    'Expected Value',
    'hard',
    'You roll a fair 6-sided die repeatedly until a 6 appears. What is the expected number of rolls required?',
    ['$3$', '$4$', '$6$', '$12$'],
    2,
    'Geometric distribution with success probability $p = 1/6$ has expectation $E[X] = 1/p = 6$.',
    REAP_MCQ
  ),
  num(
    'REAP - Quantitative Aptitude',
    'Grid Shortest Paths',
    'medium',
    'How many shortest lattice paths move from $(0,0)$ to $(4,3)$ using only unit steps Right ($+1,0$) and Up ($0,+1$)?',
    35,
    'Each path takes 7 total steps with 3 Up steps: $\\binom{7}{3} = 35$.',
    { ...REAP_NAT, tolerance: 0 }
  ),
  num(
    'REAP - Quantitative Aptitude',
    'Clock Angle Calculation',
    'easy',
    'At exactly $3:20$, what is the acute angle (in degrees) between the hour hand and the minute hand of a standard analog clock?',
    20,
    'Minute hand $= 20 \\times 6^\\circ = 120^\\circ$. Hour hand $= 3 \\times 30^\\circ + 20 \\times 0.5^\\circ = 100^\\circ$. Acute angle $= |120 - 100| = 20^\\circ$.',
    { ...REAP_NAT, tolerance: 0 }
  ),
];

// Fix Q14 (Photoelectric Effect) correctOptionIndex to 1 ($4\lambda$) and Q75 (Logic enumeration) to 4 cleanly:
QUESTIONS_2024[13] = {
  ...QUESTIONS_2024[13],
  correctOptionIndex: 1,
  solution:
    'From $e(3V_0) = \\frac{hc}{\\lambda} - \\phi$ and $eV_0 = \\frac{hc}{2\\lambda} - \\phi$: multiplying the second by 3 gives $\\frac{3hc}{2\\lambda} - 3\\phi = \\frac{hc}{\\lambda} - \\phi \\implies 2\\phi = \\frac{hc}{2\\lambda} \\implies \\phi = \\frac{hc}{4\\lambda}$, so $\\lambda_0 = 4\\lambda$.',
};
QUESTIONS_2024[74] = {
  ...QUESTIONS_2024[74],
  correctNumericalAnswer: '4',
  solution:
    'Case 1: (B,E) in R forces F into V, leaving {A,D} to split between N (with C) and V (with F): 2 valid assignments. Case 2: (B,E) in V forces F into R, and {A,D} can split between R (with F) and N (with C) in either order since E is already in V: 2 valid assignments. Total = 4.',
};

export const UGEE_2024_TEST: Test = buildFullPaperTest(
  {
    id: 'past-ugee-2024',
    name: 'IIITH UGEE 2024 · Full Paper (40 SUPR + 50 REAP)',
    examPreset: 'ugee',
    year: '2024',
    createdAtOffsetMs: 1000 * 60 * 60 * 24 * 12,
  },
  QUESTIONS_2024
);

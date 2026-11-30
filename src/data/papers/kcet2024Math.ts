/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Test } from '../../types';
import { buildFullPaperTest, mcq, PaperQuestionInput } from './paperBuilder';
import { KCET_2024_PHYSICS } from './kcet2024Phy';
import { KCET_2024_CHEMISTRY } from './kcet2024Chem';

const M = 'Mathematics';
const K = { section: 'Section A', marks: 1 };

export const KCET_2024_MATH: PaperQuestionInput[] = [
  mcq(M, 'Sets', 'easy', 'If $A = \\{1, 2, 3\\}$ and $B = \\{3, 4, 5\\}$, then $A - B$ is:', ['$\\{1, 2\\}$', '$\\{4, 5\\}$', '$\\{3\\}$', '$\\{1, 2, 4, 5\\}$'], 0, 'Elements in $A$ that are not in $B$ are $\\{1, 2\\}$.', K),
  mcq(M, 'Relations', 'easy', 'A relation $R$ on set $A$ that is reflexive, symmetric, and transitive is called:', ['A partial order', 'An equivalence relation', 'A bijection', 'An anti-symmetric relation'], 1, 'By definition, reflexive + symmetric + transitive $=$ equivalence relation.', K),
  mcq(M, 'Functions', 'easy', 'The number of onto (surjective) functions from a set of $3$ elements to a set of $2$ elements is:', ['$4$', '$6$', '$8$', '$9$'], 1, 'Total functions $2^3 = 8$; subtract $2$ constant functions $\\Rightarrow 6$.', K),
  mcq(M, 'Functions: Composition', 'easy', 'If $f(x) = x^2$ and $g(x) = 2x + 1$, then $(f \\circ g)(2)$ equals:', ['$9$', '$16$', '$25$', '$5$'], 2, '$g(2) = 5 \\Rightarrow f(5) = 25$.', K),
  mcq(M, 'Inverse Trigonometry', 'easy', 'The principal value branch of $\\cos^{-1} x$ is:', ['$[-\\frac{\\pi}{2}, \\frac{\\pi}{2}]$', '$[0, \\pi]$', '$(0, \\pi)$', '$[-\\pi, \\pi]$'], 1, 'Range of principal $\\cos^{-1}x$ is $[0, \\pi]$.', K),
  mcq(M, 'Inverse Trigonometry', 'easy', 'The value of $\\sin\\left(\\frac{\\pi}{3} - \\sin^{-1}\\left(-\\frac{1}{2}\\right)\\right)$ is:', ['$\\frac{1}{2}$', '$\\frac{1}{3}$', '$1$', '$0$'], 2, '$\\sin^{-1}(-1/2) = -\\pi/6$, so $\\sin(\\pi/3 + \\pi/6) = \\sin(\\pi/2) = 1$.', K),
  mcq(M, 'Trigonometry', 'easy', 'The value of $\\sin 2A$ in terms of $\\tan A$ is:', ['$\\frac{2\\tan A}{1 + \\tan^2 A}$', '$\\frac{2\\tan A}{1 - \\tan^2 A}$', '$\\frac{1 - \\tan^2 A}{1 + \\tan^2 A}$', '$\\frac{1 + \\tan^2 A}{2\\tan A}$'], 0, 'Standard double-angle tangent identity: $\\sin 2A = \\frac{2\\tan A}{1 + \\tan^2 A}$.', K),
  mcq(M, 'Complex Numbers', 'easy', 'The modulus of the complex number $z = 1 - \\sqrt{3}i$ is:', ['$1$', '$2$', '$\\sqrt{3}$', '$4$'], 1, '$|z| = \\sqrt{1^2 + (-\\sqrt{3})^2} = \\sqrt{4} = 2$.', K),
  mcq(M, 'Linear Inequalities', 'easy', 'The solution set of $3x - 7 > 5x - 1$ for real $x$ is:', ['$x < -3$', '$x > -3$', '$x < 3$', '$x > 3$'], 0, '$-6 > 2x \\Rightarrow x < -3$.', K),
  mcq(M, 'Permutations', 'easy', 'If ${}^n P_2 = 30$, the positive integer $n$ is:', ['$5$', '$6$', '$7$', '$8$'], 1, '$n(n - 1) = 30 = 6 \\times 5 \\Rightarrow n = 6$.', K),
  mcq(M, 'Combinations', 'easy', 'If ${}^n C_8 = {}^n C_2$, then ${}^n C_2$ equals:', ['$10$', '$45$', '$55$', '$90$'], 1, '$n = 8 + 2 = 10 \\Rightarrow {}^{10}C_2 = 45$.', K),
  mcq(M, 'Binomial Theorem', 'easy', 'The coefficient of $x^3$ in the expansion of $(1 + x)^5$ is:', ['$5$', '$10$', '$15$', '$20$'], 1, '${}^5C_3 = 10$.', K),
  mcq(M, 'Sequences & Series', 'easy', 'The geometric mean of $4$ and $9$ is:', ['$6$', '$6.5$', '$13$', '$36$'], 0, '$\\text{GM} = \\sqrt{4 \\times 9} = 6$.', K),
  mcq(M, 'Straight Lines', 'easy', 'The angle of inclination of the line $x - y + 4 = 0$ with the positive $x$-axis is:', ['$30^\\circ$', '$45^\\circ$', '$60^\\circ$', '$135^\\circ$'], 1, 'Slope $m = 1 = \\tan 45^\\circ$.', K),
  mcq(M, 'Circles', 'easy', 'The radius of the circle $x^2 + y^2 - 4x - 6y - 12 = 0$ is:', ['$3$', '$4$', '$5$', '$6$'], 2, '$r = \\sqrt{2^2 + 3^2 - (-12)} = \\sqrt{25} = 5$.', K),
  mcq(M, 'Parabola', 'easy', 'The vertex of the parabola $(y - 3)^2 = 12(x + 2)$ is:', ['$(-2, 3)$', '$(2, -3)$', '$(3, -2)$', '$(0, 0)$'], 0, 'Setting both squared and linear terms to $0$ gives $(-2, 3)$.', K),
  mcq(M, 'Ellipse', 'easy', 'The distance between the foci of the ellipse $\\frac{x^2}{25} + \\frac{y^2}{9} = 1$ is:', ['$4$', '$6$', '$8$', '$10$'], 2, '$c = \\sqrt{25 - 9} = 4$; distance between foci $= 2c = 8$.', K),
  mcq(M, 'Hyperbola', 'easy', 'The transverse axis length of the hyperbola $\\frac{x^2}{16} - \\frac{y^2}{9} = 1$ is:', ['$4$', '$6$', '$8$', '$10$'], 2, '$a = 4 \\Rightarrow$ transverse axis $= 2a = 8$.', K),
  mcq(M, 'Matrices: Construction', 'easy', 'The number of all possible $2 \\times 2$ matrices with each entry $0$ or $1$ is:', ['$4$', '$8$', '$16$', '$32$'], 2, 'Each of the $4$ entries has $2$ choices: $2^4 = 16$.', K),
  mcq(M, 'Matrices: Transpose', 'easy', 'For conformable matrices $A$ and $B$, $(AB)^T$ is always equal to:', ['$A^T B^T$', '$B^T A^T$', '$AB$', '$BA$'], 1, 'Reversal law of transpose: $(AB)^T = B^T A^T$.', K),
  mcq(M, 'Matrices: Skew-Symmetric', 'easy', 'Every diagonal element of a skew-symmetric matrix is always:', ['$1$', '$-1$', '$0$', 'Purely imaginary'], 2, '$a_{ii} = -a_{ii} \\Rightarrow 2a_{ii} = 0 \\Rightarrow a_{ii} = 0$.', K),
  mcq(M, 'Matrices: Inverse', 'easy', 'A square matrix $A$ is invertible if and only if:', ['$|A| = 0$', '$|A| \\neq 0$', '$A = A^T$', '$A^2 = I$'], 1, 'A square matrix has an inverse iff it is non-singular ($|A| \\neq 0$).', K),
  mcq(M, 'Determinants', 'easy', 'If $\\begin{vmatrix} x & 2 \\\\ 18 & x \\end{vmatrix} = \\begin{vmatrix} 6 & 2 \\\\ 18 & 6 \\end{vmatrix}$, then $x$ equals:', ['$6$', '$\\pm 6$', '$-6$', '$0$'], 1, '$x^2 - 36 = 36 - 36 = 0 \\Rightarrow x = \\pm 6$.', K),
  mcq(M, 'Determinants: Adjoint', 'easy', 'For a $3 \\times 3$ non-singular matrix $A$, $|\\text{adj}(A)|$ equals:', ['$|A|$', '$|A|^2$', '$|A|^3$', '$3|A|$'], 1, 'For order $n$, $|\\text{adj}(A)| = |A|^{n-1} = |A|^2$.', K),
  mcq(M, 'Determinants: Area of Triangle', 'easy', 'The area of the triangle with vertices $(0, 0)$, $(4, 0)$, and $(0, 6)$ is:', ['$10$', '$12$', '$24$', '$6$'], 1, '$\\frac{1}{2} \\times 4 \\times 6 = 12$.', K),
  mcq(M, 'Limits', 'easy', 'Evaluate $\\lim_{x \\to 0} \\frac{\\sin 7x}{\\sin 3x}$:', ['$\\frac{3}{7}$', '$\\frac{7}{3}$', '$1$', '$0$'], 1, '$\\lim_{x\\to 0} \\frac{\\sin 7x}{7x} \\cdot \\frac{3x}{\\sin 3x} \\cdot \\frac{7}{3} = \\frac{7}{3}$.', K),
  mcq(M, 'Continuity', 'easy', 'The greatest integer function $f(x) = [x]$ is discontinuous at:', ['All rational numbers', 'All integers', 'Zero only', 'No real numbers'], 1, 'Step jumps of height $1$ occur at every integer $x \\in \\mathbb{Z}$.', K),
  mcq(M, 'Differentiation', 'easy', 'The derivative of $\\sin(x^2 + 5)$ with respect to $x$ is:', ['$\\cos(x^2 + 5)$', '$2x\\cos(x^2 + 5)$', '$-2x\\cos(x^2 + 5)$', '$2x\\sin(x^2 + 5)$'], 1, 'Chain rule: $\\cos(x^2 + 5) \\cdot 2x$.', K),
  mcq(M, 'Differentiation: Exponential', 'easy', 'The derivative of $2^x$ with respect to $x$ is:', ['$x \\cdot 2^{x-1}$', '$2^x \\ln 2$', '$2^x / \\ln 2$', '$2^x$'], 1, '$\\frac{d}{dx}(a^x) = a^x \\ln a$.', K),
  mcq(M, 'Differentiation: Parametric', 'medium', 'If $x = at^2$ and $y = 2at$, then $\\frac{dy}{dx}$ is:', ['$t$', '$\\frac{1}{t}$', '$2t$', '$-\\frac{1}{t}$'], 1, '$\\frac{dy/dt}{dx/dt} = \\frac{2a}{2at} = \\frac{1}{t}$.', K),
  mcq(M, 'Differentiation: Second Order', 'easy', 'If $y = \\cos x$, then $\\frac{d^2 y}{dx^2}$ equals:', ['$y$', '$-y$', '$\\sin x$', '$-\\sin x$'], 1, '$y\' = -\\sin x$, $y\'\' = -\\cos x = -y$.', K),
  mcq(M, 'Application of Derivatives: Rate', 'easy', 'The volume of a cube is increasing at $8\\text{ cm}^3/\\text{s}$. How fast is the surface area increasing when edge length $x = 12\\text{ cm}$?', ['$\\frac{8}{3}\\text{ cm}^2/\\text{s}$', '$\\frac{4}{3}\\text{ cm}^2/\\text{s}$', '$4\\text{ cm}^2/\\text{s}$', '$8\\text{ cm}^2/\\text{s}$'], 0, '$\\frac{dV}{dt} = 3x^2 \\frac{dx}{dt} \\Rightarrow \\frac{dx}{dt} = \\frac{8}{3x^2}$. $\\frac{dS}{dt} = 12x \\frac{dx}{dt} = \\frac{32}{x} = \\frac{32}{12} = \\frac{8}{3}$.', K),
  mcq(M, 'Application of Derivatives: Monotonicity', 'easy', 'The function $f(x) = e^{2x}$ is strictly increasing on:', ['$(0, \\infty)$ only', '$(-\\infty, 0)$ only', '$\\mathbb{R}$ (all real numbers)', '$[-1, 1]$ only'], 2, '$f\'(x) = 2e^{2x} > 0$ for every $x \\in \\mathbb{R}$.', K),
  mcq(M, 'Application of Derivatives: Extrema', 'easy', 'The minimum value of $f(x) = (2x - 1)^2 + 3$ for real $x$ is:', ['$0$', '$1$', '$3$', '$4$'], 2, 'Since $(2x - 1)^2 \\ge 0$, minimum value is $0 + 3 = 3$ at $x = 1/2$.', K),
  mcq(M, 'Application of Derivatives: Tangent', 'easy', 'The slope of the tangent to $y = 3x^4 - 4x$ at $x = 4$ is:', ['$764$', '$768$', '$760$', '$256$'], 0, '$y\' = 12x^3 - 4$; at $x = 4$: $12(64) - 4 = 768 - 4 = 764$.', K),
  mcq(M, 'Indefinite Integration', 'easy', '$\\int \\frac{1}{\\sqrt{1 - x^2}}\\,dx$ equals:', ['$\\sin^{-1}x + C$', '$\\tan^{-1}x + C$', '$\\sec^{-1}x + C$', '$\\ln|x| + C$'], 0, 'Standard antiderivative of $(1 - x^2)^{-1/2}$ is $\\sin^{-1}x + C$.', K),
  mcq(M, 'Indefinite Integration: e^x Form', 'medium', '$\\int e^x(\\sin x + \\cos x)\\,dx$ equals:', ['$e^x \\sin x + C$', '$e^x \\cos x + C$', '$-e^x \\sin x + C$', '$e^x(\\sin x - \\cos x) + C$'], 0, 'Using $\\int e^x(f(x) + f\'(x))\\,dx = e^x f(x) + C$ with $f(x) = \\sin x$.', K),
  mcq(M, 'Indefinite Integration', 'easy', '$\\int \\cot x\\,dx$ equals:', ['$\\ln|\\sin x| + C$', '$\\ln|\\cos x| + C$', '$-\\ln|\\sin x| + C$', '$\\ln|\\sec x| + C$'], 0, '$\\int \\frac{\\cos x}{\\sin x}\\,dx = \\ln|\\sin x| + C$.', K),
  mcq(M, 'Indefinite Integration: Parts', 'medium', '$\\int \\ln x\\,dx$ equals:', ['$\\frac{1}{x} + C$', '$x\\ln x - x + C$', '$x\\ln x + x + C$', '$\\frac{(\\ln x)^2}{2} + C$'], 1, 'Integration by parts with $u = \\ln x, dv = dx$ yields $x\\ln x - x + C$.', K),
  mcq(M, 'Definite Integration', 'easy', 'Evaluate $\\int_{0}^{1} \\frac{dx}{1 + x^2}$:', ['$\\frac{\\pi}{2}$', '$\\frac{\\pi}{4}$', '$\\pi$', '$1$'], 1, '$[\\tan^{-1}x]_0^1 = \\frac{\\pi}{4} - 0 = \\frac{\\pi}{4}$.', K),
  mcq(M, 'Definite Integration', 'easy', 'Evaluate $\\int_{0}^{\\pi/2} \\sin 2x\\,dx$:', ['$0$', '$1$', '$2$', '$\\frac{1}{2}$'], 1, '$\\left[-\\frac{\\cos 2x}{2}\\right]_0^{\\pi/2} = \\frac{1}{2} - \\left(-\\frac{1}{2}\\right) = 1$.', K),
  mcq(M, 'Definite Integration: Property', 'easy', 'The value of $\\int_{-\\pi/4}^{\\pi/4} \\tan x\\,dx$ is:', ['$0$', '$1$', '$\\ln 2$', '$\\frac{\\pi}{2}$'], 0, '$\\tan x$ is an odd function integrated over a symmetric interval $[-\\pi/4, \\pi/4]$.', K),
  mcq(M, 'Application of Integrals', 'easy', 'The area of the region bounded by the ellipse $\\frac{x^2}{a^2} + \\frac{y^2}{b^2} = 1$ is:', ['$\\pi a^2$', '$\\pi b^2$', '$\\pi ab$', '$2\\pi ab$'], 2, 'Standard integral formula for area of an ellipse is $\\pi ab$.', K),
  mcq(M, 'Application of Integrals', 'medium', 'The area bounded by $y = x$, the $x$-axis, and the lines $x = 0$ and $x = 4$ is:', ['$4$', '$8$', '$12$', '$16$'], 1, '$\\int_0^4 x\\,dx = [x^2/2]_0^4 = 8$.', K),
  mcq(M, 'Differential Equations', 'easy', 'The number of arbitrary constants in the general solution of a differential equation of fourth order is:', ['$0$', '$2$', '$3$', '$4$'], 3, 'General solution of an $n^{\\text{th}}$-order ODE contains $n = 4$ independent arbitrary constants.', K),
  mcq(M, 'Differential Equations', 'easy', 'The integrating factor of $\\frac{dy}{dx} + y = e^{-x}$ is:', ['$e^x$', '$e^{-x}$', '$x$', '$\\ln x$'], 0, '$\\text{IF} = e^{\\int 1\\,dx} = e^x$.', K),
  mcq(M, 'Differential Equations', 'medium', 'The general solution of $\\frac{dy}{dx} = \\frac{y}{x}$ is:', ['$y = Cx$', '$xy = C$', '$y = C + x$', '$y = Ce^x$'], 0, 'Separating variables: $\\ln|y| = \\ln|x| + \\ln|C| \\Rightarrow y = Cx$.', K),
  mcq(M, 'Vectors: Addition', 'easy', 'If $\\vec{a} = \\hat{i} + \\hat{j} + 2\\hat{k}$ and $\\vec{b} = 2\\hat{i} + \\hat{j} - \\hat{k}$, then $\\vec{a} \\cdot \\vec{b}$ is:', ['$1$', '$2$', '$3$', '$5$'], 0, '$(1)(2) + (1)(1) + (2)(-1) = 2 + 1 - 2 = 1$.', K),
  mcq(M, 'Vectors: Collinearity', 'easy', 'Two non-zero vectors $\\vec{a}$ and $\\vec{b}$ are parallel (collinear) if and only if:', ['$\\vec{a} \\cdot \\vec{b} = 0$', '$\\vec{a} \\times \\vec{b} = \\vec{0}$', '$|\\vec{a}| = |\\vec{b}|$', '$\\vec{a} + \\vec{b} = \\vec{0}$'], 1, '$|\\vec{a} \\times \\vec{b}| = |\\vec{a}||\\vec{b}|\\sin\\theta = 0 \\iff \\theta = 0^\\circ$ or $180^\\circ$.', K),
  mcq(M, 'Vectors: Angle', 'easy', 'If $|\\vec{a} \\cdot \\vec{b}| = |\\vec{a} \\times \\vec{b}|$ for non-zero vectors, the acute angle between them is:', ['$30^\\circ$', '$45^\\circ$', '$60^\\circ$', '$90^\\circ$'], 1, '$\\cos\\theta = \\sin\\theta \\Rightarrow \\tan\\theta = 1 \\Rightarrow \\theta = 45^\\circ$.', K),
  mcq(M, 'Vectors: Area of Triangle', 'medium', 'The area of a triangle with adjacent side vectors $\\vec{a}$ and $\\vec{b}$ is:', ['$|\\vec{a} \\times \\vec{b}|$', '$\\frac{1}{2}|\\vec{a} \\times \\vec{b}|$', '$\\vec{a} \\cdot \\vec{b}$', '$\\frac{1}{2}\\vec{a} \\cdot \\vec{b}$'], 1, 'Half the parallelogram area: $\\frac{1}{2}|\\vec{a} \\times \\vec{b}|$.', K),
  mcq(M, '3D Geometry: Direction Cosines', 'easy', 'If direction ratios of a line are $2, -1, -2$, its direction cosines are:', ['$\\frac{2}{3}, -\\frac{1}{3}, -\\frac{2}{3}$', '$\\frac{2}{9}, -\\frac{1}{9}, -\\frac{2}{9}$', '$2, -1, -2$', '$\\frac{1}{3}, \\frac{1}{3}, \\frac{1}{3}$'], 0, 'Divide by $\\sqrt{4 + 1 + 4} = 3 \\Rightarrow \\left(\\frac{2}{3}, -\\frac{1}{3}, -\\frac{2}{3}\\right)$.', K),
  mcq(M, '3D Geometry: Skew Lines', 'easy', 'Lines in three-dimensional space that are neither parallel nor intersecting are called:', ['Coplanar lines', 'Skew lines', 'Perpendicular lines', 'Concurrent lines'], 1, 'Non-coplanar lines that never meet are skew lines.', K),
  mcq(M, '3D Geometry: Intercept Form', 'easy', 'The $x, y, z$ intercepts cut off by the plane $2x + 3y + 4z = 12$ are respectively:', ['$6, 4, 3$', '$2, 3, 4$', '$12, 12, 12$', '$3, 4, 6$'], 0, 'Divide by $12$: $\\frac{x}{6} + \\frac{y}{4} + \\frac{z}{3} = 1$.', K),
  mcq(M, 'Linear Programming', 'easy', 'The feasible region of an LPP determined by linear inequalities is always a:', ['Concave polygon', 'Convex set', 'Circle', 'Hyperbola'], 1, 'The intersection of half-planes is always a convex set.', K),
  mcq(M, 'Probability: Conditional', 'easy', 'If $P(A) = 0.6$, $P(B) = 0.3$, and $P(A \\cap B) = 0.2$, then $P(A \\mid B)$ equals:', ['$\\frac{1}{3}$', '$\\frac{2}{3}$', '$\\frac{1}{2}$', '$\\frac{3}{5}$'], 1, '$P(A \\mid B) = \\frac{P(A \\cap B)}{P(B)} = \\frac{0.2}{0.3} = \\frac{2}{3}$.', K),
  mcq(M, 'Probability: Independent Events', 'easy', 'If $A$ and $B$ are independent events with $P(A) = 0.3$ and $P(B) = 0.4$, then $P(A \\cap B)$ is:', ['$0.12$', '$0.70$', '$0.58$', '$0.10$'], 0, 'Independence implies $P(A \\cap B) = P(A)P(B) = 0.3 \\times 0.4 = 0.12$.', K),
  mcq(M, 'Probability: Random Variable', 'easy', 'For any discrete probability distribution $\\{p_i\\}$, the sum $\\sum p_i$ must equal:', ['$0$', '$0.5$', '$1$', '$\\infty$'], 2, 'Total probability across all mutually exclusive exhaustive outcomes equals $1$.', K),
  mcq(M, 'Probability: Mean of Binomial', 'easy', 'The mean of a binomial distribution with parameters $n = 10$ and $p = 0.4$ is:', ['$2.4$', '$4$', '$6$', '$10$'], 1, 'Mean $\\mu = np = 10 \\times 0.4 = 4$.', K),
  mcq(M, 'Statistics: Variance', 'easy', 'If the variance of a dataset is $16$, its standard deviation is:', ['$2$', '$4$', '$8$', '$256$'], 1, 'Standard deviation $\\sigma = \\sqrt{\\text{Variance}} = \\sqrt{16} = 4$.', K),
];

export const KCET_2024_TEST: Test = buildFullPaperTest(
  {
    id: 'past-kcet-2024',
    name: 'KCET 2024 — Official PCM (Full 180-Q Paper)',
    examPreset: 'kcet',
    year: '2024',
    createdAtOffsetMs: 1000 * 60 * 60 * 24 * 8,
  },
  [...KCET_2024_PHYSICS, ...KCET_2024_CHEMISTRY, ...KCET_2024_MATH]
);

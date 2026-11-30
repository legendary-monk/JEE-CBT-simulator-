/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Test } from '../../types';
import { buildFullPaperTest, mcq, PaperQuestionInput } from './paperBuilder';
import { KCET_2023_PHYSICS } from './kcet2023Phy';
import { KCET_2023_CHEMISTRY } from './kcet2023Chem';

const M = 'Mathematics';
const K = { section: 'Section A', marks: 1 };

export const KCET_2023_MATH: PaperQuestionInput[] = [
  mcq(M, 'Sets', 'easy', 'If $A = \\{1, 2, 3, 4\\}$ and $B = \\{2, 4, 6\\}$, then $A \\cap B$ is:', ['$\\{1, 3\\}$', '$\\{2, 4\\}$', '$\\{6\\}$', '$\\{1, 2, 3, 4, 6\\}$'], 1, 'Common elements of $A$ and $B$ are $\\{2, 4\\}$.', K),
  mcq(M, 'Relations', 'easy', 'The number of relations from a set $A$ with $2$ elements to a set $B$ with $3$ elements is:', ['$6$', '$8$', '$32$', '$64$'], 3, '$|A \\times B| = 6$, so number of subsets (relations) $= 2^6 = 64$.', K),
  mcq(M, 'Functions', 'easy', 'A function $f : A \\to B$ is invertible if and only if $f$ is:', ['One-one only', 'Onto only', 'Both one-one and onto (bijective)', 'Constant'], 2, 'A function possesses a two-sided inverse iff it is a bijection.', K),
  mcq(M, 'Functions: Domain', 'easy', 'The range of the real function $f(x) = |x|$ is:', ['$\\mathbb{R}$', '$[0, \\infty)$', '$(0, \\infty)$', '$(-\\infty, 0]$'], 1, 'Absolute value is always non-negative, covering $[0, \\infty)$.', K),
  mcq(M, 'Inverse Trigonometry', 'easy', 'The principal value of $\\tan^{-1}(-1)$ is:', ['$\\frac{\\pi}{4}$', '$-\\frac{\\pi}{4}$', '$\\frac{3\\pi}{4}$', '$-\\frac{3\\pi}{4}$'], 1, 'Principal branch of $\\tan^{-1}x$ is $(-\\frac{\\pi}{2}, \\frac{\\pi}{2})$, so $\\tan^{-1}(-1) = -\\frac{\\pi}{4}$.', K),
  mcq(M, 'Inverse Trigonometry', 'easy', 'The value of $\\cos\\left(\\sec^{-1}x + \\csc^{-1}x\\right)$ for $|x| \\ge 1$ is:', ['$0$', '$1$', '$-1$', '$\\frac{1}{2}$'], 0, '$\\sec^{-1}x + \\csc^{-1}x = \\frac{\\pi}{2}$, and $\\cos(\\frac{\\pi}{2}) = 0$.', K),
  mcq(M, 'Trigonometry', 'easy', 'In radians, an angle of $150^\\circ$ is equal to:', ['$\\frac{2\\pi}{3}$', '$\\frac{3\\pi}{4}$', '$\\frac{5\\pi}{6}$', '$\\frac{7\\pi}{6}$'], 2, '$150 \\times \\frac{\\pi}{180} = \\frac{5\\pi}{6}$.', K),
  mcq(M, 'Complex Numbers', 'easy', 'The conjugate of the complex number $z = 5 - 3i$ is:', ['$-5 + 3i$', '$5 + 3i$', '$-5 - 3i$', '$3 - 5i$'], 1, 'Negate the imaginary part: $\\bar{z} = 5 + 3i$.', K),
  mcq(M, 'Linear Inequalities', 'easy', 'The solution of $2x + 5 \\le 11$ for natural numbers $x$ is:', ['$\\{1, 2, 3\\}$', '$\\{1, 2\\}$', '$\\{0, 1, 2, 3\\}$', '$\\{1, 2, 3, 4\\}$'], 0, '$2x \\le 6 \\Rightarrow x \\le 3$; natural numbers are $\\{1, 2, 3\\}$.', K),
  mcq(M, 'Permutations', 'easy', 'The value of $0!$ is:', ['$0$', '$1$', '$\\infty$', 'Undefined'], 1, 'By definition of empty product, $0! = 1$.', K),
  mcq(M, 'Combinations', 'easy', 'The number of ways to choose a committee of $3$ from $7$ people is:', ['$21$', '$35$', '$42$', '$210$'], 1, '${}^7C_3 = \\frac{7 \\times 6 \\times 5}{6} = 35$.', K),
  mcq(M, 'Binomial Theorem', 'easy', 'The sum of coefficients ${}^n C_0 + {}^n C_1 + \\cdots + {}^n C_n$ equals:', ['$n$', '$n^2$', '$2^n$', '$2^{n-1}$'], 2, 'Setting $x = 1$ in $(1 + x)^n$ gives $2^n$.', K),
  mcq(M, 'Sequences & Series', 'easy', 'The $n^{\\text{th}}$ term of a GP with first term $a = 3$ and common ratio $r = 2$ for $n = 5$ is:', ['$24$', '$48$', '$96$', '$32$'], 1, '$a_5 = ar^4 = 3 \\times 2^4 = 48$.', K),
  mcq(M, 'Straight Lines', 'easy', 'The $y$-intercept of the line $4x + 2y - 10 = 0$ is:', ['$2$', '$5$', '$-5$', '$10$'], 1, 'Set $x = 0$: $2y = 10 \\Rightarrow y = 5$.', K),
  mcq(M, 'Circles', 'easy', 'The centre of the circle $(x + 3)^2 + (y - 4)^2 = 16$ is:', ['$(3, -4)$', '$(-3, 4)$', '$(-3, -4)$', '$(3, 4)$'], 1, 'Standard form $(x - h)^2 + (y - k)^2 = r^2$ gives $(h, k) = (-3, 4)$.', K),
  mcq(M, 'Parabola', 'easy', 'The axis of symmetry of the parabola $x^2 = -16y$ is the:', ['$x$-axis', '$y$-axis', 'Line $y = x$', 'Line $x = 4$'], 1, '$x^2 = -4ay$ is symmetric about the $y$-axis (opening downward).', K),
  mcq(M, 'Ellipse', 'easy', 'For the ellipse $\\frac{x^2}{a^2} + \\frac{y^2}{b^2} = 1$ ($a > b$), its eccentricity $e$ always satisfies:', ['$e = 0$', '$0 < e < 1$', '$e = 1$', '$e > 1$'], 1, 'All non-circular ellipses have $0 < e < 1$.', K),
  mcq(M, 'Hyperbola', 'easy', 'The length of the conjugate axis of $\\frac{x^2}{9} - \\frac{y^2}{25} = 1$ is:', ['$5$', '$6$', '$10$', '$25$'], 2, '$b = 5 \\Rightarrow$ conjugate axis $= 2b = 10$.', K),
  mcq(M, 'Matrices: Identity', 'easy', 'For any square matrix $A$ of order $n$ and identity matrix $I_n$, $A \\cdot I_n$ equals:', ['$0$', '$I_n$', '$A$', '$A^2$'], 2, 'The identity matrix is the multiplicative identity: $AI = IA = A$.', K),
  mcq(M, 'Matrices: Addition', 'easy', 'If $A = \\begin{pmatrix} 1 & 2 \\\\ 3 & 4 \\end{pmatrix}$ and $B = \\begin{pmatrix} 4 & 3 \\\\ 2 & 1 \\end{pmatrix}$, then $A + B$ has trace:', ['$5$', '$8$', '$10$', '$12$'], 2, 'Diagonal entries of $A + B$ are $1+4 = 5$ and $4+1 = 5$; trace $= 10$.', K),
  mcq(M, 'Matrices: Symmetric', 'easy', 'For any square matrix $A$ with real entries, the matrix $A + A^T$ is always:', ['Skew-symmetric', 'Symmetric', 'Zero matrix', 'Identity matrix'], 1, '$(A + A^T)^T = A^T + A = A + A^T$.', K),
  mcq(M, 'Matrices: Inverse Product', 'easy', 'If $A$ and $B$ are invertible matrices of the same order, then $(AB)^{-1}$ equals:', ['$A^{-1} B^{-1}$', '$B^{-1} A^{-1}$', '$AB$', '$BA$'], 1, 'Reversal law of inverses: $(AB)^{-1} = B^{-1} A^{-1}$.', K),
  mcq(M, 'Determinants', 'easy', 'Evaluate $\\begin{vmatrix} 5 & 2 \\\\ 3 & 4 \\end{vmatrix}$:', ['$14$', '$26$', '$10$', '$-14$'], 0, '$5(4) - 2(3) = 20 - 6 = 14$.', K),
  mcq(M, 'Determinants: Scaling', 'easy', 'If $A$ is a $2 \\times 2$ matrix with $|A| = 7$, then $|2A|$ equals:', ['$14$', '$28$', '$49$', '$56$'], 1, '$|2A| = 2^2 |A| = 4 \\times 7 = 28$.', K),
  mcq(M, 'Determinants: Singular Matrix', 'easy', 'For what value of $k$ is the matrix $\\begin{pmatrix} k & 2 \\\\ 6 & 3 \\end{pmatrix}$ singular?', ['$2$', '$3$', '$4$', '$6$'], 2, 'Singular iff $3k - 12 = 0 \\Rightarrow k = 4$.', K),
  mcq(M, 'Limits', 'easy', 'Evaluate $\\lim_{x \\to 1} \\frac{x^3 - 1}{x - 1}$:', ['$1$', '$2$', '$3$', '$0$'], 2, 'Factor $(x-1)(x^2+x+1)/(x-1) \\to 1+1+1 = 3$.', K),
  mcq(M, 'Continuity', 'easy', 'Every differentiable function at a point $x = c$ is necessarily:', ['Constant near $c$', 'Continuous at $c$', 'Monotonic at $c$', 'Linear at $c$'], 1, 'Differentiability always implies continuity (converse is not always true).', K),
  mcq(M, 'Differentiation', 'easy', 'The derivative of $\\cos(\\sqrt{x})$ with respect to $x$ ($x > 0$) is:', ['$-\\sin(\\sqrt{x})$', '$-\\frac{\\sin(\\sqrt{x})}{2\\sqrt{x}}$', '$\\frac{\\sin(\\sqrt{x})}{2\\sqrt{x}}$', '$-\\frac{\\cos(\\sqrt{x})}{2\\sqrt{x}}$'], 1, 'Chain rule: $-\\sin(\\sqrt{x}) \\cdot \\frac{1}{2\\sqrt{x}}$.', K),
  mcq(M, 'Differentiation: Logarithm', 'easy', 'The derivative of $\\ln(5x)$ with respect to $x$ ($x > 0$) is:', ['$\\frac{5}{x}$', '$\\frac{1}{x}$', '$\\frac{1}{5x}$', '$5\\ln x$'], 1, '$\\ln(5x) = \\ln 5 + \\ln x \\Rightarrow \\frac{d}{dx} = \\frac{1}{x}$.', K),
  mcq(M, 'Differentiation: Inverse Trig', 'easy', 'The derivative of $\\sin^{-1}(x)$ with respect to $x$ ($|x| < 1$) is:', ['$\\frac{1}{\\sqrt{1 - x^2}}$', '$-\\frac{1}{\\sqrt{1 - x^2}}$', '$\\frac{1}{1 + x^2}$', '$\\frac{1}{x\\sqrt{x^2 - 1}}$'], 0, 'Standard derivative: $\\frac{d}{dx}(\\sin^{-1}x) = \\frac{1}{\\sqrt{1 - x^2}}$.', K),
  mcq(M, 'Differentiation: Higher Order', 'easy', 'If $y = e^{3x}$, then $\\frac{d^2 y}{dx^2}$ is:', ['$3e^{3x}$', '$6e^{3x}$', '$9e^{3x}$', '$e^{3x}$'], 2, '$y\' = 3e^{3x}$, $y\'\' = 9e^{3x}$.', K),
  mcq(M, 'Application of Derivatives: Rate', 'easy', 'The radius of a circle is increasing at $3\\text{ cm/s}$. The rate at which its circumference is increasing is:', ['$3\\pi\\text{ cm/s}$', '$6\\pi\\text{ cm/s}$', '$9\\pi\\text{ cm/s}$', '$12\\pi\\text{ cm/s}$'], 1, '$C = 2\\pi r \\Rightarrow \\frac{dC}{dt} = 2\\pi(3) = 6\\pi\\text{ cm/s}$.', K),
  mcq(M, 'Application of Derivatives: Critical Points', 'easy', 'The stationary point of $f(x) = x^2 - 8x + 15$ occurs at:', ['$x = 2$', '$x = 4$', '$x = 8$', '$x = -4$'], 1, '$f\'(x) = 2x - 8 = 0 \\Rightarrow x = 4$.', K),
  mcq(M, 'Application of Derivatives: Maximum', 'easy', 'The maximum value of $f(x) = \\sin x + \\cos x$ is:', ['$1$', '$\\sqrt{2}$', '$2$', '$\\frac{1}{\\sqrt{2}}$'], 1, '$\\sin x + \\cos x = \\sqrt{2}\\sin(x + \\pi/4) \\le \\sqrt{2}$.', K),
  mcq(M, 'Application of Derivatives: Tangent', 'easy', 'The tangent to the curve $y = x^2$ is parallel to the $x$-axis at the point:', ['$(0, 0)$', '$(1, 1)$', '$(2, 4)$', '$(-1, 1)$'], 0, 'Horizontal tangent requires $y\' = 2x = 0 \\Rightarrow x = 0 \\Rightarrow (0, 0)$.', K),
  mcq(M, 'Indefinite Integration', 'easy', '$\\int \\cos(4x)\\,dx$ equals:', ['$\\sin(4x) + C$', '$\\frac{1}{4}\\sin(4x) + C$', '$-\\frac{1}{4}\\sin(4x) + C$', '$4\\sin(4x) + C$'], 1, 'Antiderivative of $\\cos(kx)$ is $\\frac{1}{k}\\sin(kx) + C$.', K),
  mcq(M, 'Indefinite Integration', 'easy', '$\\int \\frac{1}{x}\\,dx$ ($x \\neq 0$) equals:', ['$-\\frac{1}{x^2} + C$', '$\\ln|x| + C$', '$e^x + C$', '$x^0 + C$'], 1, 'Standard antiderivative: $\\ln|x| + C$.', K),
  mcq(M, 'Indefinite Integration', 'easy', '$\\int \\sec x \\tan x\\,dx$ equals:', ['$\\sec x + C$', '$\\tan x + C$', '$\\sec^2 x + C$', '$\\csc x + C$'], 0, 'Since $\\frac{d}{dx}(\\sec x) = \\sec x \\tan x$.', K),
  mcq(M, 'Indefinite Integration: e^x Form', 'medium', '$\\int e^x\\left(\\frac{1}{x} - \\frac{1}{x^2}\\right)\\,dx$ equals:', ['$e^x \\ln x + C$', '$\\frac{e^x}{x} + C$', '$-\\frac{e^x}{x} + C$', '$\\frac{e^x}{x^2} + C$'], 1, 'Let $f(x) = \\frac{1}{x}$; then $f\'(x) = -\\frac{1}{x^2}$, so integral $= e^x f(x) + C = \\frac{e^x}{x} + C$.', K),
  mcq(M, 'Definite Integration', 'easy', 'Evaluate $\\int_{0}^{2} 3x^2\\,dx$:', ['$4$', '$6$', '$8$', '$12$'], 2, '$[x^3]_0^2 = 8 - 0 = 8$.', K),
  mcq(M, 'Definite Integration', 'easy', 'Evaluate $\\int_{0}^{1} e^x\\,dx$:', ['$e$', '$e - 1$', '$e + 1$', '$1$'], 1, '$[e^x]_0^1 = e^1 - e^0 = e - 1$.', K),
  mcq(M, 'Definite Integration: Symmetry', 'easy', 'Evaluate $\\int_{-3}^{3} x^3\\,dx$:', ['$0$', '$\\frac{81}{2}$', '$81$', '$27$'], 0, '$x^3$ is odd over symmetric bounds $[-3, 3]$, giving $0$.', K),
  mcq(M, 'Application of Integrals', 'easy', 'The area enclosed by $y = 2x$, the $x$-axis, and $x = 3$ is:', ['$6$', '$9$', '$12$', '$18$'], 1, '$\\int_0^3 2x\\,dx = [x^2]_0^3 = 9$.', K),
  mcq(M, 'Application of Integrals', 'easy', 'The area under $y = \\cos x$ from $x = 0$ to $x = \\frac{\\pi}{2}$ is:', ['$0$', '$1$', '$2$', '$\\frac{\\pi}{2}$'], 1, '$\\int_0^{\\pi/2} \\cos x\\,dx = [\\sin x]_0^{\\pi/2} = 1$.', K),
  mcq(M, 'Differential Equations', 'easy', 'The order of the differential equation $2x^2 \\frac{d^2 y}{dx^2} - 3\\frac{dy}{dx} + y = 0$ is:', ['$0$', '$1$', '$2$', '$3$'], 2, 'Highest derivative present is the second derivative ($d^2y/dx^2$).', K),
  mcq(M, 'Differential Equations', 'easy', 'The number of arbitrary constants in a particular solution of a $3^{\\text{rd}}$-order differential equation is:', ['$3$', '$2$', '$1$', '$0$'], 3, 'A particular solution has all arbitrary constants fixed to specific values, leaving $0$ constants.', K),
  mcq(M, 'Differential Equations: Integrating Factor', 'medium', 'The integrating factor of $\\frac{dy}{dx} - y = \\cos x$ is:', ['$e^x$', '$e^{-x}$', '$\\sin x$', '$-e^x$'], 1, '$\\text{IF} = e^{\\int (-1)\\,dx} = e^{-x}$.', K),
  mcq(M, 'Vectors: Unit Vector', 'easy', 'A vector of magnitude $5$ in the direction of $\\hat{i}$ is:', ['$5\\hat{i}$', '$\\frac{\\hat{i}}{5}$', '$5(\\hat{i}+\\hat{j})$', '$\\sqrt{5}\\hat{i}$'], 0, 'Multiply unit vector $\\hat{i}$ by scalar $5$: $5\\hat{i}$.', K),
  mcq(M, 'Vectors: Dot Product', 'easy', 'For any vector $\\vec{a}$, the dot product $\\vec{a} \\cdot \\vec{a}$ equals:', ['$0$', '$|\\vec{a}|$', '$|\\vec{a}|^2$', '$2|\\vec{a}|$'], 2, '$\\vec{a} \\cdot \\vec{a} = |\\vec{a}|^2 \\cos 0^\\circ = |\\vec{a}|^2$.', K),
  mcq(M, 'Vectors: Cross Product', 'easy', 'For any vector $\\vec{a}$, the cross product $\\vec{a} \\times \\vec{a}$ equals:', ['$|\\vec{a}|^2$', '$\\vec{0}$', '$1$', '$2\\vec{a}$'], 1, '$\\sin 0^\\circ = 0$, so every vector crossed with itself is the zero vector $\\vec{0}$.', K),
  mcq(M, 'Vectors: Orthogonality', 'easy', 'If $\\vec{a} = 2\\hat{i} + \\lambda\\hat{j} + \\hat{k}$ and $\\vec{b} = \\hat{i} - 2\\hat{j} + 3\\hat{k}$ are perpendicular, then $\\lambda$ is:', ['$2.5$', '$2$', '$3$', '$-2.5$'], 0, '$2(1) + \\lambda(-2) + 1(3) = 0 \\Rightarrow 2\\lambda = 5 \\Rightarrow \\lambda = 2.5$.', K),
  mcq(M, '3D Geometry: Direction Cosines', 'easy', 'For any line in space with direction cosines $l, m, n$, the sum $l^2 + m^2 + n^2$ always equals:', ['$0$', '$1$', '$2$', '$3$'], 1, 'Fundamental identity of direction cosines: $l^2 + m^2 + n^2 = 1$.', K),
  mcq(M, '3D Geometry: Parallel Lines', 'easy', 'Two lines with direction ratios $(a_1, b_1, c_1)$ and $(a_2, b_2, c_2)$ are perpendicular if:', ['$a_1 a_2 + b_1 b_2 + c_1 c_2 = 0$', '$\\frac{a_1}{a_2} = \\frac{b_1}{b_2} = \\frac{c_1}{c_2}$', '$a_1 + b_1 + c_1 = 0$', '$a_1 a_2 + b_1 b_2 + c_1 c_2 = 1$'], 0, 'Dot product of direction vectors vanishes when lines are perpendicular.', K),
  mcq(M, '3D Geometry: Distance', 'easy', 'The perpendicular distance of the point $(3, 4, 5)$ from the $xy$-plane ($z = 0$) is:', ['$3$', '$4$', '$5$', '$\\sqrt{50}$'], 2, 'Distance to the $z = 0$ plane is $|z| = 5$.', K),
  mcq(M, 'Linear Programming', 'easy', 'In LPP, the linear function $Z = ax + by$ which is to be maximized or minimized is called the:', ['Constraint', 'Objective function', 'Feasible solution', 'Decision variable'], 1, '$Z = ax + by$ is the objective function.', K),
  mcq(M, 'Probability: Basic', 'easy', 'When a fair six-sided die is rolled once, the probability of getting an even prime number is:', ['$\\frac{1}{6}$', '$\\frac{1}{3}$', '$\\frac{1}{2}$', '$\\frac{2}{3}$'], 0, 'Only $2$ is an even prime out of $\\{1,2,3,4,5,6\\} \\Rightarrow P = \\frac{1}{6}$.', K),
  mcq(M, 'Probability: Addition Rule', 'easy', 'If $A$ and $B$ are mutually exclusive events with $P(A) = 0.25$ and $P(B) = 0.35$, then $P(A \\cup B)$ is:', ['$0.50$', '$0.60$', '$0.70$', '$0.0875$'], 1, 'Mutually exclusive means $P(A \\cap B) = 0 \\Rightarrow P(A \\cup B) = 0.25 + 0.35 = 0.60$.', K),
  mcq(M, 'Probability: Conditional', 'easy', 'If $P(A) = 0.5$ and $P(B) = 0$, then $P(A \\mid B)$ is:', ['$0$', '$0.5$', '$1$', 'Not defined'], 3, '$P(A \\mid B) = P(A \\cap B)/P(B)$ requires $P(B) > 0$, so it is undefined.', K),
  mcq(M, 'Probability: Binomial Variance', 'easy', 'For a binomial distribution with $n = 20$ and $p = 0.5$, the variance $npq$ is:', ['$5$', '$10$', '$15$', '$20$'], 0, '$q = 1 - p = 0.5$; variance $= npq = 20 \\times 0.5 \\times 0.5 = 5$.', K),
  mcq(M, 'Statistics', 'easy', 'The mode of the observations $4, 7, 2, 7, 9, 4, 7, 5$ is:', ['$4$', '$5$', '$7$', '$9$'], 2, 'The value $7$ occurs with the highest frequency ($3$ times).', K),
];

export const KCET_2023_TEST: Test = buildFullPaperTest(
  {
    id: 'past-kcet-2023',
    name: 'KCET 2023 — Official PCM (Full 180-Q Paper)',
    examPreset: 'kcet',
    year: '2023',
    createdAtOffsetMs: 1000 * 60 * 60 * 24 * 7,
  },
  [...KCET_2023_PHYSICS, ...KCET_2023_CHEMISTRY, ...KCET_2023_MATH]
);

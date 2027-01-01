/* Original worked examples for /practice/spot-the-error/.
 * Each item has one first false step. Later steps may follow from that step.
 * Steps use $...$ and $$...$$ for KaTeX. Do not copy these from a textbook.
 */
(function (root) {
  "use strict";

  var problems = [
    {
      id: "cancel-without-zero",
      title: "A cancelled factor that hid a root",
      topic: "Algebra",
      prompt: "A student solves $x^{2}=5x$ and reports one root.",
      steps: [
        "Start with $x^{2}=5x$.",
        "Divide both sides by $x$, obtaining $x=5$.",
        "The only solution is $x=5$."
      ],
      errorIndex: 1,
      hints: [
        "Ask whether every real $x$ is allowed in that division.",
        "The illegal step is the division by $x$.",
        "Check $x=0$ in the original equation."
      ],
      explanation: "Dividing by $x$ assumes $x\\neq 0$. The number $0$ satisfies $0=0$, so it is a second root. The safe rewrite is $x^{2}-5x=0$, then $x(x-5)=0$.",
      counterexample: "At $x=0$, both sides of $x^{2}=5x$ equal $0$. The reported solution set $\\{5\\}$ is incomplete.",
      calculator: { href: "../../calculators/quadratic-formula.html", label: "Quadratic formula calculator" }
    },
    {
      id: "square-root-square",
      title: "A square root that dropped the absolute value",
      topic: "Algebra",
      prompt: "A student simplifies $\\sqrt{x^{2}}$ for every real $x$.",
      steps: [
        "$\\sqrt{x^{2}}$ means the nonnegative square root of $x^{2}$.",
        "For every real $x$, $x^{2}\\ge 0$, so the square root is defined.",
        "Therefore $\\sqrt{x^{2}}=x$ for every real $x$."
      ],
      errorIndex: 2,
      hints: [
        "The output of a square root cannot be negative.",
        "The last line treats a negative input as if it stayed negative.",
        "Try $x=-4$."
      ],
      explanation: "The identity is $\\sqrt{x^{2}}=|x|$. When $x\\ge 0$ this equals $x$. When $x<0$ it equals $-x$.",
      counterexample: "If $x=-4$, then $\\sqrt{16}=4$, which is not $-4$.",
      calculator: { href: "../../calculators/quadratic-formula.html", label: "Quadratic formula calculator" }
    },
    {
      id: "hole-limit-missing",
      title: "A hole treated as a missing limit",
      topic: "Limits",
      prompt: "A student evaluates $\\lim_{x\\to 3}\\dfrac{x^{2}-9}{x-3}$.",
      steps: [
        "The formula is undefined at $x=3$, because the denominator is $0$.",
        "For $x\\neq 3$, $\\dfrac{x^{2}-9}{x-3}=\\dfrac{(x-3)(x+3)}{x-3}=x+3$.",
        "The original function is undefined at $3$, so the limit does not exist."
      ],
      errorIndex: 2,
      hints: [
        "A limit asks about nearby values, not about the value at the point.",
        "The cancelled formula $x+3$ is continuous at $3$.",
        "Nearby values approach $6$."
      ],
      explanation: "After cancelling, the nearby values are those of $x+3$. So the limit is $6$, even though the original formula has a hole at $x=3$.",
      counterexample: "At $x=3.001$, the original quotient equals $6.001$. At $x=2.999$, it equals $5.999$. The values settle at $6$.",
      calculator: { href: "../../calculators/limit-estimator.html", label: "Numerical limit estimator" }
    },
    {
      id: "infinity-minus-infinity",
      title: "An infinity minus infinity split",
      topic: "Limits",
      prompt: "A student evaluates $\\lim_{x\\to\\infty}\\bigl(\\sqrt{x^{2}+x}-x\\bigr)$.",
      steps: [
        "As $x\\to\\infty$, both $\\sqrt{x^{2}+x}$ and $x$ tend to $\\infty$.",
        "Split the limit: $\\lim\\sqrt{x^{2}+x}-\\lim x=\\infty-\\infty$.",
        "The difference of two infinite limits is $0$, so the original limit is $0$."
      ],
      errorIndex: 1,
      hints: [
        "The algebra of limits needs each piece to have a finite limit.",
        "The split in the second line is the first illegal move.",
        "Rationalize $\\sqrt{x^{2}+x}-x$ and compare with $1/2$."
      ],
      explanation: "You may not subtract two infinite limits. Rationalizing gives $\\dfrac{x}{\\sqrt{x^{2}+x}+x}=\\dfrac{1}{\\sqrt{1+1/x}+1}$, which tends to $1/2$.",
      counterexample: "At $x=100$, $\\sqrt{10000+100}-100=\\sqrt{10100}-100\\approx 0.4988$, already near $1/2$ and not near $0$.",
      calculator: { href: "../../calculators/limit-estimator.html", label: "Numerical limit estimator" }
    },
    {
      id: "iterated-limits-swapped",
      title: "Iterated limits treated as interchangeable",
      topic: "Limits",
      prompt: "A student studies $x^{y}$ as $(x,y)\\to(0^{+},0^{+})$.",
      steps: [
        "Fix $x>0$. Then $x^{y}\\to 1$ as $y\\to 0^{+}$.",
        "Then let $x\\to 0^{+}$. The iterated limit is $1$.",
        "Fix $y>0$. Then $x^{y}\\to 0$ as $x\\to 0^{+}$.",
        "Then let $y\\to 0^{+}$. The other iterated limit is $0$.",
        "Iterated limits of a function of two variables may be swapped, so $1=0$."
      ],
      errorIndex: 4,
      hints: [
        "The first four lines compute two different orders of limits.",
        "The last line is the claim that needs a theorem, and the theorem is missing.",
        "The two iterated limits disagree, so the joint limit cannot exist."
      ],
      explanation: "Steps 1 through 4 are ordinary one variable limits. The mistake is treating the two orders as automatically equal. They are not equal here, so the two variable limit as $(x,y)\\to(0^{+},0^{+})$ does not exist.",
      counterexample: "Along $y=0^{+}$ with $x=0.01$, $0.01^{0.001}\\approx 0.995$. Along $x=0^{+}$ with $y=0.01$, $0.001^{0.01}\\approx 0.933$ is already smaller, and $x^{y}\\to 0$ if $y$ stays fixed and positive while $x\\to 0^{+}$.",
      calculator: { href: "../../calculators/limit-estimator.html", label: "Numerical limit estimator" }
    },
    {
      id: "product-of-derivatives",
      title: "A product differentiated as a product of derivatives",
      topic: "Derivatives",
      prompt: "A student differentiates $f(x)=x^{2}\\sin x$.",
      steps: [
        "The product rule says $(uv)'=u'v+uv'$.",
        "Take $u=x^{2}$ and $v=\\sin x$, so $u'=2x$ and $v'=\\cos x$.",
        "Then $f'(x)=(2x)(\\cos x)=2x\\cos x$."
      ],
      errorIndex: 2,
      hints: [
        "The first two lines name the right rule and the right derivatives.",
        "The last line multiplies $u'$ and $v'$ and drops both mixed terms.",
        "The correct derivative is $2x\\sin x+x^{2}\\cos x$."
      ],
      explanation: "The product rule adds two products: $u'v+uv'$. Here that is $2x\\sin x+x^{2}\\cos x$. Multiplying the two derivatives is a different, false rule.",
      counterexample: "At $x=\\pi/2$, the false formula gives $2\\cdot(\\pi/2)\\cdot 0=0$. The true derivative is $2\\cdot(\\pi/2)\\cdot 1+(\\pi/2)^{2}\\cdot 0=\\pi$.",
      calculator: { href: "../../calculators/numerical-derivative.html", label: "Numerical derivative calculator" }
    },
    {
      id: "chain-rule-missing-inner",
      title: "A chain rule that forgot the inner derivative",
      topic: "Derivatives",
      prompt: "A student differentiates $(3x+1)^{4}$.",
      steps: [
        "The outer function is $u^{4}$, whose derivative is $4u^{3}$.",
        "Substitute $u=3x+1$, obtaining $4(3x+1)^{3}$.",
        "The derivative of $(3x+1)^{4}$ is $4(3x+1)^{3}$."
      ],
      errorIndex: 1,
      hints: [
        "The outer derivative is written correctly.",
        "The inner function $3x+1$ still has to be differentiated.",
        "The missing factor is $3$, so the derivative is $12(3x+1)^{3}$."
      ],
      explanation: "The chain rule multiplies by the derivative of the inside. The inside derivative is $3$, so the result is $12(3x+1)^{3}$. Stopping at $4(3x+1)^{3}$ is the first mistake.",
      counterexample: "At $x=0$, the false derivative is $4$. Expanding $(3x+1)^{4}=81x^{4}+108x^{3}+54x^{2}+12x+1$ gives derivative $12$ at $x=0$.",
      calculator: { href: "../../calculators/numerical-derivative.html", label: "Numerical derivative calculator" }
    },
    {
      id: "lhopital-not-indeterminate",
      title: "L'Hopital used on a determinate quotient",
      topic: "Derivatives",
      prompt: "A student evaluates $\\lim_{x\\to 0}\\dfrac{\\cos x}{x+1}$.",
      steps: [
        "Substitute $x=0$: the numerator is $1$ and the denominator is $1$.",
        "The quotient of the derivatives is $\\dfrac{-\\sin x}{1}$.",
        "Therefore the original limit equals $\\lim_{x\\to 0}(-\\sin x)=0$."
      ],
      errorIndex: 1,
      hints: [
        "L'Hopital's rule needs an indeterminate form such as $0/0$ or $\\infty/\\infty$.",
        "The substitution already shows a determinate value.",
        "The limit is $1$, not $0$."
      ],
      explanation: "The function $\\cos x/(x+1)$ is continuous at $0$ and equals $1$ there. L'Hopital's rule does not apply to the form $1/1$. Differentiating anyway produces a different limit.",
      counterexample: "At $x=0.01$, $\\cos(0.01)/1.01\\approx 0.990$, near $1$ and not near $0$.",
      calculator: { href: "../../calculators/limit-estimator.html", label: "Numerical limit estimator" }
    },
    {
      id: "related-rates-frozen",
      title: "Related rates after the instant was frozen",
      topic: "Derivatives",
      prompt: "A $5$ metre ladder leans on a wall. The base is $3$ metres from the wall and sliding away at $1$ metre per second. A student finds how fast the top is moving.",
      steps: [
        "The relation is $x^{2}+y^{2}=25$. At this instant $x=3$, so $y=4$.",
        "Substitute the instant values first: $9+16=25$.",
        "Differentiate both sides of $9+16=25$, obtaining $0=0$.",
        "Therefore the top of the ladder is not moving."
      ],
      errorIndex: 1,
      hints: [
        "The lengths $x$ and $y$ change with time. The instant values come after differentiation.",
        "Substituting $3$ and $4$ before differentiating is the first mistake.",
        "From $2x x'+2y y'=0$ with $x'=1$, one finds $y'=-3/4$."
      ],
      explanation: "Differentiate the identity $x(t)^{2}+y(t)^{2}=25$ first: $2x x'+2y y'=0$. Then insert $x=3$, $y=4$, and $x'=1$ to get $y'=-3/4$ metres per second. Freezing $x$ and $y$ first turns the relation into a constant equation with no rates left.",
      counterexample: "If the top were not moving, $y$ would stay $4$ while $x$ increased past $3$, and $x^{2}+y^{2}$ would exceed $25$. The ladder length would change.",
      calculator: { href: "../../calculators/numerical-derivative.html", label: "Numerical derivative calculator" }
    },
    {
      id: "substitution-old-limits",
      title: "A substitution that kept the old limits",
      topic: "Integrals",
      prompt: "A student evaluates $\\int_{0}^{1}2x(x^{2}+1)^{3}\\,dx$ with $u=x^{2}+1$.",
      steps: [
        "If $u=x^{2}+1$, then $du=2x\\,dx$.",
        "When $x=0$, $u=1$. When $x=1$, $u=2$.",
        "The integral becomes $\\int_{0}^{1}u^{3}\\,du$.",
        "That equals $\\bigl[u^{4}/4\\bigr]_{0}^{1}=1/4$."
      ],
      errorIndex: 2,
      hints: [
        "The differential and the endpoint values of $u$ are correct.",
        "The new integral must use the new endpoints $1$ and $2$.",
        "The correct value is $15/4$."
      ],
      explanation: "After $u=x^{2}+1$, the definite integral is $\\int_{1}^{2}u^{3}\\,du=(16-1)/4=15/4$. Keeping the limits $0$ and $1$ mixes the old variable with the new one.",
      counterexample: "The integrand $2x(x^{2}+1)^{3}$ is at least $2x$ on $[0,1]$, and $\\int_{0}^{1}2x\\,dx=1$. A value $1/4$ is already too small.",
      calculator: { href: "../../calculators/integral-riemann.html", label: "Riemann sum calculator" }
    },
    {
      id: "improper-across-zero",
      title: "An antiderivative evaluated across a singularity",
      topic: "Integrals",
      prompt: "A student evaluates $\\int_{-1}^{1}x^{-2}\\,dx$.",
      steps: [
        "An antiderivative of $x^{-2}$ is $-1/x$.",
        "Evaluate from $-1$ to $1$: $-1/1-\\bigl(-1/(-1)\\bigr)=-1-1=-2$.",
        "The definite integral equals $-2$."
      ],
      errorIndex: 1,
      hints: [
        "The antiderivative formula is fine on an interval that avoids $0$.",
        "The evaluation treats $[-1,1]$ as if $x^{-2}$ were continuous there.",
        "The integrand is positive, so a negative answer cannot be right. The improper integral diverges."
      ],
      explanation: "The function $x^{-2}$ blows up at $0$, which lies inside $[-1,1]$. The fundamental theorem needs a continuous integrand, or a careful improper split. Each side $\\int_{-1}^{0}$ and $\\int_{0}^{1}$ diverges to $+\\infty$.",
      counterexample: "On $[1/2,1]$, $x^{-2}\\ge 1$, so the integral is at least $1/2$. On $[1/n,1]$, the integral is $n-1$, which grows without bound.",
      calculator: { href: "../../calculators/integral-riemann.html", label: "Riemann sum calculator" }
    },
    {
      id: "p-test-at-infinity",
      title: "A p test used with the wrong inequality",
      topic: "Integrals",
      prompt: "A student decides whether $\\int_{1}^{\\infty}x^{-1/2}\\,dx$ converges.",
      steps: [
        "This is a p integral with $p=1/2$.",
        "The p test says $\\int_{1}^{\\infty}x^{-p}\\,dx$ converges when $p<1$.",
        "Since $1/2<1$, the integral converges."
      ],
      errorIndex: 1,
      hints: [
        "There are two p tests: one at infinity, and one at a finite blow up.",
        "The inequality in the second line is the finite endpoint test, not the test at infinity.",
        "The antiderivative $2\\sqrt{x}$ tends to infinity."
      ],
      explanation: "At infinity, $\\int_{1}^{\\infty}x^{-p}\\,dx$ converges only for $p>1$. Here $p=1/2<1$, and $\\int_{1}^{b}x^{-1/2}\\,dx=2\\sqrt{b}-2\\to\\infty$.",
      counterexample: "From $1$ to $100$, the integral equals $2\\cdot 10-2=18$. From $1$ to $10000$, it equals $2\\cdot 100-2=198$. The values keep growing.",
      calculator: { href: "../../calculators/integral-riemann.html", label: "Riemann sum calculator" }
    },
    {
      id: "geometric-ratio-three",
      title: "A geometric series summed outside its radius",
      topic: "Series",
      prompt: "A student sums $1+3+9+27+\\cdots$.",
      steps: [
        "The series is geometric with first term $1$ and ratio $3$.",
        "An infinite geometric series sums to $a/(1-r)$ whenever $r\\neq 1$.",
        "The sum is $1/(1-3)=-1/2$."
      ],
      errorIndex: 1,
      hints: [
        "The first line identifies the series correctly.",
        "The closed form needs $|r|<1$, not merely $r\\neq 1$.",
        "Partial sums $1,4,13,40,\\ldots$ grow without bound."
      ],
      explanation: "The formula $a/(1-r)$ is the infinite sum only when $|r|<1$. For $r=3$ the terms do not tend to $0$, so the series diverges. A negative sum of positive terms is a warning that the formula was used outside its hypothesis.",
      counterexample: "The partial sum of the first $5$ terms is $1+3+9+27+81=121$, already far from $-1/2$.",
      calculator: { href: "../../calculators/sequence-series.html", label: "Arithmetic and geometric sequence calculator" }
    },
    {
      id: "ratio-test-silence",
      title: "Ratio test silence read as divergence",
      topic: "Series",
      prompt: "A student tests $\\sum_{n=1}^{\\infty}1/n^{2}$.",
      steps: [
        "The ratio of successive terms is $\\dfrac{n^{2}}{(n+1)^{2}}$, which tends to $1$.",
        "The ratio test gives no decision when that limit equals $1$.",
        "No decision means the series diverges."
      ],
      errorIndex: 2,
      hints: [
        "The first two lines state the ratio test correctly.",
        "Silence is not a verdict.",
        "This particular series converges, for instance by the integral test."
      ],
      explanation: "When the limit of successive absolute ratios is $1$, the ratio test is silent. Silence is neither convergence nor divergence. The series $\\sum 1/n^{2}$ converges, so reading silence as divergence is false both as a rule and in this example.",
      counterexample: "The partial sums of $\\sum 1/n^{2}$ increase and stay below $1+\\int_{1}^{\\infty}x^{-2}\\,dx=2$, so they converge.",
      calculator: { href: "../../calculators/sequence-series.html", label: "Arithmetic and geometric sequence calculator" }
    },
    {
      id: "terms-to-zero-converse",
      title: "A true series test used backwards",
      topic: "Series",
      prompt: "A student argues that the harmonic series converges.",
      steps: [
        "If $\\sum a_{n}$ converges, then $a_{n}\\to 0$.",
        "The harmonic terms satisfy $1/n\\to 0$.",
        "Therefore $\\sum_{n=1}^{\\infty}1/n$ converges."
      ],
      errorIndex: 2,
      hints: [
        "The first line is a true theorem.",
        "The third line uses the converse, which is not a theorem.",
        "The harmonic series is the standard counterexample to that converse."
      ],
      explanation: "Terms tending to $0$ is necessary for convergence and not sufficient. The harmonic partial sums grow like $\\ln n$ and diverge, even though $1/n\\to 0$.",
      counterexample: "The sum of terms from $n=1$ to $n=2^{k}$ is at least $1+k/2$. For $k=10$, that lower bound is $6$, and larger $k$ push it higher.",
      calculator: { href: "../../calculators/sequence-series.html", label: "Arithmetic and geometric sequence calculator" }
    },
    {
      id: "mvt-across-pole",
      title: "The mean value theorem across a pole",
      topic: "Proofs",
      prompt: "A student applies the mean value theorem to $f(x)=1/x$ on $[-1,1]$.",
      steps: [
        "The average slope is $\\bigl(f(1)-f(-1)\\bigr)/(1-(-1))=(1-(-1))/2=1$.",
        "The mean value theorem supplies $c$ in $(-1,1)$ with $f'(c)=1$.",
        "But $f'(x)=-1/x^{2}$ is never $1$, so the mean value theorem is false."
      ],
      errorIndex: 1,
      hints: [
        "The average slope arithmetic is fine.",
        "The theorem needs continuity on the closed interval and differentiability inside.",
        "The function $1/x$ is not continuous at $0$."
      ],
      explanation: "The mean value theorem does not apply, because $1/x$ is undefined at $0$. The failed search for $c$ shows that a hypothesis was missing. It does not refute the theorem.",
      counterexample: "Any candidate $c\\neq 0$ has $f'(c)=-1/c^{2}<0$, while the formal average slope computed from the endpoints is $1$. The mismatch comes from the break at $0$, not from a counterexample to a correctly stated theorem.",
      calculator: { href: "../../calculators/numerical-derivative.html", label: "Numerical derivative calculator" }
    },
    {
      id: "ivt-without-continuity",
      title: "The intermediate value theorem on a jump",
      topic: "Proofs",
      prompt: "Let $f(x)=1$ for $x<0$ and $f(x)=-1$ for $x\\ge 0$. A student looks for a root on $[-1,1]$.",
      steps: [
        "The endpoint values are $f(-1)=1$ and $f(1)=-1$, which have opposite signs.",
        "The intermediate value theorem therefore supplies a root in $(-1,1)$."
      ],
      errorIndex: 1,
      hints: [
        "Opposite endpoint signs are not enough by themselves.",
        "The theorem needs continuity on the closed interval.",
        "This function never takes the value $0$."
      ],
      explanation: "The intermediate value theorem requires continuity. This step function jumps from $1$ to $-1$ and never equals $0$. Opposite endpoint signs do not create a root without continuity.",
      counterexample: "For every $x$ in $[-1,1]$, $f(x)$ is either $1$ or $-1$. There is no root.",
      calculator: { href: "../../calculators/limit-estimator.html", label: "Numerical limit estimator" }
    },
    {
      id: "induction-false-base",
      title: "An induction with a false base case",
      topic: "Proofs",
      prompt: "A student claims $n^{2}>2^{n}$ for every integer $n\\ge 1$.",
      steps: [
        "Base case: for $n=1$, $1^{2}=1$ and $2^{1}=2$, and the inequality $1>2$ holds.",
        "Inductive step: assume $k^{2}>2^{k}$, then try to prove the claim for $k+1$.",
        "By induction, the inequality holds for every integer $n\\ge 1$."
      ],
      errorIndex: 0,
      hints: [
        "Read the first numerical comparison out loud.",
        "The base case is already false.",
        "The claim also fails at $n=1$ and at every $n\\ge 5$."
      ],
      explanation: "Induction needs a true base case. Here $1>2$ is false, so the argument never starts. The claimed inequality is also false: $5^{2}=25$ and $2^{5}=32$.",
      counterexample: "At $n=1$, $1>2$ fails. At $n=5$, $25>32$ fails.",
      calculator: { href: "../../calculators/sequence-series.html", label: "Arithmetic and geometric sequence calculator" }
    },
    {
      id: "eigen-sign-error",
      title: "An eigenvector with the wrong sign",
      topic: "Linear algebra",
      prompt: "A student finds an eigenvector of $A=\\begin{pmatrix}3&1\\\\0&2\\end{pmatrix}$ for $\\lambda=2$.",
      steps: [
        "The matrix is triangular, so the eigenvalues are the diagonal entries $3$ and $2$.",
        "For $\\lambda=2$, $A-2I=\\begin{pmatrix}1&1\\\\0&0\\end{pmatrix}$.",
        "The first row says $x+y=0$, so $y=x$ and an eigenvector is $(1,1)$."
      ],
      errorIndex: 2,
      hints: [
        "The shifted matrix in the second line is correct.",
        "Solve $x+y=0$ for $y$.",
        "Check $A(1,1)$ against $2(1,1)$."
      ],
      explanation: "The equation $x+y=0$ means $y=-x$, so an eigenvector is $(1,-1)$. The vector $(1,1)$ satisfies $x+y=2\\neq 0$.",
      counterexample: "$A(1,1)=(4,2)$, while $2(1,1)=(2,2)$. Those are not equal. By contrast, $A(1,-1)=(2,-2)=2(1,-1)$.",
      calculator: { href: "../../calculators/eigenvalue-2x2.html", label: "2 by 2 eigenvalue calculator" }
    },
    {
      id: "zero-eigenvector",
      title: "The zero vector counted as an eigenvector",
      topic: "Linear algebra",
      prompt: "A student lists eigenvectors of a square matrix $A$.",
      steps: [
        "For every scalar $\\lambda$, $A\\mathbf{0}=\\lambda\\mathbf{0}$.",
        "Therefore $\\mathbf{0}$ is an eigenvector for every eigenvalue of $A$."
      ],
      errorIndex: 1,
      hints: [
        "The first line is true for every matrix.",
        "The definition of eigenvector adds a second requirement.",
        "An eigenvector must be nonzero."
      ],
      explanation: "The equation $Av=\\lambda v$ holds for $v=\\mathbf{0}$ and every $\\lambda$, which is why the definition excludes the zero vector. An eigenvector is a nonzero vector.",
      counterexample: "If $\\mathbf{0}$ counted as an eigenvector, every scalar would be an eigenvalue of every matrix, and the characteristic polynomial would stop meaning anything.",
      calculator: { href: "../../calculators/eigenvalue-2x2.html", label: "2 by 2 eigenvalue calculator" }
    },
    {
      id: "det-of-sum",
      title: "A determinant split across a sum",
      topic: "Linear algebra",
      prompt: "A student computes $\\det(A+B)$ for $A=B=I_{2}$.",
      steps: [
        "Both determinants equal $1$, because $A$ and $B$ are identity matrices.",
        "Determinants respect addition, so $\\det(A+B)=\\det A+\\det B=2$."
      ],
      errorIndex: 1,
      hints: [
        "Compute $A+B$ first.",
        "The second line invents a linearity rule that determinants do not have.",
        "$A+B=2I_{2}$, whose determinant is $4$."
      ],
      explanation: "Determinants multiply under matrix products, not under sums. Here $A+B=\\begin{pmatrix}2&0\\\\0&2\\end{pmatrix}$, and the determinant is $4$, not $2$.",
      counterexample: "The columns of $2I_{2}$ span a square of area $4$. The false rule predicts area $2$.",
      calculator: { href: "../../calculators/matrix-2x2.html", label: "2 by 2 matrix calculator" }
    },
    {
      id: "matrix-product-commutes",
      title: "Matrix multiplication treated as commutative",
      topic: "Linear algebra",
      prompt: "Let $A=\\begin{pmatrix}1&1\\\\0&1\\end{pmatrix}$ and $B=\\begin{pmatrix}1&0\\\\1&1\\end{pmatrix}$. A student compares $AB$ and $BA$.",
      steps: [
        "The product $AB$ equals $\\begin{pmatrix}2&1\\\\1&1\\end{pmatrix}$.",
        "Matrix multiplication is commutative, so $BA=AB$.",
        "Therefore $BA=\\begin{pmatrix}2&1\\\\1&1\\end{pmatrix}$ as well."
      ],
      errorIndex: 1,
      hints: [
        "The product in the first line is correct.",
        "The second line is the false general claim.",
        "Compute $BA$ directly."
      ],
      explanation: "Matrix multiplication is not commutative. Here $BA=\\begin{pmatrix}1&1\\\\1&2\\end{pmatrix}$, which is not $AB$.",
      counterexample: "The $(1,1)$ entry of $BA$ is $1$, while the $(1,1)$ entry of $AB$ is $2$.",
      calculator: { href: "../../calculators/matrix-2x2.html", label: "2 by 2 matrix calculator" }
    },
    {
      id: "gram-schmidt-missing-norm",
      title: "Gram Schmidt without the squared length",
      topic: "Linear algebra",
      prompt: "A student orthogonalizes $v_{1}=(1,1,0)$ and $v_{2}=(1,0,1)$.",
      steps: [
        "Set $u_{1}=v_{1}=(1,1,0)$.",
        "The next vector is $u_{2}=v_{2}-(v_{2}\\cdot v_{1})v_{1}$.",
        "That gives $u_{2}=(1,0,1)-(1,1,0)=(0,-1,1)$."
      ],
      errorIndex: 1,
      hints: [
        "The projection formula divides by $v_{1}\\cdot v_{1}$.",
        "The second line subtracts a multiple that is too large.",
        "Check whether the reported $u_{2}$ is orthogonal to $u_{1}$."
      ],
      explanation: "The projection of $v_{2}$ onto $v_{1}$ is $\\dfrac{v_{2}\\cdot v_{1}}{v_{1}\\cdot v_{1}}v_{1}=\\dfrac{1}{2}(1,1,0)$. Then $u_{2}=(1/2,-1/2,1)$. Subtracting $(v_{2}\\cdot v_{1})v_{1}$ omits the denominator $2$.",
      counterexample: "The reported vector $(0,-1,1)$ has dot product $-1$ with $(1,1,0)$, so it is not orthogonal to $u_{1}$.",
      calculator: { href: "../../calculators/gram-schmidt.html", label: "Gram Schmidt calculator" }
    },
    {
      id: "lu-zero-pivot",
      title: "LU factorization through a zero pivot",
      topic: "Linear algebra",
      prompt: "A student factors $A=\\begin{pmatrix}0&1\\\\1&1\\end{pmatrix}$ without row exchanges.",
      steps: [
        "The first pivot is the $(1,1)$ entry, which is $0$.",
        "The multiplier for the second row is $\\ell_{21}=a_{21}/a_{11}=1/0$.",
        "The factorization can still proceed with that multiplier."
      ],
      errorIndex: 1,
      hints: [
        "A pivot of zero cannot be used as a divisor.",
        "The second line is already undefined.",
        "Swap the two rows first, then factor."
      ],
      explanation: "Doolittle factorization with no pivoting needs a nonzero first pivot. Here the first pivot is $0$, so the multiplier $1/0$ is undefined. After swapping rows, the matrix becomes $\\begin{pmatrix}1&1\\\\0&1\\end{pmatrix}$, which factors as $LU$ with $L=I$.",
      counterexample: "There is no real number $\\ell_{21}$ with $0\\cdot\\ell_{21}=1$. The unpermuted first column cannot produce the required multiplier.",
      calculator: { href: "../../calculators/lu-decomposition.html", label: "LU decomposition calculator" }
    },
    {
      id: "rref-zero-row",
      title: "A zero row read as no solution",
      topic: "Linear algebra",
      prompt: "A student solves $x+y=2$ and $2x+2y=4$.",
      steps: [
        "The augmented matrix has rows $[1\\ 1\\mid 2]$ and $[2\\ 2\\mid 4]$.",
        "Replace the second row by $R_{2}-2R_{1}$, obtaining $[0\\ 0\\mid 0]$.",
        "A zero row means the system has no solution."
      ],
      errorIndex: 2,
      hints: [
        "Read the new second row as an equation.",
        "The equation $0=0$ is true, not contradictory.",
        "The two original equations are the same line."
      ],
      explanation: "A row $[0\\ 0\\mid 0]$ says $0=0$, which is consistent. A free variable remains, and the solutions are all pairs with $x+y=2$. A contradictory row would be $[0\\ 0\\mid c]$ with $c\\neq 0$.",
      counterexample: "The pair $(1,1)$ satisfies both original equations. A system with a solution cannot be inconsistent.",
      calculator: { href: "../../calculators/rref.html", label: "Reduced row echelon form calculator" }
    },
    {
      id: "polar-jacobian-missing-r",
      title: "A polar Jacobian missing the factor r",
      topic: "Multivariable",
      prompt: "A student writes the Jacobian of $x=r\\cos\\theta$, $y=r\\sin\\theta$.",
      steps: [
        "The partial derivatives $\\partial x/\\partial r=\\cos\\theta$ and $\\partial y/\\partial r=\\sin\\theta$ are correct.",
        "The angular partials are $\\partial x/\\partial\\theta=-\\sin\\theta$ and $\\partial y/\\partial\\theta=\\cos\\theta$.",
        "The determinant is $\\cos^{2}\\theta+\\sin^{2}\\theta=1$, so $dx\\,dy=dr\\,d\\theta$."
      ],
      errorIndex: 1,
      hints: [
        "Differentiate $r\\cos\\theta$ with respect to $\\theta$, treating $r$ as constant.",
        "Each angular partial still carries a factor of $r$.",
        "The Jacobian determinant is $r$, not $1$."
      ],
      explanation: "The correct angular partials are $\\partial x/\\partial\\theta=-r\\sin\\theta$ and $\\partial y/\\partial\\theta=r\\cos\\theta$. The determinant is $r(\\cos^{2}\\theta+\\sin^{2}\\theta)=r$. Area in polar coordinates is $r\\,dr\\,d\\theta$.",
      counterexample: "The disk $0\\le r\\le 1$ has area $\\pi$. Integrating $1\\,dr\\,d\\theta$ over $r\\in[0,1]$ and $\\theta\\in[0,2\\pi]$ gives $2\\pi$, which is twice too big.",
      calculator: { href: "../../calculators/jacobian.html", label: "Jacobian matrix calculator" }
    },
    {
      id: "jacobian-signed-area",
      title: "A change of variables without the absolute value",
      topic: "Multivariable",
      prompt: "A student changes variables by $x=u$, $y=-v$ on the unit square.",
      steps: [
        "The Jacobian matrix is $\\begin{pmatrix}1&0\\\\0&-1\\end{pmatrix}$, with determinant $-1$.",
        "Change of variables replaces $dx\\,dy$ by the signed determinant times $du\\,dv$.",
        "The area of the image square is therefore $-1$."
      ],
      errorIndex: 1,
      hints: [
        "The determinant calculation is correct.",
        "Area uses the absolute value of the Jacobian determinant.",
        "A square cannot have negative area."
      ],
      explanation: "The change of variables formula uses $|\\det DT|$. The sign records orientation. The area scale is $|-1|=1$, and the unit square still has area $1$.",
      counterexample: "The map $(u,v)\\mapsto(u,-v)$ reflects the unit square across the $u$ axis. The image is still a square of side $1$.",
      calculator: { href: "../../calculators/jacobian.html", label: "Jacobian matrix calculator" }
    },
    {
      id: "bayes-likelihood-as-posterior",
      title: "A likelihood reported as a posterior",
      topic: "Probability",
      prompt: "A condition affects $1\\%$ of people. A test is positive for $99\\%$ of people with the condition and for $5\\%$ of people without it. A student finds the chance that a person with a positive test has the condition.",
      steps: [
        "The prior is $P(D)=0.01$, so $P(D^{c})=0.99$.",
        "The likelihoods are $P(+\\mid D)=0.99$ and $P(+\\mid D^{c})=0.05$.",
        "The posterior $P(D\\mid +)$ equals the likelihood $0.99$."
      ],
      errorIndex: 2,
      hints: [
        "The prior and the two likelihoods are recorded correctly.",
        "A posterior reverses the conditioning.",
        "Most positive tests in this model come from the large healthy group."
      ],
      explanation: "Bayes' theorem gives $P(D\\mid +)=\\dfrac{0.99\\cdot 0.01}{0.99\\cdot 0.01+0.05\\cdot 0.99}=\\dfrac{0.0099}{0.0594}=1/6$. Reporting the likelihood $0.99$ confuses $P(+\\mid D)$ with $P(D\\mid +)$.",
      counterexample: "In $10000$ people, about $100$ have the condition and about $99$ of them test positive. About $9900$ do not have the condition and about $495$ of them test positive. The posterior is about $99/(99+495)=1/6$.",
      calculator: { href: "../../calculators/bayes-theorem.html", label: "Bayes theorem calculator" }
    },
    {
      id: "independent-events-added",
      title: "Independent events combined by adding",
      topic: "Probability",
      prompt: "A fair coin is tossed twice. A student finds the chance of two heads.",
      steps: [
        "Each toss has $P(H)=1/2$.",
        "The tosses are independent, so the chance of two heads is $1/2+1/2=1$."
      ],
      errorIndex: 1,
      hints: [
        "Independence is about products, not sums.",
        "The second line uses the wrong operation.",
        "Two heads is one outcome out of four equally likely outcomes."
      ],
      explanation: "For independent events, $P(A\\text{ and }B)=P(A)P(B)$. Here that is $(1/2)(1/2)=1/4$. Adding the probabilities would already exceed $1$ if both events were more likely than $1/2$.",
      counterexample: "The four outcomes HH, HT, TH, TT are equally likely. Only one of them is two heads.",
      calculator: { href: "../../calculators/binomial-probability.html", label: "Binomial probability calculator" }
    },
    {
      id: "separable-lost-zero",
      title: "A separable equation that lost the zero solution",
      topic: "Differential equations",
      prompt: "A student solves $y'=y$.",
      steps: [
        "Separate: $\\dfrac{dy}{y}=dx$, provided $y\\neq 0$.",
        "Integrate: $\\ln|y|=x+C$, so $y=Ae^{x}$ with $A\\neq 0$.",
        "These are all solutions of $y'=y$."
      ],
      errorIndex: 2,
      hints: [
        "The separation step already set aside one candidate.",
        "The last line claims the list is complete.",
        "Check the constant function $y=0$."
      ],
      explanation: "Dividing by $y$ is legal only when $y\\neq 0$. The constant function $y=0$ satisfies $y'=y$. It is the case $A=0$ of $y=Ae^{x}$, which the write up excluded and then forgot.",
      counterexample: "If $y(x)=0$ for every $x$, then $y'=0$ and $y=0$, so the differential equation holds.",
      calculator: { href: "../../calculators/first-order-linear-ode.html", label: "Integrating factor calculator" }
    }
  ];

  root.HMG_SPOT_THE_ERROR = problems;
  if (typeof module !== "undefined" && module.exports) module.exports = problems;
})(typeof window !== "undefined" ? window : global);

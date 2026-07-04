/* Node test suite for web/js/core — run: node tests/test_core.mjs */
import { createRequire } from 'module';
import { fileURLToPath } from 'url';
import path from 'path';

const require = createRequire(import.meta.url);
const root = path.dirname(fileURLToPath(import.meta.url));
const W = p => path.join(root, '..', 'web', p);

// load mathjs into global scope first so core modules can find it
globalThis.math = require(W('vendor/math.min.js'));
const QUtil = require(W('js/core/util.js'));
const QStats = require(W('js/core/stats.js'));
const QLinalg = require(W('js/core/linalg.js'));
const QCalc = require(W('js/core/calculus.js'));
const QSym = require(W('js/core/sym.js'));
const QProg = require(W('js/core/prog.js'));
const QML = require(W('js/core/ml.js'));

let pass = 0, fail = 0;
function ok(name, cond) {
  if (cond) { pass++; }
  else { fail++; console.error(`FAIL: ${name}`); }
}
function close(name, got, want, tol = 1e-4) {
  const c = Math.abs(got - want) <= tol * Math.max(1, Math.abs(want));
  if (!c) console.error(`FAIL: ${name} — got ${got}, want ${want}`);
  c ? pass++ : fail++;
}

// ---------- util ----------
ok('parseMatrix semicolons', JSON.stringify(QUtil.parseMatrix('1 2; 3 4')) === '[[1,2],[3,4]]');
ok('parseMatrix brackets', JSON.stringify(QUtil.parseMatrix('[[1,2],[3,4]]')) === '[[1,2],[3,4]]');
ok('parseMatrix newline+comma', JSON.stringify(QUtil.parseMatrix('1,2\n3,4')) === '[[1,2],[3,4]]');
ok('parseVector', JSON.stringify(QUtil.parseVector('1, 2  3\n4')) === '[1,2,3,4]');
ok('fraction entry', QUtil.evalEntry('3/4') === 0.75);
ok('expr entry', Math.abs(QUtil.evalEntry('sqrt(2)') - Math.SQRT2) < 1e-12);

// ---------- special functions ----------
close('lgamma(5)=ln24', QStats.lgamma(5), Math.log(24), 1e-12);
close('erf(1)', QStats.erf(1), 0.8427007929497149, 1e-10);
close('Phi(1.96)', QStats.normal.cdf(1.96), 0.9750021048517795, 1e-10);
close('Phi(-1)', QStats.normal.cdf(-1), 0.15865525393145707, 1e-10);
close('z inv 0.975', QStats.normal.inv(0.975), 1.959963984540054, 1e-8);
close('z inv 0.95', QStats.normal.inv(0.95), 1.6448536269514722, 1e-8);
close('t cdf(2.228,10)', QStats.tdist.cdf(2.2281388519649385, 10), 0.975, 1e-8);
close('t inv(0.975,10)', QStats.tdist.inv(0.975, 10), 2.2281388519649385, 1e-6);
close('t inv(0.975,20)', QStats.tdist.inv(0.975, 20), 2.0859634472658364, 1e-6);
close('t inv(0.95,15)', QStats.tdist.inv(0.95, 15), 1.7530503556925547, 1e-6);
close('chi2 cdf(18.307,10)', QStats.chi2.cdf(18.307038053275146, 10), 0.95, 1e-8);
close('chi2 inv(0.95,10)', QStats.chi2.inv(0.95, 10), 18.307038053275146, 1e-6);
close('chi2 inv(0.05,10)', QStats.chi2.inv(0.05, 10), 3.940299136477183, 1e-6);
close('F inv(0.95,3,10)', QStats.fdist.inv(0.95, 3, 10), 3.7082650441790967, 1e-5);
close('F cdf inverse roundtrip', QStats.fdist.cdf(QStats.fdist.inv(0.9, 5, 20), 5, 20), 0.9, 1e-9);

// ---------- combinatorics ----------
ok('nCr(10,3)=120', QStats.nCr(10, 3) === 120);
ok('nPr(10,3)=720', QStats.nPr(10, 3) === 720);
ok('nCrExact(52,5)', QStats.nCrExact(52, 5) === 2598960n);
ok('factExact(10)', QStats.factExact(10) === 3628800n);

// ---------- distributions ----------
close('binom pmf(3;10,0.5)', QStats.binom.pmf(3, 10, 0.5), 0.1171875, 1e-12);
close('binom cdf(3;10,0.5)', QStats.binom.cdf(3, 10, 0.5), 0.171875, 1e-10);
close('pois pmf(2;3)', QStats.pois.pmf(2, 3), 0.22404180765538775, 1e-12);
close('pois cdf(2;3)', QStats.pois.cdf(2, 3), 0.42319008112684353, 1e-10);
close('geom trials pmf(3;0.2)', QStats.geom.pmfTrials(3, 0.2), 0.128, 1e-12);
close('hyper pmf', QStats.hyper.pmf(2, 20, 7, 5), 6006 / 15504, 1e-9); // C(7,2)C(13,3)/C(20,5)
close('expo cdf(1;2)', QStats.expo.cdf(1, 2), 1 - Math.exp(-2), 1e-12);
close('unif cdf', QStats.unif.cdf(3, 1, 5), 0.5, 1e-12);

// hyper check by hand: C(7,2)*C(13,3)/C(20,5) = 21*286/15504
close('hyper hand', QStats.hyper.pmf(2, 20, 7, 5), 21 * 286 / 15504, 1e-12);

// ---------- descriptive ----------
{
  const d = QStats.descStats([2, 4, 4, 4, 5, 5, 7, 9]);
  close('mean', d.mean, 5, 1e-12);
  close('sdP', d.sdP, 2, 1e-12);
  close('median', d.median, 4.5, 1e-12);
  ok('mode=4', d.modes.length === 1 && d.modes[0] === 4);
  close('varS', d.varS, 32 / 7, 1e-12);
  close('q1 tukey', d.q1, 4, 1e-12);
  close('q3 tukey', d.q3, 6, 1e-12);
}
{
  const rv = QStats.rvStats([0, 1, 2], [0.25, 0.5, 0.25]);
  close('E[X]', rv.mean, 1, 1e-12);
  close('Var', rv.variance, 0.5, 1e-12);
}

// ---------- inference ----------
{
  const ci = QStats.ciMeanZ(100, 15, 36, 0.95);
  close('ci z me', ci.me, 1.959963984540054 * 2.5, 1e-8);
}
{
  const ci = QStats.ciMeanT(50, 8, 25, 0.95); // t*(24)=2.0638985...
  close('ci t crit', ci.crit, 2.0638985616280205, 1e-6);
  close('ci t lo', ci.lo, 50 - 2.0638985616280205 * 1.6, 1e-6);
}
{
  const t = QStats.tTest1(52, 8, 25, 50, 'two');
  close('t stat', t.stat, 1.25, 1e-12);
  close('t p two', t.p, 2 * (1 - QStats.tdist.cdf(1.25, 24)), 1e-12);
}
{
  const z = QStats.propTest1(58, 100, 0.5, 'right');
  close('prop z', z.stat, (0.58 - 0.5) / Math.sqrt(0.25 / 100), 1e-12);
}
{
  const r = QStats.chi2Indep([[10, 20], [20, 10]]);
  close('chi2 indep stat', r.stat, 20 / 3, 1e-10);
  ok('chi2 indep df', r.df === 1);
  close('chi2 indep expected', r.expected[0][0], 15, 1e-12);
  close('chi2 indep p', r.p, 1 - QStats.chi2.cdf(20 / 3, 1), 1e-12);
}
{
  const g = QStats.chi2GOF([8, 12, 10], [10, 10, 10]);
  close('gof stat', g.stat, 0.8, 1e-12);
  ok('gof df', g.df === 2);
}
{
  const w = QStats.tTest2(10, 2, 30, 9, 3, 40, 'two', false);
  close('welch se', w.se, Math.sqrt(4 / 30 + 9 / 40), 1e-12);
}

// ---------- regression ----------
{
  const r = QStats.linreg([1, 2, 3, 4, 5], [2, 4, 5, 4, 5]);
  close('slope', r.slope, 0.6, 1e-12);
  close('intercept', r.intercept, 2.2, 1e-12);
  close('r', r.r, 0.7745966692414834, 1e-10);
  close('r2', r.r2, 0.6, 1e-10);
  close('predict(6)', r.predict(6), 5.8, 1e-12);
}

// ---------- bayes ----------
{
  // classic: disease prev 1%, sens 99%, false positive 5%
  const b = QStats.bayes([0.01, 0.99], [0.99, 0.05]);
  close('posterior disease', b.posteriors[0], 0.0099 / (0.0099 + 0.0495), 1e-12);
  close('total prob', b.totalProb, 0.0594, 1e-12);
}

// ---------- linalg ----------
{
  const A = [[4, 1], [2, 3]];
  close('det 2x2', QLinalg.det(A), 10, 1e-12);
  const I = QLinalg.matMul(A, QLinalg.inv(A));
  close('inv check', I[0][0], 1, 1e-10);
  close('inv check off', I[0][1], 0, 1e-10);
  const ev = QLinalg.eigenvalues(A).map(e => e.re).sort((a, b) => a - b);
  close('eig 2x2 a', ev[0], 2, 1e-9);
  close('eig 2x2 b', ev[1], 5, 1e-9);
}
{
  const A = [[2, 0, 0], [0, 3, 4], [0, 4, 9]];
  const ev = QLinalg.eigenvalues(A).map(e => e.re).sort((a, b) => a - b);
  // eigenvalues: 2, 1, 11 → sorted 1,2,11
  close('eig 3x3 a', ev[0], 1, 1e-8);
  close('eig 3x3 b', ev[1], 2, 1e-8);
  close('eig 3x3 c', ev[2], 11, 1e-8);
  close('det 3x3', QLinalg.det(A), 2 * (27 - 16), 1e-10);
}
{
  const { R } = QLinalg.rref([[1, 2, 3], [4, 5, 6]]);
  close('rref[0][2]', R[0][2], -1, 1e-10);
  close('rref[1][2]', R[1][2], 2, 1e-10);
  ok('rank', QLinalg.rank([[1, 2], [2, 4]]) === 1);
}
{
  const s = QLinalg.solve([[2, 1], [1, 3]], [5, 10]);
  ok('solve unique', s.type === 'unique');
  close('solve x', s.x[0], 1, 1e-10);
  close('solve y', s.x[1], 3, 1e-10);
  const s2 = QLinalg.solve([[1, 1], [2, 2]], [3, 7]);
  ok('solve none', s2.type === 'none');
  const s3 = QLinalg.solve([[1, 1], [2, 2]], [3, 6]);
  ok('solve infinite', s3.type === 'infinite');
}
{
  const cp = QLinalg.charPoly([[4, 1], [2, 3]]); // λ²−7λ+10
  close('charpoly c1', cp[1], -7, 1e-10);
  close('charpoly c2', cp[2], 10, 1e-10);
}
{
  const v = QLinalg.eigenvectorFor([[4, 1], [2, 3]], 5); // (A−5I)v=0 → v ∝ [1,1]
  close('eigvec ratio', v[0] / v[1], 1, 1e-8);
  ok('dot', QLinalg.dot([1, 2, 3], [4, 5, 6]) === 32);
  const c = QLinalg.cross([1, 0, 0], [0, 1, 0]);
  ok('cross', c[0] === 0 && c[1] === 0 && c[2] === 1);
  close('angle 90deg', QLinalg.angle([1, 0], [0, 1]), Math.PI / 2, 1e-12);
  const p = QLinalg.projection([3, 4], [1, 0]);
  close('proj scalar', p.scalar, 3, 1e-12);
  close('norm', QLinalg.norm([3, 4]), 5, 1e-12);
}
{
  const gs = QLinalg.gramSchmidt([[1, 1, 0], [1, 0, 1]]);
  close('gs orth', QLinalg.dot(gs.orthogonal[0], gs.orthogonal[1]), 0, 1e-10);
}
{
  const P = QLinalg.matPow([[1, 1], [0, 1]], 5);
  ok('matpow', P[0][1] === 5 && P[0][0] === 1);
}

// ---------- calculus ----------
close('numDeriv sin@0', QCalc.numDeriv(Math.sin, 0), 1, 1e-9);
close('numDeriv2 x^3@2', QCalc.numDeriv(x => x ** 3, 2, 2), 12, 1e-5);
close('integrate x^2 0..1', QCalc.integrate(x => x * x, 0, 1), 1 / 3, 1e-10);
close('integrate sin 0..pi', QCalc.integrate(Math.sin, 0, Math.PI), 2, 1e-10);
close('dbl xy [0,1]^2', QCalc.dblIntegrate((x, y) => x * y, 0, 1, 0, 1), 0.25, 1e-8);
close('dbl variable limits', QCalc.dblIntegrate(() => 1, 0, 1, 0, x => x), 0.5, 1e-8);
{
  const g = QCalc.numGrad(p => p[0] ** 2 * p[1], [2, 3]);
  close('grad x', g[0], 12, 1e-6);
  close('grad y', g[1], 4, 1e-6);
  const H = QCalc.numHessian(p => p[0] ** 2 * p[1], [2, 3]);
  close('hess xx', H[0][0], 6, 1e-3);
  close('hess xy', H[0][1], 4, 1e-3);
  close('hess yy', H[1][1], 0, 1e-3);
}
{
  const t = QCalc.secondDerivTest(2, 2, 0);
  ok('2nd deriv min', t.verdict.includes('min'));
  ok('2nd deriv saddle', QCalc.secondDerivTest(2, -2, 0).verdict.includes('saddle'));
}
{
  const lim = QCalc.limitEst(x => Math.sin(x) / x, 0);
  close('limit sinx/x', lim.twoSided, 1, 1e-4);
}
{
  const cp = QCalc.criticalPoint2D(p => (p[0] - 1) ** 2 + (p[1] + 2) ** 2, 0, 0);
  ok('critpoint ok', cp.ok);
  close('critpoint x', cp.p[0], 1, 1e-6);
  close('critpoint y', cp.p[1], -2, 1e-6);
}
{
  const r = QCalc.newton1D(x => x * x - 2, 1);
  close('newton sqrt2', r.x, Math.SQRT2, 1e-10);
}

// ---------- sym (mathjs) ----------
{
  ok('derivative', QSym.derivative('x^2', 'x').replace(/\s/g, '') === '2*x');
  const g = QSym.gradientSym('x^2*y', ['x', 'y']);
  close('grad sym eval', QSym.evalAt(g.x, { x: 2, y: 3 }), 12, 1e-12);
  const H = QSym.hessianSym('x^2*y', ['x', 'y']);
  close('hess sym eval', QSym.evalAt(H[0][0], { x: 2, y: 3 }), 6, 1e-12);
  const tp = QSym.tangentPlane('x^2 + y^2', 1, 2);
  close('tangent f0', tp.f0, 5, 1e-12);
  close('tangent fx0', tp.fx0, 2, 1e-12);
  close('tangent at', tp.at(1.1, 2.1), 5 + 2 * 0.1 + 4 * 0.1, 1e-12);
  const ty = QSym.taylor('exp(x)', 'x', 0, 3);
  close('taylor c2', ty.coefficients[2], 0.5, 1e-12);
  const f = QSym.makeFn('x^2*y', ['x', 'y']);
  close('makeFn', f([3, 2]), 18, 1e-12);
}

// ---------- prog ----------
ok('base 255→ff', QProg.baseConvert('255', 10, 16) === 'ff');
ok('base 1010→10', QProg.baseConvert('1010', 2, 10) === '10');
ok('base hex→bin', QProg.baseConvert('ff', 16, 2) === '11111111');
ok('gcd 48,18', QProg.gcd(48, 18).value === 6);
ok('lcm 4,6', QProg.lcm(4, 6) === 12);
ok('fib 10', QProg.fib(10) === 55n);
ok('loop triangular', QProg.loopCount('triangular', 10).count === 45);
{
  const b = QProg.bitwise('12', '10');
  ok('bitwise and', b.and === 8n);
  ok('bitwise xor', b.xor === 6n);
}

// ---------- Stanford ML math ----------
{
  close('sigmoid 0', QML.sigmoid(0), 0.5, 1e-12);
  close('sigmoid grad 0', QML.sigmoidGradient(0), 0.25, 1e-12);
}
{
  const X = [[1, 1], [1, 2], [1, 3]];
  const y = [1, 2, 2];
  const r = QML.linearCostGrad(X, y, [0, 1], 0);
  close('linear cost', r.cost, 1 / 6, 1e-12);
  close('linear grad b', r.grad[0], 1 / 3, 1e-12);
  close('normal eq theta0', QML.normalEquation(X, y, 0)[0], 2 / 3, 1e-10);
  close('normal eq theta1', QML.normalEquation(X, y, 0)[1], 0.5, 1e-10);
}
{
  const X = [[1, 0], [1, 1], [1, 2], [1, 3]];
  const y = [0, 0, 1, 1];
  const r = QML.logisticCostGrad(X, y, [-1, 1], 0);
  ok('logistic cost finite', Number.isFinite(r.cost) && r.cost > 0);
  ok('logistic grad len', r.grad.length === 2);
}
{
  const norm = QML.featureNormalize([[1, 10], [2, 20], [3, 30]]);
  close('feature mu', norm.mu[0], 2, 1e-12);
  close('feature sigma sample', norm.sigma[0], 1, 1e-12);
  close('rbf kernel', QML.kernel([1, 2], [1, 4], 'rbf', { sigma: 2 }), Math.exp(-4 / 8), 1e-12);
}
{
  const p = QML.pca([[2, 0], [0, 2], [3, 1], [1, 3]], 1);
  ok('pca one component', p.components.length === 1 && p.Z.length === 4);
  close('pca explained sum', p.explained[0] + p.explained[1], 1, 1e-10);
}
{
  const km = QML.kMeansStep([[1, 1], [1.5, 2], [5, 5], [6, 5]], [[1, 1], [5, 5]]);
  ok('kmeans assignments', JSON.stringify(km.assignments) === '[0,0,1,1]');
  close('kmeans centroid', km.centroids[0][0], 1.25, 1e-12);
}
{
  const m = QML.confusionBinary([1, 0, 1, 1, 0], [0.9, 0.4, 0.2, 0.8, 0.1], 0.5);
  ok('confusion tp', m.tp === 2 && m.fn === 1 && m.tn === 2 && m.fp === 0);
  close('f1', m.f1, 0.8, 1e-12);
  close('entropy balanced', QML.entropy([1, 1, 0, 0]), 1, 1e-12);
  ok('info gain positive', QML.informationGain([1, 1, 0, 0], [1, 1], [0, 0]) > 0.99);
}
{
  const est = QML.estimateGaussian([[1, 1], [1, 3], [3, 1], [3, 3]]);
  close('gauss mu', est.mu[0], 2, 1e-12);
  close('gauss var', est.variance[0], 1, 1e-12);
  ok('gauss pdf finite', QML.gaussianDiagPdf([2, 2], est.mu, est.variance) > 0);
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);

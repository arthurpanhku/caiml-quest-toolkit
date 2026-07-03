/* Verify the web engine (web/js/core/*) against scipy ground truth.
 * Run verify_scipy.py first to produce truth.json, then:
 *   node tests/verification/verify_js_vs_truth.mjs
 */
import { createRequire } from 'module';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const require = createRequire(import.meta.url);
const HERE = dirname(fileURLToPath(import.meta.url));
const CORE = join(HERE, '..', '..', 'web');
globalThis.math = require(join(CORE, 'vendor/math.min.js'));
const S = require(join(CORE, 'js/core/stats.js'));
const L = require(join(CORE, 'js/core/linalg.js'));
const C = require(join(CORE, 'js/core/calculus.js'));

let truth;
try {
  truth = JSON.parse(readFileSync(join(HERE, 'truth.json')));
} catch {
  console.error('truth.json not found — run: python3 tests/verification/verify_scipy.py');
  process.exit(2);
}

let PASS = 0, FAIL = 0;
const bad = [];
function chk(name, got) {
  const want = truth[name];
  if (want === undefined) return;
  const ok = Math.abs(got - want) <= 1e-6 * Math.max(1, Math.abs(want));
  if (ok) PASS++; else { FAIL++; bad.push(`XX ${name}: got ${got}, want ${want}`); }
}

chk('normal_cdf(1.96)', S.normal.cdf(1.96));
chk('normal_cdf(-0.5,2,3)', S.normal.cdf(-0.5, 2, 3));
chk('normal_inv(0.975)', S.normal.inv(0.975));
chk('normal_inv(0.1,10,2)', S.normal.inv(0.1, 10, 2));
chk('normal_pdf(1)', S.normal.pdf(1));
chk('normal_between(-1,1)', S.normal.cdf(1) - S.normal.cdf(-1));
chk('binom_pmf(3,10,.3)', S.binom.pmf(3, 10, 0.3));
chk('binom_cdf(3,10,.3)', S.binom.cdf(3, 10, 0.3));
chk('binom_cdf(40,100,.5)', S.binom.cdf(40, 100, 0.5));
chk('pois_pmf(2,3)', S.pois.pmf(2, 3));
chk('pois_cdf(5,3)', S.pois.cdf(5, 3));
chk('pois_cdf(50,40)', S.pois.cdf(50, 40));
chk('geom_pmf(3,.2)', S.geom.pmfTrials(3, 0.2));
chk('geom_cdf(4,.2)', S.geom.cdfTrials(4, 0.2));
chk('hyper_pmf(2,20,7,5)', S.hyper.pmf(2, 20, 7, 5));
chk('hyper_pmf(3,50,10,8)', S.hyper.pmf(3, 50, 10, 8));
chk('expo_cdf(1,2)', S.expo.cdf(1, 2));
chk('unif_cdf(3,1,5)', S.unif.cdf(3, 1, 5));
chk('t_cdf(2.5,10)', S.tdist.cdf(2.5, 10));
chk('t_cdf(-1.3,7)', S.tdist.cdf(-1.3, 7));
chk('t_inv(0.975,10)', S.tdist.inv(0.975, 10));
chk('t_inv(0.95,15)', S.tdist.inv(0.95, 15));
chk('t_inv(0.025,30)', S.tdist.inv(0.025, 30));
chk('chi2_cdf(5,3)', S.chi2.cdf(5, 3));
chk('chi2_inv(0.95,10)', S.chi2.inv(0.95, 10));
chk('chi2_inv(0.05,4)', S.chi2.inv(0.05, 4));
chk('f_cdf(3,5,10)', S.fdist.cdf(3, 5, 10));
chk('f_inv(0.95,3,10)', S.fdist.inv(0.95, 3, 10));
chk('f_inv(0.99,5,20)', S.fdist.inv(0.99, 5, 20));
chk('crit_z(0.95)', S.critZ(0.95));
chk('crit_z(0.99)', S.critZ(0.99));
chk('crit_t(0.95,24)', S.critT(0.95, 24));

const d = S.descStats([2, 4, 4, 4, 5, 5, 7, 9]);
chk('mean', d.mean); chk('median', d.median); chk('sd_pop', d.sdP);
chk('sd_sample', d.sdS); chk('var_sample', d.varS);

const ci = S.ciMeanT(50, 8, 25, 0.95); chk('ci_t_lo', ci.lo); chk('ci_t_hi', ci.hi);
const tt = S.tTest1(52, 8, 25, 50, 'two'); chk('ttest_stat', tt.stat); chk('ttest_p', tt.p);
const w = S.tTest2(10, 2, 30, 9, 3, 40, 'two', false);
chk('welch_t', w.stat); chk('welch_df', w.df); chk('welch_p', w.p);
const pz = S.propTest1(58, 100, 0.5, 'right'); chk('prop_z', pz.stat); chk('prop_p', pz.p);
const gof = S.chi2GOF([8, 12, 10], [10, 10, 10]); chk('gof_stat', gof.stat); chk('gof_p', gof.p);
const ind = S.chi2Indep([[10, 20], [20, 10]]); chk('indep_stat', ind.stat); chk('indep_p', ind.p);

const reg = S.linreg([1, 2, 3, 4, 5], [2, 4, 5, 4, 5]);
chk('reg_slope', reg.slope); chk('reg_intercept', reg.intercept); chk('reg_r', reg.r);

const A = [[4, 1, 2], [0, 3, 1], [2, 1, 5]];
chk('det3', L.det(A));
const Ai = L.inv(A); chk('inv3[0][0]', Ai[0][0]); chk('inv3[2][1]', Ai[2][1]);
chk('rank', L.rank([[1, 2, 3], [2, 4, 6], [1, 0, 1]]));
const sol = L.solve([[2, 1], [1, 3]], [5, 10]); chk('solve0', sol.x[0]); chk('solve1', sol.x[1]);
const ev = L.eigenvalues([[4, 1], [2, 3]]).map(e => e.re).sort((a, b) => a - b);
chk('eig2_lo', ev[0]); chk('eig2_hi', ev[1]);
chk('dot', L.dot([1, 2, 3], [4, 5, 6])); chk('norm', L.norm([3, 4]));
chk('angle', L.angle([1, 2, 2], [3, 0, 4]));

chk('integrate x^2', C.integrate(x => x * x, 0, 1));
chk('integrate exp(-x^2)', C.integrate(x => Math.exp(-x * x), 0, 1));
chk('deriv x^3@2', C.numDeriv(x => x ** 3, 2));
chk('newton sqrt2', C.newton1D(x => x * x - 2, 1).x);
chk('C(52,5)', Number(S.nCrExact(52, 5)));
chk('P(10,3)', Number(S.nPrExact(10, 3)));

bad.forEach(b => console.log(b));
console.log(`JS core vs scipy truth: ${PASS} passed, ${FAIL} failed`);
process.exit(FAIL ? 1 : 0);

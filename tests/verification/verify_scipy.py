"""Independent verification of the toolkit against scipy / numpy.

Cross-checks python/questkit.py against scipy.stats + numpy.linalg on ~70
scenarios, and writes the scipy ground-truth values to truth.json so the
companion JS check (verify_js_vs_truth.mjs) can validate the web engine too.

Requires: numpy, scipy   (not core dependencies — install to re-verify)
Run:      python3 tests/verification/verify_scipy.py
"""
import json
import math
import os
import sys
import io
from contextlib import redirect_stdout

import numpy as np
from scipy import stats, integrate as sciint

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '..', 'python'))
import questkit as q  # noqa: E402

truth, rows = {}, []
PASS = FAIL = 0


def chk(name, got, want, tol=1e-6):
    global PASS, FAIL
    ok = abs(got - want) <= tol * max(1, abs(want))
    rows.append((name, got, want, ok))
    truth[name] = want
    if ok:
        PASS += 1
    else:
        FAIL += 1


def quiet(fn, *a, **k):
    with redirect_stdout(io.StringIO()):
        return fn(*a, **k)


# distributions
chk('normal_cdf(1.96)', q.normal_cdf(1.96), stats.norm.cdf(1.96))
chk('normal_cdf(-0.5,2,3)', q.normal_cdf(-0.5, 2, 3), stats.norm.cdf(-0.5, 2, 3))
chk('normal_inv(0.975)', q.normal_inv(0.975), stats.norm.ppf(0.975))
chk('normal_inv(0.1,10,2)', q.normal_inv(0.1, 10, 2), stats.norm.ppf(0.1, 10, 2))
chk('normal_pdf(1)', q.normal_pdf(1), stats.norm.pdf(1))
chk('normal_between(-1,1)', q.normal_between(-1, 1), stats.norm.cdf(1) - stats.norm.cdf(-1))
chk('binom_pmf(3,10,.3)', q.binom_pmf(3, 10, 0.3), stats.binom.pmf(3, 10, 0.3))
chk('binom_cdf(3,10,.3)', q.binom_cdf(3, 10, 0.3), stats.binom.cdf(3, 10, 0.3))
chk('binom_cdf(40,100,.5)', q.binom_cdf(40, 100, 0.5), stats.binom.cdf(40, 100, 0.5))
chk('pois_pmf(2,3)', q.pois_pmf(2, 3), stats.poisson.pmf(2, 3))
chk('pois_cdf(5,3)', q.pois_cdf(5, 3), stats.poisson.cdf(5, 3))
chk('pois_cdf(50,40)', q.pois_cdf(50, 40), stats.poisson.cdf(50, 40))
chk('geom_pmf(3,.2)', q.geom_pmf(3, 0.2), stats.geom.pmf(3, 0.2))
chk('geom_cdf(4,.2)', q.geom_cdf(4, 0.2), stats.geom.cdf(4, 0.2))
chk('hyper_pmf(2,20,7,5)', q.hyper_pmf(2, 20, 7, 5), stats.hypergeom.pmf(2, 20, 7, 5))
chk('hyper_pmf(3,50,10,8)', q.hyper_pmf(3, 50, 10, 8), stats.hypergeom.pmf(3, 50, 10, 8))
chk('expo_cdf(1,2)', q.expo_cdf(1, 2), stats.expon.cdf(1, scale=1 / 2))
chk('unif_cdf(3,1,5)', q.unif_cdf(3, 1, 5), stats.uniform.cdf(3, loc=1, scale=4))
chk('t_cdf(2.5,10)', q.t_cdf(2.5, 10), stats.t.cdf(2.5, 10))
chk('t_cdf(-1.3,7)', q.t_cdf(-1.3, 7), stats.t.cdf(-1.3, 7))
chk('t_inv(0.975,10)', q.t_inv(0.975, 10), stats.t.ppf(0.975, 10))
chk('t_inv(0.95,15)', q.t_inv(0.95, 15), stats.t.ppf(0.95, 15))
chk('t_inv(0.025,30)', q.t_inv(0.025, 30), stats.t.ppf(0.025, 30))
chk('chi2_cdf(5,3)', q.chi2_cdf(5, 3), stats.chi2.cdf(5, 3))
chk('chi2_inv(0.95,10)', q.chi2_inv(0.95, 10), stats.chi2.ppf(0.95, 10))
chk('chi2_inv(0.05,4)', q.chi2_inv(0.05, 4), stats.chi2.ppf(0.05, 4))
chk('f_cdf(3,5,10)', q.f_cdf(3, 5, 10), stats.f.cdf(3, 5, 10))
chk('f_inv(0.95,3,10)', q.f_inv(0.95, 3, 10), stats.f.ppf(0.95, 3, 10))
chk('f_inv(0.99,5,20)', q.f_inv(0.99, 5, 20), stats.f.ppf(0.99, 5, 20))

# critical values
chk('crit_z(0.95)', q.crit_z(0.95), stats.norm.ppf(0.975))
chk('crit_z(0.99)', q.crit_z(0.99), stats.norm.ppf(0.995))
chk('crit_t(0.95,24)', q.crit_t(0.95, 24), stats.t.ppf(0.975, 24))

# descriptive
data = [2, 4, 4, 4, 5, 5, 7, 9]
d = quiet(q.describe, data)
chk('mean', d['mean'], float(np.mean(data)))
chk('median', d['median'], float(np.median(data)))
chk('sd_pop', d['sd_pop'], float(np.std(data)))
chk('sd_sample', d['sd_sample'], float(np.std(data, ddof=1)))
chk('var_sample', d['var_sample'], float(np.var(data, ddof=1)))

# CI & tests (scipy oracle by formula)
xbar, s, n = 50, 8, 25
tcrit = stats.t.ppf(0.975, n - 1)
me = tcrit * s / math.sqrt(n)
lo, hi = quiet(q.ci_mean_t, xbar, s, n, 0.95)
chk('ci_t_lo', lo, xbar - me)
chk('ci_t_hi', hi, xbar + me)

tstat, p = quiet(q.t_test, 52, 8, 25, 50, 'two')
t_ref = (52 - 50) / (8 / math.sqrt(25))
chk('ttest_stat', tstat, t_ref)
chk('ttest_p', p, 2 * (1 - stats.t.cdf(abs(t_ref), 24)))

m1, s1, n1, m2, s2, n2 = 10, 2, 30, 9, 3, 40
t2, df2, p2 = quiet(q.t_test2, m1, s1, n1, m2, s2, n2, 'two', pooled=False)
se = math.sqrt(s1**2 / n1 + s2**2 / n2)
dfw = se**4 / ((s1**2 / n1)**2 / (n1 - 1) + (s2**2 / n2)**2 / (n2 - 1))
chk('welch_t', t2, (m1 - m2) / se)
chk('welch_df', df2, dfw)
chk('welch_p', p2, 2 * (1 - stats.t.cdf(abs((m1 - m2) / se), dfw)))

z, p = quiet(q.prop_test, 58, 100, 0.5, 'right')
zref = (0.58 - 0.5) / math.sqrt(0.5 * 0.5 / 100)
chk('prop_z', z, zref)
chk('prop_p', p, 1 - stats.norm.cdf(zref))

st, df, p = quiet(q.chi2_gof, [8, 12, 10], [10, 10, 10])
ref_st, ref_p = stats.chisquare([8, 12, 10], [10, 10, 10])
chk('gof_stat', st, ref_st)
chk('gof_p', p, ref_p)

st, df, p = quiet(q.chi2_indep, [[10, 20], [20, 10]])
chi2v, pv, dof, exp = stats.chi2_contingency([[10, 20], [20, 10]], correction=False)
chk('indep_stat', st, chi2v)
chk('indep_p', p, pv)

# regression
xs, ys = [1, 2, 3, 4, 5], [2, 4, 5, 4, 5]
slope, intercept, r, r2 = quiet(q.linreg, xs, ys)
lr = stats.linregress(xs, ys)
chk('reg_slope', slope, lr.slope)
chk('reg_intercept', intercept, lr.intercept)
chk('reg_r', r, lr.rvalue)

# linear algebra
A = [[4, 1, 2], [0, 3, 1], [2, 1, 5]]
chk('det3', q.det(A), float(np.linalg.det(A)))
Ainv, npinv = q.inv(A), np.linalg.inv(A)
chk('inv3[0][0]', Ainv[0][0], float(npinv[0][0]))
chk('inv3[2][1]', Ainv[2][1], float(npinv[2][1]))
chk('rank', q.rank([[1, 2, 3], [2, 4, 6], [1, 0, 1]]),
    int(np.linalg.matrix_rank([[1, 2, 3], [2, 4, 6], [1, 0, 1]])))
sol, npsol = q.solve([[2, 1], [1, 3]], [5, 10]), np.linalg.solve([[2, 1], [1, 3]], [5, 10])
chk('solve0', sol[0], float(npsol[0]))
chk('solve1', sol[1], float(npsol[1]))
ev = sorted(q.eig2([[4, 1], [2, 3]]))
npev = sorted(np.linalg.eigvals([[4, 1], [2, 3]]).real)
chk('eig2_lo', ev[0], npev[0])
chk('eig2_hi', ev[1], npev[1])
chk('dot', q.dot([1, 2, 3], [4, 5, 6]), float(np.dot([1, 2, 3], [4, 5, 6])))
chk('norm', q.norm([3, 4]), float(np.linalg.norm([3, 4])))
chk('angle', q.angle([1, 2, 2], [3, 0, 4]),
    float(np.arccos(np.dot([1, 2, 2], [3, 0, 4]) /
                    (np.linalg.norm([1, 2, 2]) * np.linalg.norm([3, 0, 4])))))

# calculus
chk('integrate x^2', q.integrate(lambda x: x * x, 0, 1), 1 / 3)
chk('integrate exp(-x^2)', q.integrate(lambda x: math.exp(-x * x), 0, 1),
    sciint.quad(lambda x: math.exp(-x * x), 0, 1)[0])
chk('deriv x^3@2', q.deriv(lambda x: x**3, 2), 12.0)
chk('newton sqrt2', q.newton(lambda x: x * x - 2, 1), math.sqrt(2))

# combinatorics
chk('C(52,5)', q.comb(52, 5), math.comb(52, 5))
chk('P(10,3)', q.perm(10, 3), math.perm(10, 3))

# report
print(f"{'CASE':<26}{'questkit':>20}{'scipy/numpy':>20}  OK")
for name, got, want, ok in rows:
    print(f"{'ok ' if ok else 'XX '}{name:<24}{got:>20.10g}{want:>20.10g}")
print(f"\nPython vs scipy: {PASS} passed, {FAIL} failed")

json.dump(truth, open(os.path.join(HERE, 'truth.json'), 'w'), indent=0)
print(f"ground truth → {os.path.join('tests', 'verification', 'truth.json')}")
sys.exit(1 if FAIL else 0)

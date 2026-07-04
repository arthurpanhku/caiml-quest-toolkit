"""Tests for python/questkit.py — run: python3 tests/test_questkit.py"""
import io
import math
import os
import sys
from contextlib import redirect_stdout

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'python'))
import questkit as q  # noqa: E402

PASS = FAIL = 0


def close(name, got, want, tol=1e-4):
    global PASS, FAIL
    if abs(got - want) <= tol * max(1, abs(want)):
        PASS += 1
    else:
        FAIL += 1
        print(f"FAIL: {name} — got {got}, want {want}")


def ok(name, cond):
    global PASS, FAIL
    if cond:
        PASS += 1
    else:
        FAIL += 1
        print(f"FAIL: {name}")


quiet = io.StringIO()

# distributions
close('Phi(1.96)', q.normal_cdf(1.96), 0.9750021048517795, 1e-10)
close('z inv', q.normal_inv(0.975), 1.959963984540054, 1e-8)
close('between', q.normal_between(-1, 1), 0.6826894921370859, 1e-9)
close('t cdf', q.t_cdf(2.2281388519649385, 10), 0.975, 1e-8)
close('t inv', q.t_inv(0.975, 20), 2.0859634472658364, 1e-6)
close('chi2 inv', q.chi2_inv(0.95, 10), 18.307038053275146, 1e-6)
close('F inv', q.f_inv(0.95, 3, 10), 3.7082650441790967, 1e-5)
close('binom pmf', q.binom_pmf(3, 10, 0.5), 0.1171875, 1e-12)
close('binom cdf', q.binom_cdf(3, 10, 0.5), 0.171875, 1e-12)
close('pois pmf', q.pois_pmf(2, 3), 0.22404180765538775, 1e-10)
close('geom pmf', q.geom_pmf(3, 0.2), 0.128, 1e-12)
close('hyper', q.hyper_pmf(2, 20, 7, 5), 6006 / 15504, 1e-12)
close('expo cdf', q.expo_cdf(1, 2), 1 - math.exp(-2), 1e-12)

# descriptive
with redirect_stdout(quiet):
    d = q.describe([2, 4, 4, 4, 5, 5, 7, 9])
close('mean', d['mean'], 5, 1e-12)
close('sd pop', d['sd_pop'], 2, 1e-12)
close('q1', d['q1'], 4, 1e-12)
close('q3', d['q3'], 6, 1e-12)
with redirect_stdout(quiet):
    m, v, sd = q.rv_stats([0, 1, 2], [0.25, 0.5, 0.25])
close('E[X]', m, 1, 1e-12)
close('VarX', v, 0.5, 1e-12)

# inference
close('crit z', q.crit_z(0.95), 1.959963984540054, 1e-8)
close('crit t', q.crit_t(0.95, 24), 2.0638985616280205, 1e-6)
with redirect_stdout(quiet):
    lo, hi = q.ci_mean_t(50, 8, 25, 0.95)
close('ci lo', lo, 50 - 2.0638985616280205 * 1.6, 1e-6)
with redirect_stdout(quiet):
    t, p = q.t_test(52, 8, 25, 50, 'two')
close('t stat', t, 1.25, 1e-12)
with redirect_stdout(quiet):
    s, df, p = q.chi2_indep([[10, 20], [20, 10]])
close('chi2 indep', s, 20 / 3, 1e-10)
ok('chi2 df', df == 1)
with redirect_stdout(quiet):
    post = q.bayes([0.01, 0.99], [0.99, 0.05])
close('bayes', post[0], 0.0099 / 0.0594, 1e-12)
with redirect_stdout(quiet):
    t2, df2, p2 = q.t_test2(10, 2, 30, 9, 3, 40, 'two', pooled=False)
close('welch t', t2, 1 / math.sqrt(4 / 30 + 9 / 40), 1e-12)

# regression
with redirect_stdout(quiet):
    slope, intercept, r, r2 = q.linreg([1, 2, 3, 4, 5], [2, 4, 5, 4, 5])
close('slope', slope, 0.6, 1e-12)
close('intercept', intercept, 2.2, 1e-12)
close('r', r, 0.7745966692414834, 1e-10)

# linalg
close('det', q.det([[4, 1], [2, 3]]), 10, 1e-12)
I = q.matmul([[4, 1], [2, 3]], q.inv([[4, 1], [2, 3]]))
close('inv', I[0][0], 1, 1e-10)
x = q.solve([[2, 1], [1, 3]], [5, 10])
close('solve', x[1], 3, 1e-10)
ok('rank', q.rank([[1, 2], [2, 4]]) == 1)
e1, e2 = q.eig2([[4, 1], [2, 3]])
close('eig hi', max(e1, e2), 5, 1e-10)
close('eig lo', min(e1, e2), 2, 1e-10)
ok('dot', q.dot([1, 2, 3], [4, 5, 6]) == 32)
close('angle', q.angle([1, 0], [0, 1], degrees=True), 90, 1e-10)
ok('cross', q.cross([1, 0, 0], [0, 1, 0]) == [0, 0, 1])
close('proj', q.proj([3, 4], [1, 0])[0], 3, 1e-12)
R, piv = q.rref([[1, 2, 3], [4, 5, 6]])
close('rref', R[0][2], -1, 1e-10)

# calculus
close('deriv sin@0', q.deriv(math.sin, 0), 1, 1e-9)
close('deriv2 x^3@2', q.deriv(lambda x: x ** 3, 2, order=2), 12, 1e-5)
close('integral x^2', q.integrate(lambda x: x * x, 0, 1, 2000), 1 / 3, 1e-9)
close('dbl', q.dbl_integrate(lambda x, y: x * y, 0, 1, 0, 1, 200), 0.25, 1e-7)
close('dbl var', q.dbl_integrate(lambda x, y: 1, 0, 1, 0, lambda x: x, 200), 0.5, 1e-7)
g = q.grad(lambda v: v[0] ** 2 * v[1], [2, 3])
close('grad', g[0], 12, 1e-6)
with redirect_stdout(quiet):
    D, verdict = q.second_deriv_test(2, 2, 0)
ok('sdt min', 'MIN' in verdict)
close('newton', q.newton(lambda x: x * x - 2, 1), math.sqrt(2), 1e-10)

# combinatorics re-exports
ok('comb', q.comb(10, 3) == 120)
ok('perm', q.perm(10, 3) == 720)

# Stanford ML helpers
close('sigmoid', q.sigmoid(0), 0.5, 1e-12)
close('sigmoid grad', q.sigmoid_grad(0), 0.25, 1e-12)
cost, gradv = q.linear_cost_grad([[1, 1], [1, 2], [1, 3]], [1, 2, 2], [0, 1])
close('lin cost ml', cost, 1 / 6, 1e-12)
close('lin grad ml', gradv[0], 1 / 3, 1e-12)
theta = q.normal_eqn([[1, 1], [1, 2], [1, 3]], [1, 2, 2])
close('normal eq b0', theta[0], 2 / 3, 1e-10)
close('normal eq b1', theta[1], 0.5, 1e-10)
lc, lg = q.logistic_cost_grad([[1, 0], [1, 1], [1, 2], [1, 3]], [0, 0, 1, 1], [-1, 1])
ok('log cost finite', math.isfinite(lc) and lc > 0 and len(lg) == 2)
Xn, mu, sigma = q.feature_normalize([[1, 10], [2, 20], [3, 30]])
close('norm mu', mu[0], 2, 1e-12)
close('norm sigma', sigma[0], 1, 1e-12)
close('rbf kernel py', q.kernel([1, 2], [1, 4], sigma=2), math.exp(-4 / 8), 1e-12)
pca = q.pca2([[2, 0], [0, 2], [3, 1], [1, 3]], 1)
ok('pca2 shape', len(pca['components']) == 1 and len(pca['Z']) == 4)
assign, cents, dist = q.kmeans_step([[1, 1], [1.5, 2], [5, 5], [6, 5]], [[1, 1], [5, 5]])
ok('kmeans py', assign == [0, 0, 1, 1])
close('kmeans centroid py', cents[0][0], 1.25, 1e-12)
cm = q.confusion_binary([1, 0, 1, 1, 0], [0.9, 0.4, 0.2, 0.8, 0.1])
ok('confusion py', cm['tp'] == 2 and cm['fn'] == 1 and cm['tn'] == 2 and cm['fp'] == 0)
close('f1 py', cm['f1'], 0.8, 1e-12)
close('entropy py', q.entropy([1, 1, 0, 0]), 1, 1e-12)
ok('ig py', q.info_gain([1, 1, 0, 0], [1, 1], [0, 0]) > 0.99)
mu_g, var_g = q.estimate_gaussian([[1, 1], [1, 3], [3, 1], [3, 3]])
close('gauss mu py', mu_g[0], 2, 1e-12)
close('gauss var py', var_g[0], 1, 1e-12)
ok('gauss pdf py', q.gaussian_diag_pdf([2, 2], mu_g, var_g) > 0)

print(f"\n{PASS} passed, {FAIL} failed")
sys.exit(1 if FAIL else 0)

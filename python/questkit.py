"""questkit — CAIML Quest Assessment 备考/考试计算工具（纯标准库，Python 3.8+）

用法（考试时）:
    cd python && python3 -i questkit.py
    >>> normal_cdf(1.96)
    0.9750021048517795
    >>> t_inv(0.975, 10)          # t 临界值
    2.2281388519649385
    >>> ci_mean_t(50, 8, 25, 0.95)
    >>> det([[4,1],[2,3]])
    >>> integrate(lambda x: x**2, 0, 1)

所有函数都是确定性计算，属于官方允许的 "statistics program on a computer"。
如装有 numpy/sympy 更佳（本模块不依赖它们）。
"""
import math
from math import (  # noqa: F401  (re-exported for REPL convenience)
    sqrt, exp, log, log2, log10, sin, cos, tan, asin, acos, atan,
    pi, e, factorial, comb, perm, floor, ceil, erf, erfc, lgamma
)

# ============================================================
# 特殊函数 special functions
# ============================================================

def _gammp(a, x):
    """Regularized lower incomplete gamma P(a, x)."""
    if x < 0 or a <= 0:
        return float('nan')
    if x == 0:
        return 0.0
    if x < a + 1:  # series
        ap, s = a, 1.0 / a
        d = s
        for _ in range(1000):
            ap += 1
            d *= x / ap
            s += d
            if abs(d) < abs(s) * 1e-16:
                break
        return s * math.exp(-x + a * math.log(x) - lgamma(a))
    return 1.0 - _gcf(a, x)


def _gcf(a, x):
    """Regularized upper incomplete gamma Q(a, x) via continued fraction."""
    FPMIN, EPS = 1e-300, 1e-16
    b = x + 1 - a
    c = 1 / FPMIN
    d = 1 / b
    h = d
    for i in range(1, 1001):
        an = -i * (i - a)
        b += 2
        d = an * d + b
        if abs(d) < FPMIN:
            d = FPMIN
        c = b + an / c
        if abs(c) < FPMIN:
            c = FPMIN
        d = 1 / d
        delt = d * c
        h *= delt
        if abs(delt - 1) < EPS:
            break
    return math.exp(-x + a * math.log(x) - lgamma(a)) * h


def _betacf(a, b, x):
    MAXIT, EPS, FPMIN = 500, 1e-15, 1e-300
    qab, qap, qam = a + b, a + 1, a - 1
    c = 1.0
    d = 1 - qab * x / qap
    if abs(d) < FPMIN:
        d = FPMIN
    d = 1 / d
    h = d
    for m in range(1, MAXIT + 1):
        m2 = 2 * m
        aa = m * (b - m) * x / ((qam + m2) * (a + m2))
        d = 1 + aa * d
        if abs(d) < FPMIN:
            d = FPMIN
        c = 1 + aa / c
        if abs(c) < FPMIN:
            c = FPMIN
        d = 1 / d
        h *= d * c
        aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2))
        d = 1 + aa * d
        if abs(d) < FPMIN:
            d = FPMIN
        c = 1 + aa / c
        if abs(c) < FPMIN:
            c = FPMIN
        d = 1 / d
        delt = d * c
        h *= delt
        if abs(delt - 1) < EPS:
            break
    return h


def ibeta(a, b, x):
    """Regularized incomplete beta I_x(a, b)."""
    if x <= 0:
        return 0.0
    if x >= 1:
        return 1.0
    bt = math.exp(lgamma(a + b) - lgamma(a) - lgamma(b)
                  + a * math.log(x) + b * math.log(1 - x))
    if x < (a + 1) / (a + b + 2):
        return bt * _betacf(a, b, x) / a
    return 1 - bt * _betacf(b, a, 1 - x) / b


def _inv_bisect(cdf, p, lo, hi):
    if not 0 < p < 1:
        raise ValueError('p must be in (0,1)')
    for _ in range(400):
        mid = (lo + hi) / 2
        if cdf(mid) < p:
            lo = mid
        else:
            hi = mid
        if hi - lo < max(1e-13, abs(mid) * 1e-13):
            break
    return (lo + hi) / 2


# ============================================================
# 分布 distributions
# ============================================================

def normal_pdf(x, mu=0.0, sd=1.0):
    return math.exp(-0.5 * ((x - mu) / sd) ** 2) / (sd * math.sqrt(2 * math.pi))


def normal_cdf(x, mu=0.0, sd=1.0):
    """P(X <= x) for X ~ N(mu, sd)."""
    return 0.5 * math.erfc(-(x - mu) / (sd * math.sqrt(2)))


def normal_inv(p, mu=0.0, sd=1.0):
    """Inverse normal CDF (quantile)."""
    return mu + sd * _inv_bisect(lambda z: normal_cdf(z), p, -42, 42)


def normal_between(a, b, mu=0.0, sd=1.0):
    """P(a <= X <= b)."""
    return normal_cdf(b, mu, sd) - normal_cdf(a, mu, sd)


def binom_pmf(k, n, p):
    return comb(n, k) * p ** k * (1 - p) ** (n - k) if 0 <= k <= n else 0.0


def binom_cdf(k, n, p):
    k = floor(k)
    return sum(binom_pmf(i, n, p) for i in range(0, min(k, n) + 1)) if k >= 0 else 0.0


def pois_pmf(k, lam):
    return math.exp(-lam + k * math.log(lam) - lgamma(k + 1)) if k >= 0 else 0.0


def pois_cdf(k, lam):
    k = floor(k)
    return sum(pois_pmf(i, lam) for i in range(0, k + 1)) if k >= 0 else 0.0


def geom_pmf(k, p):
    """P(第 k 次试验首次成功), k = 1, 2, ..."""
    return (1 - p) ** (k - 1) * p if k >= 1 else 0.0


def geom_cdf(k, p):
    return 1 - (1 - p) ** floor(k) if k >= 1 else 0.0


def hyper_pmf(k, N, K, n):
    """总体 N 个、其中 K 个成功、抽 n 个，恰好 k 个成功的概率."""
    if k < max(0, n - (N - K)) or k > min(K, n):
        return 0.0
    return comb(K, k) * comb(N - K, n - k) / comb(N, n)


def expo_cdf(x, lam):
    """Exponential with RATE lam: P(X <= x) = 1 - exp(-lam*x)."""
    return 1 - math.exp(-lam * x) if x >= 0 else 0.0


def unif_cdf(x, a, b):
    return min(1.0, max(0.0, (x - a) / (b - a)))


def t_pdf(x, df):
    return math.exp(lgamma((df + 1) / 2) - lgamma(df / 2)
                    - 0.5 * math.log(df * math.pi)
                    - ((df + 1) / 2) * math.log(1 + x * x / df))


def t_cdf(t, df):
    """P(T <= t) for Student t with df degrees of freedom."""
    if t == 0:
        return 0.5
    p = 0.5 * ibeta(df / 2, 0.5, df / (df + t * t))
    return 1 - p if t > 0 else p


def t_inv(p, df):
    """t 分位数 (e.g. t_inv(0.975, 10) → 2.2281)."""
    if p == 0.5:
        return 0.0
    return _inv_bisect(lambda x: t_cdf(x, df), p, -1e6, 1e6)


def chi2_cdf(x, df):
    return _gammp(df / 2, x / 2) if x > 0 else 0.0


def chi2_inv(p, df):
    hi = max(10.0, df * 4.0)
    while chi2_cdf(hi, df) < p and hi < 1e12:
        hi *= 2
    return _inv_bisect(lambda x: chi2_cdf(x, df), p, 0, hi)


def f_cdf(x, d1, d2):
    return ibeta(d1 / 2, d2 / 2, d1 * x / (d1 * x + d2)) if x > 0 else 0.0


def f_inv(p, d1, d2):
    hi = 10.0
    while f_cdf(hi, d1, d2) < p and hi < 1e12:
        hi *= 2
    return _inv_bisect(lambda x: f_cdf(x, d1, d2), p, 0, hi)


# ============================================================
# 描述统计 descriptive statistics
# ============================================================

def describe(data):
    """打印一组数据的所有描述统计量并返回 dict."""
    s = sorted(data)
    n = len(s)
    mean = sum(s) / n
    median = s[(n - 1) // 2] if n % 2 else (s[n // 2 - 1] + s[n // 2]) / 2
    ssd = sum((x - mean) ** 2 for x in s)
    var_p = ssd / n
    var_s = ssd / (n - 1) if n > 1 else float('nan')
    half = n // 2
    lower, upper = s[:half], s[half + (n % 2):]

    def _med(a):
        m = len(a)
        return a[(m - 1) // 2] if m % 2 else (a[m // 2 - 1] + a[m // 2]) / 2
    q1, q3 = _med(lower), _med(upper)
    out = dict(n=n, sum=sum(s), mean=mean, median=median, min=s[0], max=s[-1],
               range=s[-1] - s[0], var_pop=var_p, sd_pop=math.sqrt(var_p),
               var_sample=var_s, sd_sample=math.sqrt(var_s) if n > 1 else float('nan'),
               q1=q1, q3=q3, iqr=q3 - q1,
               fence_lo=q1 - 1.5 * (q3 - q1), fence_hi=q3 + 1.5 * (q3 - q1))
    for k, v in out.items():
        print(f"  {k:>10} = {v}")
    return out


def zscore(x, mu, sd):
    return (x - mu) / sd


def rv_stats(xs, ps):
    """离散随机变量: 值 xs, 概率 ps → (E[X], Var, SD)."""
    m = sum(x * p for x, p in zip(xs, ps))
    v = sum(p * (x - m) ** 2 for x, p in zip(xs, ps))
    print(f"  sum(p) = {sum(ps)}  (应为 1)")
    print(f"  E[X] = {m}\n  Var  = {v}\n  SD   = {math.sqrt(v)}")
    return m, v, math.sqrt(v)


# ============================================================
# 推断 inference
# ============================================================

def crit_z(conf):
    """置信水平 conf 的 z* (e.g. crit_z(0.95) → 1.96)."""
    return normal_inv(1 - (1 - conf) / 2)


def crit_t(conf, df):
    return t_inv(1 - (1 - conf) / 2, df)


def ci_mean_z(xbar, sigma, n, conf=0.95):
    z = crit_z(conf)
    se = sigma / math.sqrt(n)
    me = z * se
    print(f"  z* = {z}\n  SE = {se}\n  ME = {me}\n  CI = ({xbar - me}, {xbar + me})")
    return xbar - me, xbar + me


def ci_mean_t(xbar, s, n, conf=0.95):
    t = crit_t(conf, n - 1)
    se = s / math.sqrt(n)
    me = t * se
    print(f"  t*({n-1}) = {t}\n  SE = {se}\n  ME = {me}\n  CI = ({xbar - me}, {xbar + me})")
    return xbar - me, xbar + me


def ci_prop(x, n, conf=0.95):
    ph = x / n
    z = crit_z(conf)
    se = math.sqrt(ph * (1 - ph) / n)
    me = z * se
    print(f"  p̂ = {ph}\n  z* = {z}\n  SE = {se}\n  ME = {me}\n  CI = ({ph - me}, {ph + me})")
    return ph - me, ph + me


def _p_from(stat, tail, cdf):
    c = cdf(stat)
    if tail == 'left':
        return c
    if tail == 'right':
        return 1 - c
    return 2 * min(c, 1 - c)


def z_test(xbar, mu0, sigma, n, tail='two'):
    z = (xbar - mu0) / (sigma / math.sqrt(n))
    p = _p_from(z, tail, normal_cdf)
    print(f"  z = {z}\n  p({tail}) = {p}")
    return z, p


def t_test(xbar, s, n, mu0, tail='two'):
    t = (xbar - mu0) / (s / math.sqrt(n))
    df = n - 1
    p = _p_from(t, tail, lambda x: t_cdf(x, df))
    print(f"  t = {t}, df = {df}\n  p({tail}) = {p}")
    return t, p


def t_test2(m1, s1, n1, m2, s2, n2, tail='two', pooled=False):
    if pooled:
        sp2 = ((n1 - 1) * s1 ** 2 + (n2 - 1) * s2 ** 2) / (n1 + n2 - 2)
        se = math.sqrt(sp2 * (1 / n1 + 1 / n2))
        df = n1 + n2 - 2
    else:
        a, b = s1 ** 2 / n1, s2 ** 2 / n2
        se = math.sqrt(a + b)
        df = (a + b) ** 2 / (a * a / (n1 - 1) + b * b / (n2 - 1))
    t = (m1 - m2) / se
    p = _p_from(t, tail, lambda x: t_cdf(x, df))
    print(f"  t = {t}, df = {df}, SE = {se}\n  p({tail}) = {p}")
    return t, df, p


def prop_test(x, n, p0, tail='two'):
    ph = x / n
    se = math.sqrt(p0 * (1 - p0) / n)
    z = (ph - p0) / se
    p = _p_from(z, tail, normal_cdf)
    print(f"  p̂ = {ph}\n  z = {z}\n  p({tail}) = {p}")
    return z, p


def prop_test2(x1, n1, x2, n2, tail='two'):
    p1, p2 = x1 / n1, x2 / n2
    pp = (x1 + x2) / (n1 + n2)
    se = math.sqrt(pp * (1 - pp) * (1 / n1 + 1 / n2))
    z = (p1 - p2) / se
    p = _p_from(z, tail, normal_cdf)
    print(f"  p̂1 = {p1}, p̂2 = {p2}, pooled = {pp}\n  z = {z}\n  p({tail}) = {p}")
    return z, p


def chi2_gof(obs, expected):
    stat = sum((o - e) ** 2 / e for o, e in zip(obs, expected))
    df = len(obs) - 1
    p = 1 - chi2_cdf(stat, df)
    print(f"  χ² = {stat}, df = {df}\n  p = {p}")
    return stat, df, p


def chi2_indep(table):
    """列联表独立性检验: chi2_indep([[10,20],[20,10]])."""
    rows = [sum(r) for r in table]
    cols = [sum(r[j] for r in table) for j in range(len(table[0]))]
    total = sum(rows)
    expected = [[rows[i] * cols[j] / total for j in range(len(cols))]
                for i in range(len(rows))]
    stat = sum((table[i][j] - expected[i][j]) ** 2 / expected[i][j]
               for i in range(len(rows)) for j in range(len(cols)))
    df = (len(rows) - 1) * (len(cols) - 1)
    p = 1 - chi2_cdf(stat, df)
    print(f"  expected = {expected}\n  χ² = {stat}, df = {df}\n  p = {p}")
    return stat, df, p


def bayes(priors, likelihoods):
    """bayes([P(H1),P(H2),...], [P(E|H1),P(E|H2),...]) → 后验."""
    joint = [p * l for p, l in zip(priors, likelihoods)]
    tot = sum(joint)
    post = [j / tot for j in joint]
    print(f"  P(E) = {tot}")
    for i, q in enumerate(post):
        print(f"  P(H{i+1}|E) = {q}")
    return post


# ============================================================
# 回归 regression
# ============================================================

def linreg(xs, ys):
    """最小二乘直线: 返回 (slope, intercept, r, r²) 并打印明细."""
    n = len(xs)
    mx, my = sum(xs) / n, sum(ys) / n
    sxx = sum((x - mx) ** 2 for x in xs)
    syy = sum((y - my) ** 2 for y in ys)
    sxy = sum((x - mx) * (y - my) for x, y in zip(xs, ys))
    slope = sxy / sxx
    intercept = my - slope * mx
    r = sxy / math.sqrt(sxx * syy)
    print(f"  x̄ = {mx}, ȳ = {my}")
    print(f"  Sxx = {sxx}, Syy = {syy}, Sxy = {sxy}")
    print(f"  slope b1 = {slope}\n  intercept b0 = {intercept}")
    print(f"  r = {r}\n  r² = {r * r}")
    print(f"  ŷ = {intercept} + {slope}·x")
    return slope, intercept, r, r * r


def predict(slope, intercept, x):
    return intercept + slope * x


# ============================================================
# 线性代数 linear algebra (pure python)
# ============================================================

def shape(A):
    return len(A), len(A[0])


def transpose(A):
    return [list(r) for r in zip(*A)]


def matmul(A, B):
    n, k = shape(A)
    k2, m = shape(B)
    assert k == k2, f"dims {n}x{k} · {k2}x{m}"
    return [[sum(A[i][t] * B[t][j] for t in range(k)) for j in range(m)]
            for i in range(n)]


def det(A):
    n = len(A)
    M = [row[:] for row in A]
    d = 1.0
    for c in range(n):
        piv = max(range(c, n), key=lambda r: abs(M[r][c]))
        if abs(M[piv][c]) < 1e-300:
            return 0.0
        if piv != c:
            M[piv], M[c] = M[c], M[piv]
            d = -d
        d *= M[c][c]
        for r in range(c + 1, n):
            f = M[r][c] / M[c][c]
            for j in range(c, n):
                M[r][j] -= f * M[c][j]
    return d


def inv(A):
    n = len(A)
    M = [row[:] + [1.0 if i == j else 0.0 for j in range(n)]
         for i, row in enumerate(A)]
    for c in range(n):
        piv = max(range(c, n), key=lambda r: abs(M[r][c]))
        if abs(M[piv][c]) < 1e-12:
            raise ValueError('singular matrix 不可逆')
        M[piv], M[c] = M[c], M[piv]
        p = M[c][c]
        M[c] = [x / p for x in M[c]]
        for r in range(n):
            if r != c and M[r][c]:
                f = M[r][c]
                M[r] = [x - f * y for x, y in zip(M[r], M[c])]
    return [row[n:] for row in M]


def rref(A):
    M = [row[:] for row in A]
    rows, cols = len(M), len(M[0])
    r = 0
    pivots = []
    for c in range(cols):
        if r >= rows:
            break
        piv = max(range(r, rows), key=lambda i: abs(M[i][c]))
        if abs(M[piv][c]) < 1e-10:
            continue
        M[piv], M[r] = M[r], M[piv]
        p = M[r][c]
        M[r] = [x / p for x in M[r]]
        for i in range(rows):
            if i != r and abs(M[i][c]) > 1e-300:
                f = M[i][c]
                M[i] = [x - f * y for x, y in zip(M[i], M[r])]
        pivots.append(c)
        r += 1
    M = [[0.0 if abs(x) < 1e-11 else x for x in row] for row in M]
    return M, pivots


def rank(A):
    return len(rref(A)[1])


def solve(A, b):
    """解 Ax=b（唯一解时返回 x 列表）."""
    aug = [row[:] + [bv] for row, bv in zip(A, b)]
    R, pivots = rref(aug)
    m = len(A[0])
    for row in R:
        if all(abs(v) < 1e-10 for v in row[:m]) and abs(row[m]) > 1e-10:
            raise ValueError('无解 (inconsistent system)')
    piv_cols = [c for c in pivots if c < m]
    if len(piv_cols) < m:
        raise ValueError(f'无穷多解 (free variables: {m - len(piv_cols)})')
    x = [0.0] * m
    for i, c in enumerate(piv_cols):
        x[c] = R[i][m]
    return x


def trace(A):
    return sum(A[i][i] for i in range(len(A)))


def eig2(A):
    """2x2 特征值 (via λ² − tr·λ + det = 0)."""
    tr, d = trace(A), det(A)
    disc = tr * tr - 4 * d
    if disc >= 0:
        s = math.sqrt(disc)
        return (tr + s) / 2, (tr - s) / 2
    s = math.sqrt(-disc)
    return complex(tr / 2, s / 2), complex(tr / 2, -s / 2)


def dot(u, v):
    return sum(a * b for a, b in zip(u, v))


def norm(u):
    return math.sqrt(dot(u, u))


def angle(u, v, degrees=False):
    c = dot(u, v) / (norm(u) * norm(v))
    a = math.acos(max(-1.0, min(1.0, c)))
    return math.degrees(a) if degrees else a


def cross(u, v):
    return [u[1] * v[2] - u[2] * v[1],
            u[2] * v[0] - u[0] * v[2],
            u[0] * v[1] - u[1] * v[0]]


def proj(u, v):
    """u 在 v 上的投影向量."""
    k = dot(u, v) / dot(v, v)
    return [k * x for x in v]


# ============================================================
# 微积分 calculus (numeric)
# ============================================================

def deriv(f, x, order=1):
    """数值导数 (order 1 或 2)."""
    if order == 1:
        h = max(1e-6, abs(x) * 1e-6)
        return (f(x - 2 * h) - 8 * f(x - h) + 8 * f(x + h) - f(x + 2 * h)) / (12 * h)
    h = max(1e-4, abs(x) * 1e-4)
    return (f(x + h) - 2 * f(x) + f(x - h)) / (h * h)


def integrate(f, a, b, n=200000):
    """Simpson 数值积分 ∫_a^b f dx."""
    if n % 2:
        n += 1
    h = (b - a) / n
    s = f(a) + f(b)
    s += 4 * sum(f(a + i * h) for i in range(1, n, 2))
    s += 2 * sum(f(a + i * h) for i in range(2, n, 2))
    return s * h / 3


def dbl_integrate(f, x0, x1, y0, y1, n=600):
    """二重积分 ∫∫ f(x,y) dy dx，y0/y1 可为常数或 x 的函数."""
    g0 = y0 if callable(y0) else (lambda x: y0)
    g1 = y1 if callable(y1) else (lambda x: y1)
    return integrate(lambda x: integrate(lambda y: f(x, y), g0(x), g1(x), n),
                     x0, x1, n)


def grad(f, p):
    """数值梯度，f 接收列表: grad(lambda v: v[0]**2*v[1], [2,3])."""
    out = []
    for i in range(len(p)):
        h = max(1e-6, abs(p[i]) * 1e-6)
        a, b, a2, b2 = p[:], p[:], p[:], p[:]
        a[i] += h; b[i] -= h; a2[i] += 2 * h; b2[i] -= 2 * h
        out.append((f(b2) - 8 * f(b) + 8 * f(a) - f(a2)) / (12 * h))
    return out


def second_deriv_test(fxx, fyy, fxy):
    """二元函数临界点判别: D = fxx·fyy − fxy²."""
    D = fxx * fyy - fxy * fxy
    if D > 0 and fxx > 0:
        v = 'local MIN 局部极小值'
    elif D > 0 and fxx < 0:
        v = 'local MAX 局部极大值'
    elif D < 0:
        v = 'SADDLE 鞍点'
    else:
        v = 'inconclusive 判别失效 (D=0)'
    print(f"  D = {D} → {v}")
    return D, v


def newton(f, x0, iters=100):
    """牛顿法求 f(x)=0."""
    x = x0
    for _ in range(iters):
        d = deriv(f, x)
        if abs(d) < 1e-300:
            break
        nx = x - f(x) / d
        if abs(nx - x) < 1e-13 * (1 + abs(nx)):
            return nx
        x = nx
    return x


# ============================================================
# Stanford ML math helpers (deterministic, pure stdlib)
# ============================================================

def add_intercept(X):
    """Prepend a column of 1s to a feature matrix."""
    return [[1.0] + list(r) for r in X]


def sigmoid(z):
    if z >= 0:
        ez = math.exp(-z)
        return 1 / (1 + ez)
    ez = math.exp(z)
    return ez / (1 + ez)


def sigmoid_grad(z):
    g = sigmoid(z)
    return g * (1 - g)


def _matvec(X, theta):
    return [dot(row, theta) for row in X]


def linear_cost_grad(X, y, theta, lam=0.0):
    """Linear-regression J(theta), grad with L2 regularization skipping theta[0]."""
    m, n = len(X), len(theta)
    h = _matvec(X, theta)
    err = [hi - yi for hi, yi in zip(h, y)]
    reg = lam / (2 * m) * sum(t * t for t in theta[1:])
    cost = sum(e * e for e in err) / (2 * m) + reg
    gradv = [sum(err[i] * X[i][j] for i in range(m)) / m + (lam * theta[j] / m if j else 0)
             for j in range(n)]
    return cost, gradv


def logistic_cost_grad(X, y, theta, lam=0.0):
    """Logistic-regression J(theta), grad with stable log-loss."""
    m, n = len(X), len(theta)
    z = _matvec(X, theta)
    h = [sigmoid(zi) for zi in z]
    terms = [max(zi, 0) - zi * yi + math.log1p(math.exp(-abs(zi)))
             for zi, yi in zip(z, y)]
    reg = lam / (2 * m) * sum(t * t for t in theta[1:])
    cost = sum(terms) / m + reg
    err = [hi - yi for hi, yi in zip(h, y)]
    gradv = [sum(err[i] * X[i][j] for i in range(m)) / m + (lam * theta[j] / m if j else 0)
             for j in range(n)]
    return cost, gradv


def gradient_descent(X, y, theta, alpha=0.01, iters=400, lam=0.0, logistic=False):
    """Batch gradient descent for linear or logistic regression."""
    t = list(theta)
    hist = []
    for i in range(iters):
        cost, gradv = (logistic_cost_grad if logistic else linear_cost_grad)(X, y, t, lam)
        t = [v - alpha * g for v, g in zip(t, gradv)]
        if i == 0 or i == iters - 1 or (i + 1) % max(1, iters // 10) == 0:
            hist.append((i + 1, cost))
    return t, hist


def normal_eqn(X, y, lam=0.0):
    """Regularized normal equation: theta=(X^T X + lambda L)^-1 X^T y."""
    Xt = transpose(X)
    XtX = matmul(Xt, X)
    for j in range(1, len(XtX)):
        XtX[j][j] += lam
    Xty = [dot(row, y) for row in Xt]
    return solve(XtX, Xty)


def feature_normalize(X):
    """Column-wise mean normalization using sample std, matching common ML exercise convention."""
    m, n = len(X), len(X[0])
    mu = [sum(row[j] for row in X) / m for j in range(n)]
    sigma = []
    for j in range(n):
        ss = sum((row[j] - mu[j]) ** 2 for row in X)
        sigma.append(math.sqrt(ss / (m - 1)) if m > 1 and ss else 1.0)
    Xn = [[(row[j] - mu[j]) / sigma[j] for j in range(n)] for row in X]
    return Xn, mu, sigma


def poly_features(xs, degree):
    return [[x ** d for d in range(1, degree + 1)] for x in xs]


def sqdist(u, v):
    return sum((a - b) ** 2 for a, b in zip(u, v))


def kernel(u, v, kind='rbf', sigma=1.0, degree=2, gamma=1.0, coef0=1.0):
    if kind == 'linear':
        return dot(u, v)
    if kind in ('poly', 'polynomial'):
        return (gamma * dot(u, v) + coef0) ** degree
    return math.exp(-sqdist(u, v) / (2 * sigma * sigma))


def covariance(X):
    m, n = len(X), len(X[0])
    mu = [sum(row[j] for row in X) / m for j in range(n)]
    Xc = [[row[j] - mu[j] for j in range(n)] for row in X]
    S = [[sum(Xc[i][a] * Xc[i][b] for i in range(m)) / m for b in range(n)]
         for a in range(n)]
    return S, Xc, mu


def pca2(X, k=1):
    """PCA for two-feature data. Returns dict with mu, covariance, eigenvalues, components, Z, recovered."""
    S, Xc, mu = covariance(X)
    vals = list(eig2(S))
    comps = []
    for val in vals:
        lam = val.real if isinstance(val, complex) else val
        if abs(S[0][1]) > 1e-12:
            v = [lam - S[1][1], S[0][1]]
        elif abs(S[1][0]) > 1e-12:
            v = [S[1][0], lam - S[0][0]]
        else:
            v = [1, 0] if S[0][0] >= S[1][1] else [0, 1]
        nv = norm(v) or 1
        comps.append((lam, [x / nv for x in v]))
    comps.sort(key=lambda x: x[0], reverse=True)
    U = [v for _, v in comps[:k]]
    Z = [[dot(row, u) for u in U] for row in Xc]
    rec = [[mu[j] + sum(z[i] * U[i][j] for i in range(k)) for j in range(2)] for z in Z]
    total = sum(max(0, val) for val, _ in comps) or 1
    return dict(mu=mu, covariance=S, eigenvalues=[val for val, _ in comps],
                explained=[max(0, val) / total for val, _ in comps],
                components=U, Z=Z, recovered=rec)


def confusion_binary(y_true, scores, threshold=0.5):
    tp = fp = tn = fn = 0
    for y, s in zip(y_true, scores):
        pred = 1 if s >= threshold else 0
        y = 1 if y else 0
        if y and pred:
            tp += 1
        elif (not y) and pred:
            fp += 1
        elif (not y) and (not pred):
            tn += 1
        else:
            fn += 1
    precision = tp / max(1e-12, tp + fp)
    recall = tp / max(1e-12, tp + fn)
    return dict(tp=tp, fp=fp, tn=tn, fn=fn,
                accuracy=(tp + tn) / max(1, len(y_true)),
                precision=precision, recall=recall,
                specificity=tn / max(1e-12, tn + fp),
                f1=2 * precision * recall / max(1e-12, precision + recall))


def kmeans_step(X, centroids):
    assignments = []
    for x in X:
        assignments.append(min(range(len(centroids)), key=lambda i: sqdist(x, centroids[i])))
    k, n = len(centroids), len(centroids[0])
    sums = [[0.0] * n for _ in range(k)]
    counts = [0] * k
    for x, a in zip(X, assignments):
        counts[a] += 1
        for j in range(n):
            sums[a][j] += x[j]
    newc = [[sums[i][j] / counts[i] if counts[i] else centroids[i][j] for j in range(n)]
            for i in range(k)]
    distortion = sum(sqdist(x, centroids[a]) for x, a in zip(X, assignments)) / len(X)
    return assignments, newc, distortion


def estimate_gaussian(X):
    m, n = len(X), len(X[0])
    mu = [sum(row[j] for row in X) / m for j in range(n)]
    var = [sum((row[j] - mu[j]) ** 2 for row in X) / m or 1e-12 for j in range(n)]
    return mu, var


def gaussian_diag_pdf(x, mu, var):
    p = 1.0
    for xi, muj, vj in zip(x, mu, var):
        vj = max(vj, 1e-12)
        p *= math.exp(-((xi - muj) ** 2) / (2 * vj)) / math.sqrt(2 * math.pi * vj)
    return p


def entropy(labels):
    n = len(labels)
    counts = {}
    for y in labels:
        counts[y] = counts.get(y, 0) + 1
    return -sum((c / n) * math.log(c / n, 2) for c in counts.values())


def gini(labels):
    n = len(labels)
    counts = {}
    for y in labels:
        counts[y] = counts.get(y, 0) + 1
    return 1 - sum((c / n) ** 2 for c in counts.values())


def info_gain(parent, left, right):
    n = len(parent)
    return entropy(parent) - len(left) / n * entropy(left) - len(right) / n * entropy(right)


def _help():
    groups = {
        '分布': ['normal_pdf/cdf/inv/between', 'binom_pmf/cdf', 'pois_pmf/cdf',
                 'geom_pmf/cdf', 'hyper_pmf', 'expo_cdf', 'unif_cdf',
                 't_pdf/cdf/inv', 'chi2_cdf/inv', 'f_cdf/inv'],
        '描述统计': ['describe(data)', 'zscore', 'rv_stats(xs,ps)'],
        '推断': ['crit_z/crit_t', 'ci_mean_z/ci_mean_t/ci_prop',
                 'z_test/t_test/t_test2/prop_test/prop_test2',
                 'chi2_gof/chi2_indep', 'bayes(priors,likelihoods)'],
        '回归': ['linreg(xs,ys)', 'predict'],
        '线性代数': ['matmul/transpose/det/inv/rref/rank/solve/trace/eig2',
                     'dot/norm/angle/cross/proj'],
        '微积分': ['deriv(f,x)', 'integrate(f,a,b)', 'dbl_integrate',
                   'grad(f,p)', 'second_deriv_test', 'newton'],
        'Stanford ML': ['add_intercept', 'sigmoid/sigmoid_grad',
                        'linear_cost_grad/logistic_cost_grad', 'gradient_descent',
                        'normal_eqn', 'feature_normalize', 'poly_features',
                        'kernel/sqdist', 'pca2', 'confusion_binary',
                        'kmeans_step', 'estimate_gaussian/gaussian_diag_pdf',
                        'entropy/gini/info_gain'],
        '组合数学': ['comb(n,r)', 'perm(n,r)', 'factorial(n)'],
    }
    print('questkit 函数一览:')
    for g, fns in groups.items():
        print(f'  [{g}]')
        for fn in fns:
            print(f'    {fn}')


if __name__ == '__main__':
    print(__doc__)
    print("输入 _help() 查看全部函数")

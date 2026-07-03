/* stats.js — probability & statistics core (browser + node, no dependencies)
 * Special functions use standard series / continued-fraction algorithms
 * (Lanczos log-gamma, regularized incomplete gamma & beta), giving ~1e-12
 * accuracy — far beyond exam tolerance. */
(function (root) {
  'use strict';

  // ---------- special functions ----------
  const LANCZOS = [
    0.99999999999980993, 676.5203681218851, -1259.1392167224028,
    771.32342877765313, -176.61502916214059, 12.507343278686905,
    -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7
  ];

  function lgamma(x) {
    if (x < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * x)) - lgamma(1 - x);
    x -= 1;
    let a = LANCZOS[0];
    const t = x + 7.5;
    for (let i = 1; i < 9; i++) a += LANCZOS[i] / (x + i);
    return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
  }

  // Regularized lower incomplete gamma P(a,x)
  function gammp(a, x) {
    if (x < 0 || a <= 0) return NaN;
    if (x === 0) return 0;
    if (x < a + 1) {           // series expansion
      let ap = a, sum = 1 / a, del = sum;
      for (let n = 0; n < 1000; n++) {
        ap++; del *= x / ap; sum += del;
        if (Math.abs(del) < Math.abs(sum) * 1e-16) break;
      }
      return sum * Math.exp(-x + a * Math.log(x) - lgamma(a));
    }
    return 1 - gcf(a, x);      // continued fraction for Q
  }

  function gcf(a, x) {         // regularized upper incomplete gamma Q(a,x)
    const FPMIN = 1e-300, EPS = 1e-16;
    let b = x + 1 - a, c = 1 / FPMIN, d = 1 / b, h = d;
    for (let i = 1; i <= 1000; i++) {
      const an = -i * (i - a);
      b += 2;
      d = an * d + b; if (Math.abs(d) < FPMIN) d = FPMIN;
      c = b + an / c; if (Math.abs(c) < FPMIN) c = FPMIN;
      d = 1 / d;
      const del = d * c; h *= del;
      if (Math.abs(del - 1) < EPS) break;
    }
    return Math.exp(-x + a * Math.log(x) - lgamma(a)) * h;
  }
  function gammq(a, x) { return 1 - gammp(a, x); }

  function erf(x) { return x >= 0 ? gammp(0.5, x * x) : -gammp(0.5, x * x); }
  function erfc(x) { return x >= 0 ? gammq(0.5, x * x) : 1 + gammp(0.5, x * x); }

  // Regularized incomplete beta I_x(a,b)
  function ibeta(a, b, x) {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    const bt = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) +
      a * Math.log(x) + b * Math.log(1 - x));
    if (x < (a + 1) / (a + b + 2)) return bt * betacf(a, b, x) / a;
    return 1 - bt * betacf(b, a, 1 - x) / b;
  }

  function betacf(a, b, x) {
    const MAXIT = 500, EPS = 1e-15, FPMIN = 1e-300;
    const qab = a + b, qap = a + 1, qam = a - 1;
    let c = 1, d = 1 - qab * x / qap;
    if (Math.abs(d) < FPMIN) d = FPMIN;
    d = 1 / d;
    let h = d;
    for (let m = 1; m <= MAXIT; m++) {
      const m2 = 2 * m;
      let aa = m * (b - m) * x / ((qam + m2) * (a + m2));
      d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN;
      c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN;
      d = 1 / d; h *= d * c;
      aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
      d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN;
      c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN;
      d = 1 / d;
      const del = d * c; h *= del;
      if (Math.abs(del - 1) < EPS) break;
    }
    return h;
  }

  // Generic inverse-CDF by bisection on a monotone cdf.
  function invByBisect(cdf, p, lo, hi) {
    if (p <= 0 || p >= 1) {
      if (p === 0) return lo;
      if (p === 1) return hi;
      return NaN;
    }
    for (let i = 0; i < 400; i++) {
      const mid = (lo + hi) / 2;
      if (cdf(mid) < p) lo = mid; else hi = mid;
      if (hi - lo < Math.max(1e-13, Math.abs(mid) * 1e-13)) break;
    }
    return (lo + hi) / 2;
  }

  // ---------- combinatorics ----------
  function factExact(n) { // BigInt for n<=500, else NaN (use lnFact)
    if (n < 0 || !Number.isInteger(n)) return null;
    let r = 1n;
    for (let i = 2n; i <= BigInt(n); i++) r *= i;
    return r;
  }
  function lnFact(n) { return lgamma(n + 1); }
  function nCr(n, r) {
    if (r < 0 || r > n) return 0;
    r = Math.min(r, n - r);
    let out = 1;
    for (let i = 0; i < r; i++) out = out * (n - i) / (i + 1);
    return Math.round(out) === out || out > 1e15 ? out : Math.round(out * 1e9) / 1e9;
  }
  function nCrExact(n, r) {
    if (r < 0 || r > n) return 0n;
    r = Math.min(r, n - r);
    let num = 1n, den = 1n;
    for (let i = 0; i < r; i++) { num *= BigInt(n - i); den *= BigInt(i + 1); }
    return num / den;
  }
  function nPr(n, r) {
    if (r < 0 || r > n) return 0;
    let out = 1;
    for (let i = 0; i < r; i++) out *= (n - i);
    return out;
  }
  function nPrExact(n, r) {
    if (r < 0 || r > n) return 0n;
    let out = 1n;
    for (let i = 0; i < r; i++) out *= BigInt(n - i);
    return out;
  }

  // ---------- descriptive statistics ----------
  function quantileSorted(s, q) {
    // linear interpolation between order statistics (type 7, Excel/NumPy default)
    const n = s.length;
    if (n === 1) return s[0];
    const h = (n - 1) * q, lo = Math.floor(h), hi = Math.ceil(h);
    return s[lo] + (h - lo) * (s[hi] - s[lo]);
  }
  function quartilesTukey(s) {
    // "split the data" method taught in most intro-stats courses
    const n = s.length, half = Math.floor(n / 2);
    const lower = s.slice(0, half);
    const upper = n % 2 === 0 ? s.slice(half) : s.slice(half + 1);
    const med = a => {
      const m = a.length;
      return m % 2 ? a[(m - 1) / 2] : (a[m / 2 - 1] + a[m / 2]) / 2;
    };
    return { q1: med(lower), q3: med(upper) };
  }
  function descStats(arr) {
    const n = arr.length;
    if (n === 0) throw new Error('no data');
    const s = arr.slice().sort((a, b) => a - b);
    const sum = arr.reduce((a, b) => a + b, 0);
    const mean = sum / n;
    const median = n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
    let ssd = 0;
    for (const x of arr) ssd += (x - mean) * (x - mean);
    const varP = ssd / n, varS = n > 1 ? ssd / (n - 1) : NaN;
    // mode(s)
    const freq = new Map();
    for (const x of arr) freq.set(x, (freq.get(x) || 0) + 1);
    const maxF = Math.max(...freq.values());
    const modes = maxF > 1 ? [...freq.entries()].filter(e => e[1] === maxF).map(e => e[0]).sort((a, b) => a - b) : [];
    const tk = quartilesTukey(s);
    const q1i = quantileSorted(s, 0.25), q3i = quantileSorted(s, 0.75);
    const iqr = tk.q3 - tk.q1;
    return {
      n, sum, mean, median, modes,
      min: s[0], max: s[n - 1], range: s[n - 1] - s[0],
      varP, sdP: Math.sqrt(varP), varS, sdS: Math.sqrt(varS),
      q1: tk.q1, q3: tk.q3, iqr,
      q1interp: q1i, q3interp: q3i,
      fenceLo: tk.q1 - 1.5 * iqr, fenceHi: tk.q3 + 1.5 * iqr,
      sorted: s
    };
  }

  function rvStats(xs, ps) {
    const sp = ps.reduce((a, b) => a + b, 0);
    let mean = 0;
    for (let i = 0; i < xs.length; i++) mean += xs[i] * ps[i];
    let v = 0, ex2 = 0;
    for (let i = 0; i < xs.length; i++) { v += ps[i] * (xs[i] - mean) ** 2; ex2 += ps[i] * xs[i] * xs[i]; }
    return { sumP: sp, mean, ex2, variance: v, sd: Math.sqrt(v) };
  }

  // ---------- distributions ----------
  const binom = {
    pmf(k, n, p) {
      if (k < 0 || k > n || !Number.isInteger(k)) return 0;
      if (p === 0) return k === 0 ? 1 : 0;
      if (p === 1) return k === n ? 1 : 0;
      return Math.exp(lnFact(n) - lnFact(k) - lnFact(n - k) + k * Math.log(p) + (n - k) * Math.log(1 - p));
    },
    cdf(k, n, p) {
      k = Math.floor(k);
      if (k < 0) return 0;
      if (k >= n) return 1;
      // regularized incomplete beta identity (accurate for large n)
      return ibeta(n - k, k + 1, 1 - p);
    },
    mean: (n, p) => n * p,
    variance: (n, p) => n * p * (1 - p)
  };

  const pois = {
    pmf(k, l) {
      if (k < 0 || !Number.isInteger(k)) return 0;
      return Math.exp(-l + k * Math.log(l) - lnFact(k));
    },
    cdf(k, l) {
      k = Math.floor(k);
      if (k < 0) return 0;
      return gammq(k + 1, l); // P(X<=k) = Q(k+1, λ)
    },
    mean: l => l, variance: l => l
  };

  const geom = { // "number of trials until first success", k = 1,2,3,...
    pmfTrials: (k, p) => (k >= 1 && Number.isInteger(k)) ? Math.pow(1 - p, k - 1) * p : 0,
    cdfTrials: (k, p) => k < 1 ? 0 : 1 - Math.pow(1 - p, Math.floor(k)),
    meanTrials: p => 1 / p,
    varTrials: p => (1 - p) / (p * p),
    // "number of failures before first success", k = 0,1,2,...
    pmfFail: (k, p) => (k >= 0 && Number.isInteger(k)) ? Math.pow(1 - p, k) * p : 0,
    cdfFail: (k, p) => k < 0 ? 0 : 1 - Math.pow(1 - p, Math.floor(k) + 1)
  };

  const hyper = { // N population, K successes in pop, n draws
    pmf(k, N, K, n) {
      if (k < Math.max(0, n - (N - K)) || k > Math.min(K, n)) return 0;
      return Math.exp(
        lnFact(K) - lnFact(k) - lnFact(K - k) +
        lnFact(N - K) - lnFact(n - k) - lnFact(N - K - (n - k)) -
        (lnFact(N) - lnFact(n) - lnFact(N - n)));
    },
    cdf(k, N, K, n) {
      let s = 0;
      for (let i = Math.max(0, n - (N - K)); i <= Math.floor(k); i++) s += hyper.pmf(i, N, K, n);
      return Math.min(1, s);
    },
    mean: (N, K, n) => n * K / N
  };

  const unif = {
    pdf: (x, a, b) => (x >= a && x <= b) ? 1 / (b - a) : 0,
    cdf: (x, a, b) => x < a ? 0 : x > b ? 1 : (x - a) / (b - a),
    inv: (p, a, b) => a + p * (b - a),
    mean: (a, b) => (a + b) / 2,
    variance: (a, b) => (b - a) ** 2 / 12
  };

  const normal = {
    pdf: (x, mu = 0, s = 1) => Math.exp(-0.5 * ((x - mu) / s) ** 2) / (s * Math.sqrt(2 * Math.PI)),
    cdf(x, mu = 0, s = 1) {
      const z = (x - mu) / s;
      return z >= 0 ? 1 - 0.5 * erfc(z / Math.SQRT2) : 0.5 * erfc(-z / Math.SQRT2);
    },
    inv(p, mu = 0, s = 1) {
      const z = invByBisect(t => normal.cdf(t, 0, 1), p, -42, 42);
      return mu + s * z;
    }
  };

  const expo = { // rate λ
    pdf: (x, l) => x < 0 ? 0 : l * Math.exp(-l * x),
    cdf: (x, l) => x < 0 ? 0 : 1 - Math.exp(-l * x),
    inv: (p, l) => -Math.log(1 - p) / l,
    mean: l => 1 / l, variance: l => 1 / (l * l)
  };

  const tdist = {
    pdf(x, df) {
      return Math.exp(lgamma((df + 1) / 2) - lgamma(df / 2)
        - 0.5 * Math.log(df * Math.PI)
        - ((df + 1) / 2) * Math.log(1 + x * x / df));
    },
    cdf(t, df) {
      if (t === 0) return 0.5;
      const p = 0.5 * ibeta(df / 2, 0.5, df / (df + t * t));
      return t > 0 ? 1 - p : p;
    },
    inv(p, df) {
      if (p === 0.5) return 0;
      return invByBisect(t => tdist.cdf(t, df), p, -1e6, 1e6);
    }
  };

  const chi2 = {
    pdf(x, df) {
      if (x <= 0) return 0;
      return Math.exp((df / 2 - 1) * Math.log(x) - x / 2 - lgamma(df / 2) - (df / 2) * Math.log(2));
    },
    cdf: (x, df) => x <= 0 ? 0 : gammp(df / 2, x / 2),
    inv(p, df) {
      let hi = Math.max(10, df * 4);
      while (chi2.cdf(hi, df) < p && hi < 1e12) hi *= 2;
      return invByBisect(x => chi2.cdf(x, df), p, 0, hi);
    }
  };

  const fdist = {
    pdf(x, d1, d2) {
      if (x <= 0) return 0;
      const l = (d1 / 2) * Math.log(d1) + (d2 / 2) * Math.log(d2) + (d1 / 2 - 1) * Math.log(x)
        - ((d1 + d2) / 2) * Math.log(d2 + d1 * x)
        + lgamma((d1 + d2) / 2) - lgamma(d1 / 2) - lgamma(d2 / 2);
      return Math.exp(l);
    },
    cdf: (x, d1, d2) => x <= 0 ? 0 : ibeta(d1 / 2, d2 / 2, d1 * x / (d1 * x + d2)),
    inv(p, d1, d2) {
      let hi = 10;
      while (fdist.cdf(hi, d1, d2) < p && hi < 1e12) hi *= 2;
      return invByBisect(x => fdist.cdf(x, d1, d2), p, 0, hi);
    }
  };

  // ---------- inference ----------
  function critZ(conf) { return normal.inv(1 - (1 - conf) / 2); }
  function critT(conf, df) { return tdist.inv(1 - (1 - conf) / 2, df); }

  function ciMeanZ(mean, sigma, n, conf) {
    const z = critZ(conf), se = sigma / Math.sqrt(n), me = z * se;
    return { crit: z, se, me, lo: mean - me, hi: mean + me };
  }
  function ciMeanT(mean, s, n, conf) {
    const t = critT(conf, n - 1), se = s / Math.sqrt(n), me = t * se;
    return { crit: t, df: n - 1, se, me, lo: mean - me, hi: mean + me };
  }
  function ciProp(x, n, conf) {
    const ph = x / n, z = critZ(conf), se = Math.sqrt(ph * (1 - ph) / n), me = z * se;
    return { phat: ph, crit: z, se, me, lo: ph - me, hi: ph + me };
  }
  function welchDf(s1, n1, s2, n2) {
    const a = s1 * s1 / n1, b = s2 * s2 / n2;
    return (a + b) ** 2 / (a * a / (n1 - 1) + b * b / (n2 - 1));
  }
  function ciTwoMean(m1, s1, n1, m2, s2, n2, conf, pooled) {
    const diff = m1 - m2;
    let se, df;
    if (pooled) {
      const sp2 = ((n1 - 1) * s1 * s1 + (n2 - 1) * s2 * s2) / (n1 + n2 - 2);
      se = Math.sqrt(sp2 * (1 / n1 + 1 / n2));
      df = n1 + n2 - 2;
    } else {
      se = Math.sqrt(s1 * s1 / n1 + s2 * s2 / n2);
      df = welchDf(s1, n1, s2, n2);
    }
    const t = critT(conf, df), me = t * se;
    return { diff, se, df, crit: t, me, lo: diff - me, hi: diff + me };
  }
  function ciTwoProp(x1, n1, x2, n2, conf) {
    const p1 = x1 / n1, p2 = x2 / n2, diff = p1 - p2;
    const se = Math.sqrt(p1 * (1 - p1) / n1 + p2 * (1 - p2) / n2);
    const z = critZ(conf), me = z * se;
    return { p1, p2, diff, se, crit: z, me, lo: diff - me, hi: diff + me };
  }

  function pFromStat(stat, tail, cdfFn) {
    const c = cdfFn(stat);
    if (tail === 'left') return c;
    if (tail === 'right') return 1 - c;
    return 2 * Math.min(c, 1 - c); // two-sided
  }
  function zTest(mean, mu0, sigma, n, tail) {
    const se = sigma / Math.sqrt(n), z = (mean - mu0) / se;
    return { stat: z, se, p: pFromStat(z, tail, x => normal.cdf(x)) };
  }
  function tTest1(mean, s, n, mu0, tail) {
    const se = s / Math.sqrt(n), t = (mean - mu0) / se, df = n - 1;
    return { stat: t, df, se, p: pFromStat(t, tail, x => tdist.cdf(x, df)) };
  }
  function tTest2(m1, s1, n1, m2, s2, n2, tail, pooled) {
    let se, df;
    if (pooled) {
      const sp2 = ((n1 - 1) * s1 * s1 + (n2 - 1) * s2 * s2) / (n1 + n2 - 2);
      se = Math.sqrt(sp2 * (1 / n1 + 1 / n2));
      df = n1 + n2 - 2;
    } else {
      se = Math.sqrt(s1 * s1 / n1 + s2 * s2 / n2);
      df = welchDf(s1, n1, s2, n2);
    }
    const t = (m1 - m2) / se;
    return { stat: t, df, se, p: pFromStat(t, tail, x => tdist.cdf(x, df)) };
  }
  function propTest1(x, n, p0, tail) {
    const ph = x / n, se = Math.sqrt(p0 * (1 - p0) / n), z = (ph - p0) / se;
    return { phat: ph, stat: z, se, p: pFromStat(z, tail, v => normal.cdf(v)) };
  }
  function propTest2(x1, n1, x2, n2, tail) {
    const p1 = x1 / n1, p2 = x2 / n2, pp = (x1 + x2) / (n1 + n2);
    const se = Math.sqrt(pp * (1 - pp) * (1 / n1 + 1 / n2));
    const z = (p1 - p2) / se;
    return { p1, p2, pooled: pp, stat: z, se, p: pFromStat(z, tail, v => normal.cdf(v)) };
  }
  function chi2GOF(obs, exp) {
    let stat = 0;
    const terms = [];
    for (let i = 0; i < obs.length; i++) {
      const t = (obs[i] - exp[i]) ** 2 / exp[i];
      terms.push(t); stat += t;
    }
    const df = obs.length - 1;
    return { stat, df, terms, p: 1 - chi2.cdf(stat, df) };
  }
  function chi2Indep(table) {
    const R = table.length, C = table[0].length;
    const rowS = table.map(r => r.reduce((a, b) => a + b, 0));
    const colS = table[0].map((_, j) => table.reduce((a, r) => a + r[j], 0));
    const total = rowS.reduce((a, b) => a + b, 0);
    const expected = table.map((r, i) => r.map((_, j) => rowS[i] * colS[j] / total));
    let stat = 0;
    for (let i = 0; i < R; i++) for (let j = 0; j < C; j++)
      stat += (table[i][j] - expected[i][j]) ** 2 / expected[i][j];
    const df = (R - 1) * (C - 1);
    return { stat, df, expected, rowS, colS, total, p: 1 - chi2.cdf(stat, df) };
  }

  // ---------- correlation / simple linear regression ----------
  function linreg(xs, ys) {
    const n = xs.length;
    if (n !== ys.length || n < 2) throw new Error('需要成对数据 (paired data, n>=2)');
    const mx = xs.reduce((a, b) => a + b, 0) / n;
    const my = ys.reduce((a, b) => a + b, 0) / n;
    let sxx = 0, syy = 0, sxy = 0;
    for (let i = 0; i < n; i++) {
      sxx += (xs[i] - mx) ** 2;
      syy += (ys[i] - my) ** 2;
      sxy += (xs[i] - mx) * (ys[i] - my);
    }
    const slope = sxy / sxx, intercept = my - slope * mx;
    const r = sxy / Math.sqrt(sxx * syy);
    let sse = 0;
    for (let i = 0; i < n; i++) {
      const e = ys[i] - (intercept + slope * xs[i]);
      sse += e * e;
    }
    const seReg = n > 2 ? Math.sqrt(sse / (n - 2)) : NaN;
    const seSlope = n > 2 ? seReg / Math.sqrt(sxx) : NaN;
    return {
      n, meanX: mx, meanY: my, sxx, syy, sxy, slope, intercept,
      r, r2: r * r, sse, ssr: syy - sse, sst: syy, seReg, seSlope,
      sdX: Math.sqrt(sxx / (n - 1)), sdY: Math.sqrt(syy / (n - 1)),
      predict: x => intercept + slope * x
    };
  }

  // ---------- Bayes ----------
  // priors[i], likelihoods[i] = P(E | H_i)  →  posteriors
  function bayes(priors, likes) {
    const joint = priors.map((p, i) => p * likes[i]);
    const total = joint.reduce((a, b) => a + b, 0);
    return { joint, totalProb: total, posteriors: joint.map(j => j / total) };
  }

  const api = {
    lgamma, gammp, gammq, erf, erfc, ibeta, invByBisect,
    factExact, lnFact, nCr, nCrExact, nPr, nPrExact,
    descStats, rvStats,
    binom, pois, geom, hyper, unif, normal, expo, tdist, chi2, fdist,
    critZ, critT, ciMeanZ, ciMeanT, ciProp, ciTwoMean, ciTwoProp, welchDf,
    zTest, tTest1, tTest2, propTest1, propTest2, chi2GOF, chi2Indep,
    linreg, bayes
  };
  root.QStats = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);

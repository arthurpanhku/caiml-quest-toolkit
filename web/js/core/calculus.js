/* calculus.js — numeric calculus core (browser + node, no dependencies)
 * Symbolic differentiation lives in sym.js (uses mathjs). */
(function (root) {
  'use strict';

  // Central-difference derivative of f at x (order 1 or 2)
  function numDeriv(f, x, order) {
    order = order || 1;
    if (order === 1) {
      const h = Math.max(1e-6, Math.abs(x) * 1e-6);
      // 5-point stencil
      return (f(x - 2 * h) - 8 * f(x - h) + 8 * f(x + h) - f(x + 2 * h)) / (12 * h);
    }
    if (order === 2) {
      // larger step: 2nd differences are roundoff-sensitive
      const h = Math.max(1e-4, Math.abs(x) * 1e-4);
      return (f(x + h) - 2 * f(x) + f(x - h)) / (h * h);
    }
    throw new Error('order must be 1 or 2');
  }

  // Gradient of f(vec) at point p (arrays)
  function numGrad(f, p) {
    return p.map((_, i) => {
      const h = Math.max(1e-6, Math.abs(p[i]) * 1e-6);
      const a = p.slice(), b = p.slice(), a2 = p.slice(), b2 = p.slice();
      a[i] += h; b[i] -= h; a2[i] += 2 * h; b2[i] -= 2 * h;
      return (f(b2) - 8 * f(b) + 8 * f(a) - f(a2)) / (12 * h);
    });
  }

  // Hessian of f(vec) at point p
  function numHessian(f, p) {
    const n = p.length;
    const H = Array.from({ length: n }, () => new Array(n).fill(0));
    const h = p.map(x => Math.max(1e-4, Math.abs(x) * 1e-4));
    for (let i = 0; i < n; i++) {
      for (let j = i; j < n; j++) {
        if (i === j) {
          const a = p.slice(), b = p.slice();
          a[i] += h[i]; b[i] -= h[i];
          H[i][i] = (f(a) - 2 * f(p) + f(b)) / (h[i] * h[i]);
        } else {
          const pp = p.slice(), pm = p.slice(), mp = p.slice(), mm = p.slice();
          pp[i] += h[i]; pp[j] += h[j];
          pm[i] += h[i]; pm[j] -= h[j];
          mp[i] -= h[i]; mp[j] += h[j];
          mm[i] -= h[i]; mm[j] -= h[j];
          H[i][j] = H[j][i] = (f(pp) - f(pm) - f(mp) + f(mm)) / (4 * h[i] * h[j]);
        }
      }
    }
    return H;
  }

  // Composite Simpson on [a,b] with n subintervals (n forced even)
  function simpson(f, a, b, n) {
    n = n || 2000;
    if (n % 2) n++;
    const h = (b - a) / n;
    let s = f(a) + f(b);
    for (let i = 1; i < n; i++) s += f(a + i * h) * (i % 2 ? 4 : 2);
    return s * h / 3;
  }

  // Adaptive: doubles n until stable
  function integrate(f, a, b) {
    if (a === b) return 0;
    let n = 64, prev = simpson(f, a, b, n);
    for (let k = 0; k < 12; k++) {
      n *= 2;
      const cur = simpson(f, a, b, n);
      if (Math.abs(cur - prev) < 1e-10 * (1 + Math.abs(cur))) return cur;
      prev = cur;
    }
    return prev;
  }

  // Double integral ∫_{x0}^{x1} ∫_{y0(x)}^{y1(x)} f(x,y) dy dx
  // y0/y1 may be numbers or functions of x.
  function dblIntegrate(f, x0, x1, y0, y1, n) {
    n = n || 400;
    const g0 = typeof y0 === 'function' ? y0 : () => y0;
    const g1 = typeof y1 === 'function' ? y1 : () => y1;
    return simpson(x => {
      const a = g0(x), b = g1(x);
      if (a === b) return 0;
      return simpson(y => f(x, y), a, b, n);
    }, x0, x1, n);
  }

  // Numeric limit estimate of f at a (from both sides)
  function limitEst(f, a) {
    const seq = [1e-3, 1e-4, 1e-5, 1e-6, 1e-7];
    const left = seq.map(h => f(a - h)).filter(v => isFinite(v));
    const right = seq.map(h => f(a + h)).filter(v => isFinite(v));
    const l = left.length ? left[left.length - 1] : NaN;
    const r = right.length ? right[right.length - 1] : NaN;
    const agree = isFinite(l) && isFinite(r) && Math.abs(l - r) < 1e-4 * (1 + Math.abs(l));
    return { left: l, right: r, twoSided: agree ? (l + r) / 2 : NaN, agree };
  }

  // Second-derivative test for f(x,y) given fxx, fyy, fxy at a critical point
  function secondDerivTest(fxx, fyy, fxy) {
    const D = fxx * fyy - fxy * fxy;
    let verdict;
    if (D > 0 && fxx > 0) verdict = 'local minimum 局部极小值';
    else if (D > 0 && fxx < 0) verdict = 'local maximum 局部极大值';
    else if (D < 0) verdict = 'saddle point 鞍点';
    else verdict = 'inconclusive 判别失效 (D=0)';
    return { D, verdict };
  }

  // Newton's method for ∇f = 0 in 2 variables, from initial guess (numeric)
  function criticalPoint2D(f, x0, y0) {
    let p = [x0, y0];
    for (let i = 0; i < 100; i++) {
      const g = numGrad(f, p);
      const H = numHessian(f, p);
      const det = H[0][0] * H[1][1] - H[0][1] * H[1][0];
      if (Math.abs(det) < 1e-14) return { ok: false, reason: 'Hessian singular', p };
      const dx = (H[1][1] * g[0] - H[0][1] * g[1]) / det;
      const dy = (-H[1][0] * g[0] + H[0][0] * g[1]) / det;
      p = [p[0] - dx, p[1] - dy];
      if (Math.abs(dx) + Math.abs(dy) < 1e-12) {
        return { ok: true, p, grad: numGrad(f, p), iters: i + 1 };
      }
    }
    return { ok: false, reason: 'did not converge', p };
  }

  // Newton's method for f(x)=0 (single variable)
  function newton1D(f, x0) {
    let x = x0;
    for (let i = 0; i < 200; i++) {
      const fx = f(x);
      const d = numDeriv(f, x);
      if (Math.abs(d) < 1e-300) return { ok: false, x };
      const nx = x - fx / d;
      if (Math.abs(nx - x) < 1e-13 * (1 + Math.abs(nx))) return { ok: true, x: nx, iters: i + 1 };
      x = nx;
    }
    return { ok: Math.abs(f(x)) < 1e-8, x };
  }

  const api = {
    numDeriv, numGrad, numHessian, simpson, integrate, dblIntegrate,
    limitEst, secondDerivTest, criticalPoint2D, newton1D
  };
  root.QCalc = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);

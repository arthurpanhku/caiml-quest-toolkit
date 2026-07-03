/* linalg.js — linear algebra core (browser + node, pure JS)
 * Numeric routines with partial pivoting; eigenvalues via closed forms for
 * 2x2 / 3x3 and mathjs (if loaded) for larger matrices. */
(function (root) {
  'use strict';
  const EPS = 1e-10;

  function clone(A) { return A.map(r => r.slice()); }
  function identity(n) {
    return Array.from({ length: n }, (_, i) =>
      Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
  }
  function transpose(A) {
    return A[0].map((_, j) => A.map(r => r[j]));
  }
  function matAdd(A, B) { return A.map((r, i) => r.map((v, j) => v + B[i][j])); }
  function matSub(A, B) { return A.map((r, i) => r.map((v, j) => v - B[i][j])); }
  function scalarMul(k, A) { return A.map(r => r.map(v => k * v)); }
  function matMul(A, B) {
    const n = A.length, m = B[0].length, K = B.length;
    if (A[0].length !== K) throw new Error(`维度不匹配 (${n}×${A[0].length})·(${K}×${m})`);
    const C = Array.from({ length: n }, () => new Array(m).fill(0));
    for (let i = 0; i < n; i++)
      for (let k = 0; k < K; k++) {
        const a = A[i][k];
        if (a === 0) continue;
        for (let j = 0; j < m; j++) C[i][j] += a * B[k][j];
      }
    return C;
  }
  function matPow(A, p) {
    if (A.length !== A[0].length) throw new Error('需要方阵 (square matrix required)');
    if (!Number.isInteger(p) || p < 0) throw new Error('幂次需为非负整数');
    let R = identity(A.length), base = clone(A);
    while (p > 0) {
      if (p & 1) R = matMul(R, base);
      base = matMul(base, base);
      p >>= 1;
    }
    return R;
  }
  function trace(A) { return A.reduce((s, r, i) => s + r[i], 0); }

  function det(A) {
    const n = A.length;
    if (n !== A[0].length) throw new Error('需要方阵 (square matrix required)');
    const M = clone(A);
    let d = 1;
    for (let c = 0; c < n; c++) {
      let piv = c;
      for (let r = c + 1; r < n; r++)
        if (Math.abs(M[r][c]) > Math.abs(M[piv][c])) piv = r;
      if (Math.abs(M[piv][c]) < 1e-300) return 0;
      if (piv !== c) { [M[piv], M[c]] = [M[c], M[piv]]; d = -d; }
      d *= M[c][c];
      for (let r = c + 1; r < n; r++) {
        const f = M[r][c] / M[c][c];
        for (let j = c; j < n; j++) M[r][j] -= f * M[c][j];
      }
    }
    return d;
  }

  function inv(A) {
    const n = A.length;
    if (n !== A[0].length) throw new Error('需要方阵 (square matrix required)');
    const M = A.map((r, i) => r.concat(identity(n)[i]));
    for (let c = 0; c < n; c++) {
      let piv = c;
      for (let r = c + 1; r < n; r++)
        if (Math.abs(M[r][c]) > Math.abs(M[piv][c])) piv = r;
      if (Math.abs(M[piv][c]) < EPS) throw new Error('矩阵不可逆 (singular matrix, det=0)');
      [M[piv], M[c]] = [M[c], M[piv]];
      const p = M[c][c];
      for (let j = 0; j < 2 * n; j++) M[c][j] /= p;
      for (let r = 0; r < n; r++) {
        if (r === c) continue;
        const f = M[r][c];
        if (f === 0) continue;
        for (let j = 0; j < 2 * n; j++) M[r][j] -= f * M[c][j];
      }
    }
    return M.map(r => r.slice(n));
  }

  // Reduced row echelon form; returns {R, pivots}
  function rref(A) {
    const M = clone(A), rows = M.length, cols = M[0].length;
    const pivots = [];
    let r = 0;
    for (let c = 0; c < cols && r < rows; c++) {
      let piv = r;
      for (let i = r + 1; i < rows; i++)
        if (Math.abs(M[i][c]) > Math.abs(M[piv][c])) piv = i;
      if (Math.abs(M[piv][c]) < EPS) continue;
      [M[piv], M[r]] = [M[r], M[piv]];
      const p = M[r][c];
      for (let j = 0; j < cols; j++) M[r][j] /= p;
      for (let i = 0; i < rows; i++) {
        if (i === r) continue;
        const f = M[i][c];
        if (Math.abs(f) < 1e-300) continue;
        for (let j = 0; j < cols; j++) M[i][j] -= f * M[r][j];
      }
      pivots.push(c);
      r++;
    }
    // clean tiny numeric noise
    for (let i = 0; i < rows; i++)
      for (let j = 0; j < cols; j++)
        if (Math.abs(M[i][j]) < 1e-11) M[i][j] = 0;
    return { R: M, pivots };
  }

  function rank(A) { return rref(A).pivots.length; }

  // Solve Ax=b. Returns {type:'unique'|'none'|'infinite', x?, pivots, R}
  function solve(A, b) {
    const n = A.length, m = A[0].length;
    const Aug = A.map((r, i) => r.concat([b[i]]));
    const { R, pivots } = rref(Aug);
    // inconsistent? row of zeros with nonzero last entry
    for (const row of R) {
      const coefZero = row.slice(0, m).every(v => Math.abs(v) < EPS);
      if (coefZero && Math.abs(row[m]) > EPS) return { type: 'none', R, pivots };
    }
    const pivCols = pivots.filter(c => c < m);
    if (pivCols.length < m) return { type: 'infinite', R, pivots: pivCols, freeVars: m - pivCols.length };
    const x = new Array(m).fill(0);
    pivCols.forEach((c, i) => { x[c] = R[i][m]; });
    return { type: 'unique', x, R, pivots: pivCols };
  }

  // Characteristic polynomial coefficients via Faddeev–LeVerrier.
  // Returns [1, c1, ..., cn] for λ^n + c1 λ^(n-1) + ... + cn
  function charPoly(A) {
    const n = A.length;
    let M = identity(n);
    const coefs = [1];
    for (let k = 1; k <= n; k++) {
      M = matMul(A, M);
      const c = -trace(M) / k;
      coefs.push(c);
      for (let i = 0; i < n; i++) M[i][i] += c;
    }
    return coefs;
  }

  // Roots of quadratic/cubic with real coefficients → array of {re, im}
  function quadRoots(b, c) { // x^2 + bx + c
    const D = b * b - 4 * c;
    if (D >= 0) {
      const s = Math.sqrt(D);
      return [{ re: (-b + s) / 2, im: 0 }, { re: (-b - s) / 2, im: 0 }];
    }
    const s = Math.sqrt(-D);
    return [{ re: -b / 2, im: s / 2 }, { re: -b / 2, im: -s / 2 }];
  }
  function cubicRoots(a, b, c) { // x^3 + a x^2 + b x + c
    const p = b - a * a / 3;
    const q = 2 * a * a * a / 27 - a * b / 3 + c;
    const shift = -a / 3;
    const D = (q / 2) ** 2 + (p / 3) ** 3;
    if (Math.abs(D) < 1e-13 * (1 + q * q + p * p)) {
      // multiple real roots
      if (Math.abs(p) < 1e-12 && Math.abs(q) < 1e-12) {
        return [0, 0, 0].map(() => ({ re: shift, im: 0 }));
      }
      const u = Math.cbrt(-q / 2);
      return [{ re: 2 * u + shift, im: 0 }, { re: -u + shift, im: 0 }, { re: -u + shift, im: 0 }];
    }
    if (D > 0) { // one real, two complex
      const sD = Math.sqrt(D);
      const u = Math.cbrt(-q / 2 + sD), v = Math.cbrt(-q / 2 - sD);
      const re = -(u + v) / 2 + shift, im = Math.sqrt(3) / 2 * (u - v);
      return [{ re: u + v + shift, im: 0 }, { re, im }, { re, im: -im }];
    }
    // three distinct real roots (trigonometric method)
    const rho = Math.sqrt(-p * p * p / 27);
    const theta = Math.acos(Math.max(-1, Math.min(1, -q / (2 * rho))));
    const m = 2 * Math.sqrt(-p / 3);
    return [0, 1, 2].map(k => ({ re: m * Math.cos((theta + 2 * Math.PI * k) / 3) + shift, im: 0 }));
  }

  // Eigenvalues: closed form n<=3; mathjs fallback for larger (if loaded)
  function eigenvalues(A) {
    const n = A.length;
    if (n !== A[0].length) throw new Error('需要方阵 (square matrix required)');
    if (n === 1) return [{ re: A[0][0], im: 0 }];
    const cp = charPoly(A);
    if (n === 2) return quadRoots(cp[1], cp[2]);
    if (n === 3) return cubicRoots(cp[1], cp[2], cp[3]);
    const M = root.math;
    if (M && M.eigs) {
      const ev = M.eigs(M.matrix(A), { eigenvectors: false }).values.toArray();
      return ev.map(v => (typeof v === 'number') ? { re: v, im: 0 } : { re: v.re, im: v.im });
    }
    throw new Error('n>3 的特征值需要 mathjs (open web app for n>3)');
  }

  // Eigenvector for a (real) eigenvalue via null space of (A - λI)
  function eigenvectorFor(A, lambda) {
    const n = A.length;
    const M = A.map((r, i) => r.map((v, j) => v - (i === j ? lambda : 0)));
    const { R, pivots } = rref(M);
    const free = [];
    for (let c = 0; c < n; c++) if (!pivots.includes(c)) free.push(c);
    if (free.length === 0) return null; // λ not actually an eigenvalue (numeric)
    const f = free[0];
    const v = new Array(n).fill(0);
    v[f] = 1;
    pivots.forEach((c, i) => { v[c] = -R[i][f]; });
    // normalize: smallest integer-ish representation
    const maxAbs = Math.max(...v.map(Math.abs));
    return v.map(x => Math.abs(x / maxAbs) < 1e-11 ? 0 : x);
  }

  // ---------- vectors ----------
  const dot = (u, v) => u.reduce((s, x, i) => s + x * v[i], 0);
  const norm = u => Math.sqrt(dot(u, u));
  function cross(u, v) {
    if (u.length !== 3 || v.length !== 3) throw new Error('叉积需要三维向量 (3D only)');
    return [
      u[1] * v[2] - u[2] * v[1],
      u[2] * v[0] - u[0] * v[2],
      u[0] * v[1] - u[1] * v[0]
    ];
  }
  function angle(u, v) { // radians
    const c = dot(u, v) / (norm(u) * norm(v));
    return Math.acos(Math.max(-1, Math.min(1, c)));
  }
  function projection(u, v) { // proj of u onto v
    const k = dot(u, v) / dot(v, v);
    return { scalar: k, vector: v.map(x => k * x), compLength: dot(u, v) / norm(v) };
  }
  function unit(u) { const n = norm(u); return u.map(x => x / n); }
  function gramSchmidt(vectors) {
    const out = [];
    for (const v of vectors) {
      let w = v.slice();
      for (const u of out) {
        const k = dot(w, u) / dot(u, u);
        w = w.map((x, i) => x - k * u[i]);
      }
      if (norm(w) > EPS) out.push(w);
    }
    return { orthogonal: out, orthonormal: out.map(unit) };
  }

  const api = {
    clone, identity, transpose, matAdd, matSub, scalarMul, matMul, matPow, trace,
    det, inv, rref, rank, solve, charPoly, quadRoots, cubicRoots,
    eigenvalues, eigenvectorFor,
    dot, norm, cross, angle, projection, unit, gramSchmidt
  };
  root.QLinalg = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);

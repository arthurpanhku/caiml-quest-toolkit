/* ml.js — Stanford ML math helpers (browser + node, no network/deps)
 * Covers deterministic computations used in classical ML coursework:
 * costs/gradients, kernels, PCA, k-means, anomaly detection, metrics. */
(function (root) {
  'use strict';

  const EPS = 1e-12;
  const LA = () => root.QLinalg;

  function assertMatrix(X) {
    if (!Array.isArray(X) || !X.length || !Array.isArray(X[0])) throw new Error('X must be a non-empty matrix');
    const n = X[0].length;
    if (X.some(r => r.length !== n)) throw new Error('ragged matrix');
  }
  function assertVector(v, n, name) {
    if (!Array.isArray(v)) throw new Error(`${name || 'vector'} must be an array`);
    if (n != null && v.length !== n) throw new Error(`${name || 'vector'} length mismatch`);
  }
  function dot(a, b) { return a.reduce((s, x, i) => s + x * b[i], 0); }
  function addIntercept(X) {
    assertMatrix(X);
    return X.map(r => [1].concat(r));
  }
  function sigmoid(z) {
    if (z >= 0) {
      const e = Math.exp(-z);
      return 1 / (1 + e);
    }
    const e = Math.exp(z);
    return e / (1 + e);
  }
  function sigmoidGradient(z) {
    const g = sigmoid(z);
    return g * (1 - g);
  }
  function hypotheses(X, theta, link) {
    assertMatrix(X);
    assertVector(theta, X[0].length, 'theta');
    return X.map(r => link(dot(r, theta)));
  }
  function regularization(theta, lambda, m) {
    return lambda / (2 * m) * theta.slice(1).reduce((s, x) => s + x * x, 0);
  }

  function linearCostGrad(X, y, theta, lambda) {
    assertMatrix(X);
    const m = X.length, n = X[0].length;
    assertVector(y, m, 'y');
    assertVector(theta, n, 'theta');
    lambda = lambda || 0;
    const h = hypotheses(X, theta, z => z);
    const err = h.map((v, i) => v - y[i]);
    const cost = err.reduce((s, e) => s + e * e, 0) / (2 * m) + regularization(theta, lambda, m);
    const grad = Array.from({ length: n }, (_, j) =>
      err.reduce((s, e, i) => s + e * X[i][j], 0) / m + (j ? lambda * theta[j] / m : 0));
    return { cost, grad, h, errors: err };
  }

  function logisticCostGrad(X, y, theta, lambda) {
    assertMatrix(X);
    const m = X.length, n = X[0].length;
    assertVector(y, m, 'y');
    assertVector(theta, n, 'theta');
    lambda = lambda || 0;
    const z = X.map(r => dot(r, theta));
    const h = z.map(sigmoid);
    const costTerms = z.map((zi, i) => Math.max(zi, 0) - zi * y[i] + Math.log1p(Math.exp(-Math.abs(zi))));
    const cost = costTerms.reduce((s, v) => s + v, 0) / m + regularization(theta, lambda, m);
    const err = h.map((v, i) => v - y[i]);
    const grad = Array.from({ length: n }, (_, j) =>
      err.reduce((s, e, i) => s + e * X[i][j], 0) / m + (j ? lambda * theta[j] / m : 0));
    return { cost, grad, h, z };
  }

  function gradientDescent(X, y, theta, alpha, iterations, lambda, logistic) {
    let t = theta.slice();
    const history = [];
    for (let i = 0; i < iterations; i++) {
      const r = logistic ? logisticCostGrad(X, y, t, lambda) : linearCostGrad(X, y, t, lambda);
      t = t.map((v, j) => v - alpha * r.grad[j]);
      if (i === 0 || i === iterations - 1 || (i + 1) % Math.max(1, Math.floor(iterations / 10)) === 0) {
        history.push({ iter: i + 1, cost: r.cost });
      }
    }
    const final = logistic ? logisticCostGrad(X, y, t, lambda) : linearCostGrad(X, y, t, lambda);
    return { theta: t, cost: final.cost, grad: final.grad, history };
  }

  function normalEquation(X, y, lambda) {
    assertMatrix(X);
    const m = X.length, n = X[0].length;
    assertVector(y, m, 'y');
    lambda = lambda || 0;
    const L = LA();
    const Xt = L.transpose(X);
    const XtX = L.matMul(Xt, X);
    for (let j = 1; j < n; j++) XtX[j][j] += lambda;
    const Xty = Xt.map(row => dot(row, y));
    const sol = L.solve(XtX, Xty);
    if (sol.type !== 'unique') throw new Error('normal equation matrix is singular; try regularization');
    return sol.x;
  }

  function featureNormalize(X) {
    assertMatrix(X);
    const m = X.length, n = X[0].length;
    const mu = Array.from({ length: n }, (_, j) => X.reduce((s, r) => s + r[j], 0) / m);
    const sigma = Array.from({ length: n }, (_, j) => {
      if (m < 2) return 1;
      const ss = X.reduce((s, r) => s + (r[j] - mu[j]) ** 2, 0);
      return Math.sqrt(ss / (m - 1)) || 1;
    });
    return { Xnorm: X.map(r => r.map((v, j) => (v - mu[j]) / sigma[j])), mu, sigma };
  }

  function polyFeatures(xs, degree) {
    return xs.map(x => Array.from({ length: degree }, (_, j) => x ** (j + 1)));
  }

  function squaredDistance(a, b) {
    return a.reduce((s, x, i) => s + (x - b[i]) ** 2, 0);
  }
  function kernel(a, b, type, opts) {
    opts = opts || {};
    if (type === 'linear') return dot(a, b);
    if (type === 'poly') {
      const gamma = opts.gamma == null ? 1 : opts.gamma;
      const coef0 = opts.coef0 == null ? 1 : opts.coef0;
      const degree = opts.degree == null ? 2 : opts.degree;
      return (gamma * dot(a, b) + coef0) ** degree;
    }
    const sigma = opts.sigma == null ? 1 : opts.sigma;
    return Math.exp(-squaredDistance(a, b) / (2 * sigma * sigma));
  }

  function covariance(X) {
    assertMatrix(X);
    const m = X.length, n = X[0].length;
    const mu = Array.from({ length: n }, (_, j) => X.reduce((s, r) => s + r[j], 0) / m);
    const Xc = X.map(r => r.map((v, j) => v - mu[j]));
    const S = LA().scalarMul(1 / m, LA().matMul(LA().transpose(Xc), Xc));
    return { covariance: S, centered: Xc, mu };
  }
  function pca(X, k) {
    const L = LA();
    const c = covariance(X);
    const eig = L.eigenvalues(c.covariance)
      .filter(e => Math.abs(e.im) < 1e-8)
      .map(e => ({ value: e.re, vector: L.unit(L.eigenvectorFor(c.covariance, e.re) || [1].concat(new Array(c.covariance.length - 1).fill(0))) }))
      .sort((a, b) => b.value - a.value);
    const sum = eig.reduce((s, e) => s + Math.max(0, e.value), 0) || 1;
    const components = eig.slice(0, k).map(e => e.vector);
    const Z = c.centered.map(r => components.map(u => dot(r, u)));
    const recovered = Z.map(z => c.mu.map((muj, j) => muj + components.reduce((s, u, i) => s + z[i] * u[j], 0)));
    return {
      mu: c.mu,
      covariance: c.covariance,
      eigenvalues: eig.map(e => e.value),
      explained: eig.map(e => Math.max(0, e.value) / sum),
      components,
      Z,
      recovered
    };
  }

  function confusionBinary(yTrue, scores, threshold) {
    assertVector(scores, yTrue.length, 'scores');
    threshold = threshold == null ? 0.5 : threshold;
    let tp = 0, fp = 0, tn = 0, fn = 0;
    for (let i = 0; i < yTrue.length; i++) {
      const y = yTrue[i] ? 1 : 0;
      const p = scores[i] >= threshold ? 1 : 0;
      if (y && p) tp++;
      else if (!y && p) fp++;
      else if (!y && !p) tn++;
      else fn++;
    }
    const precision = tp / Math.max(EPS, tp + fp);
    const recall = tp / Math.max(EPS, tp + fn);
    return {
      tp, fp, tn, fn,
      accuracy: (tp + tn) / Math.max(EPS, yTrue.length),
      precision,
      recall,
      specificity: tn / Math.max(EPS, tn + fp),
      f1: 2 * precision * recall / Math.max(EPS, precision + recall)
    };
  }

  function kMeansStep(X, centroids) {
    assertMatrix(X); assertMatrix(centroids);
    const assignments = X.map(x => {
      let best = 0, bestD = Infinity;
      centroids.forEach((c, i) => {
        const d = squaredDistance(x, c);
        if (d < bestD) { best = i; bestD = d; }
      });
      return best;
    });
    const k = centroids.length, n = centroids[0].length;
    const sums = Array.from({ length: k }, () => new Array(n).fill(0));
    const counts = new Array(k).fill(0);
    X.forEach((x, i) => {
      const a = assignments[i];
      counts[a]++;
      for (let j = 0; j < n; j++) sums[a][j] += x[j];
    });
    const nextCentroids = sums.map((s, i) => counts[i] ? s.map(v => v / counts[i]) : centroids[i].slice());
    const distortion = X.reduce((s, x, i) => s + squaredDistance(x, centroids[assignments[i]]), 0) / X.length;
    return { assignments, counts, centroids: nextCentroids, distortion };
  }

  function estimateGaussian(X) {
    assertMatrix(X);
    const m = X.length, n = X[0].length;
    const mu = Array.from({ length: n }, (_, j) => X.reduce((s, r) => s + r[j], 0) / m);
    const variance = Array.from({ length: n }, (_, j) => X.reduce((s, r) => s + (r[j] - mu[j]) ** 2, 0) / m || EPS);
    return { mu, variance };
  }
  function gaussianDiagPdf(x, mu, variance) {
    return x.reduce((p, v, j) => {
      const varj = Math.max(EPS, variance[j]);
      return p * Math.exp(-((v - mu[j]) ** 2) / (2 * varj)) / Math.sqrt(2 * Math.PI * varj);
    }, 1);
  }
  function anomalyScores(X, mu, variance) {
    return X.map(x => gaussianDiagPdf(x, mu, variance));
  }
  function selectThreshold(yVal, scores) {
    assertVector(scores, yVal.length, 'scores');
    const lo = Math.min(...scores), hi = Math.max(...scores);
    let best = { epsilon: lo, f1: -1, precision: 0, recall: 0 };
    for (let i = 0; i <= 1000; i++) {
      const eps = lo + (hi - lo) * i / 1000;
      const preds = scores.map(s => s < eps ? 1 : 0);
      const m = confusionBinary(yVal, preds, 0.5);
      if (m.f1 > best.f1) best = { epsilon: eps, f1: m.f1, precision: m.precision, recall: m.recall };
    }
    return best;
  }

  function entropy(labels) {
    const n = labels.length;
    const counts = new Map();
    labels.forEach(y => counts.set(y, (counts.get(y) || 0) + 1));
    let h = 0;
    counts.forEach(c => {
      const p = c / n;
      h -= p * Math.log2(p);
    });
    return h;
  }
  function gini(labels) {
    const n = labels.length;
    const counts = new Map();
    labels.forEach(y => counts.set(y, (counts.get(y) || 0) + 1));
    let s = 1;
    counts.forEach(c => { s -= (c / n) ** 2; });
    return s;
  }
  function informationGain(parent, left, right) {
    const n = parent.length;
    return entropy(parent) - left.length / n * entropy(left) - right.length / n * entropy(right);
  }

  const api = {
    addIntercept, sigmoid, sigmoidGradient, linearCostGrad, logisticCostGrad,
    gradientDescent, normalEquation, featureNormalize, polyFeatures,
    squaredDistance, kernel, covariance, pca, confusionBinary,
    kMeansStep, estimateGaussian, gaussianDiagPdf, anomalyScores, selectThreshold,
    entropy, gini, informationGain
  };
  root.QML = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);

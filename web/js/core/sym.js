/* sym.js — symbolic helpers built on mathjs (requires global `math`).
 * Expressions use mathjs syntax: x^2*y + sin(x) etc. */
(function (root) {
  'use strict';

  function M() {
    if (!root.math) throw new Error('mathjs 未加载 (mathjs not loaded)');
    return root.math;
  }

  // f as compiled function of named vars: makeFn('x^2*y', ['x','y']) → f([1,2])
  function makeFn(expr, vars) {
    const code = M().parse(expr).compile();
    return function (args) {
      const scope = {};
      vars.forEach((v, i) => { scope[v] = args[i]; });
      return code.evaluate(scope);
    };
  }

  function derivative(expr, v) {
    return M().derivative(expr, v).toString();
  }

  function nthDerivative(expr, v, n) {
    let node = M().parse(expr);
    for (let i = 0; i < n; i++) node = M().derivative(node, v);
    return node.toString();
  }

  // all first partials: {x: '...', y: '...'}
  function gradientSym(expr, vars) {
    const out = {};
    for (const v of vars) out[v] = derivative(expr, v);
    return out;
  }

  // symbolic Hessian matrix of strings
  function hessianSym(expr, vars) {
    return vars.map(vi => vars.map(vj =>
      M().derivative(M().derivative(expr, vi), vj).toString()));
  }

  function evalAt(expr, scope) {
    return M().evaluate(expr, scope);
  }

  // Taylor polynomial of expr in var v around a, degree n → string + evaluator
  function taylor(expr, v, a, n) {
    const m = M();
    let node = m.parse(expr);
    const terms = [];
    let factorial = 1;
    for (let k = 0; k <= n; k++) {
      if (k > 0) { node = m.derivative(node, v); factorial *= k; }
      const coef = node.compile().evaluate({ [v]: a }) / factorial;
      terms.push(coef);
    }
    const parts = terms.map((c, k) => {
      if (Math.abs(c) < 1e-14) return null;
      const base = k === 0 ? '' :
        (a === 0 ? `${v}` : `(${v} - ${a})`) + (k > 1 ? `^${k}` : '');
      return `(${c})${base ? ' * ' + base : ''}`;
    }).filter(Boolean);
    const poly = parts.length ? parts.join(' + ') : '0';
    return { coefficients: terms, polynomial: poly };
  }

  // Tangent plane / linearization of f(x,y) at (a,b):
  // L(x,y) = f(a,b) + fx(a,b)(x-a) + fy(a,b)(y-b)
  function tangentPlane(expr, a, b) {
    const fx = derivative(expr, 'x'), fy = derivative(expr, 'y');
    const f0 = evalAt(expr, { x: a, y: b });
    const fx0 = evalAt(fx, { x: a, y: b });
    const fy0 = evalAt(fy, { x: a, y: b });
    return {
      f0, fx0, fy0, fx, fy,
      formula: `z = ${f0} + (${fx0})·(x − ${a}) + (${fy0})·(y − ${b})`,
      at: (x, y) => f0 + fx0 * (x - a) + fy0 * (y - b)
    };
  }

  const api = { makeFn, derivative, nthDerivative, gradientSym, hessianSym, evalAt, taylor, tangentPlane };
  root.QSym = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);

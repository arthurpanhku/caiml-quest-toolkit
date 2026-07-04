/* app.js — declarative tool panels + global calculator + tab routing + i18n.
 * Pure client-side. Depends on QUtil/QStats/QLinalg/QCalc/QSym/QProg/QML/QI18N + mathjs. */
(function () {
  'use strict';
  const U = window.QUtil, S = window.QStats, L2 = window.QLinalg,
        C = window.QCalc, Y = window.QSym, P = window.QProg, ML = window.QML, M = window.math;

  let PREC = 6;
  let LANG = 'en';
  const f = (x, d) => U.fmt(x, d == null ? PREC : d);
  // bilingual string helper — resolved lazily so it tracks the current LANG
  const L = (zh, en) => (LANG === 'en' ? en : zh);

  // ---------- small HTML helpers ----------
  const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const hl = s => `<b>${s}</b>`;
  function matTable(m, d) {
    const rows = m.map(r => '<tr>' + r.map(v =>
      `<td>${typeof v === 'number' ? f(v, d) : esc(v)}</td>`).join('') + '</tr>').join('');
    return `<table>${rows}</table>`;
  }
  function kv(pairs) { // [[label, value], ...] — escape label & string values so raw <,> in text (e.g. "P(X<k)") can't break the HTML
    return pairs.map(([k, v]) => `${esc(k)} = ${hl(typeof v === 'number' ? f(v) : esc(String(v)))}`).join('\n');
  }

  // ---------- tool renderer ----------
  function fieldHTML(fl) {
    const id = fl.id;
    if (fl.type === 'area') {
      return `<div class="field"><label>${fl.label}</label>
        <textarea id="${id}" rows="${fl.rows || 3}" placeholder="${fl.ph || ''}">${fl.def || ''}</textarea></div>`;
    }
    if (fl.type === 'select') {
      const opts = fl.options.map(o => `<option value="${o[0]}" ${o[0] === fl.def ? 'selected' : ''}>${o[1]}</option>`).join('');
      return `<div class="field"><label>${fl.label}</label><select id="${id}">${opts}</select></div>`;
    }
    return `<div class="field"><label>${fl.label}</label>
      <input id="${id}" type="text" placeholder="${fl.ph || ''}" value="${fl.def == null ? '' : fl.def}"></div>`;
  }

  function renderTool(t) {
    const inRows = groupFields(t.fields).map(g =>
      g.length > 1 ? `<div class="row">${g.map(fieldHTML).join('')}</div>` : fieldHTML(g[0])
    ).join('');
    const cheat = t.cheat ? `<details class="cheat"><summary>${L('📌 公式 / 说明', '📌 Formulas / notes')}</summary><div class="result">${t.cheat}</div></details>` : '';
    return `<div class="card" data-tool="${t.id}">
      <h2>${t.title}</h2>
      ${t.desc ? `<p class="desc">${t.desc}</p>` : ''}
      ${inRows}
      <div class="btns"><button class="run" data-run="${t.id}">${L('计算', 'Compute')}</button></div>
      <div class="result" id="out-${t.id}"></div>
      ${cheat}
    </div>`;
  }
  // fields with `same:true` join the previous field on one row
  function groupFields(fields) {
    const groups = [];
    for (const fl of fields) {
      if (fl.same && groups.length) groups[groups.length - 1].push(fl);
      else groups.push([fl]);
    }
    return groups;
  }

  const TOOLS = {}; // id -> tool (rebuilt on each language render)
  function mount(tabId, tools) {
    tools.forEach(t => { TOOLS[t.id] = t; });
    document.getElementById('tab-' + tabId).innerHTML = tools.map(renderTool).join('');
  }

  function runTool(id) {
    const t = TOOLS[id];
    const out = document.getElementById('out-' + id);
    const get = fid => document.getElementById(fid).value;
    out.classList.add('show');
    try {
      out.innerHTML = t.run(get);
    } catch (e) {
      out.innerHTML = `<span class="err">✗ ${esc(e.message || e)}</span>`;
    }
  }

  // p-value verdict helper (bilingual)
  function pverdict(p) {
    const marks = [];
    for (const a of [0.10, 0.05, 0.01]) marks.push(`α=${a}: ${p < a ? L('拒绝 H₀', 'reject H₀') : L('不拒绝', 'fail to reject')}`);
    return `p=${f(p, 6)} → ${marks.join('  |  ')}`;
  }

  // =========================================================
  // ALL TOOL DEFINITIONS (rebuilt per language)
  // =========================================================
  function renderAllTools() {
    // ---------------- LINEAR ALGEBRA ----------------
    mount('linalg', [
      {
        id: 'mat-props', title: L('矩阵性质', 'Matrix properties'), desc: L('行列式、逆、秩、迹、转置', 'Determinant, inverse, rank, trace, transpose'),
        fields: [{ id: 'mp-A', type: 'area', label: L('矩阵 A', 'Matrix A'), def: '4 1\n2 3', ph: L('每行一组，空格/逗号分隔', 'one row per line, space/comma separated') }],
        run: g => {
          const A = U.parseMatrix(g('mp-A'));
          const n = A.length, m = A[0].length, sq = n === m;
          let s = kv([[L('尺寸', 'size'), `${n}×${m}`], [L('秩 rank', 'rank'), L2.rank(A)]]) + '\n';
          if (sq) {
            const d = L2.det(A);
            s += kv([[L('行列式 det', 'det'), d], [L('迹 trace', 'trace'), L2.trace(A)]]) + '\n';
            s += `${L('可逆', 'Invertible')}: ${hl(Math.abs(d) > 1e-10 ? L('是 (det≠0)', 'yes (det≠0)') : L('否 (det=0, 奇异)', 'no (det=0, singular)'))}\n`;
            if (Math.abs(d) > 1e-10) s += `${L('逆矩阵', 'Inverse')} A⁻¹:\n${matTable(L2.inv(A))}`;
          }
          s += `\n${L('转置', 'Transpose')} Aᵀ:\n${matTable(L2.transpose(A))}`;
          return s;
        },
        cheat: L('det: 2×2 = ad−bc；奇异 ⇔ det=0 ⇔ 不可逆 ⇔ 秩&lt;n。<br>迹 trace = 对角线之和 = 特征值之和。',
                 'det: 2×2 = ad−bc; singular ⇔ det=0 ⇔ not invertible ⇔ rank&lt;n.<br>trace = sum of diagonal = sum of eigenvalues.')
      },
      {
        id: 'mat-op', title: L('矩阵运算 A ⊙ B', 'Matrix ops A ⊙ B'), desc: L('加减乘、数乘、幂', 'add / subtract / multiply, scalar, power'),
        fields: [
          { id: 'mo-A', type: 'area', label: L('矩阵 A', 'Matrix A'), def: '1 2\n3 4' },
          { id: 'mo-op', type: 'select', label: L('运算', 'Operation'), def: 'mul', same: true,
            options: [['mul', L('A · B (乘)', 'A · B (mul)')], ['add', 'A + B'], ['sub', 'A − B'], ['scal', L('k · A (数乘)', 'k · A (scalar)')], ['pow', L('Aⁿ (幂)', 'Aⁿ (power)')]] },
          { id: 'mo-B', type: 'area', label: L('矩阵 B / 标量 k / 幂 n', 'Matrix B / scalar k / power n'), def: '5 6\n7 8' }
        ],
        run: g => {
          const A = U.parseMatrix(g('mo-A')), op = g('mo-op');
          if (op === 'scal') return matTable(L2.scalarMul(U.evalEntry(g('mo-B')), A));
          if (op === 'pow') return matTable(L2.matPow(A, Math.round(U.evalEntry(g('mo-B')))));
          const B = U.parseMatrix(g('mo-B'));
          const R = op === 'mul' ? L2.matMul(A, B) : op === 'add' ? L2.matAdd(A, B) : L2.matSub(A, B);
          return matTable(R);
        }
      },
      {
        id: 'mat-solve', title: L('解线性方程组 Ax = b', 'Solve linear system Ax = b'), desc: L('高斯消元；自动判断唯一解/无解/无穷解', 'Gaussian elimination; detects unique / none / infinite'),
        fields: [
          { id: 'ms-A', type: 'area', label: L('系数矩阵 A', 'Coefficient matrix A'), def: '2 1\n1 3' },
          { id: 'ms-b', type: 'text', label: L('右端 b (逗号/空格分隔)', 'RHS b (comma/space separated)'), def: '5, 10', same: true }
        ],
        run: g => {
          const A = U.parseMatrix(g('ms-A')), b = U.parseVector(g('ms-b'));
          const r = L2.solve(A, b);
          if (r.type === 'none') return `<span class="err">${L('无解 (inconsistent system)', 'No solution (inconsistent system)')}</span>`;
          if (r.type === 'infinite') return `${L('无穷多解 (自由变量数', 'Infinitely many solutions (free variables')} = ${hl(r.freeVars)})\nRREF:\n${matTable(r.R)}`;
          return L('唯一解', 'Unique solution') + ':\n' + r.x.map((v, i) => `x${i + 1} = ${hl(f(v))}`).join('\n');
        }
      },
      {
        id: 'mat-eig', title: L('特征值 / 特征向量', 'Eigenvalues / eigenvectors'), desc: L('≤3×3 用闭式解，更大用 mathjs', '≤3×3 closed-form, larger via mathjs'),
        fields: [{ id: 'me-A', type: 'area', label: L('方阵 A', 'Square matrix A'), def: '2 0 0\n0 3 4\n0 4 9' }],
        run: g => {
          const A = U.parseMatrix(g('me-A'));
          const ev = L2.eigenvalues(A);
          let s = L('特征值 λ', 'Eigenvalues λ') + ':\n';
          ev.forEach((e, i) => {
            const lab = Math.abs(e.im) < 1e-9 ? f(e.re) : `${f(e.re)} ${e.im >= 0 ? '+' : '−'} ${f(Math.abs(e.im))}i`;
            s += `λ${i + 1} = ${hl(lab)}`;
            if (Math.abs(e.im) < 1e-9) {
              const v = L2.eigenvectorFor(A, e.re);
              if (v) s += `   ${L('特征向量', 'eigenvector')} ≈ [${v.map(x => f(x, 4)).join(', ')}]`;
            }
            s += '\n';
          });
          s += `\ntrace = ${hl(f(L2.trace(A)))} (=Σλ)   det = ${hl(f(L2.det(A)))} (=Πλ)`;
          return s;
        },
        cheat: L('特征方程 det(A−λI)=0。2×2: λ²−(trace)λ+det=0。<br>Σλ=trace，Πλ=det —— 可用来自检。',
                 'Characteristic eqn det(A−λI)=0. 2×2: λ²−(trace)λ+det=0.<br>Σλ=trace, Πλ=det — handy self-check.')
      },
      {
        id: 'mat-rref', title: L('RREF 行简化阶梯形', 'RREF (reduced row echelon)'), desc: L('含主元列与秩', 'with pivot columns and rank'),
        fields: [{ id: 'mr-A', type: 'area', label: L('矩阵', 'Matrix'), def: '1 2 3\n4 5 6\n7 8 9' }],
        run: g => {
          const A = U.parseMatrix(g('mr-A'));
          const { R, pivots } = L2.rref(A);
          return `RREF:\n${matTable(R)}\n${L('主元列 (0-indexed)', 'Pivot columns (0-indexed)')}: ${hl('[' + pivots.join(', ') + ']')}\n${L('秩', 'rank')} = ${hl(pivots.length)}`;
        }
      },
      {
        id: 'vec-op', title: L('向量运算', 'Vector operations'), desc: L('点积、叉积、模长、夹角、投影', 'dot, cross, norm, angle, projection'),
        fields: [
          { id: 'v-u', type: 'text', label: L('向量 u', 'Vector u'), def: '1, 2, 2' },
          { id: 'v-v', type: 'text', label: L('向量 v', 'Vector v'), def: '3, 0, 4', same: true }
        ],
        run: g => {
          const u = U.parseVector(g('v-u')), v = U.parseVector(g('v-v'));
          let s = kv([
            [L('u·v (点积)', 'u·v (dot)'), L2.dot(u, v)],
            ['|u|', L2.norm(u)], ['|v|', L2.norm(v)],
            [L('夹角 (度)', 'angle (deg)'), L2.angle(u, v) * 180 / Math.PI],
            [L('夹角 (弧度)', 'angle (rad)'), L2.angle(u, v)]
          ]) + '\n';
          const pr = L2.projection(u, v);
          s += `proj_v(u) = [${pr.vector.map(x => f(x, 4)).join(', ')}]  (${L('标量', 'scalar')} ${f(pr.scalar)})\n`;
          if (u.length === 3 && v.length === 3) s += `u×v (${L('叉积', 'cross')}) = [${L2.cross(u, v).map(x => f(x)).join(', ')}]`;
          return s;
        },
        cheat: L('u·v = Σuᵢvᵢ = |u||v|cosθ。正交 ⇔ u·v=0。<br>proj_v(u) = (u·v / v·v) v。|u×v| = |u||v|sinθ = 平行四边形面积。',
                 'u·v = Σuᵢvᵢ = |u||v|cosθ. Orthogonal ⇔ u·v=0.<br>proj_v(u) = (u·v / v·v) v. |u×v| = |u||v|sinθ = parallelogram area.')
      }
    ]);

    // ---------------- CALCULUS ----------------
    mount('calculus', [
      {
        id: 'deriv', title: L('符号求导', 'Symbolic derivative'), desc: L('mathjs 精确求导；支持高阶', 'exact via mathjs; supports higher orders'),
        fields: [
          { id: 'd-e', type: 'text', label: L('表达式 f(x)', 'Expression f(x)'), def: 'x^3*sin(x)', ph: L('如 x^2, exp(x), ln(x)', 'e.g. x^2, exp(x), ln(x)') },
          { id: 'd-v', type: 'text', label: L('变量', 'Variable'), def: 'x', same: true },
          { id: 'd-n', type: 'text', label: L('阶数', 'Order'), def: '1', same: true },
          { id: 'd-at', type: 'text', label: L('在 x = (可选，求值)', 'At x = (optional, evaluate)'), def: '' }
        ],
        run: g => {
          const e = g('d-e'), v = g('d-v'), n = Math.max(1, Math.round(U.evalEntry(g('d-n'))));
          const dexpr = Y.nthDerivative(e, v, n);
          let s = `${n}${L(' 阶导数', ordinalSuffix(n) + ' derivative')}:\n  ${hl(dexpr)}`;
          const at = g('d-at').trim();
          if (at !== '') {
            const val = Y.evalAt(dexpr, { [v]: U.evalEntry(at) });
            s += `\n${L('在', 'at')} ${v}=${at} = ${hl(f(val))}`;
          }
          return s;
        }
      },
      {
        id: 'grad', title: L('梯度 / 偏导 / Hessian', 'Gradient / partials / Hessian'), desc: L('多元函数一阶、二阶偏导（符号）', 'first & second partials (symbolic)'),
        fields: [
          { id: 'gr-e', type: 'text', label: 'f', def: 'x^2*y + y^3', ph: L('如 x^2+y^2, x*y*z', 'e.g. x^2+y^2, x*y*z') },
          { id: 'gr-v', type: 'text', label: L('变量 (逗号分隔)', 'Variables (comma sep)'), def: 'x, y', same: true },
          { id: 'gr-at', type: 'text', label: L('在点 (可选，如 1,2)', 'At point (optional, e.g. 1,2)'), def: '' }
        ],
        run: g => {
          const e = g('gr-e'), vars = g('gr-v').split(',').map(x => x.trim());
          const grad = Y.gradientSym(e, vars);
          let s = L('梯度 ∇f', 'Gradient ∇f') + ':\n' + vars.map(v => `  ∂f/∂${v} = ${hl(grad[v])}`).join('\n');
          const H = Y.hessianSym(e, vars);
          s += '\nHessian:\n' + H.map(r => '  [' + r.join(',  ') + ']').join('\n');
          const at = g('gr-at').trim();
          if (at !== '') {
            const pt = U.parseVector(at); const scope = {}; vars.forEach((v, i) => scope[v] = pt[i]);
            s += '\n' + L('在给定点求值', 'Evaluated at point') + ':\n' + vars.map(v => `  ∂f/∂${v} = ${hl(f(Y.evalAt(grad[v], scope)))}`).join('\n');
          }
          return s;
        }
      },
      {
        id: 'crit', title: L('临界点 & 二阶判别 (2 元)', 'Critical points & 2nd-deriv test (2 vars)'), desc: L('f(x,y)：求 ∇f=0 并判别极值/鞍点', 'f(x,y): solve ∇f=0 and classify min/max/saddle'),
        fields: [
          { id: 'cr-e', type: 'text', label: 'f(x,y)', def: 'x^2 + y^2 - 4*x - 6*y' },
          { id: 'cr-x', type: 'text', label: L('初值 x₀', 'Init x₀'), def: '0', same: true },
          { id: 'cr-y', type: 'text', label: L('初值 y₀', 'Init y₀'), def: '0', same: true }
        ],
        run: g => {
          const e = g('cr-e');
          const fn = Y.makeFn(e, ['x', 'y']);
          const cp = C.criticalPoint2D(a => fn(a), U.evalEntry(g('cr-x')), U.evalEntry(g('cr-y')));
          if (!cp.ok) return `<span class="err">${L('未收敛', 'Did not converge')}: ${cp.reason}</span>`;
          const [x, y] = cp.p;
          const H = Y.hessianSym(e, ['x', 'y']);
          const sc = { x, y };
          const fxx = Y.evalAt(H[0][0], sc), fyy = Y.evalAt(H[1][1], sc), fxy = Y.evalAt(H[0][1], sc);
          const t = C.secondDerivTest(fxx, fyy, fxy);
          return kv([[L('临界点 x*', 'critical x*'), x], [L('临界点 y*', 'critical y*'), y], ['f_xx', fxx], ['f_yy', fyy], ['f_xy', fxy], ['D = f_xx·f_yy − f_xy²', t.D]])
            + `\n${L('结论', 'Conclusion')}: ${hl(t.verdict)}`;
        },
        cheat: L('D=f_xx·f_yy−f_xy²。D&gt;0且f_xx&gt;0→极小；D&gt;0且f_xx&lt;0→极大；D&lt;0→鞍点；D=0→判别失效。',
                 'D=f_xx·f_yy−f_xy². D&gt;0 &amp; f_xx&gt;0→min; D&gt;0 &amp; f_xx&lt;0→max; D&lt;0→saddle; D=0→inconclusive.')
      },
      {
        id: 'integ', title: L('定积分 ∫ₐᵇ f dx', 'Definite integral ∫ₐᵇ f dx'), desc: L('Simpson 自适应数值积分', 'adaptive Simpson quadrature'),
        fields: [
          { id: 'i-e', type: 'text', label: 'f(x)', def: 'exp(-x^2)' },
          { id: 'i-a', type: 'text', label: L('下限 a', 'lower a'), def: '0', same: true },
          { id: 'i-b', type: 'text', label: L('上限 b', 'upper b'), def: '1', same: true }
        ],
        run: g => {
          const fn = Y.makeFn(g('i-e'), ['x']);
          const val = C.integrate(x => fn([x]), U.evalEntry(g('i-a')), U.evalEntry(g('i-b')));
          return `∫ = ${hl(f(val, Math.max(PREC, 8)))}`;
        }
      },
      {
        id: 'dblinteg', title: L('二重积分 ∫∫ f dy dx', 'Double integral ∫∫ f dy dx'), desc: L('内层上下限可为 x 的函数', 'inner limits may be functions of x'),
        fields: [
          { id: 'di-e', type: 'text', label: 'f(x,y)', def: 'x*y' },
          { id: 'di-x0', type: 'text', label: L('x 下限', 'x lower'), def: '0', same: true },
          { id: 'di-x1', type: 'text', label: L('x 上限', 'x upper'), def: '1', same: true },
          { id: 'di-y0', type: 'text', label: L('y 下限 (数或 x 的式)', 'y lower (num or expr in x)'), def: '0', same: true },
          { id: 'di-y1', type: 'text', label: L('y 上限 (数或 x 的式)', 'y upper (num or expr in x)'), def: 'x', same: true }
        ],
        run: g => {
          const fn = Y.makeFn(g('di-e'), ['x', 'y']);
          const mk = str => { const t = str.trim(); if (!isNaN(Number(t))) return Number(t); const c = Y.makeFn(t, ['x']); return x => c([x]); };
          const val = C.dblIntegrate((x, y) => fn([x, y]), U.evalEntry(g('di-x0')), U.evalEntry(g('di-x1')), mk(g('di-y0')), mk(g('di-y1')));
          return `∫∫ = ${hl(f(val, Math.max(PREC, 8)))}`;
        }
      },
      {
        id: 'tangent', title: L('切平面 / 线性化', 'Tangent plane / linearization'), desc: L('f(x,y) 在 (a,b) 的一阶近似', 'first-order approx of f(x,y) at (a,b)'),
        fields: [
          { id: 'tp-e', type: 'text', label: 'f(x,y)', def: 'x^2 + y^2' },
          { id: 'tp-a', type: 'text', label: 'a', def: '1', same: true },
          { id: 'tp-b', type: 'text', label: 'b', def: '2', same: true }
        ],
        run: g => {
          const tp = Y.tangentPlane(g('tp-e'), U.evalEntry(g('tp-a')), U.evalEntry(g('tp-b')));
          return kv([['f(a,b)', tp.f0], ['f_x(a,b)', tp.fx0], ['f_y(a,b)', tp.fy0]]) + `\n${hl(tp.formula)}`;
        }
      },
      {
        id: 'taylor', title: L('Taylor 展开', 'Taylor expansion'), desc: L('单变量在 a 处展开到 n 阶', 'single-variable, at a, up to order n'),
        fields: [
          { id: 'ta-e', type: 'text', label: 'f(x)', def: 'exp(x)' },
          { id: 'ta-a', type: 'text', label: L('中心 a', 'center a'), def: '0', same: true },
          { id: 'ta-n', type: 'text', label: L('阶 n', 'order n'), def: '4', same: true }
        ],
        run: g => {
          const t = Y.taylor(g('ta-e'), 'x', U.evalEntry(g('ta-a')), Math.round(U.evalEntry(g('ta-n'))));
          return `${L('多项式', 'Polynomial')}:\n  ${hl(t.polynomial)}\n${L('系数 (k=0..n)', 'Coefficients (k=0..n)')}:\n  [${t.coefficients.map(c => f(c)).join(', ')}]`;
        }
      },
      {
        id: 'limit', title: L('极限估计', 'Limit estimate'), desc: L('双侧数值逼近', 'two-sided numeric approach'),
        fields: [
          { id: 'lm-e', type: 'text', label: 'f(x)', def: 'sin(x)/x' },
          { id: 'lm-a', type: 'text', label: 'x →', def: '0', same: true }
        ],
        run: g => {
          const fn = Y.makeFn(g('lm-e'), ['x']);
          const r = C.limitEst(x => fn([x]), U.evalEntry(g('lm-a')));
          return kv([[L('左极限', 'left limit'), r.left], [L('右极限', 'right limit'), r.right]]) +
            `\n${r.agree ? L('双侧极限 ≈ ', 'Two-sided limit ≈ ') + hl(f(r.twoSided)) : '<span class="err">' + L('左右不一致，极限可能不存在', 'sides disagree — limit may not exist') + '</span>'}`;
        }
      }
    ]);

    // ---------------- PROBABILITY ----------------
    mount('prob', [
      {
        id: 'normal', title: L('正态分布 N(μ, σ)', 'Normal N(μ, σ)'), desc: L('pdf / cdf / 区间 / 反查分位', 'pdf / cdf / interval / inverse quantile'),
        fields: [
          { id: 'no-mu', type: 'text', label: 'μ', def: '0' },
          { id: 'no-sd', type: 'text', label: 'σ', def: '1', same: true },
          { id: 'no-x', type: 'text', label: L('x (或区间下限)', 'x (or interval lower)'), def: '1.96' },
          { id: 'no-x2', type: 'text', label: L('区间上限 (可选)', 'interval upper (optional)'), def: '', same: true },
          { id: 'no-p', type: 'text', label: L('反查: 给概率 p 求 x (可选)', 'Inverse: p → x (optional)'), def: '' }
        ],
        run: g => {
          const mu = U.evalEntry(g('no-mu')), sd = U.evalEntry(g('no-sd'));
          let s = '';
          const pp = g('no-p').trim();
          if (pp !== '') { const p = U.evalEntry(pp); s += `${L('分位数', 'Quantile')}: P(X≤x)=${p} → x = ${hl(f(S.normal.inv(p, mu, sd)))}\n`; }
          const x = U.evalEntry(g('no-x')), x2 = g('no-x2').trim();
          s += kv([['z = (x−μ)/σ', (x - mu) / sd], [L('pdf f(x)', 'pdf f(x)'), S.normal.pdf(x, mu, sd)],
            ['P(X≤x)', S.normal.cdf(x, mu, sd)], ['P(X≥x)', 1 - S.normal.cdf(x, mu, sd)]]);
          if (x2 !== '') s += `\nP(${f(x)}≤X≤${f(U.evalEntry(x2))}) = ${hl(f(S.normal.cdf(U.evalEntry(x2), mu, sd) - S.normal.cdf(x, mu, sd)))}`;
          return s;
        },
        cheat: L('68–95–99.7 规则。z=(x−μ)/σ。P(X≥x)=1−Φ(x)。P(a≤X≤b)=Φ(b)−Φ(a)。',
                 '68–95–99.7 rule. z=(x−μ)/σ. P(X≥x)=1−Φ(x). P(a≤X≤b)=Φ(b)−Φ(a).')
      },
      {
        id: 'binom', title: L('二项分布 B(n, p)', 'Binomial B(n, p)'), desc: L('P(X=k), P(X≤k), 均值方差', 'P(X=k), P(X≤k), mean & variance'),
        fields: [
          { id: 'bi-n', type: 'text', label: 'n', def: '10' },
          { id: 'bi-p', type: 'text', label: 'p', def: '0.5', same: true },
          { id: 'bi-k', type: 'text', label: 'k', def: '3', same: true }
        ],
        run: g => {
          const n = Math.round(U.evalEntry(g('bi-n'))), p = U.evalEntry(g('bi-p')), k = Math.round(U.evalEntry(g('bi-k')));
          return kv([
            ['P(X=k)', S.binom.pmf(k, n, p)], ['P(X≤k)', S.binom.cdf(k, n, p)],
            ['P(X≥k)', 1 - S.binom.cdf(k - 1, n, p)], ['P(X<k)', S.binom.cdf(k - 1, n, p)],
            [L('均值 np', 'mean np'), S.binom.mean(n, p)], [L('方差 np(1−p)', 'var np(1−p)'), S.binom.variance(n, p)],
            [L('标准差', 'sd'), Math.sqrt(S.binom.variance(n, p))]
          ]);
        },
        cheat: L('P(X=k)=C(n,k)pᵏ(1−p)ⁿ⁻ᵏ。E=np，Var=np(1−p)。',
                 'P(X=k)=C(n,k)pᵏ(1−p)ⁿ⁻ᵏ. E=np, Var=np(1−p).')
      },
      {
        id: 'pois', title: L('泊松分布 Poisson(λ)', 'Poisson(λ)'), desc: L('P(X=k), P(X≤k)', 'P(X=k), P(X≤k)'),
        fields: [
          { id: 'po-l', type: 'text', label: 'λ', def: '3' },
          { id: 'po-k', type: 'text', label: 'k', def: '2', same: true }
        ],
        run: g => {
          const l = U.evalEntry(g('po-l')), k = Math.round(U.evalEntry(g('po-k')));
          return kv([['P(X=k)', S.pois.pmf(k, l)], ['P(X≤k)', S.pois.cdf(k, l)],
            ['P(X≥k)', 1 - S.pois.cdf(k - 1, l)], [L('均值=方差=λ', 'mean=var=λ'), l]]);
        },
        cheat: L('P(X=k)=e^(−λ)·λᵏ/k!。E=Var=λ。', 'P(X=k)=e^(−λ)·λᵏ/k!. E=Var=λ.')
      },
      {
        id: 'discrete', title: L('几何 / 超几何', 'Geometric / hypergeometric'), desc: L('两种常见离散分布', 'two common discrete distributions'),
        fields: [
          { id: 'ds-which', type: 'select', label: L('分布', 'Distribution'), def: 'geom',
            options: [['geom', L('几何 (首次成功在第 k 次)', 'geometric (1st success at trial k)')], ['hyper', L('超几何 (不放回抽样)', 'hypergeometric (sampling w/o replacement)')]] },
          { id: 'ds-a', type: 'text', label: L('几何:p / 超几何:N', 'geom:p / hyper:N'), def: '0.2', same: true },
          { id: 'ds-b', type: 'text', label: L('几何:k / 超几何:K', 'geom:k / hyper:K'), def: '3', same: true },
          { id: 'ds-c', type: 'text', label: L('超几何: n (抽取数)', 'hyper: n (draws)'), def: '' },
          { id: 'ds-k', type: 'text', label: L('超几何: k (成功数)', 'hyper: k (successes)'), def: '', same: true }
        ],
        run: g => {
          if (g('ds-which') === 'geom') {
            const p = U.evalEntry(g('ds-a')), k = Math.round(U.evalEntry(g('ds-b')));
            return kv([['P(X=k)', S.geom.pmfTrials(k, p)], ['P(X≤k)', S.geom.cdfTrials(k, p)],
              [L('均值 1/p', 'mean 1/p'), S.geom.meanTrials(p)], [L('方差 (1−p)/p²', 'var (1−p)/p²'), S.geom.varTrials(p)]]);
          }
          const N = Math.round(U.evalEntry(g('ds-a'))), K = Math.round(U.evalEntry(g('ds-b'))),
            n = Math.round(U.evalEntry(g('ds-c'))), k = Math.round(U.evalEntry(g('ds-k')));
          return kv([['P(X=k)', S.hyper.pmf(k, N, K, n)], ['P(X≤k)', S.hyper.cdf(k, N, K, n)],
            [L('均值 nK/N', 'mean nK/N'), S.hyper.mean(N, K, n)]]);
        }
      },
      {
        id: 'cont', title: L('指数 / 均匀分布', 'Exponential / uniform'), desc: L('连续分布 cdf 与统计量', 'continuous cdf & moments'),
        fields: [
          { id: 'ct-which', type: 'select', label: L('分布', 'Distribution'), def: 'expo',
            options: [['expo', L('指数 Exp(λ) (速率)', 'Exponential Exp(λ) (rate)')], ['unif', L('均匀 U(a,b)', 'Uniform U(a,b)')]] },
          { id: 'ct-a', type: 'text', label: 'λ  /  a', def: '2', same: true },
          { id: 'ct-b', type: 'text', label: L('(均匀) b', '(uniform) b'), def: '', same: true },
          { id: 'ct-x', type: 'text', label: 'x', def: '1' },
          { id: 'ct-x2', type: 'text', label: L('区间上限 (可选)', 'interval upper (optional)'), def: '', same: true }
        ],
        run: g => {
          const x = U.evalEntry(g('ct-x')), x2 = g('ct-x2').trim();
          if (g('ct-which') === 'expo') {
            const l = U.evalEntry(g('ct-a'));
            let s = kv([['pdf', S.expo.pdf(x, l)], ['P(X≤x)', S.expo.cdf(x, l)], ['P(X>x)', 1 - S.expo.cdf(x, l)],
              [L('均值 1/λ', 'mean 1/λ'), S.expo.mean(l)], [L('方差 1/λ²', 'var 1/λ²'), S.expo.variance(l)]]);
            if (x2 !== '') s += `\nP(${L('区间', 'interval')}) = ${hl(f(S.expo.cdf(U.evalEntry(x2), l) - S.expo.cdf(x, l)))}`;
            return s;
          }
          const a = U.evalEntry(g('ct-a')), b = U.evalEntry(g('ct-b'));
          let s = kv([['pdf', S.unif.pdf(x, a, b)], ['P(X≤x)', S.unif.cdf(x, a, b)],
            [L('均值', 'mean'), S.unif.mean(a, b)], [L('方差', 'var'), S.unif.variance(a, b)]]);
          if (x2 !== '') s += `\nP(${L('区间', 'interval')}) = ${hl(f(S.unif.cdf(U.evalEntry(x2), a, b) - S.unif.cdf(x, a, b)))}`;
          return s;
        }
      },
      {
        id: 'combo', title: L('组合数学', 'Combinatorics'), desc: L('排列、组合、阶乘（大数精确）', 'permutations, combinations, factorial (exact bignum)'),
        fields: [
          { id: 'cb-n', type: 'text', label: 'n', def: '10' },
          { id: 'cb-r', type: 'text', label: 'r', def: '3', same: true }
        ],
        run: g => {
          const n = Math.round(U.evalEntry(g('cb-n'))), r = Math.round(U.evalEntry(g('cb-r')));
          return kv([
            [`C(${n},${r}) ${L('组合', 'choose')}`, S.nCrExact(n, r).toString()],
            [`P(${n},${r}) ${L('排列', 'permute')}`, S.nPrExact(n, r).toString()],
            [`${n}! ${L('阶乘', 'factorial')}`, n <= 170 ? (S.factExact(n) || '').toString() : L('过大', 'too large')],
            [`${r}! ${L('阶乘', 'factorial')}`, (S.factExact(r) || '').toString()]
          ]);
        },
        cheat: L('C(n,r)=n!/(r!(n−r)!) 不计顺序；P(n,r)=n!/(n−r)! 计顺序。',
                 'C(n,r)=n!/(r!(n−r)!) order-independent; P(n,r)=n!/(n−r)! order matters.')
      },
      {
        id: 'discrv', title: L('离散随机变量 E / Var', 'Discrete RV E / Var'), desc: L('给出取值与概率', 'give values and probabilities'),
        fields: [
          { id: 'rv-x', type: 'text', label: L('取值 x (逗号分隔)', 'Values x (comma sep)'), def: '0, 1, 2' },
          { id: 'rv-p', type: 'text', label: L('概率 p', 'Probabilities p'), def: '0.25, 0.5, 0.25', same: true }
        ],
        run: g => {
          const xs = U.parseVector(g('rv-x')), ps = U.parseVector(g('rv-p'));
          const r = S.rvStats(xs, ps);
          return kv([[L('Σp (应=1)', 'Σp (should=1)'), r.sumP], ['E[X]', r.mean], ['E[X²]', r.ex2],
            ['Var = E[X²]−E[X]²', r.variance], ['SD', r.sd]]);
        }
      },
      {
        id: 'bayes', title: L('贝叶斯定理', 'Bayes\' theorem'), desc: L('先验 × 似然 → 后验', 'prior × likelihood → posterior'),
        fields: [
          { id: 'by-pr', type: 'text', label: L('先验 P(Hᵢ)', 'Prior P(Hᵢ)'), def: '0.01, 0.99' },
          { id: 'by-li', type: 'text', label: L('似然 P(E|Hᵢ)', 'Likelihood P(E|Hᵢ)'), def: '0.99, 0.05', same: true }
        ],
        run: g => {
          const pr = U.parseVector(g('by-pr')), li = U.parseVector(g('by-li'));
          const b = S.bayes(pr, li);
          let s = `P(E) = ${hl(f(b.totalProb))}\n`;
          s += b.posteriors.map((q, i) => `P(H${i + 1}|E) = ${hl(f(q))}`).join('\n');
          return s;
        },
        cheat: L('P(H|E) = P(E|H)P(H) / Σⱼ P(E|Hⱼ)P(Hⱼ)。', 'P(H|E) = P(E|H)P(H) / Σⱼ P(E|Hⱼ)P(Hⱼ).')
      }
    ]);

    // ---------------- STATISTICS ----------------
    mount('stats', [
      {
        id: 'desc', title: L('描述统计', 'Descriptive statistics'), desc: L('均值/中位数/众数/方差/四分位/离群界', 'mean/median/mode/variance/quartiles/outlier fences'),
        fields: [{ id: 'de-x', type: 'area', label: L('数据', 'Data'), def: '2 4 4 4 5 5 7 9', ph: L('空格/逗号/换行分隔', 'space/comma/newline separated') }],
        run: g => {
          const d = S.descStats(U.parseVector(g('de-x')));
          return kv([
            ['n', d.n], [L('和 Σ', 'sum Σ'), d.sum], [L('均值 mean', 'mean'), d.mean], [L('中位数 median', 'median'), d.median],
            [L('众数 mode', 'mode'), d.modes.length ? d.modes.join(', ') : L('无', 'none')],
            [L('最小 / 最大', 'min / max'), `${f(d.min)} / ${f(d.max)}`], [L('极差 range', 'range'), d.range],
            [L('样本方差 s²', 'sample var s²'), d.varS], [L('样本标准差 s', 'sample sd s'), d.sdS],
            [L('总体方差 σ²', 'pop var σ²'), d.varP], [L('总体标准差 σ', 'pop sd σ'), d.sdP],
            ['Q1 / Q3', `${f(d.q1)} / ${f(d.q3)}`], ['IQR', d.iqr],
            [L('离群界 [下, 上]', 'fences [lo, hi]'), `[${f(d.fenceLo)}, ${f(d.fenceHi)}]`]
          ]);
        },
        cheat: L('样本 s² 除以 (n−1)，总体 σ² 除以 n —— 看清题目问哪个！IQR=Q3−Q1，离群界 = Q1−1.5·IQR ~ Q3+1.5·IQR。',
                 'Sample s² divides by (n−1); population σ² by n — check which the question wants! IQR=Q3−Q1, fences = Q1−1.5·IQR ~ Q3+1.5·IQR.')
      },
      {
        id: 'crit', title: L('临界值查表', 'Critical values'), desc: L('z*, t*, χ², F —— 替代查表', 'z*, t*, χ², F — replaces tables'),
        fields: [
          { id: 'cv-which', type: 'select', label: L('分布', 'Distribution'), def: 'z',
            options: [['z', L('z* (双侧置信)', 'z* (two-sided conf)')], ['t', L('t* (双侧置信)', 't* (two-sided conf)')], ['chi', L('χ² (右尾)', 'χ² (right tail)')], ['F', L('F (右尾)', 'F (right tail)')]] },
          { id: 'cv-a', type: 'text', label: L('置信水平 / 累积概率', 'Confidence / cumulative prob'), def: '0.95', same: true },
          { id: 'cv-df', type: 'text', label: L('df (t/χ²)', 'df (t/χ²)'), def: '', same: true },
          { id: 'cv-df2', type: 'text', label: L('df₂ (F)', 'df₂ (F)'), def: '', same: true }
        ],
        run: g => {
          const w = g('cv-which'), a = U.evalEntry(g('cv-a'));
          if (w === 'z') return `z* (${L('置信', 'conf')} ${a}) = ${hl(f(S.critZ(a), 6))}\n${L('单尾', 'one-tail')} z (P=${a}) = ${hl(f(S.normal.inv(a), 6))}`;
          if (w === 't') return `t* (${L('置信', 'conf')} ${a}, df=${g('cv-df')}) = ${hl(f(S.critT(a, U.evalEntry(g('cv-df'))), 6))}`;
          if (w === 'chi') return `χ² (${L('右尾', 'right')}, P(X≤c)=${a}, df=${g('cv-df')}) = ${hl(f(S.chi2.inv(a, U.evalEntry(g('cv-df'))), 6))}`;
          return `F (P(X≤c)=${a}, df₁=${g('cv-df')}, df₂=${g('cv-df2')}) = ${hl(f(S.fdist.inv(a, U.evalEntry(g('cv-df')), U.evalEntry(g('cv-df2'))), 6))}`;
        },
        cheat: L('95% 双侧 z*=1.960，90%→1.645，99%→2.576。t* 随 df 增大趋近 z*。',
                 '95% two-sided z*=1.960, 90%→1.645, 99%→2.576. t* → z* as df grows.')
      },
      {
        id: 'ci', title: L('置信区间', 'Confidence interval'), desc: L('均值(σ已知/未知)、比例', 'mean (σ known/unknown), proportion'),
        fields: [
          { id: 'ci-which', type: 'select', label: L('类型', 'Type'), def: 't',
            options: [['z', L('均值 (σ 已知, z)', 'mean (σ known, z)')], ['t', L('均值 (σ 未知, t)', 'mean (σ unknown, t)')], ['prop', L('单比例', 'one proportion')]] },
          { id: 'ci-m', type: 'text', label: L('均值 x̄ / 成功数 x', 'mean x̄ / successes x'), def: '50' },
          { id: 'ci-s', type: 'text', label: L('σ 或 s / (比例留空)', 'σ or s / (leave blank for prop)'), def: '8', same: true },
          { id: 'ci-n', type: 'text', label: 'n', def: '25', same: true },
          { id: 'ci-c', type: 'text', label: L('置信水平', 'Confidence'), def: '0.95', same: true }
        ],
        run: g => {
          const w = g('ci-which'), n = U.evalEntry(g('ci-n')), c = U.evalEntry(g('ci-c'));
          let r;
          if (w === 'z') r = S.ciMeanZ(U.evalEntry(g('ci-m')), U.evalEntry(g('ci-s')), n, c);
          else if (w === 't') r = S.ciMeanT(U.evalEntry(g('ci-m')), U.evalEntry(g('ci-s')), n, c);
          else r = S.ciProp(U.evalEntry(g('ci-m')), n, c);
          const rows = [[L('临界值', 'crit value'), r.crit]];
          if (r.phat != null) rows.push(['p̂', r.phat]);
          if (r.df != null) rows.push(['df', r.df]);
          rows.push([L('标准误 SE', 'SE'), r.se], [L('误差界 ME', 'margin ME'), r.me]);
          return kv(rows) + `\n${L('区间', 'Interval')} = (${hl(f(r.lo))}, ${hl(f(r.hi))})`;
        },
        cheat: L('CI = 估计值 ± 临界值 × SE。均值 SE=s/√n；比例 SE=√(p̂(1−p̂)/n)。',
                 'CI = estimate ± crit × SE. Mean SE=s/√n; proportion SE=√(p̂(1−p̂)/n).')
      },
      {
        id: 'ci2', title: L('双样本置信区间', 'Two-sample CI'), desc: L('两均值之差 / 两比例之差', 'difference of two means / two proportions'),
        fields: [
          { id: 'c2-which', type: 'select', label: L('类型', 'Type'), def: 'mean',
            options: [['mean', L('两均值之差', 'diff of means')], ['prop', L('两比例之差', 'diff of proportions')]] },
          { id: 'c2-m1', type: 'text', label: 'x̄₁ / x₁', def: '10' },
          { id: 'c2-s1', type: 'text', label: L('s₁ / (比例留空)', 's₁ / (blank for prop)'), def: '2', same: true },
          { id: 'c2-n1', type: 'text', label: 'n₁', def: '30', same: true },
          { id: 'c2-m2', type: 'text', label: 'x̄₂ / x₂', def: '9' },
          { id: 'c2-s2', type: 'text', label: 's₂', def: '3', same: true },
          { id: 'c2-n2', type: 'text', label: 'n₂', def: '40', same: true },
          { id: 'c2-c', type: 'text', label: L('置信水平', 'Confidence'), def: '0.95' },
          { id: 'c2-pool', type: 'select', label: L('(均值) 方差', '(mean) variance'), def: 'no', same: true, options: [['no', L('Welch 不合并', 'Welch (unpooled)')], ['yes', L('合并 pooled', 'pooled')]] }
        ],
        run: g => {
          const c = U.evalEntry(g('c2-c'));
          if (g('c2-which') === 'mean') {
            const r = S.ciTwoMean(U.evalEntry(g('c2-m1')), U.evalEntry(g('c2-s1')), U.evalEntry(g('c2-n1')),
              U.evalEntry(g('c2-m2')), U.evalEntry(g('c2-s2')), U.evalEntry(g('c2-n2')), c, g('c2-pool') === 'yes');
            return kv([[L('差 x̄₁−x̄₂', 'diff x̄₁−x̄₂'), r.diff], ['df', r.df], ['SE', r.se], ['t*', r.crit], ['ME', r.me]]) +
              `\n${L('区间', 'Interval')} = (${hl(f(r.lo))}, ${hl(f(r.hi))})`;
          }
          const r = S.ciTwoProp(U.evalEntry(g('c2-m1')), U.evalEntry(g('c2-n1')), U.evalEntry(g('c2-m2')), U.evalEntry(g('c2-n2')), c);
          return kv([['p̂₁', r.p1], ['p̂₂', r.p2], [L('差', 'diff'), r.diff], ['SE', r.se], ['z*', r.crit], ['ME', r.me]]) +
            `\n${L('区间', 'Interval')} = (${hl(f(r.lo))}, ${hl(f(r.hi))})`;
        }
      },
      {
        id: 'ht', title: L('假设检验 (单样本)', 'Hypothesis test (one-sample)'), desc: L('z 检验 / t 检验 / 比例检验', 'z-test / t-test / proportion test'),
        fields: [
          { id: 'ht-which', type: 'select', label: L('类型', 'Type'), def: 't',
            options: [['z', L('均值 z (σ 已知)', 'mean z (σ known)')], ['t', L('均值 t (σ 未知)', 'mean t (σ unknown)')], ['prop', L('单比例 z', 'proportion z')]] },
          { id: 'ht-m', type: 'text', label: L('x̄ / 成功数 x', 'x̄ / successes x'), def: '52' },
          { id: 'ht-s', type: 'text', label: L('σ 或 s', 'σ or s'), def: '8', same: true },
          { id: 'ht-n', type: 'text', label: 'n', def: '25', same: true },
          { id: 'ht-0', type: 'text', label: L('原假设 μ₀ / p₀', 'null μ₀ / p₀'), def: '50' },
          { id: 'ht-tail', type: 'select', label: L('备择', 'Alternative'), def: 'two', same: true,
            options: [['two', L('≠ 双侧', '≠ two-sided')], ['left', L('< 左尾', '< left')], ['right', L('> 右尾', '> right')]] }
        ],
        run: g => {
          const w = g('ht-which'), n = U.evalEntry(g('ht-n')), h0 = U.evalEntry(g('ht-0')), tail = g('ht-tail');
          let r, extra = [];
          if (w === 'z') r = S.zTest(U.evalEntry(g('ht-m')), h0, U.evalEntry(g('ht-s')), n, tail);
          else if (w === 't') { r = S.tTest1(U.evalEntry(g('ht-m')), U.evalEntry(g('ht-s')), n, h0, tail); extra.push(['df', r.df]); }
          else { r = S.propTest1(U.evalEntry(g('ht-m')), n, h0, tail); extra.push(['p̂', r.phat]); }
          return kv([[L('检验统计量', 'test statistic'), r.stat], ...extra, [L('标准误 SE', 'SE'), r.se], [L('p 值', 'p-value'), r.p]]) +
            `\n${L('显著性', 'Significance')}: ${pverdict(r.p)}`;
        },
        cheat: L('p&lt;α 则拒绝 H₀。双侧 p=2·min(尾)。统计量 = (估计−H₀)/SE。',
                 'Reject H₀ if p&lt;α. Two-sided p=2·min(tail). Statistic = (estimate−H₀)/SE.')
      },
      {
        id: 'ht2', title: L('假设检验 (双样本)', 'Hypothesis test (two-sample)'), desc: L('两均值 t / 两比例 z', 'two-mean t / two-proportion z'),
        fields: [
          { id: 'h2-which', type: 'select', label: L('类型', 'Type'), def: 'mean',
            options: [['mean', L('两均值 t', 'two-mean t')], ['prop', L('两比例 z', 'two-prop z')]] },
          { id: 'h2-m1', type: 'text', label: 'x̄₁ / x₁', def: '10' },
          { id: 'h2-s1', type: 'text', label: 's₁', def: '2', same: true },
          { id: 'h2-n1', type: 'text', label: 'n₁', def: '30', same: true },
          { id: 'h2-m2', type: 'text', label: 'x̄₂ / x₂', def: '9' },
          { id: 'h2-s2', type: 'text', label: 's₂', def: '3', same: true },
          { id: 'h2-n2', type: 'text', label: 'n₂', def: '40', same: true },
          { id: 'h2-tail', type: 'select', label: L('备择', 'Alternative'), def: 'two',
            options: [['two', '≠'], ['left', '<'], ['right', '>']] },
          { id: 'h2-pool', type: 'select', label: L('(均值) 方差', '(mean) variance'), def: 'no', same: true, options: [['no', 'Welch'], ['yes', L('合并', 'pooled')]] }
        ],
        run: g => {
          const tail = g('h2-tail');
          if (g('h2-which') === 'mean') {
            const r = S.tTest2(U.evalEntry(g('h2-m1')), U.evalEntry(g('h2-s1')), U.evalEntry(g('h2-n1')),
              U.evalEntry(g('h2-m2')), U.evalEntry(g('h2-s2')), U.evalEntry(g('h2-n2')), tail, g('h2-pool') === 'yes');
            return kv([['t', r.stat], ['df', r.df], ['SE', r.se], [L('p 值', 'p-value'), r.p]]) + `\n${pverdict(r.p)}`;
          }
          const r = S.propTest2(U.evalEntry(g('h2-m1')), U.evalEntry(g('h2-n1')), U.evalEntry(g('h2-m2')), U.evalEntry(g('h2-n2')), tail);
          return kv([['p̂₁', r.p1], ['p̂₂', r.p2], [L('合并 p̂', 'pooled p̂'), r.pooled], ['z', r.stat], [L('p 值', 'p-value'), r.p]]) + `\n${pverdict(r.p)}`;
        }
      },
      {
        id: 'chi', title: L('卡方检验', 'Chi-square test'), desc: L('拟合优度 / 独立性 (列联表)', 'goodness-of-fit / independence (contingency)'),
        fields: [
          { id: 'ch-which', type: 'select', label: L('类型', 'Type'), def: 'gof',
            options: [['gof', L('拟合优度 (观测 vs 期望)', 'goodness-of-fit (obs vs exp)')], ['indep', L('独立性 (列联表)', 'independence (table)')]] },
          { id: 'ch-o', type: 'area', label: L('观测 (GOF: 一行 / 独立性: 矩阵)', 'Observed (GOF: one row / indep: matrix)'), def: '8 12 10' },
          { id: 'ch-e', type: 'text', label: L('GOF 期望 (独立性留空)', 'GOF expected (blank for indep)'), def: '10 10 10' }
        ],
        run: g => {
          if (g('ch-which') === 'gof') {
            const r = S.chi2GOF(U.parseVector(g('ch-o')), U.parseVector(g('ch-e')));
            return kv([['χ²', r.stat], ['df', r.df], [L('p 值', 'p-value'), r.p]]) + `\n${L('各项贡献', 'per-cell terms')}: [${r.terms.map(x => f(x, 4)).join(', ')}]\n${pverdict(r.p)}`;
          }
          const r = S.chi2Indep(U.parseMatrix(g('ch-o')));
          return `${L('期望频数', 'Expected counts')}:\n${matTable(r.expected)}\n` + kv([['χ²', r.stat], ['df', r.df], [L('p 值', 'p-value'), r.p]]) + `\n${pverdict(r.p)}`;
        },
        cheat: L('χ²=Σ(O−E)²/E。GOF df=类别−1；独立性 df=(行−1)(列−1)。独立性期望=行和×列和/总和。',
                 'χ²=Σ(O−E)²/E. GOF df=categories−1; independence df=(rows−1)(cols−1). Expected=row·col/total.')
      },
      {
        id: 'reg', title: L('线性回归 & 相关', 'Linear regression & correlation'), desc: L('最小二乘、r、r²、预测', 'least squares, r, r², prediction'),
        fields: [
          { id: 'rg-x', type: 'text', label: 'x', def: '1 2 3 4 5' },
          { id: 'rg-y', type: 'text', label: 'y', def: '2 4 5 4 5', same: true },
          { id: 'rg-at', type: 'text', label: L('预测 x = (可选)', 'Predict x = (optional)'), def: '' }
        ],
        run: g => {
          const r = S.linreg(U.parseVector(g('rg-x')), U.parseVector(g('rg-y')));
          let s = kv([
            [L('斜率 slope b₁', 'slope b₁'), r.slope], [L('截距 intercept b₀', 'intercept b₀'), r.intercept],
            [L('相关系数 r', 'correlation r'), r.r], [L('决定系数 r²', 'R² r²'), r.r2],
            ['x̄', r.meanX], ['ȳ', r.meanY],
            ['Sxx', r.sxx], ['Sxy', r.sxy], ['SSE', r.sse], [L('回归标准误', 'residual SE'), r.seReg]
          ]) + `\n${L('方程', 'Equation')}: ŷ = ${hl(f(r.intercept))} + ${hl(f(r.slope))}·x`;
          const at = g('rg-at').trim();
          if (at !== '') s += `\n${L('预测', 'Predict')} ŷ(${at}) = ${hl(f(r.predict(U.evalEntry(at))))}`;
          return s;
        },
        cheat: L('b₁=Sxy/Sxx，b₀=ȳ−b₁x̄。r=Sxy/√(Sxx·Syy)，r²=解释的方差比例。',
                 'b₁=Sxy/Sxx, b₀=ȳ−b₁x̄. r=Sxy/√(Sxx·Syy), r²=proportion of variance explained.')
      }
    ]);

    // ---------------- STANFORD ML MATH ----------------
    mount('ml', [
      {
        id: 'ml-cost', title: L('线性 / 逻辑回归代价与梯度', 'Linear / logistic regression cost & gradient'),
        desc: L('Andrew Ng 风格 J(θ)、∇J(θ)，支持 L2 正则化（跳过 θ₀）', 'Andrew Ng-style J(theta), grad J(theta), with L2 regularization skipping theta_0'),
        fields: [
          { id: 'mc-kind', type: 'select', label: L('模型', 'Model'), def: 'logistic',
            options: [['linear', L('线性回归', 'Linear regression')], ['logistic', L('逻辑回归', 'Logistic regression')]] },
          { id: 'mc-X', type: 'area', label: L('设计矩阵 X（包含截距列）', 'Design matrix X (include intercept column)'), def: '1 0\n1 1\n1 2\n1 3' },
          { id: 'mc-y', type: 'text', label: 'y', def: '0, 0, 1, 1' },
          { id: 'mc-theta', type: 'text', label: 'theta', def: '-1, 1', same: true },
          { id: 'mc-lam', type: 'text', label: 'lambda', def: '0', same: true }
        ],
        run: g => {
          const X = U.parseMatrix(g('mc-X')), y = U.parseVector(g('mc-y')),
            theta = U.parseVector(g('mc-theta')), lam = U.evalEntry(g('mc-lam'));
          const r = g('mc-kind') === 'linear' ? ML.linearCostGrad(X, y, theta, lam) : ML.logisticCostGrad(X, y, theta, lam);
          let s = kv([['J(theta)', r.cost], [L('样本数 m', 'm samples'), X.length], [L('参数数 n', 'n parameters'), theta.length]]);
          s += `\n${L('梯度', 'Gradient')} = [${r.grad.map(x => f(x, 8)).join(', ')}]`;
          s += `\n${g('mc-kind') === 'logistic' ? 'h = sigmoid(Xtheta)' : 'h = Xtheta'}:\n[${r.h.map(x => f(x, 8)).join(', ')}]`;
          return s;
        },
        cheat: L('线性: J=1/(2m)Σ(h−y)²。逻辑: J=−1/mΣ[y log h+(1−y)log(1−h)]。正则项不惩罚 θ₀。',
                 'Linear: J=1/(2m)Σ(h−y)². Logistic: J=−1/mΣ[y log h+(1−y)log(1−h)]. Regularization does not penalize theta_0.')
      },
      {
        id: 'ml-normal', title: L('正规方程 / 特征归一化', 'Normal equation / feature normalization'),
        desc: L('θ=(XᵀX+λL)⁻¹Xᵀy；也可检查均值与标准差', 'theta=(X^T X+lambda L)^-1 X^T y; also inspect mean and std'),
        fields: [
          { id: 'mn-X', type: 'area', label: L('X（正规方程需包含截距列）', 'X (include intercept column for normal equation)'), def: '1 1\n1 2\n1 3' },
          { id: 'mn-y', type: 'text', label: 'y', def: '1, 2, 2', same: true },
          { id: 'mn-lam', type: 'text', label: 'lambda', def: '0', same: true }
        ],
        run: g => {
          const X = U.parseMatrix(g('mn-X')), y = U.parseVector(g('mn-y')), lam = U.evalEntry(g('mn-lam'));
          const theta = ML.normalEquation(X, y, lam);
          const raw = X[0].length > 1 ? X.map(r => r.slice(1)) : X;
          const norm = ML.featureNormalize(raw);
          return `${L('正规方程 θ', 'Normal-equation theta')} = [${theta.map(x => f(x, 8)).join(', ')}]\n`
            + `${L('特征均值 μ（跳过截距列）', 'Feature mean mu (intercept skipped)')} = [${norm.mu.map(x => f(x, 8)).join(', ')}]\n`
            + `${L('样本标准差 σ', 'Sample std sigma')} = [${norm.sigma.map(x => f(x, 8)).join(', ')}]\n`
            + `${L('归一化 X', 'Normalized X')}:\n${matTable(norm.Xnorm, 6)}`;
        },
        cheat: L('特征缩放常用 x_norm=(x−μ)/σ。正规方程适合小到中等 n；大 n 通常用梯度下降。',
                 'Feature scaling commonly uses x_norm=(x-mu)/sigma. Normal equation is good for small/medium n; large n usually uses gradient descent.')
      },
      {
        id: 'ml-kernel', title: L('距离与核函数', 'Distances and kernels'),
        desc: L('线性核、多项式核、Gaussian/RBF 核', 'linear, polynomial, and Gaussian/RBF kernels'),
        fields: [
          { id: 'mk-u', type: 'text', label: 'u', def: '1, 2, 3' },
          { id: 'mk-v', type: 'text', label: 'v', def: '2, 0, 4', same: true },
          { id: 'mk-type', type: 'select', label: L('核', 'Kernel'), def: 'rbf',
            options: [['linear', L('线性 u·v', 'linear u·v')], ['poly', L('多项式 (γu·v+c)^d', 'polynomial (gamma u·v+c)^d')], ['rbf', L('Gaussian/RBF', 'Gaussian/RBF')]] },
          { id: 'mk-sigma', type: 'text', label: 'sigma / gamma', def: '2', same: true },
          { id: 'mk-degree', type: 'text', label: 'degree', def: '3', same: true },
          { id: 'mk-coef', type: 'text', label: 'coef0', def: '1', same: true }
        ],
        run: g => {
          const u = U.parseVector(g('mk-u')), v = U.parseVector(g('mk-v')), type = g('mk-type');
          const opts = { sigma: U.evalEntry(g('mk-sigma')), gamma: U.evalEntry(g('mk-sigma')), degree: U.evalEntry(g('mk-degree')), coef0: U.evalEntry(g('mk-coef')) };
          return kv([
            [L('平方距离 ||u−v||²', 'squared distance ||u-v||^2'), ML.squaredDistance(u, v)],
            [L('欧氏距离', 'Euclidean distance'), Math.sqrt(ML.squaredDistance(u, v))],
            ['u·v', L2.dot(u, v)],
            [L('核值', 'kernel value'), ML.kernel(u, v, type, opts)]
          ]);
        },
        cheat: L('RBF: K(u,v)=exp(−||u−v||²/(2σ²))。σ 小更局部，σ 大更平滑。',
                 'RBF: K(u,v)=exp(-||u-v||^2/(2 sigma^2)). Smaller sigma is more local; larger sigma is smoother.')
      },
      {
        id: 'ml-pca', title: 'PCA',
        desc: L('中心化、协方差、主成分、降维投影与重建', 'centering, covariance, principal components, projection and recovery'),
        fields: [
          { id: 'mpca-X', type: 'area', label: 'X', def: '2 0\n0 2\n3 1\n1 3' },
          { id: 'mpca-k', type: 'text', label: 'k', def: '1', same: true }
        ],
        run: g => {
          const r = ML.pca(U.parseMatrix(g('mpca-X')), Math.round(U.evalEntry(g('mpca-k'))));
          return `${L('均值 μ', 'mean mu')} = [${r.mu.map(x => f(x, 8)).join(', ')}]\n`
            + `${L('协方差矩阵 Σ', 'Covariance matrix Sigma')}:\n${matTable(r.covariance, 8)}\n`
            + `${L('特征值', 'Eigenvalues')} = [${r.eigenvalues.map(x => f(x, 8)).join(', ')}]\n`
            + `${L('解释方差比例', 'Explained variance ratio')} = [${r.explained.map(x => f(x, 8)).join(', ')}]\n`
            + `${L('主成分（行向量）', 'Principal components (row vectors)')}:\n${matTable(r.components, 8)}\n`
            + `Z:\n${matTable(r.Z, 8)}\n${L('重建 X_rec', 'Recovered X_rec')}:\n${matTable(r.recovered, 8)}`;
        },
        cheat: L('Stanford ML PCA: 先均值归一化，再 Σ=(1/m)XᵀX，对 Σ 做 SVD/特征分解，取前 k 个主成分。',
                 'Stanford ML PCA: mean-normalize first, compute Sigma=(1/m)X^T X, run SVD/eigendecomposition, keep the top k components.')
      },
      {
        id: 'ml-kmeans', title: 'K-means',
        desc: L('一次 assignment + centroid update，并给出 distortion', 'one assignment + centroid update step, with distortion'),
        fields: [
          { id: 'mkm-X', type: 'area', label: 'X', def: '1 1\n1.5 2\n5 5\n6 5' },
          { id: 'mkm-C', type: 'area', label: L('centroids', 'centroids'), def: '1 1\n5 5' }
        ],
        run: g => {
          const r = ML.kMeansStep(U.parseMatrix(g('mkm-X')), U.parseMatrix(g('mkm-C')));
          return `${L('分配（0-indexed）', 'Assignments (0-indexed)')} = [${r.assignments.join(', ')}]\n`
            + `${L('每簇数量', 'Counts')} = [${r.counts.join(', ')}]\n`
            + `${L('新 centroids', 'Updated centroids')}:\n${matTable(r.centroids, 8)}\n`
            + `distortion J = ${hl(f(r.distortion, 8))}`;
        },
        cheat: L('Assignment: 选最近 centroid。Update: 每簇取均值。Distortion=1/m Σ||xᵢ−c(xᵢ)||²。',
                 'Assignment: choose nearest centroid. Update: mean of each cluster. Distortion=1/m Σ||x_i-c(x_i)||^2.')
      },
      {
        id: 'ml-anomaly', title: L('Gaussian 异常检测', 'Gaussian anomaly detection'),
        desc: L('对角协方差 Gaussian：估计 μ/σ²，计算 p(x)', 'diagonal Gaussian: estimate mu/variance and compute p(x)'),
        fields: [
          { id: 'ma-X', type: 'area', label: L('训练 X', 'Training X'), def: '1 1\n1.2 0.9\n0.8 1.1\n5 5' },
          { id: 'ma-x', type: 'text', label: L('待测 x', 'Point x'), def: '5, 5', same: true }
        ],
        run: g => {
          const X = U.parseMatrix(g('ma-X')), x = U.parseVector(g('ma-x'));
          const est = ML.estimateGaussian(X);
          const scores = ML.anomalyScores(X, est.mu, est.variance);
          return `${L('μ', 'mu')} = [${est.mu.map(v => f(v, 8)).join(', ')}]\n`
            + `${L('σ²', 'variance')} = [${est.variance.map(v => f(v, 8)).join(', ')}]\n`
            + `p(x_test) = ${hl(f(ML.gaussianDiagPdf(x, est.mu, est.variance), 12))}\n`
            + `${L('训练集 p(x)', 'training p(x)')} = [${scores.map(v => f(v, 12)).join(', ')}]`;
        },
        cheat: L('独立特征假设下 p(x)=Πⱼ N(xⱼ; μⱼ, σⱼ²)。异常通常是 p(x)&lt;ε。',
                 'With independent features, p(x)=product_j N(x_j; mu_j, sigma_j^2). An anomaly is usually p(x)<epsilon.')
      },
      {
        id: 'ml-metrics', title: L('分类指标', 'Classification metrics'),
        desc: L('阈值、混淆矩阵、precision/recall/F1', 'threshold, confusion matrix, precision/recall/F1'),
        fields: [
          { id: 'mm-y', type: 'text', label: L('真实 y', 'True y'), def: '1, 0, 1, 1, 0' },
          { id: 'mm-s', type: 'text', label: L('分数/概率', 'Scores/probabilities'), def: '0.9, 0.4, 0.2, 0.8, 0.1', same: true },
          { id: 'mm-t', type: 'text', label: L('阈值', 'Threshold'), def: '0.5', same: true }
        ],
        run: g => {
          const r = ML.confusionBinary(U.parseVector(g('mm-y')), U.parseVector(g('mm-s')), U.evalEntry(g('mm-t')));
          return kv([
            ['TP', r.tp], ['FP', r.fp], ['TN', r.tn], ['FN', r.fn],
            [L('准确率', 'accuracy'), r.accuracy], ['precision', r.precision],
            ['recall', r.recall], ['specificity', r.specificity], ['F1', r.f1]
          ]);
        },
        cheat: L('precision=TP/(TP+FP)，recall=TP/(TP+FN)，F1=2PR/(P+R)。异常检测和偏斜类别常看 F1。',
                 'precision=TP/(TP+FP), recall=TP/(TP+FN), F1=2PR/(P+R). F1 is useful for anomaly detection and skewed classes.')
      },
      {
        id: 'ml-entropy', title: L('熵 / Gini / 信息增益', 'Entropy / Gini / information gain'),
        desc: L('决策树分裂计算', 'decision-tree split calculations'),
        fields: [
          { id: 'me-p', type: 'text', label: L('父节点标签', 'Parent labels'), def: '1,1,1,0,0,0' },
          { id: 'me-l', type: 'text', label: L('左子节点', 'Left child'), def: '1,1,1,0', same: true },
          { id: 'me-r', type: 'text', label: L('右子节点', 'Right child'), def: '0,0', same: true }
        ],
        run: g => {
          const p = U.parseVector(g('me-p')), l = U.parseVector(g('me-l')), r = U.parseVector(g('me-r'));
          return kv([
            ['H(parent)', ML.entropy(p)], ['H(left)', ML.entropy(l)], ['H(right)', ML.entropy(r)],
            ['Gini(parent)', ML.gini(p)], [L('信息增益', 'information gain'), ML.informationGain(p, l, r)]
          ]);
        },
        cheat: L('H(S)=−Σpᵢlog₂pᵢ。IG=H(parent)−Σ(|child|/|parent|)H(child)。',
                 'H(S)=-Σp_i log2 p_i. IG=H(parent)-Σ(|child|/|parent|)H(child).')
      }
    ]);

    // ---------------- PROGRAMMING ----------------
    mount('prog', [
      {
        id: 'trace', title: L('表达式求值', 'Expression evaluator'), desc: L('追踪代码/伪代码结果；支持数学函数', 'trace code/pseudocode results; math functions'),
        fields: [{ id: 'tr-e', type: 'area', label: L('表达式 (mathjs 语法)', 'Expression (mathjs syntax)'), def: '2^10 + 3*4 - floor(7/2)', ph: L('如 mod(17,5), 2^8, sum([1,2,3])', 'e.g. mod(17,5), 2^8, sum([1,2,3])') }],
        run: g => `= ${hl(f(M.evaluate(g('tr-e')), Math.max(PREC, 8)))}`
      },
      {
        id: 'base', title: L('进制转换', 'Base conversion'), desc: L('2–36 进制互转（大整数安全）', '2–36 bases (bigint-safe)'),
        fields: [
          { id: 'bs-v', type: 'text', label: L('数值', 'Value'), def: '255' },
          { id: 'bs-from', type: 'text', label: L('源进制', 'From base'), def: '10', same: true },
          { id: 'bs-to', type: 'text', label: L('目标进制', 'To base'), def: '16', same: true }
        ],
        run: g => {
          const from = Math.round(U.evalEntry(g('bs-from'))), to = Math.round(U.evalEntry(g('bs-to')));
          const r = P.baseConvert(g('bs-v'), from, to);
          return `${g('bs-v')}₍${from}₎ = ${hl(r)}₍${to}₎`;
        }
      },
      {
        id: 'bit', title: L('位运算', 'Bitwise ops'), desc: L('AND / OR / XOR / NOT / 移位', 'AND / OR / XOR / NOT / shifts'),
        fields: [
          { id: 'bt-a', type: 'text', label: L('a (可用 0x / 0b 前缀)', 'a (0x / 0b prefix ok)'), def: '12' },
          { id: 'bt-b', type: 'text', label: 'b', def: '10', same: true }
        ],
        run: g => {
          const r = P.bitwise(g('bt-a'), g('bt-b'));
          return kv([
            [`a (bin)`, r.binA], [`b (bin)`, r.binB],
            ['a AND b', r.and.toString()], ['a OR b', r.or.toString()], ['a XOR b', r.xor.toString()],
            ['a << 1', r.shlA1.toString()], ['a >> 1', r.shrA1.toString()]
          ]);
        }
      },
      {
        id: 'loop', title: L('循环次数', 'Loop counts'), desc: L('常见循环模式的迭代计数', 'iteration counts for common loop patterns'),
        fields: [
          { id: 'lp-pat', type: 'select', label: L('模式', 'Pattern'), def: 'nested',
            options: [['single', L('单层 for i: n 次', 'single for i: n')], ['nested', L('双层独立 n²', 'nested independent n²')], ['triangular', L('嵌套 j>i: n(n−1)/2', 'nested j>i: n(n−1)/2')], ['triangularInc', L('嵌套 j≤i: n(n+1)/2', 'nested j≤i: n(n+1)/2')], ['halving', L('n/=2: log₂n', 'n/=2: log₂n')]] },
          { id: 'lp-n', type: 'text', label: 'n', def: '10', same: true }
        ],
        run: g => {
          const r = P.loopCount(g('lp-pat'), Math.round(U.evalEntry(g('lp-n'))));
          return `${L('迭代次数', 'Iterations')} = ${hl(r.count)}\n${r.note}`;
        }
      },
      {
        id: 'numth', title: L('数论 & 序列', 'Number theory & sequences'), desc: L('GCD / LCM / 斐波那契', 'GCD / LCM / Fibonacci'),
        fields: [
          { id: 'nt-a', type: 'text', label: L('a (GCD/LCM) 或 Fib 索引', 'a (GCD/LCM) or Fib index'), def: '48' },
          { id: 'nt-b', type: 'text', label: L('b (GCD/LCM)', 'b (GCD/LCM)'), def: '18', same: true }
        ],
        run: g => {
          const a = Math.round(U.evalEntry(g('nt-a'))), bStr = g('nt-b').trim();
          let s = `Fib(${a}) = ${hl(P.fib(a).toString())}\n`;
          if (bStr !== '') {
            const b = Math.round(U.evalEntry(bStr));
            const gc = P.gcd(a, b);
            s += `GCD(${a}, ${b}) = ${hl(gc.value)}\nLCM(${a}, ${b}) = ${hl(P.lcm(a, b))}\n${L('欧几里得', 'Euclid')}: ${gc.steps.join(' → ')}`;
          }
          return s;
        }
      }
    ]);
  }

  // English ordinal suffix for "nth derivative"
  function ordinalSuffix(n) {
    const s = ['th', 'st', 'nd', 'rd'], v = n % 100;
    return s[(v - 20) % 10] || s[v] || s[0];
  }

  // =========================================================
  // EXAM INFO (from i18n.js)
  // =========================================================
  function renderExamInfo() {
    document.getElementById('tab-exam').innerHTML = window.QI18N.EXAM[LANG];
  }

  // =========================================================
  // STATIC I18N (data-i18n / data-i18n-ph)
  // =========================================================
  function applyStaticI18n() {
    const D = window.QI18N.DICT;
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const e = D[el.getAttribute('data-i18n')];
      if (e) el.textContent = e[LANG];
    });
    document.querySelectorAll('[data-i18n-ph]').forEach(el => {
      const e = D[el.getAttribute('data-i18n-ph')];
      if (e) el.placeholder = e[LANG];
    });
    document.documentElement.lang = LANG === 'en' ? 'en' : 'zh-CN';
  }

  // =========================================================
  // GLOBAL CALCULATOR
  // =========================================================
  let ans = 0;
  const history = [];
  try {
    M.import({
      normcdf: (x, mu, sd) => S.normal.cdf(x, mu || 0, sd || 1),
      norminv: (p, mu, sd) => S.normal.inv(p, mu || 0, sd || 1),
      tcdf: (x, df) => S.tdist.cdf(x, df),
      tinv: (p, df) => S.tdist.inv(p, df),
      binompmf: (k, n, p) => S.binom.pmf(k, n, p),
      poispmf: (k, l) => S.pois.pmf(k, l)
    }, { override: true });
  } catch (e) { /* already imported */ }

  const calcIn = document.getElementById('calc-input');
  const calcOut = document.getElementById('calc-result');
  const calcHist = document.getElementById('calc-history');
  function runCalc() {
    const expr = calcIn.value.trim();
    if (!expr) return;
    try {
      const val = M.evaluate(expr, { ans });
      ans = (typeof val === 'number' || (val && val.re != null)) ? val : ans;
      let disp;
      if (typeof val === 'number') disp = f(val, PREC);
      else if (Array.isArray(val)) disp = JSON.stringify(val);
      else if (val && val.toString) disp = val.toString();
      else disp = String(val);
      calcOut.textContent = '= ' + disp;
      calcOut.classList.remove('err-text');
      history.unshift([expr, disp]);
      if (history.length > 6) history.pop();
      calcHist.innerHTML = history.map(h => `<span title="${L('点击填入', 'click to fill')}" data-expr="${esc(h[0])}">${esc(h[0])} = ${esc(h[1])}</span>`).join('');
    } catch (e) {
      calcOut.textContent = '✗ ' + (e.message || e);
      calcOut.classList.add('err-text');
    }
  }
  calcIn.addEventListener('keydown', e => { if (e.key === 'Enter') runCalc(); });
  calcHist.addEventListener('click', e => {
    const sp = e.target.closest('span'); if (sp) { calcIn.value = sp.dataset.expr; calcIn.focus(); }
  });

  document.getElementById('precision').addEventListener('change', e => {
    PREC = +e.target.value;
    Object.keys(TOOLS).forEach(id => { try { runTool(id); } catch (e) {} });
  });

  // =========================================================
  // WIRING
  // =========================================================
  document.addEventListener('click', e => {
    const r = e.target.closest('[data-run]');
    if (r) runTool(r.dataset.run);
  });
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      const card = e.target.closest('.card[data-tool]');
      if (card) { runTool(card.dataset.tool); e.preventDefault(); }
    }
  });

  const tabBtns = document.querySelectorAll('#tabs button');
  tabBtns.forEach(b => b.addEventListener('click', () => {
    tabBtns.forEach(x => x.classList.remove('active'));
    b.classList.add('active');
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.getElementById('tab-' + b.dataset.tab).classList.add('active');
  }));

  // snapshot/restore field values by id so switching language keeps input
  function snapshotInputs() {
    const snap = {};
    document.querySelectorAll('.tab .field input, .tab .field textarea, .tab .field select')
      .forEach(el => { if (el.id) snap[el.id] = el.value; });
    return snap;
  }
  function restoreInputs(snap) {
    Object.keys(snap).forEach(id => {
      const el = document.getElementById(id);
      if (el) el.value = snap[id];
    });
  }

  function renderEverything(preserve) {
    const snap = preserve ? snapshotInputs() : null;
    applyStaticI18n();
    renderAllTools();
    renderExamInfo();
    if (snap) restoreInputs(snap);
    Object.keys(TOOLS).forEach(id => { try { runTool(id); } catch (e) {} });
  }

  // language toggle
  const langToggle = document.getElementById('lang-toggle');
  function setLang(lang, preserve) {
    LANG = lang === 'en' ? 'en' : 'zh';
    try { localStorage.setItem('caiml_lang', LANG); } catch (e) {}
    langToggle.querySelectorAll('button').forEach(b =>
      b.classList.toggle('active', b.dataset.lang === LANG));
    renderEverything(preserve);
  }
  langToggle.addEventListener('click', e => {
    const b = e.target.closest('button[data-lang]');
    if (b && b.dataset.lang !== LANG) setLang(b.dataset.lang, true);
  });

  // init: restore saved language, defaulting to English
  let saved = 'en';
  try { saved = localStorage.getItem('caiml_lang') || 'en'; } catch (e) {}
  setLang(saved, false);
})();

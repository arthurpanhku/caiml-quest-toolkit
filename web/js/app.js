/* app.js — declarative tool panels + global calculator + tab routing.
 * Pure client-side. Depends on QUtil/QStats/QLinalg/QCalc/QSym/QProg + mathjs. */
(function () {
  'use strict';
  const U = window.QUtil, S = window.QStats, L = window.QLinalg,
        C = window.QCalc, Y = window.QSym, P = window.QProg, M = window.math;

  let PREC = 6;
  const f = (x, d) => U.fmt(x, d == null ? PREC : d);

  // ---------- small HTML helpers ----------
  const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const hl = s => `<b>${s}</b>`;
  function matTable(m, d) {
    const rows = m.map(r => '<tr>' + r.map(v =>
      `<td>${typeof v === 'number' ? f(v, d) : esc(v)}</td>`).join('') + '</tr>').join('');
    return `<table>${rows}</table>`;
  }
  function kv(pairs) { // [[label, value], ...]
    return pairs.map(([k, v]) => `${k} = ${hl(typeof v === 'number' ? f(v) : v)}`).join('\n');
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
    const cheat = t.cheat ? `<details class="cheat"><summary>📌 公式 / 说明</summary><div class="result">${t.cheat}</div></details>` : '';
    return `<div class="card" data-tool="${t.id}">
      <h2>${t.title}</h2>
      ${t.desc ? `<p class="desc">${t.desc}</p>` : ''}
      ${inRows}
      <div class="btns"><button class="run" data-run="${t.id}">计算</button></div>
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

  const TOOLS = {}; // id -> tool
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

  // =========================================================
  // LINEAR ALGEBRA
  // =========================================================
  mount('linalg', [
    {
      id: 'mat-props', title: '矩阵性质', desc: '行列式、逆、秩、迹、转置',
      fields: [{ id: 'mp-A', type: 'area', label: '矩阵 A', def: '4 1\n2 3', ph: '每行一组，空格/逗号分隔' }],
      run: g => {
        const A = U.parseMatrix(g('mp-A'));
        const n = A.length, m = A[0].length, sq = n === m;
        let s = kv([['尺寸', `${n}×${m}`], ['秩 rank', L.rank(A)]]) + '\n';
        if (sq) {
          const d = L.det(A);
          s += kv([['行列式 det', d], ['迹 trace', L.trace(A)]]) + '\n';
          s += `可逆: ${hl(Math.abs(d) > 1e-10 ? '是 (det≠0)' : '否 (det=0, 奇异)')}\n`;
          if (Math.abs(d) > 1e-10) s += `逆矩阵 A⁻¹:\n${matTable(L.inv(A))}`;
        }
        s += `\n转置 Aᵀ:\n${matTable(L.transpose(A))}`;
        return s;
      },
      cheat: 'det: 2×2 = ad−bc；奇异 ⇔ det=0 ⇔ 不可逆 ⇔ 秩<n。<br>迹 trace = 对角线之和 = 特征值之和。'
    },
    {
      id: 'mat-op', title: '矩阵运算 A ⊙ B', desc: '加减乘、数乘、幂',
      fields: [
        { id: 'mo-A', type: 'area', label: '矩阵 A', def: '1 2\n3 4' },
        { id: 'mo-op', type: 'select', label: '运算', def: 'mul', same: true,
          options: [['mul', 'A · B (乘)'], ['add', 'A + B'], ['sub', 'A − B'], ['scal', 'k · A (数乘)'], ['pow', 'Aⁿ (幂)']] },
        { id: 'mo-B', type: 'area', label: '矩阵 B / 标量 k / 幂 n', def: '5 6\n7 8' }
      ],
      run: g => {
        const A = U.parseMatrix(g('mo-A')), op = g('mo-op');
        if (op === 'scal') return matTable(L.scalarMul(U.evalEntry(g('mo-B')), A));
        if (op === 'pow') return matTable(L.matPow(A, Math.round(U.evalEntry(g('mo-B')))));
        const B = U.parseMatrix(g('mo-B'));
        const R = op === 'mul' ? L.matMul(A, B) : op === 'add' ? L.matAdd(A, B) : L.matSub(A, B);
        return matTable(R);
      }
    },
    {
      id: 'mat-solve', title: '解线性方程组 Ax = b', desc: '高斯消元；自动判断唯一解/无解/无穷解',
      fields: [
        { id: 'ms-A', type: 'area', label: '系数矩阵 A', def: '2 1\n1 3' },
        { id: 'ms-b', type: 'text', label: '右端 b (逗号/空格分隔)', def: '5, 10', same: true }
      ],
      run: g => {
        const A = U.parseMatrix(g('ms-A')), b = U.parseVector(g('ms-b'));
        const r = L.solve(A, b);
        if (r.type === 'none') return `<span class="err">无解 (inconsistent system)</span>`;
        if (r.type === 'infinite') return `无穷多解 (自由变量数 = ${hl(r.freeVars)})\nRREF:\n${matTable(r.R)}`;
        return '唯一解:\n' + r.x.map((v, i) => `x${i + 1} = ${hl(f(v))}`).join('\n');
      }
    },
    {
      id: 'mat-eig', title: '特征值 / 特征向量', desc: '≤3×3 用闭式解，更大用 mathjs',
      fields: [{ id: 'me-A', type: 'area', label: '方阵 A', def: '2 0 0\n0 3 4\n0 4 9' }],
      run: g => {
        const A = U.parseMatrix(g('me-A'));
        const ev = L.eigenvalues(A);
        let s = '特征值 λ:\n';
        ev.forEach((e, i) => {
          const lab = Math.abs(e.im) < 1e-9 ? f(e.re) : `${f(e.re)} ${e.im >= 0 ? '+' : '−'} ${f(Math.abs(e.im))}i`;
          s += `λ${i + 1} = ${hl(lab)}`;
          if (Math.abs(e.im) < 1e-9) {
            const v = L.eigenvectorFor(A, e.re);
            if (v) s += `   特征向量 ≈ [${v.map(x => f(x, 4)).join(', ')}]`;
          }
          s += '\n';
        });
        s += `\ntrace = ${hl(f(L.trace(A)))} (=Σλ)   det = ${hl(f(L.det(A)))} (=Πλ)`;
        return s;
      },
      cheat: '特征方程 det(A−λI)=0。2×2: λ²−(trace)λ+det=0。<br>Σλ=trace，Πλ=det —— 可用来自检。'
    },
    {
      id: 'mat-rref', title: 'RREF 行简化阶梯形', desc: '含主元列与秩',
      fields: [{ id: 'mr-A', type: 'area', label: '矩阵', def: '1 2 3\n4 5 6\n7 8 9' }],
      run: g => {
        const A = U.parseMatrix(g('mr-A'));
        const { R, pivots } = L.rref(A);
        return `RREF:\n${matTable(R)}\n主元列 (0-indexed): ${hl('[' + pivots.join(', ') + ']')}\n秩 = ${hl(pivots.length)}`;
      }
    },
    {
      id: 'vec-op', title: '向量运算', desc: '点积、叉积、模长、夹角、投影',
      fields: [
        { id: 'v-u', type: 'text', label: '向量 u', def: '1, 2, 2' },
        { id: 'v-v', type: 'text', label: '向量 v', def: '3, 0, 4', same: true }
      ],
      run: g => {
        const u = U.parseVector(g('v-u')), v = U.parseVector(g('v-v'));
        let s = kv([
          ['u·v (点积)', L.dot(u, v)],
          ['|u|', L.norm(u)], ['|v|', L.norm(v)],
          ['夹角 (度)', L.angle(u, v) * 180 / Math.PI],
          ['夹角 (弧度)', L.angle(u, v)]
        ]) + '\n';
        const pr = L.projection(u, v);
        s += `proj_v(u) = [${pr.vector.map(x => f(x, 4)).join(', ')}]  (标量 ${f(pr.scalar)})\n`;
        if (u.length === 3 && v.length === 3) s += `u×v (叉积) = [${L.cross(u, v).map(x => f(x)).join(', ')}]`;
        return s;
      },
      cheat: 'u·v = Σuᵢvᵢ = |u||v|cosθ。正交 ⇔ u·v=0。<br>proj_v(u) = (u·v / v·v) v。|u×v| = |u||v|sinθ = 平行四边形面积。'
    }
  ]);

  // =========================================================
  // CALCULUS
  // =========================================================
  mount('calculus', [
    {
      id: 'deriv', title: '符号求导', desc: 'mathjs 精确求导；支持高阶',
      fields: [
        { id: 'd-e', type: 'text', label: '表达式 f(x)', def: 'x^3*sin(x)', ph: '如 x^2, exp(x), ln(x)' },
        { id: 'd-v', type: 'text', label: '变量', def: 'x', same: true },
        { id: 'd-n', type: 'text', label: '阶数', def: '1', same: true },
        { id: 'd-at', type: 'text', label: '在 x = (可选，求值)', def: '' }
      ],
      run: g => {
        const e = g('d-e'), v = g('d-v'), n = Math.max(1, Math.round(U.evalEntry(g('d-n'))));
        const dexpr = Y.nthDerivative(e, v, n);
        let s = `${n} 阶导数:\n  ${hl(dexpr)}`;
        const at = g('d-at').trim();
        if (at !== '') {
          const val = Y.evalAt(dexpr, { [v]: U.evalEntry(at) });
          s += `\n在 ${v}=${at} 处 = ${hl(f(val))}`;
        }
        return s;
      }
    },
    {
      id: 'grad', title: '梯度 / 偏导 / Hessian', desc: '多元函数一阶、二阶偏导（符号）',
      fields: [
        { id: 'gr-e', type: 'text', label: 'f', def: 'x^2*y + y^3', ph: '如 x^2+y^2, x*y*z' },
        { id: 'gr-v', type: 'text', label: '变量 (逗号分隔)', def: 'x, y', same: true },
        { id: 'gr-at', type: 'text', label: '在点 (可选，如 1,2)', def: '' }
      ],
      run: g => {
        const e = g('gr-e'), vars = g('gr-v').split(',').map(x => x.trim());
        const grad = Y.gradientSym(e, vars);
        let s = '梯度 ∇f:\n' + vars.map(v => `  ∂f/∂${v} = ${hl(grad[v])}`).join('\n');
        const H = Y.hessianSym(e, vars);
        s += '\nHessian:\n' + H.map(r => '  [' + r.join(',  ') + ']').join('\n');
        const at = g('gr-at').trim();
        if (at !== '') {
          const pt = U.parseVector(at); const scope = {}; vars.forEach((v, i) => scope[v] = pt[i]);
          s += '\n在给定点求值:\n' + vars.map(v => `  ∂f/∂${v} = ${hl(f(Y.evalAt(grad[v], scope)))}`).join('\n');
        }
        return s;
      }
    },
    {
      id: 'crit', title: '临界点 & 二阶判别 (2 元)', desc: 'f(x,y)：求 ∇f=0 并判别极值/鞍点',
      fields: [
        { id: 'cr-e', type: 'text', label: 'f(x,y)', def: 'x^2 + y^2 - 4*x - 6*y' },
        { id: 'cr-x', type: 'text', label: '初值 x₀', def: '0', same: true },
        { id: 'cr-y', type: 'text', label: '初值 y₀', def: '0', same: true }
      ],
      run: g => {
        const e = g('cr-e');
        const fn = Y.makeFn(e, ['x', 'y']);
        const cp = C.criticalPoint2D(a => fn(a), U.evalEntry(g('cr-x')), U.evalEntry(g('cr-y')));
        if (!cp.ok) return `<span class="err">未收敛: ${cp.reason}</span>`;
        const [x, y] = cp.p;
        const H = Y.hessianSym(e, ['x', 'y']);
        const sc = { x, y };
        const fxx = Y.evalAt(H[0][0], sc), fyy = Y.evalAt(H[1][1], sc), fxy = Y.evalAt(H[0][1], sc);
        const t = C.secondDerivTest(fxx, fyy, fxy);
        return kv([['临界点 x*', x], ['临界点 y*', y], ['f_xx', fxx], ['f_yy', fyy], ['f_xy', fxy], ['D = f_xx·f_yy − f_xy²', t.D]])
          + `\n结论: ${hl(t.verdict)}`;
      },
      cheat: 'D=f_xx·f_yy−f_xy²。D>0且f_xx>0→极小；D>0且f_xx<0→极大；D<0→鞍点；D=0→判别失效。'
    },
    {
      id: 'integ', title: '定积分 ∫ₐᵇ f dx', desc: 'Simpson 自适应数值积分',
      fields: [
        { id: 'i-e', type: 'text', label: 'f(x)', def: 'exp(-x^2)' },
        { id: 'i-a', type: 'text', label: '下限 a', def: '0', same: true },
        { id: 'i-b', type: 'text', label: '上限 b', def: '1', same: true }
      ],
      run: g => {
        const fn = Y.makeFn(g('i-e'), ['x']);
        const val = C.integrate(x => fn([x]), U.evalEntry(g('i-a')), U.evalEntry(g('i-b')));
        return `∫ = ${hl(f(val, Math.max(PREC, 8)))}`;
      }
    },
    {
      id: 'dblinteg', title: '二重积分 ∫∫ f dy dx', desc: '内层上下限可为 x 的函数',
      fields: [
        { id: 'di-e', type: 'text', label: 'f(x,y)', def: 'x*y' },
        { id: 'di-x0', type: 'text', label: 'x 下限', def: '0', same: true },
        { id: 'di-x1', type: 'text', label: 'x 上限', def: '1', same: true },
        { id: 'di-y0', type: 'text', label: 'y 下限 (数或 x 的式)', def: '0', same: true },
        { id: 'di-y1', type: 'text', label: 'y 上限 (数或 x 的式)', def: 'x', same: true }
      ],
      run: g => {
        const fn = Y.makeFn(g('di-e'), ['x', 'y']);
        const mk = str => { const t = str.trim(); if (!isNaN(Number(t))) return Number(t); const c = Y.makeFn(t, ['x']); return x => c([x]); };
        const val = C.dblIntegrate((x, y) => fn([x, y]), U.evalEntry(g('di-x0')), U.evalEntry(g('di-x1')), mk(g('di-y0')), mk(g('di-y1')));
        return `∫∫ = ${hl(f(val, Math.max(PREC, 8)))}`;
      }
    },
    {
      id: 'tangent', title: '切平面 / 线性化', desc: 'f(x,y) 在 (a,b) 的一阶近似',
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
      id: 'taylor', title: 'Taylor 展开', desc: '单变量在 a 处展开到 n 阶',
      fields: [
        { id: 'ta-e', type: 'text', label: 'f(x)', def: 'exp(x)' },
        { id: 'ta-a', type: 'text', label: '中心 a', def: '0', same: true },
        { id: 'ta-n', type: 'text', label: '阶 n', def: '4', same: true }
      ],
      run: g => {
        const t = Y.taylor(g('ta-e'), 'x', U.evalEntry(g('ta-a')), Math.round(U.evalEntry(g('ta-n'))));
        return `多项式:\n  ${hl(t.polynomial)}\n系数 (k=0..n):\n  [${t.coefficients.map(c => f(c)).join(', ')}]`;
      }
    },
    {
      id: 'limit', title: '极限估计', desc: '双侧数值逼近',
      fields: [
        { id: 'lm-e', type: 'text', label: 'f(x)', def: 'sin(x)/x' },
        { id: 'lm-a', type: 'text', label: 'x →', def: '0', same: true }
      ],
      run: g => {
        const fn = Y.makeFn(g('lm-e'), ['x']);
        const r = C.limitEst(x => fn([x]), U.evalEntry(g('lm-a')));
        return kv([['左极限', r.left], ['右极限', r.right]]) +
          `\n${r.agree ? '双侧极限 ≈ ' + hl(f(r.twoSided)) : '<span class="err">左右不一致，极限可能不存在</span>'}`;
      }
    }
  ]);

  // =========================================================
  // PROBABILITY DISTRIBUTIONS
  // =========================================================
  mount('prob', [
    {
      id: 'normal', title: '正态分布 N(μ, σ)', desc: 'pdf / cdf / 区间 / 反查分位',
      fields: [
        { id: 'no-mu', type: 'text', label: 'μ', def: '0' },
        { id: 'no-sd', type: 'text', label: 'σ', def: '1', same: true },
        { id: 'no-x', type: 'text', label: 'x (或区间下限)', def: '1.96' },
        { id: 'no-x2', type: 'text', label: '区间上限 (可选)', def: '', same: true },
        { id: 'no-p', type: 'text', label: '反查: 给概率 p 求 x (可选)', def: '' }
      ],
      run: g => {
        const mu = U.evalEntry(g('no-mu')), sd = U.evalEntry(g('no-sd'));
        let s = '';
        const pp = g('no-p').trim();
        if (pp !== '') { const p = U.evalEntry(pp); s += `分位数: P(X≤x)=${p} → x = ${hl(f(S.normal.inv(p, mu, sd)))}\n`; }
        const x = U.evalEntry(g('no-x')), x2 = g('no-x2').trim();
        s += kv([['z = (x−μ)/σ', (x - mu) / sd], ['pdf f(x)', S.normal.pdf(x, mu, sd)],
          ['P(X≤x)', S.normal.cdf(x, mu, sd)], ['P(X≥x)', 1 - S.normal.cdf(x, mu, sd)]]);
        if (x2 !== '') s += `\nP(${f(x)}≤X≤${f(U.evalEntry(x2))}) = ${hl(f(S.normal.cdf(U.evalEntry(x2), mu, sd) - S.normal.cdf(x, mu, sd)))}`;
        return s;
      },
      cheat: '68–95–99.7 规则。z=(x−μ)/σ。P(X≥x)=1−Φ(x)。P(a≤X≤b)=Φ(b)−Φ(a)。'
    },
    {
      id: 'binom', title: '二项分布 B(n, p)', desc: 'P(X=k), P(X≤k), 均值方差',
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
          ['均值 np', S.binom.mean(n, p)], ['方差 np(1−p)', S.binom.variance(n, p)],
          ['标准差', Math.sqrt(S.binom.variance(n, p))]
        ]);
      },
      cheat: 'P(X=k)=C(n,k)pᵏ(1−p)ⁿ⁻ᵏ。E=np，Var=np(1−p)。'
    },
    {
      id: 'pois', title: '泊松分布 Poisson(λ)', desc: 'P(X=k), P(X≤k)',
      fields: [
        { id: 'po-l', type: 'text', label: 'λ', def: '3' },
        { id: 'po-k', type: 'text', label: 'k', def: '2', same: true }
      ],
      run: g => {
        const l = U.evalEntry(g('po-l')), k = Math.round(U.evalEntry(g('po-k')));
        return kv([['P(X=k)', S.pois.pmf(k, l)], ['P(X≤k)', S.pois.cdf(k, l)],
          ['P(X≥k)', 1 - S.pois.cdf(k - 1, l)], ['均值=方差=λ', l]]);
      },
      cheat: 'P(X=k)=e^(−λ)·λᵏ/k!。E=Var=λ。'
    },
    {
      id: 'discrete', title: '几何 / 超几何', desc: '两种常见离散分布',
      fields: [
        { id: 'ds-which', type: 'select', label: '分布', def: 'geom',
          options: [['geom', '几何 (首次成功在第 k 次)'], ['hyper', '超几何 (不放回抽样)']] },
        { id: 'ds-a', type: 'text', label: '几何:p / 超几何:N', def: '0.2', same: true },
        { id: 'ds-b', type: 'text', label: '几何:k / 超几何:K', def: '3', same: true },
        { id: 'ds-c', type: 'text', label: '超几何: n (抽取数)', def: '' },
        { id: 'ds-k', type: 'text', label: '超几何: k (成功数)', def: '', same: true }
      ],
      run: g => {
        if (g('ds-which') === 'geom') {
          const p = U.evalEntry(g('ds-a')), k = Math.round(U.evalEntry(g('ds-b')));
          return kv([['P(X=k)', S.geom.pmfTrials(k, p)], ['P(X≤k)', S.geom.cdfTrials(k, p)],
            ['均值 1/p', S.geom.meanTrials(p)], ['方差 (1−p)/p²', S.geom.varTrials(p)]]);
        }
        const N = Math.round(U.evalEntry(g('ds-a'))), K = Math.round(U.evalEntry(g('ds-b'))),
          n = Math.round(U.evalEntry(g('ds-c'))), k = Math.round(U.evalEntry(g('ds-k')));
        return kv([['P(X=k)', S.hyper.pmf(k, N, K, n)], ['P(X≤k)', S.hyper.cdf(k, N, K, n)],
          ['均值 nK/N', S.hyper.mean(N, K, n)]]);
      }
    },
    {
      id: 'cont', title: '指数 / 均匀分布', desc: '连续分布 cdf 与统计量',
      fields: [
        { id: 'ct-which', type: 'select', label: '分布', def: 'expo',
          options: [['expo', '指数 Exp(λ) (速率)'], ['unif', '均匀 U(a,b)']] },
        { id: 'ct-a', type: 'text', label: 'λ  /  a', def: '2', same: true },
        { id: 'ct-b', type: 'text', label: '(均匀) b', def: '', same: true },
        { id: 'ct-x', type: 'text', label: 'x', def: '1' },
        { id: 'ct-x2', type: 'text', label: '区间上限 (可选)', def: '', same: true }
      ],
      run: g => {
        const x = U.evalEntry(g('ct-x')), x2 = g('ct-x2').trim();
        if (g('ct-which') === 'expo') {
          const l = U.evalEntry(g('ct-a'));
          let s = kv([['pdf', S.expo.pdf(x, l)], ['P(X≤x)', S.expo.cdf(x, l)], ['P(X>x)', 1 - S.expo.cdf(x, l)],
            ['均值 1/λ', S.expo.mean(l)], ['方差 1/λ²', S.expo.variance(l)]]);
          if (x2 !== '') s += `\nP(区间) = ${hl(f(S.expo.cdf(U.evalEntry(x2), l) - S.expo.cdf(x, l)))}`;
          return s;
        }
        const a = U.evalEntry(g('ct-a')), b = U.evalEntry(g('ct-b'));
        let s = kv([['pdf', S.unif.pdf(x, a, b)], ['P(X≤x)', S.unif.cdf(x, a, b)],
          ['均值', S.unif.mean(a, b)], ['方差', S.unif.variance(a, b)]]);
        if (x2 !== '') s += `\nP(区间) = ${hl(f(S.unif.cdf(U.evalEntry(x2), a, b) - S.unif.cdf(x, a, b)))}`;
        return s;
      }
    },
    {
      id: 'combo', title: '组合数学', desc: '排列、组合、阶乘（大数精确）',
      fields: [
        { id: 'cb-n', type: 'text', label: 'n', def: '10' },
        { id: 'cb-r', type: 'text', label: 'r', def: '3', same: true }
      ],
      run: g => {
        const n = Math.round(U.evalEntry(g('cb-n'))), r = Math.round(U.evalEntry(g('cb-r')));
        return kv([
          [`C(${n},${r}) 组合`, S.nCrExact(n, r).toString()],
          [`P(${n},${r}) 排列`, S.nPrExact(n, r).toString()],
          [`${n}! 阶乘`, n <= 170 ? (S.factExact(n) || '').toString() : '过大'],
          [`${r}! 阶乘`, (S.factExact(r) || '').toString()]
        ]);
      },
      cheat: 'C(n,r)=n!/(r!(n−r)!) 不计顺序；P(n,r)=n!/(n−r)! 计顺序。'
    },
    {
      id: 'discrv', title: '离散随机变量 E / Var', desc: '给出取值与概率',
      fields: [
        { id: 'rv-x', type: 'text', label: '取值 x (逗号分隔)', def: '0, 1, 2' },
        { id: 'rv-p', type: 'text', label: '概率 p', def: '0.25, 0.5, 0.25', same: true }
      ],
      run: g => {
        const xs = U.parseVector(g('rv-x')), ps = U.parseVector(g('rv-p'));
        const r = S.rvStats(xs, ps);
        return kv([['Σp (应=1)', r.sumP], ['E[X]', r.mean], ['E[X²]', r.ex2],
          ['Var = E[X²]−E[X]²', r.variance], ['SD', r.sd]]);
      }
    },
    {
      id: 'bayes', title: '贝叶斯定理', desc: '先验 × 似然 → 后验',
      fields: [
        { id: 'by-pr', type: 'text', label: '先验 P(Hᵢ)', def: '0.01, 0.99' },
        { id: 'by-li', type: 'text', label: '似然 P(E|Hᵢ)', def: '0.99, 0.05', same: true }
      ],
      run: g => {
        const pr = U.parseVector(g('by-pr')), li = U.parseVector(g('by-li'));
        const b = S.bayes(pr, li);
        let s = `P(E) = ${hl(f(b.totalProb))}\n`;
        s += b.posteriors.map((q, i) => `P(H${i + 1}|E) = ${hl(f(q))}`).join('\n');
        return s;
      },
      cheat: 'P(H|E) = P(E|H)P(H) / Σⱼ P(E|Hⱼ)P(Hⱼ)。'
    }
  ]);

  // =========================================================
  // STATISTICAL INFERENCE
  // =========================================================
  mount('stats', [
    {
      id: 'desc', title: '描述统计', desc: '均值/中位数/众数/方差/四分位/离群界',
      fields: [{ id: 'de-x', type: 'area', label: '数据', def: '2 4 4 4 5 5 7 9', ph: '空格/逗号/换行分隔' }],
      run: g => {
        const d = S.descStats(U.parseVector(g('de-x')));
        return kv([
          ['n', d.n], ['和 Σ', d.sum], ['均值 mean', d.mean], ['中位数 median', d.median],
          ['众数 mode', d.modes.length ? d.modes.join(', ') : '无'],
          ['最小 / 最大', `${f(d.min)} / ${f(d.max)}`], ['极差 range', d.range],
          ['样本方差 s²', d.varS], ['样本标准差 s', d.sdS],
          ['总体方差 σ²', d.varP], ['总体标准差 σ', d.sdP],
          ['Q1 / Q3', `${f(d.q1)} / ${f(d.q3)}`], ['IQR', d.iqr],
          ['离群界 [下, 上]', `[${f(d.fenceLo)}, ${f(d.fenceHi)}]`]
        ]);
      },
      cheat: '样本 s² 除以 (n−1)，总体 σ² 除以 n —— 看清题目问哪个！IQR=Q3−Q1，离群界 = Q1−1.5·IQR ~ Q3+1.5·IQR。'
    },
    {
      id: 'crit', title: '临界值查表', desc: 'z*, t*, χ², F —— 替代查表',
      fields: [
        { id: 'cv-which', type: 'select', label: '分布', def: 'z',
          options: [['z', 'z* (双侧置信)'], ['t', 't* (双侧置信)'], ['chi', 'χ² (右尾)'], ['F', 'F (右尾)']] },
        { id: 'cv-a', type: 'text', label: '置信水平 / 累积概率', def: '0.95', same: true },
        { id: 'cv-df', type: 'text', label: 'df (t/χ²)', def: '', same: true },
        { id: 'cv-df2', type: 'text', label: 'df₂ (F)', def: '', same: true }
      ],
      run: g => {
        const w = g('cv-which'), a = U.evalEntry(g('cv-a'));
        if (w === 'z') return `z* (置信 ${a}) = ${hl(f(S.critZ(a), 6))}\n单尾 z (P=${a}) = ${hl(f(S.normal.inv(a), 6))}`;
        if (w === 't') return `t* (置信 ${a}, df=${g('cv-df')}) = ${hl(f(S.critT(a, U.evalEntry(g('cv-df'))), 6))}`;
        if (w === 'chi') return `χ² (右尾, P(X≤c)=${a}, df=${g('cv-df')}) = ${hl(f(S.chi2.inv(a, U.evalEntry(g('cv-df'))), 6))}`;
        return `F (P(X≤c)=${a}, df₁=${g('cv-df')}, df₂=${g('cv-df2')}) = ${hl(f(S.fdist.inv(a, U.evalEntry(g('cv-df')), U.evalEntry(g('cv-df2'))), 6))}`;
      },
      cheat: '95% 双侧 z*=1.960，90%→1.645，99%→2.576。t* 随 df 增大趋近 z*。'
    },
    {
      id: 'ci', title: '置信区间', desc: '均值(σ已知/未知)、比例',
      fields: [
        { id: 'ci-which', type: 'select', label: '类型', def: 't',
          options: [['z', '均值 (σ 已知, z)'], ['t', '均值 (σ 未知, t)'], ['prop', '单比例']] },
        { id: 'ci-m', type: 'text', label: '均值 x̄ / 成功数 x', def: '50' },
        { id: 'ci-s', type: 'text', label: 'σ 或 s / (比例留空)', def: '8', same: true },
        { id: 'ci-n', type: 'text', label: 'n', def: '25', same: true },
        { id: 'ci-c', type: 'text', label: '置信水平', def: '0.95', same: true }
      ],
      run: g => {
        const w = g('ci-which'), n = U.evalEntry(g('ci-n')), c = U.evalEntry(g('ci-c'));
        let r;
        if (w === 'z') r = S.ciMeanZ(U.evalEntry(g('ci-m')), U.evalEntry(g('ci-s')), n, c);
        else if (w === 't') r = S.ciMeanT(U.evalEntry(g('ci-m')), U.evalEntry(g('ci-s')), n, c);
        else r = S.ciProp(U.evalEntry(g('ci-m')), n, c);
        const rows = [['临界值', r.crit]];
        if (r.phat != null) rows.push(['p̂', r.phat]);
        if (r.df != null) rows.push(['df', r.df]);
        rows.push(['标准误 SE', r.se], ['误差界 ME', r.me]);
        return kv(rows) + `\n区间 = (${hl(f(r.lo))}, ${hl(f(r.hi))})`;
      },
      cheat: 'CI = 估计值 ± 临界值 × SE。均值 SE=s/√n；比例 SE=√(p̂(1−p̂)/n)。'
    },
    {
      id: 'ci2', title: '双样本置信区间', desc: '两均值之差 / 两比例之差',
      fields: [
        { id: 'c2-which', type: 'select', label: '类型', def: 'mean',
          options: [['mean', '两均值之差'], ['prop', '两比例之差']] },
        { id: 'c2-m1', type: 'text', label: 'x̄₁ / x₁', def: '10' },
        { id: 'c2-s1', type: 'text', label: 's₁ / (比例留空)', def: '2', same: true },
        { id: 'c2-n1', type: 'text', label: 'n₁', def: '30', same: true },
        { id: 'c2-m2', type: 'text', label: 'x̄₂ / x₂', def: '9' },
        { id: 'c2-s2', type: 'text', label: 's₂', def: '3', same: true },
        { id: 'c2-n2', type: 'text', label: 'n₂', def: '40', same: true },
        { id: 'c2-c', type: 'text', label: '置信水平', def: '0.95' },
        { id: 'c2-pool', type: 'select', label: '(均值) 方差', def: 'no', same: true, options: [['no', 'Welch 不合并'], ['yes', '合并 pooled']] }
      ],
      run: g => {
        const c = U.evalEntry(g('c2-c'));
        if (g('c2-which') === 'mean') {
          const r = S.ciTwoMean(U.evalEntry(g('c2-m1')), U.evalEntry(g('c2-s1')), U.evalEntry(g('c2-n1')),
            U.evalEntry(g('c2-m2')), U.evalEntry(g('c2-s2')), U.evalEntry(g('c2-n2')), c, g('c2-pool') === 'yes');
          return kv([['差 x̄₁−x̄₂', r.diff], ['df', r.df], ['SE', r.se], ['t*', r.crit], ['ME', r.me]]) +
            `\n区间 = (${hl(f(r.lo))}, ${hl(f(r.hi))})`;
        }
        const r = S.ciTwoProp(U.evalEntry(g('c2-m1')), U.evalEntry(g('c2-n1')), U.evalEntry(g('c2-m2')), U.evalEntry(g('c2-n2')), c);
        return kv([['p̂₁', r.p1], ['p̂₂', r.p2], ['差', r.diff], ['SE', r.se], ['z*', r.crit], ['ME', r.me]]) +
          `\n区间 = (${hl(f(r.lo))}, ${hl(f(r.hi))})`;
      }
    },
    {
      id: 'ht', title: '假设检验 (单样本)', desc: 'z 检验 / t 检验 / 比例检验',
      fields: [
        { id: 'ht-which', type: 'select', label: '类型', def: 't',
          options: [['z', '均值 z (σ 已知)'], ['t', '均值 t (σ 未知)'], ['prop', '单比例 z']] },
        { id: 'ht-m', type: 'text', label: 'x̄ / 成功数 x', def: '52' },
        { id: 'ht-s', type: 'text', label: 'σ 或 s', def: '8', same: true },
        { id: 'ht-n', type: 'text', label: 'n', def: '25', same: true },
        { id: 'ht-0', type: 'text', label: '原假设 μ₀ / p₀', def: '50' },
        { id: 'ht-tail', type: 'select', label: '备择', def: 'two', same: true,
          options: [['two', '≠ 双侧'], ['left', '< 左尾'], ['right', '> 右尾']] }
      ],
      run: g => {
        const w = g('ht-which'), n = U.evalEntry(g('ht-n')), h0 = U.evalEntry(g('ht-0')), tail = g('ht-tail');
        let r, extra = [];
        if (w === 'z') r = S.zTest(U.evalEntry(g('ht-m')), h0, U.evalEntry(g('ht-s')), n, tail);
        else if (w === 't') { r = S.tTest1(U.evalEntry(g('ht-m')), U.evalEntry(g('ht-s')), n, h0, tail); extra.push(['df', r.df]); }
        else { r = S.propTest1(U.evalEntry(g('ht-m')), n, h0, tail); extra.push(['p̂', r.phat]); }
        return kv([['检验统计量', r.stat], ...extra, ['标准误 SE', r.se], ['p 值', r.p]]) +
          `\n显著性: ${pverdict(r.p)}`;
      },
      cheat: 'p<α 则拒绝 H₀。双侧 p=2·min(尾)。统计量 = (估计−H₀)/SE。'
    },
    {
      id: 'ht2', title: '假设检验 (双样本)', desc: '两均值 t / 两比例 z',
      fields: [
        { id: 'h2-which', type: 'select', label: '类型', def: 'mean',
          options: [['mean', '两均值 t'], ['prop', '两比例 z']] },
        { id: 'h2-m1', type: 'text', label: 'x̄₁ / x₁', def: '10' },
        { id: 'h2-s1', type: 'text', label: 's₁', def: '2', same: true },
        { id: 'h2-n1', type: 'text', label: 'n₁', def: '30', same: true },
        { id: 'h2-m2', type: 'text', label: 'x̄₂ / x₂', def: '9' },
        { id: 'h2-s2', type: 'text', label: 's₂', def: '3', same: true },
        { id: 'h2-n2', type: 'text', label: 'n₂', def: '40', same: true },
        { id: 'h2-tail', type: 'select', label: '备择', def: 'two',
          options: [['two', '≠'], ['left', '<'], ['right', '>']] },
        { id: 'h2-pool', type: 'select', label: '(均值) 方差', def: 'no', same: true, options: [['no', 'Welch'], ['yes', '合并']] }
      ],
      run: g => {
        const tail = g('h2-tail');
        if (g('h2-which') === 'mean') {
          const r = S.tTest2(U.evalEntry(g('h2-m1')), U.evalEntry(g('h2-s1')), U.evalEntry(g('h2-n1')),
            U.evalEntry(g('h2-m2')), U.evalEntry(g('h2-s2')), U.evalEntry(g('h2-n2')), tail, g('h2-pool') === 'yes');
          return kv([['t', r.stat], ['df', r.df], ['SE', r.se], ['p 值', r.p]]) + `\n${pverdict(r.p)}`;
        }
        const r = S.propTest2(U.evalEntry(g('h2-m1')), U.evalEntry(g('h2-n1')), U.evalEntry(g('h2-m2')), U.evalEntry(g('h2-n2')), tail);
        return kv([['p̂₁', r.p1], ['p̂₂', r.p2], ['合并 p̂', r.pooled], ['z', r.stat], ['p 值', r.p]]) + `\n${pverdict(r.p)}`;
      }
    },
    {
      id: 'chi', title: '卡方检验', desc: '拟合优度 / 独立性 (列联表)',
      fields: [
        { id: 'ch-which', type: 'select', label: '类型', def: 'gof',
          options: [['gof', '拟合优度 (观测 vs 期望)'], ['indep', '独立性 (列联表)']] },
        { id: 'ch-o', type: 'area', label: '观测 (GOF: 一行 / 独立性: 矩阵)', def: '8 12 10' },
        { id: 'ch-e', type: 'text', label: 'GOF 期望 (独立性留空)', def: '10 10 10' }
      ],
      run: g => {
        if (g('ch-which') === 'gof') {
          const r = S.chi2GOF(U.parseVector(g('ch-o')), U.parseVector(g('ch-e')));
          return kv([['χ²', r.stat], ['df', r.df], ['p 值', r.p]]) + `\n各项贡献: [${r.terms.map(x => f(x, 4)).join(', ')}]\n${pverdict(r.p)}`;
        }
        const r = S.chi2Indep(U.parseMatrix(g('ch-o')));
        return `期望频数:\n${matTable(r.expected)}\n` + kv([['χ²', r.stat], ['df', r.df], ['p 值', r.p]]) + `\n${pverdict(r.p)}`;
      },
      cheat: 'χ²=Σ(O−E)²/E。GOF df=类别−1；独立性 df=(行−1)(列−1)。独立性期望=行和×列和/总和。'
    },
    {
      id: 'reg', title: '线性回归 & 相关', desc: '最小二乘、r、r²、预测',
      fields: [
        { id: 'rg-x', type: 'text', label: 'x', def: '1 2 3 4 5' },
        { id: 'rg-y', type: 'text', label: 'y', def: '2 4 5 4 5', same: true },
        { id: 'rg-at', type: 'text', label: '预测 x = (可选)', def: '' }
      ],
      run: g => {
        const r = S.linreg(U.parseVector(g('rg-x')), U.parseVector(g('rg-y')));
        let s = kv([
          ['斜率 slope b₁', r.slope], ['截距 intercept b₀', r.intercept],
          ['相关系数 r', r.r], ['决定系数 r²', r.r2],
          ['x̄', r.meanX], ['ȳ', r.meanY],
          ['Sxx', r.sxx], ['Sxy', r.sxy], ['SSE', r.sse], ['回归标准误', r.seReg]
        ]) + `\n方程: ŷ = ${hl(f(r.intercept))} + ${hl(f(r.slope))}·x`;
        const at = g('rg-at').trim();
        if (at !== '') s += `\n预测 ŷ(${at}) = ${hl(f(r.predict(U.evalEntry(at))))}`;
        return s;
      },
      cheat: 'b₁=Sxy/Sxx，b₀=ȳ−b₁x̄。r=Sxy/√(Sxx·Syy)，r²=解释的方差比例。'
    }
  ]);

  // =========================================================
  // PROGRAMMING
  // =========================================================
  mount('prog', [
    {
      id: 'trace', title: '表达式求值', desc: '追踪代码/伪代码结果；支持数学函数',
      fields: [{ id: 'tr-e', type: 'area', label: '表达式 (mathjs 语法)', def: '2^10 + 3*4 - floor(7/2)', ph: '如 mod(17,5), 2^8, sum([1,2,3])' }],
      run: g => `= ${hl(f(M.evaluate(g('tr-e')), Math.max(PREC, 8)))}`
    },
    {
      id: 'base', title: '进制转换', desc: '2–36 进制互转（大整数安全）',
      fields: [
        { id: 'bs-v', type: 'text', label: '数值', def: '255' },
        { id: 'bs-from', type: 'text', label: '源进制', def: '10', same: true },
        { id: 'bs-to', type: 'text', label: '目标进制', def: '16', same: true }
      ],
      run: g => {
        const from = Math.round(U.evalEntry(g('bs-from'))), to = Math.round(U.evalEntry(g('bs-to')));
        const r = P.baseConvert(g('bs-v'), from, to);
        return `${g('bs-v')}₍${from}₎ = ${hl(r)}₍${to}₎`;
      }
    },
    {
      id: 'bit', title: '位运算', desc: 'AND / OR / XOR / NOT / 移位',
      fields: [
        { id: 'bt-a', type: 'text', label: 'a (可用 0x / 0b 前缀)', def: '12' },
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
      id: 'loop', title: '循环次数', desc: '常见循环模式的迭代计数',
      fields: [
        { id: 'lp-pat', type: 'select', label: '模式', def: 'nested',
          options: [['single', '单层 for i: n 次'], ['nested', '双层独立 n²'], ['triangular', '嵌套 j>i: n(n−1)/2'], ['triangularInc', '嵌套 j≤i: n(n+1)/2'], ['halving', 'n/=2: log₂n']] },
        { id: 'lp-n', type: 'text', label: 'n', def: '10', same: true }
      ],
      run: g => {
        const r = P.loopCount(g('lp-pat'), Math.round(U.evalEntry(g('lp-n'))));
        return `迭代次数 = ${hl(r.count)}\n${r.note}`;
      }
    },
    {
      id: 'numth', title: '数论 & 序列', desc: 'GCD / LCM / 斐波那契',
      fields: [
        { id: 'nt-a', type: 'text', label: 'a (GCD/LCM) 或 Fib 索引', def: '48' },
        { id: 'nt-b', type: 'text', label: 'b (GCD/LCM)', def: '18', same: true }
      ],
      run: g => {
        const a = Math.round(U.evalEntry(g('nt-a'))), bStr = g('nt-b').trim();
        let s = `Fib(${a}) = ${hl(P.fib(a).toString())}\n`;
        if (bStr !== '') {
          const b = Math.round(U.evalEntry(bStr));
          const gc = P.gcd(a, b);
          s += `GCD(${a}, ${b}) = ${hl(gc.value)}\nLCM(${a}, ${b}) = ${hl(P.lcm(a, b))}\n欧几里得: ${gc.steps.join(' → ')}`;
        }
        return s;
      }
    }
  ]);

  // p-value verdict helper
  function pverdict(p) {
    const marks = [];
    for (const a of [0.10, 0.05, 0.01]) marks.push(`α=${a}: ${p < a ? '拒绝 H₀' : '不拒绝'}`);
    return `p=${f(p, 6)} → ${marks.join('  |  ')}`;
  }

  // =========================================================
  // GLOBAL CALCULATOR
  // =========================================================
  let ans = 0;
  const history = [];
  // expose a few stats funcs into mathjs scope for the calculator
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
      calcHist.innerHTML = history.map(h => `<span title="点击填入" data-expr="${esc(h[0])}">${esc(h[0])} = ${esc(h[1])}</span>`).join('');
    } catch (e) {
      calcOut.textContent = '✗ ' + (e.message || e);
      calcOut.classList.add('err-text');
    }
  }
  calcIn.addEventListener('keydown', e => { if (e.key === 'Enter') runCalc(); });
  calcHist.addEventListener('click', e => {
    const sp = e.target.closest('span'); if (sp) { calcIn.value = sp.dataset.expr; calcIn.focus(); }
  });

  document.getElementById('precision').addEventListener('change', e => { PREC = +e.target.value; });

  // =========================================================
  // WIRING
  // =========================================================
  document.addEventListener('click', e => {
    const r = e.target.closest('[data-run]');
    if (r) runTool(r.dataset.run);
  });
  // keyboard: Ctrl/Cmd+Enter inside a card runs that card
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

  // run all default examples once so the page isn't empty
  Object.keys(TOOLS).forEach(id => { try { runTool(id); } catch (e) {} });
})();

/* util.js — parsing & formatting helpers (browser + node) */
(function (root) {
  'use strict';

  // Evaluate a scalar entry: plain number, fraction "3/4", or math expression if mathjs present.
  function evalEntry(s) {
    s = String(s).trim();
    if (s === '') return NaN;
    const plain = Number(s);
    if (!Number.isNaN(plain)) return plain;
    const frac = s.match(/^(-?\d+(?:\.\d+)?)\s*\/\s*(-?\d+(?:\.\d+)?)$/);
    if (frac) return Number(frac[1]) / Number(frac[2]);
    const M = root.math;
    if (M) {
      try {
        const v = M.evaluate(s);
        if (typeof v === 'number') return v;
        if (v && typeof v.toNumber === 'function') return v.toNumber();
      } catch (e) { /* fall through */ }
    }
    return NaN;
  }

  // Parse a matrix from flexible text:
  //   "1 2; 3 4"  |  "1,2\n3,4"  |  "[[1,2],[3,4]]"
  function parseMatrix(text) {
    let t = String(text).trim();
    if (t === '') throw new Error('矩阵为空 (empty matrix)');
    t = t.replace(/^\[+|\]+$/g, '');
    t = t.replace(/\]\s*,?\s*\[/g, ';');
    t = t.replace(/[\[\]]/g, '');
    const rows = t.split(/;|\n/).map(r => r.trim()).filter(r => r !== '');
    const m = rows.map(r => r.split(/[,\s]+/).filter(x => x !== '').map(evalEntry));
    const w = m[0].length;
    if (m.some(r => r.length !== w)) throw new Error('每行元素数量不一致 (ragged rows)');
    if (m.some(r => r.some(v => Number.isNaN(v)))) throw new Error('存在无法解析的元素 (unparsable entry)');
    return m;
  }

  // Parse a vector / data list: numbers separated by whitespace, commas or newlines.
  function parseVector(text) {
    const t = String(text).trim().replace(/^\[+|\]+$/g, '');
    if (t === '') throw new Error('数据为空 (empty data)');
    const v = t.split(/[,\s;]+/).filter(x => x !== '').map(evalEntry);
    if (v.some(x => Number.isNaN(x))) throw new Error('存在无法解析的数值 (unparsable value)');
    return v;
  }

  // Parse "x y" pairs, one pair per line (or x-list + y-list handled by caller).
  function parsePairs(text) {
    const rows = String(text).trim().split(/\n|;/).map(r => r.trim()).filter(r => r !== '');
    const xs = [], ys = [];
    for (const r of rows) {
      const p = r.split(/[,\s]+/).filter(x => x !== '').map(evalEntry);
      if (p.length !== 2 || p.some(Number.isNaN)) throw new Error('每行需要两个数 "x y"：' + r);
      xs.push(p[0]); ys.push(p[1]);
    }
    return { xs, ys };
  }

  // Format a number for display: trim float noise, keep up to `d` decimals.
  function fmt(x, d) {
    if (typeof d !== 'number') d = 6;
    if (x === null || x === undefined || Number.isNaN(x)) return 'NaN';
    if (typeof x !== 'number') return String(x);
    if (!isFinite(x)) return x > 0 ? '∞' : '-∞';
    if (Number.isInteger(x) && Math.abs(x) < 1e15) return String(x);
    const a = Math.abs(x);
    if (a !== 0 && (a < 1e-4 || a >= 1e15)) return x.toExponential(d);
    let s = x.toFixed(d);
    s = s.replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
    if (s === '-0') s = '0';
    return s;
  }

  function fmtMatrix(m, d) {
    return m.map(r => r.map(v => fmt(v, d)).join('  ')).join('\n');
  }

  const api = { evalEntry, parseMatrix, parseVector, parsePairs, fmt, fmtMatrix };
  root.QUtil = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);

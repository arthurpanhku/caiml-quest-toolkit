/* prog.js — programming-question helpers (browser + node) */
(function (root) {
  'use strict';

  // Convert integer string between bases 2..36 (BigInt-safe).
  function baseConvert(str, fromBase, toBase) {
    str = String(str).trim().toLowerCase().replace(/^0[bxo]/, '');
    let neg = false;
    if (str.startsWith('-')) { neg = true; str = str.slice(1); }
    const digits = '0123456789abcdefghijklmnopqrstuvwxyz';
    let val = 0n;
    const B = BigInt(fromBase);
    for (const ch of str) {
      const d = digits.indexOf(ch);
      if (d < 0 || d >= fromBase) throw new Error(`非法数字 '${ch}' (invalid digit for base ${fromBase})`);
      val = val * B + BigInt(d);
    }
    let out = '';
    const T = BigInt(toBase);
    if (val === 0n) out = '0';
    while (val > 0n) { out = digits[Number(val % T)] + out; val = val / T; }
    return (neg ? '-' : '') + out;
  }

  // Bitwise ops on two integers (given as decimal or with 0b/0x prefix)
  function bitwise(aStr, bStr) {
    const parse = s => BigInt(String(s).trim());
    const a = parse(aStr), b = parse(bStr);
    return {
      a, b,
      and: a & b, or: a | b, xor: a ^ b,
      notA: ~a, shlA1: a << 1n, shrA1: a >> 1n,
      binA: a.toString(2), binB: b.toString(2)
    };
  }

  // Iteration counters for common loop patterns
  function loopCount(pattern, n) {
    switch (pattern) {
      case 'single': return { count: n, note: 'for i in 0..n-1 → n 次' };
      case 'nested': return { count: n * n, note: 'for i × for j (独立) → n² 次' };
      case 'triangular': return { count: n * (n - 1) / 2, note: 'for i, for j in i+1..n-1 → n(n−1)/2 次' };
      case 'triangularInc': return { count: n * (n + 1) / 2, note: 'for i, for j in 0..i → n(n+1)/2 次' };
      case 'halving': return { count: Math.floor(Math.log2(n)) + 1, note: 'while n>0: n=n/2 → ⌊log₂n⌋+1 次' };
      default: throw new Error('unknown pattern');
    }
  }

  function gcd(a, b) {
    a = Math.abs(a); b = Math.abs(b);
    const steps = [];
    while (b) { steps.push(`gcd(${a}, ${b})`); [a, b] = [b, a % b]; }
    steps.push(`= ${a}`);
    return { value: a, steps };
  }
  function lcm(a, b) { return Math.abs(a * b) / gcd(a, b).value; }

  function fib(n) { // 0-indexed: fib(0)=0, fib(1)=1
    let a = 0n, b = 1n;
    for (let i = 0; i < n; i++) [a, b] = [b, a + b];
    return a;
  }

  const api = { baseConvert, bitwise, loopCount, gcd, lcm, fib };
  root.QProg = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);

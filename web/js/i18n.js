/* i18n.js — static UI dictionary + bilingual exam-info page.
 * Tool panels are translated inline in app.js via L(zh,en). */
(function (root) {
  'use strict';

  // ---- short static strings keyed by data-i18n ----
  const DICT = {
    'sub': {
      zh: 'UT Austin · AI: Foundations & Applications in AI/ML — Quest Assessment',
      en: 'UT Austin · AI: Foundations & Applications in AI/ML — Quest Assessment'
    },
    'badge.offline': { zh: '● 离线运行', en: '● Offline' },
    'badge.det': { zh: '● 纯确定性计算', en: '● Deterministic' },
    'badge.noai': { zh: '✕ 无 AI', en: '✕ No AI' },
    'calc.ph': {
      zh: '全局计算器：3^2*sqrt(2) · combinations(10,3) · det([[4,1],[2,3]]) · normcdf(1.96) · ans*2 …  ⏎ 求值',
      en: 'Global calculator: 3^2*sqrt(2) · combinations(10,3) · det([[4,1],[2,3]]) · normcdf(1.96) · ans*2 …  ⏎ eval'
    },
    'prec.4': { zh: '4 位小数', en: '4 dp' },
    'prec.6': { zh: '6 位小数', en: '6 dp' },
    'prec.8': { zh: '8 位小数', en: '8 dp' },
    'prec.12': { zh: '12 位小数', en: '12 dp' },
    'tab.linalg': { zh: '线性代数', en: 'Linear Algebra' },
    'tab.calculus': { zh: '微积分', en: 'Calculus' },
    'tab.prob': { zh: '概率分布', en: 'Probability' },
    'tab.stats': { zh: '统计推断', en: 'Statistics' },
    'tab.ml': { zh: 'Stanford ML 数学', en: 'Stanford ML Math' },
    'tab.prog': { zh: '编程', en: 'Programming' },
    'tab.exam': { zh: '考试信息', en: 'Exam Info' },
    'footer': {
      zh: '本工具全部在本地运行、无网络请求、无 AI 成分 — 属于官方允许的 “statistics program on a computer”。祝考试顺利 🎓',
      en: 'Runs entirely locally · no network · no AI — an allowed “statistics program on a computer”. Good luck 🎓'
    }
  };

  // ---- full exam-info page (rich HTML) per language ----
  const EXAM = {
    zh: `
    <div class="card wide">
      <h2>Quest Assessment 是什么</h2>
      <p><b>CAIML Quest Assessment</b> 是 UT Austin CDSO（Computer &amp; Data Science Online）
      “<b>Artificial Intelligence: Foundations and Applications in AI/ML</b>” 可堆叠证书项目（即 CAIML，
      Graduate Certificate in AI &amp; Machine Learning）申请流程中的一项在线测试，在
      <a href="https://quest.cns.utexas.edu" target="_blank">quest.cns.utexas.edu</a> 平台进行，
      用于评估申请者完成该项目的学术准备度。分数不是唯一录取依据（holistic review）。</p>

      <h3>官方规则（摘自 CAIML Application Guide, 2025-05 版）</h3>
      <ul>
        <li>考察内容：本科级 <b>线性代数 (linear algebra)</b>、<b>多元微积分 (multivariable calculus)</b>、
            <b>编程 (programming)</b>、<b>统计学入门 (introductory statistics)</b>。</li>
        <li><b>60 分钟单次</b>完成（single 60-minute session）。</li>
        <li><b>开卷开笔记</b>：可用任何书（纸质/电子）与讲义笔记。</li>
        <li>✅ 允许：“paper, a pencil, and a calculator (<b>including R or any other statistics
            program on a computer</b>)” —— 本工具集即属此类。</li>
        <li>❌ 禁止：他人协助、<b>生成式 AI 工具（如 ChatGPT）</b>。</li>
        <li>CAIML 的 Quest 测试与 MSDS 的 Quest 测试是两套不同的题，互不通用。</li>
        <li>没有最低分数线，但也不存在“过线即录取”。</li>
      </ul>
      <p class="note">⚠️ 请以你申请周期的最新版
      <a href="https://cdso.utexas.edu/apply" target="_blank">官方 Application Guide</a>
      为准 —— 规则可能更新。本工具只做确定性数值计算，不含任何 AI 成分，符合上述规则；
      考试中的作答必须是你自己的工作。</p>
    </div>

    <div class="card wide">
      <h2>流程与形式（综合官方指南与往届考生报告）</h2>
      <h3>报名流程</h3>
      <ol>
        <li>提交 UT Austin 研究生院申请，获得 UT EID。</li>
        <li>用 EID 在 TXShop 支付 Quest Assessment 费用（往届约 $8，与申请费分开）。</li>
        <li>支付确认后自动注册，去 <a href="https://quest.cns.utexas.edu/student/courses" target="_blank">quest.cns.utexas.edu/student/courses</a> 找到你的 assessment（可能需等几分钟加载）。</li>
        <li>完成后截图完成页面，上传到 MyStatus 申请材料里。</li>
      </ol>
      <h3>往届考生反馈的形式（MSDS/CAIML 同平台，仅供参考）</h3>
      <ul>
        <li>正式题约 <b>5 道</b>，限时 60 分钟（平均每题 12 分钟，时间充裕）。</li>
        <li>附带 <b>2 道练习题（warm-up）</b>，可提前另行完成——练习题普遍<b>比正式题更难</b>，别被吓到。</li>
        <li>答案形式：绝大多数是<b>输入一个数字</b>（数字容差判分，±tolerance），少量选择题；无需上传过程。</li>
        <li>难度定位：检验先修课基本功，“conceptual questions to see if you can work through simple problems”。</li>
        <li>无编程语言指定，编程题偏概念（读代码/伪代码、推结果）。</li>
        <li>往届报告未见人工监考（不排除变化，以考试页面说明为准）。</li>
      </ul>
      <h3>答题策略</h3>
      <ul>
        <li><b>先读清题目</b>：往届反馈“reading the questions thoroughly is key”，个别题有 typo。</li>
        <li>数字答案<b>多留几位小数</b>（除非题目指定位数），避免容差边缘丢分。</li>
        <li>每题算完用本工具<b>换一种方法复核</b>（如：手算公式 vs 计算器；符号导数 vs 数值导数）。</li>
        <li>练习题先做，熟悉 Quest 的作答界面与数字输入格式。</li>
        <li>留 10 分钟检查：单位、正负号、四舍五入、题目问的是 σ 还是 σ²。</li>
      </ul>
    </div>

    <div class="card wide">
      <h2>考点 → 工具对照</h2>
      <table>
        <tr><th>官方考点</th><th>典型题型</th><th>用哪个标签页</th></tr>
        <tr><td>线性代数</td><td>行列式/逆矩阵/秩/解方程组/特征值/点积/投影/夹角</td><td>📐 线性代数</td></tr>
        <tr><td>多元微积分</td><td>偏导/梯度/临界点判别/方向导数/切平面/定积分/二重积分</td><td>∂ 微积分</td></tr>
        <tr><td>统计学入门</td><td>描述统计/概率/分布计算/置信区间/假设检验/回归相关</td><td>🎲 概率分布 + 📊 统计推断</td></tr>
        <tr><td>编程</td><td>代码/伪代码追踪、循环次数、递归、进制、位运算</td><td>💻 编程</td></tr>
      </table>
      <h3>备考资源</h3>
      <ul>
        <li>Coursera: <i>Mathematics for Machine Learning and Data Science</i>（往届考生用它复习）</li>
        <li>Khan Academy: Linear Algebra / Multivariable Calculus / AP Statistics</li>
        <li>3Blue1Brown: <i>Essence of Linear Algebra</i>、<i>Essence of Calculus</i>（快速找回直觉）</li>
        <li>本仓库 <code>python/questkit.py</code>：考场备用的 Python REPL 工具（<code>python3 -i questkit.py</code>）</li>
      </ul>
      <h3>信息来源</h3>
      <ul class="small">
        <li><a href="https://cdso.utexas.edu/caiml" target="_blank">CDSO — Graduate Certificate in AI/ML</a></li>
        <li><a href="https://cdso.utexas.edu/apply" target="_blank">CDSO — Apply（含 CAIML Application Guide PDF）</a></li>
        <li><a href="https://catalog.utexas.edu/graduate/areas-of-study/natural-sciences/artificial-intelligence/stackable-certificate/" target="_blank">UT Graduate Catalog — AI Stackable Certificate</a></li>
        <li>r/MSDSO、r/MSCSO 往届考生讨论（2022–2024）</li>
      </ul>
    </div>`,

    en: `
    <div class="card wide">
      <h2>What the Quest Assessment is</h2>
      <p>The <b>CAIML Quest Assessment</b> is an online test in the application process for UT Austin CDSO's
      (Computer &amp; Data Science Online) “<b>Artificial Intelligence: Foundations and Applications in AI/ML</b>”
      stackable certificate (a.k.a. CAIML, the Graduate Certificate in AI &amp; Machine Learning). It runs on the
      <a href="https://quest.cns.utexas.edu" target="_blank">quest.cns.utexas.edu</a> platform and gauges your
      academic readiness for the program. The score is <b>not</b> the sole admission factor — review is holistic.</p>

      <h3>Official rules (from the CAIML Application Guide, 2025-05)</h3>
      <ul>
        <li>Covers undergraduate-level <b>linear algebra</b>, <b>multivariable calculus</b>,
            <b>programming</b>, and <b>introductory statistics</b>.</li>
        <li>Completed in a <b>single 60-minute session</b>.</li>
        <li><b>Open-book &amp; open-notes</b>: any book (hardcopy or electronic) and lecture notes are allowed.</li>
        <li>✅ Allowed: “paper, a pencil, and a calculator (<b>including R or any other statistics
            program on a computer</b>)” — which is exactly what this toolkit is.</li>
        <li>❌ Not allowed: help from anyone else, and <b>generative AI tools such as ChatGPT</b>.</li>
        <li>The CAIML Quest Assessment is distinct from the MSDS one; they are not interchangeable.</li>
        <li>There is no minimum score, and no score threshold that guarantees admission.</li>
      </ul>
      <p class="note">⚠️ Always defer to the latest
      <a href="https://cdso.utexas.edu/apply" target="_blank">official Application Guide</a>
      for your application cycle — rules can change. This toolkit only performs deterministic numerical
      computation with no AI, consistent with the rules above; your answers on the assessment must be your own work.</p>
    </div>

    <div class="card wide">
      <h2>Process &amp; format (from the official guide + past test-takers)</h2>
      <h3>Registration</h3>
      <ol>
        <li>Submit the UT Austin Graduate School application and obtain your UT EID.</li>
        <li>Use the EID to pay the Quest Assessment fee on TXShop (~$8 in past cycles; separate from the application fee).</li>
        <li>After payment, you're auto-enrolled — go to <a href="https://quest.cns.utexas.edu/student/courses" target="_blank">quest.cns.utexas.edu/student/courses</a> and find your assessment (it may take a few minutes to load).</li>
        <li>When finished, screenshot the completion page and upload it to your MyStatus application items.</li>
      </ol>
      <h3>Format reported by past test-takers (same platform as MSDS/CAIML; for reference)</h3>
      <ul>
        <li>About <b>5 real questions</b>, 60 minutes total (~12 min each — plenty of time).</li>
        <li>Plus <b>2 warm-up practice questions</b> you can do beforehand — the warm-ups are widely reported as <b>harder</b> than the real ones, so don't be scared off.</li>
        <li>Answers are mostly <b>a single typed number</b> (graded with a ± tolerance), with a few multiple-choice; no work is uploaded.</li>
        <li>Difficulty: it checks prerequisite fundamentals — “conceptual questions to see if you can work through simple problems”.</li>
        <li>No specific programming language required; programming items are conceptual (read code/pseudocode, infer the result).</li>
        <li>Past reports mention no live proctoring (this may change — follow the instructions on the exam page).</li>
      </ul>
      <h3>Test-taking strategy</h3>
      <ul>
        <li><b>Read each question carefully</b> — past takers stress “reading the questions thoroughly is key”, and a few had typos.</li>
        <li>Keep <b>several decimal places</b> in numeric answers (unless a precision is specified) to stay inside the tolerance.</li>
        <li>After solving, <b>re-check with a second method</b> in this toolkit (e.g. formula-by-hand vs calculator; symbolic vs numeric derivative).</li>
        <li>Do the warm-ups first to get used to Quest's answer interface and number-entry format.</li>
        <li>Leave ~10 min to check: units, signs, rounding, and whether the question asks for σ or σ².</li>
      </ul>
    </div>

    <div class="card wide">
      <h2>Topic → tool map</h2>
      <table>
        <tr><th>Official topic</th><th>Typical questions</th><th>Which tab</th></tr>
        <tr><td>Linear algebra</td><td>determinant / inverse / rank / solving systems / eigenvalues / dot product / projection / angle</td><td>📐 Linear Algebra</td></tr>
        <tr><td>Multivariable calculus</td><td>partials / gradient / critical-point test / directional derivative / tangent plane / definite &amp; double integrals</td><td>∂ Calculus</td></tr>
        <tr><td>Introductory statistics</td><td>descriptive stats / probability / distributions / confidence intervals / hypothesis tests / regression &amp; correlation</td><td>🎲 Probability + 📊 Statistics</td></tr>
        <tr><td>Programming</td><td>tracing code/pseudocode, loop counts, recursion, number bases, bitwise ops</td><td>💻 Programming</td></tr>
      </table>
      <h3>Prep resources</h3>
      <ul>
        <li>Coursera: <i>Mathematics for Machine Learning and Data Science</i> (used by past applicants to review)</li>
        <li>Khan Academy: Linear Algebra / Multivariable Calculus / AP Statistics</li>
        <li>3Blue1Brown: <i>Essence of Linear Algebra</i>, <i>Essence of Calculus</i> (rebuild intuition fast)</li>
        <li>This repo's <code>python/questkit.py</code>: a Python REPL for the exam (<code>python3 -i questkit.py</code>)</li>
      </ul>
      <h3>Sources</h3>
      <ul class="small">
        <li><a href="https://cdso.utexas.edu/caiml" target="_blank">CDSO — Graduate Certificate in AI/ML</a></li>
        <li><a href="https://cdso.utexas.edu/apply" target="_blank">CDSO — Apply (includes the CAIML Application Guide PDF)</a></li>
        <li><a href="https://catalog.utexas.edu/graduate/areas-of-study/natural-sciences/artificial-intelligence/stackable-certificate/" target="_blank">UT Graduate Catalog — AI Stackable Certificate</a></li>
        <li>r/MSDSO and r/MSCSO discussions from past test-takers (2022–2024)</li>
      </ul>
    </div>`
  };

  root.QI18N = { DICT, EXAM };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.QI18N;
})(typeof globalThis !== 'undefined' ? globalThis : this);

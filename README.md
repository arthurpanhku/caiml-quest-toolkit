# CAIML Quest Toolkit

[English](#english) | [中文](#中文)

Primary documentation is in English by default. A Chinese version is available in the collapsed section near the bottom.

---

## English

A deterministic calculator toolkit for the **Quest Assessment** in the application process for UT Austin's
*Artificial Intelligence: Foundations and Applications in AI/ML — Nondegree Stackable Certificate Program* (CAIML), with an additional hard-core **Stanford Machine Learning math** tab for classical ML coursework.

The assessment **allows calculators / statistics programs but prohibits generative AI**. This toolkit is a set of
**deterministic numerical calculators** for linear algebra, calculus, probability/statistics, programming, and ML math. It runs entirely locally, makes no network requests, and **contains no AI functionality**. It falls under the officially allowed category of
"a calculator (including R or any other statistics program on a computer)".

> ⚠️ **Academic integrity notice**: This tool only performs mathematical computation, like an advanced calculator plus statistics software. It **does not answer questions for you, generate solution steps, or produce response content**. Your exam answers must be your own work. Always follow the latest official [Application Guide](https://cdso.utexas.edu/apply) for your application cycle.

### What the Assessment Covers (Research Summary)

Sources: the official [CAIML Application Guide](https://cdso.utexas.edu/apply) (2025-05 version), the [CDSO website](https://cdso.utexas.edu/caiml), the [UT Graduate Catalog](https://catalog.utexas.edu/graduate/areas-of-study/natural-sciences/artificial-intelligence/stackable-certificate/), and past applicant discussions on r/MSDSO and r/MSCSO.

**Officially stated rules**

- Covers undergraduate-level **linear algebra, multivariable calculus, programming, and introductory statistics**.
- Must be completed once in **60 minutes**; **open book and open notes**.
- ✅ Allowed: paper, pen/pencil, calculators, including R or any other statistics program on a computer.
- ❌ Not allowed: help from other people or **generative AI tools such as ChatGPT**.
- There is no minimum cutoff score; the score is part of a holistic admissions review.
- CAIML and MSDS use different Quest assessments; they are not interchangeable.

**Format reported by past applicants** (same MSDS/CAIML platform; for reference only and subject to change)

- About **5 official questions**, plus **2 warm-up questions** that are often harder than the official questions.
- Most answers are **single numeric inputs** graded with numeric tolerance; a small number may be multiple choice. No written work is uploaded.
- Difficulty is aimed at checking prerequisite fundamentals with conceptual questions, not full formal derivations.
- Past reports have not mentioned live proctoring; follow the instructions shown on the exam page.

See the **Exam Info** tab in the web app for the full summary.

### Two Ways to Use It

#### 1. Web Tool (Recommended During the Assessment)

The web app is static and works offline. Open it in either way:

```bash
# Open directly in a browser
open web/index.html

# Or start a local static server (recommended to avoid file:// limitations)
node tools/serve.mjs 8777      # then visit http://localhost:8777
```

Tabs map to assessment topics:

| Tab | Covered topics |
|-----|----------------|
| 📐 Linear Algebra | Determinants, inverses, rank, systems of equations, eigenvalues/eigenvectors, RREF, vector dot/cross product, projection, angle |
| ∂ Calculus | Symbolic derivatives, gradients/Hessian, second-derivative test for critical points, definite/double integrals, tangent planes, Taylor, limits |
| 🎲 Probability | Normal/binomial/Poisson/geometric/hypergeometric/exponential/uniform distributions, combinatorics, discrete random variables, Bayes |
| 📊 Statistics | Descriptive statistics, critical values, confidence intervals, hypothesis tests, chi-square, linear regression/correlation |
| 🧠 Stanford ML Math | Linear/logistic regression cost and gradients, regularized normal equation, feature normalization, kernels, PCA, K-means, anomaly detection, classification metrics, entropy/Gini/information gain |
| 💻 Programming | Expression evaluation, base conversion, bit operations, loop counting, GCD/LCM/Fibonacci |
| 📖 Exam Info | Assessment rules, process, format, answering strategy, preparation resources |

A **global calculator** is available at the top of the page. It uses mathjs syntax and supports helpers such as `ans`, `normcdf`, and `tinv`.

The UI defaults to **English** and can be switched to **Chinese** with the `EN | 中` toggle at the top-right. Your language choice is remembered locally, and existing inputs are preserved and recalculated after switching languages.

#### 2. Python REPL (Backup Option)

```bash
cd python
python3 -i questkit.py
>>> _help()                 # list all functions
>>> t_inv(0.975, 10)        # t critical value -> 2.2281...
>>> ci_mean_t(50, 8, 25, 0.95)
>>> det([[4,1],[2,3]])
>>> integrate(lambda x: x**2, 0, 1)
>>> logistic_cost_grad([[1,0],[1,1],[1,2]], [0,0,1], [-1,1])
>>> normal_eqn([[1,1],[1,2],[1,3]], [1,2,2])
>>> pca2([[2,0],[0,2],[3,1],[1,3]], k=1)
```

`questkit.py` uses **only the Python standard library** and requires no numpy/sympy, matching the allowed category of a statistics program on a computer.

### Accuracy and Verification

- Special functions for normal/t/χ²/F distributions and incomplete gamma/beta use standard numerical algorithms with accuracy around `1e-10`, far beyond typical exam tolerances.
- Inverse quantiles (`t_inv` / `chi2_inv` / `f_inv` / `norminv`) use bisection and match standard statistical tables.
- Unit tests include `node tests/test_core.mjs` (JS cases) and `python3 tests/test_questkit.py` (Python cases), checked against known exact values.

```bash
node tests/test_core.mjs
python3 tests/test_questkit.py
```

**Independent verification (optional, requires scipy/numpy)**: To avoid self-validation, [tests/verification/](tests/verification/) uses `scipy.stats` and `numpy.linalg` as independent references for about 70 scenarios. Both the Python engine and the web/JS engine pass `70/70`.

```bash
pip install numpy scipy
python3 tests/verification/verify_scipy.py        # Python engine vs scipy
node   tests/verification/verify_js_vs_truth.mjs   # web/JS engine vs the same scipy truth data
```

### Repository Layout

```text
caiml-quest-toolkit/
├── web/                     # Offline frontend tool
│   ├── index.html
│   ├── css/style.css
│   ├── js/
│   │   ├── core/            # UI-independent algorithms, browser + Node compatible
│   │   │   ├── util.js      # Parsing/formatting
│   │   │   ├── stats.js     # Probability/statistics + special functions
│   │   │   ├── linalg.js    # Linear algebra
│   │   │   ├── calculus.js  # Numerical calculus
│   │   │   ├── sym.js       # Symbolic math based on mathjs
│   │   │   ├── prog.js      # Programming-question helpers
│   │   │   └── ml.js        # Stanford ML math helpers
│   │   └── app.js           # Declarative panels + global calculator + routing
│   └── vendor/math.min.js   # Vendored mathjs, available offline
├── python/questkit.py       # Python version using only the standard library
├── tests/                   # JS and Python tests
├── tools/serve.mjs          # Minimal static server
└── docs/
```

### Technical Notes

- The frontend has no build step and no framework. The same `web/js/core/*` modules run in both the browser and Node, and tests reuse those modules directly.
- The Stanford ML helpers are deterministic formula calculators for classical coursework topics: regression objectives, gradients, kernels, PCA, K-means, anomaly detection, metrics, and decision-tree split math.
- The only third-party dependency is **mathjs**, vendored locally for symbolic differentiation and the global calculator. Everything else is handwritten and network-free.

### License

MIT — see [LICENSE](LICENSE). For personal preparation only; please follow UT Austin's honor code and exam rules.

---

<details id="中文">
<summary>中文说明（可选）</summary>

## 中文

考试计算工具集，用于 **UT Austin** 的
*Artificial Intelligence: Foundations and Applications in AI/ML — Nondegree Stackable Certificate Program* (CAIML)
申请环节的 **Quest Assessment**，并额外加入面向 **Stanford Machine Learning** 课程的硬核数学工具标签页。

该测试**允许使用计算器 / 统计程序，但禁止使用生成式 AI**。本工具集是一套
**纯确定性数值计算器**（线性代数 / 微积分 / 概率统计 / 编程 / 机器学习数学），完全在本地运行、无网络请求、**不含任何 AI 成分**，属于官方规则中明确允许的
"a calculator (including R or any other statistics program on a computer)"。

> ⚠️ **诚信声明**：本工具只做数学计算，等价于一台高级计算器 + 统计软件。它**不会替你答题、不生成解题步骤或作答内容**。考试中你的作答必须是你自己的工作。请始终以你申请周期的最新版官方 [Application Guide](https://cdso.utexas.edu/apply) 为准。

### 这个测试考什么（调研结论）

来源：官方 [CAIML Application Guide](https://cdso.utexas.edu/apply)（2025-05 版）、[CDSO 官网](https://cdso.utexas.edu/caiml)、[UT 研究生目录](https://catalog.utexas.edu/graduate/areas-of-study/natural-sciences/artificial-intelligence/stackable-certificate/)，以及 r/MSDSO、r/MSCSO 往届考生讨论。

**官方明文规则**

- 考察本科级：**线性代数、多元微积分、编程、统计学入门**。
- **60 分钟**单次完成，**开卷开笔记**。
- ✅ 允许：纸、笔、计算器（含 R 或电脑上任意统计程序）。
- ❌ 禁止：他人协助、**生成式 AI 工具（如 ChatGPT）**。
- 没有最低分数线；分数是整体录取评估的一部分（holistic）。
- CAIML 与 MSDS 的 Quest 是两套不同的题，互不通用。

**往届考生反馈的形式**（MSDS/CAIML 同平台，仅供参考，可能变化）

- 正式题约 **5 道**，外加 **2 道练习题（warm-up，通常比正式题更难）**。
- 答案多为**输入一个数字**（数字容差判分），少量选择题，无需上传过程。
- 难度定位：检验先修课基本功的“概念题”，不需要写完整推导。
- 往届未见人工监考（以考试页面说明为准）。

完整信息见网页应用的 **“考试信息”** 标签页。

### 两种用法

#### 1. 网页工具（推荐，考试时开着）

纯静态、离线可用。任选其一打开：

```bash
# 直接用浏览器打开
open web/index.html

# 或起一个本地静态服务器（推荐，避免 file:// 限制）
node tools/serve.mjs 8777      # 然后访问 http://localhost:8777
```

标签页与考点对应：

| 标签页 | 覆盖考点 |
|--------|----------|
| 📐 线性代数 | 行列式、逆、秩、解方程组、特征值/向量、RREF、向量点积/叉积/投影/夹角 |
| ∂ 微积分 | 符号求导、梯度/Hessian、临界点二阶判别、定积分/二重积分、切平面、Taylor、极限 |
| 🎲 概率分布 | 正态/二项/泊松/几何/超几何/指数/均匀、组合数学、离散随机变量、贝叶斯 |
| 📊 统计推断 | 描述统计、临界值查表、置信区间、假设检验、卡方、线性回归/相关 |
| 🧠 Stanford ML 数学 | 线性/逻辑回归代价与梯度、正则化正规方程、特征归一化、核函数、PCA、K-means、异常检测、分类指标、熵/Gini/信息增益 |
| 💻 编程 | 表达式求值、进制转换、位运算、循环计数、GCD/LCM/斐波那契 |
| 📖 考试信息 | 测试说明、流程、形式、答题策略、备考资源 |

顶部有一个**全局计算器**（mathjs 语法，支持 `ans`、`normcdf`、`tinv` 等）随时可用。

界面默认使用 **English**，可通过右上角 `EN | 中` 切换到 **中文**。选择会保存在本地，切换语言时会保留已填数据并按新语言重算。

#### 2. Python REPL（考场备用）

```bash
cd python
python3 -i questkit.py
>>> _help()                 # 查看全部函数
>>> t_inv(0.975, 10)        # t 临界值 -> 2.2281...
>>> ci_mean_t(50, 8, 25, 0.95)
>>> det([[4,1],[2,3]])
>>> integrate(lambda x: x**2, 0, 1)
>>> logistic_cost_grad([[1,0],[1,1],[1,2]], [0,0,1], [-1,1])
>>> normal_eqn([[1,1],[1,2],[1,3]], [1,2,2])
>>> pca2([[2,0],[0,2],[3,1],[1,3]], k=1)
```

`questkit.py` **仅用 Python 标准库**（无需 numpy/sympy），符合“电脑上的统计程序”这一允许项。

### 精度与验证

- 特殊函数（正态/t/χ²/F/incomplete gamma & beta）用标准数值算法实现，精度约 `1e-10`，远超考试容差。
- 反查分位数（`t_inv` / `chi2_inv` / `f_inv` / `norminv`）用二分法，与标准统计表一致。
- 单元测试：`node tests/test_core.mjs` 与 `python3 tests/test_questkit.py`，对拍已知精确值。

```bash
node tests/test_core.mjs
python3 tests/test_questkit.py
```

**独立验证（可选，需 scipy/numpy）**：为避免“自己验证自己”，[tests/verification/](tests/verification/) 用 `scipy.stats` + `numpy.linalg` 作独立参照，对约 70 个场景交叉验证 Python 版与网页/JS 引擎，两者均 `70/70` 通过。

```bash
pip install numpy scipy
python3 tests/verification/verify_scipy.py        # Python 引擎 vs scipy
node   tests/verification/verify_js_vs_truth.mjs   # 网页/JS 引擎 vs 同一 scipy 真值
```

### 目录结构

```text
caiml-quest-toolkit/
├── web/                     # 前端工具（离线）
│   ├── index.html
│   ├── css/style.css
│   ├── js/
│   │   ├── core/            # 与前端解耦的纯算法（浏览器+Node 双兼容）
│   │   │   ├── util.js      # 解析/格式化
│   │   │   ├── stats.js     # 概率统计 + 特殊函数
│   │   │   ├── linalg.js    # 线性代数
│   │   │   ├── calculus.js  # 数值微积分
│   │   │   ├── sym.js       # 符号计算（基于 mathjs）
│   │   │   ├── prog.js      # 编程题 helper
│   │   │   └── ml.js        # Stanford ML 数学工具
│   │   └── app.js           # 声明式面板 + 全局计算器 + 路由
│   └── vendor/math.min.js   # mathjs（本地打包，离线可用）
├── python/questkit.py       # 纯标准库 Python 版
├── tests/                   # JS 与 Python 测试
├── tools/serve.mjs          # 极简静态服务器
└── docs/
```

### 技术说明

- 前端零构建、零框架，`web/js/core/*` 同一份代码在浏览器与 Node 下运行（测试即复用）。
- Stanford ML 工具是确定性的公式计算器，覆盖回归目标函数、梯度、核函数、PCA、K-means、异常检测、分类指标和决策树分裂数学。
- 唯一第三方依赖 **mathjs**（本地 vendored，用于符号求导与全局计算器），其余全部手写、无网络。

### License

MIT — 见 [LICENSE](LICENSE)。仅供个人备考使用；请遵守 UT Austin 的荣誉准则与考试规则。

</details>

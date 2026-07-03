# CAIML Quest Toolkit

考试计算工具集，用于 **UT Austin** 的
*Artificial Intelligence: Foundations and Applications in AI/ML — Nondegree Stackable Certificate Program* (CAIML)
申请环节的 **Quest Assessment**。

该测试**允许使用计算器 / 统计程序，但禁止使用生成式 AI**。本工具集是一套
**纯确定性数值计算器**（线性代数 / 微积分 / 概率统计 / 编程），完全在本地运行、无网络请求、**不含任何 AI 成分** —— 正属于官方规则中明确允许的
"a calculator (including R or any other statistics program on a computer)"。

> ⚠️ **诚信声明**：本工具只做数学计算，等价于一台高级计算器 + 统计软件。它**不会替你答题、不生成解题步骤或作答内容**。考试中你的作答必须是你自己的工作。请始终以你申请周期的最新版官方 [Application Guide](https://cdso.utexas.edu/apply) 为准。

---

## 这个测试考什么（调研结论）

来源：官方 [CAIML Application Guide](https://cdso.utexas.edu/apply)（2025‑05 版）、[CDSO 官网](https://cdso.utexas.edu/caiml)、[UT 研究生目录](https://catalog.utexas.edu/graduate/areas-of-study/natural-sciences/artificial-intelligence/stackable-certificate/)，以及 r/MSDSO、r/MSCSO 往届考生讨论。

**官方明文规则**
- 考察本科级：**线性代数、多元微积分、编程、统计学入门**。
- **60 分钟**单次完成，**开卷开笔记**。
- ✅ 允许：纸、笔、计算器（含 R 或电脑上任意统计程序）。
- ❌ 禁止：他人协助、**生成式 AI 工具（如 ChatGPT）**。
- 没有最低分数线；分数是整体录取评估的一部分（holistic）。
- CAIML 与 MSDS 的 Quest 是两套不同的题，互不通用。

**往届考生反馈的形式**（MSDS/CAIML 同平台，仅供参考，可能变化）
- 正式题约 **5 道**，外加 **2 道练习题（warm‑up，通常比正式题更难）**。
- 答案多为**输入一个数字**（数字容差判分），少量选择题，无需上传过程。
- 难度定位：检验先修课基本功的"概念题"，不需要写完整推导。
- 往届未见人工监考（以考试页面说明为准）。

完整信息见网页应用的 **"考试信息"** 标签页。

---

## 两种用法

### 1) 网页工具（推荐，考试时开着）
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
| 💻 编程 | 表达式求值、进制转换、位运算、循环计数、GCD/LCM/斐波那契 |
| 📖 考试信息 | 测试说明、流程、形式、答题策略、备考资源 |

顶部有一个**全局计算器**（mathjs 语法，支持 `ans`、`normcdf`、`tinv` 等）随时可用。

界面支持 **中文 / English 双语**，右上角 `中 | EN` 一键切换（选择记忆在本地，切换时保留已填数据并按新语言重算）。
The UI is **bilingual (Chinese / English)** — toggle with `中 | EN` at the top-right; your choice is remembered locally and inputs are preserved across the switch.

### 2) Python REPL（考场备用）
```bash
cd python
python3 -i questkit.py
>>> _help()                 # 查看全部函数
>>> t_inv(0.975, 10)        # t 临界值 → 2.2281...
>>> ci_mean_t(50, 8, 25, 0.95)
>>> det([[4,1],[2,3]])
>>> integrate(lambda x: x**2, 0, 1)
```
`questkit.py` **仅用 Python 标准库**（无需 numpy/sympy），符合"电脑上的统计程序"这一允许项。

---

## 精度与验证

- 特殊函数（正态/t/χ²/F/incomplete gamma & beta）用标准数值算法实现，精度约 `1e-10`，远超考试容差。
- 反查分位数（`t_inv` / `chi2_inv` / `f_inv` / `norminv`）用二分法，与标准统计表一致。
- 单元测试：`node tests/test_core.mjs`（JS，125 项）与 `python3 tests/test_questkit.py`（Python，51 项），对拍已知精确值。

```bash
node tests/test_core.mjs
python3 tests/test_questkit.py
```

**独立验证（可选，需 scipy/numpy）**：为避免"自己验证自己"，[tests/verification/](tests/verification/) 用 `scipy.stats` + `numpy.linalg` 作独立参照，对 ~70 个场景交叉验证 Python 版与网页/JS 引擎，两者均 `70/70` 通过。

```bash
pip install numpy scipy
python3 tests/verification/verify_scipy.py        # Python 引擎 vs scipy
node   tests/verification/verify_js_vs_truth.mjs   # 网页/JS 引擎 vs 同一 scipy 真值
```

---

## 目录结构

```
caiml-quest-toolkit/
├── web/                     # 前端工具（离线）
│   ├── index.html
│   ├── css/style.css
│   ├── js/
│   │   ├── core/            # 与前端解耦的纯算法（浏览器+Node 双兼容）
│   │   │   ├── util.js      #   解析/格式化
│   │   │   ├── stats.js     #   概率统计 + 特殊函数
│   │   │   ├── linalg.js    #   线性代数
│   │   │   ├── calculus.js  #   数值微积分
│   │   │   ├── sym.js       #   符号计算（基于 mathjs）
│   │   │   └── prog.js      #   编程题helper
│   │   └── app.js           # 声明式面板 + 全局计算器 + 路由
│   └── vendor/math.min.js   # mathjs（本地打包，离线可用）
├── python/questkit.py       # 纯标准库 Python 版
├── tests/                   # JS 与 Python 测试
├── tools/serve.mjs          # 极简静态服务器
└── docs/
```

## 技术说明

- 前端零构建、零框架，`web/js/core/*` 同一份代码在浏览器与 Node 下运行（测试即复用）。
- 唯一第三方依赖 **mathjs**（本地 vendored，用于符号求导与全局计算器），其余全部手写、无网络。

## License

MIT — 见 [LICENSE](LICENSE)。仅供个人备考使用；请遵守 UT Austin 的荣誉准则与考试规则。

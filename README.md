# 📚 AI 岗位面试复习中心

[![CI](https://github.com/blacksheepxu/ai-interview-prep/actions/workflows/ci.yml/badge.svg)](https://github.com/blacksheepxu/ai-interview-prep/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

**一套面向 AI 岗位面试的复习系统**：覆盖 Agent 工程师与 AI 全栈开发工程师两个岗位的核心考点，把「技能清单 → 复习指南 → 自测 → 模拟面试」整条链路装进一个零依赖的纯静态单页应用。

🔗 **在线演示**：<https://blacksheepxu.github.io/ai-interview-prep/>

<p align="center">
  <img src="docs/img/diagram.png" alt="Agent Loop 交互图表（archify）" width="88%">
</p>
<p align="center">
  <img src="docs/img/dashboard.png" alt="总览与学习进度" width="49%">
  <img src="docs/img/cram.png" alt="考前速览 · 必学点一句话清单" width="49%">
</p>

> English intro below · [English](#english)

---

## ✨ 功能特性

- **📖 / 🎯 学习 / 自测双模式** — 学习模式完整展开知识点；自测模式只显示标题，先自己回忆再逐条揭晓
- **3 份结构化复习指南** — LLM 基础与 Prompt（公共必读）、Agent 工程、AI 全栈工程，共 107 个技能点：每点一句话定义 + 核心要点 + 追问链（面试官怎么往深里问、你怎么接）
- **16 个代码教程** — 如「徒手写最小 Agent Loop」「前端消费 SSE 流」，直接对着面试手写题练
- **🎓 重点精讲** — 15 篇深度长文挂在对应技能点上，往「算过账、踩过坑」的层次再走一层
- **12 个交互可视化** — 7 张交互图表（Agent Loop、Tool Call 数据流、RAG 全链路、异步任务、熔断器、MCP 握手、HITL 审批）+ 5 个可亲手操作的动画（KV Cache 逐 token 生成、Token 成本计算器、上下文预算压缩、SSE 流式解析、tool call 分片拼接）
- **🎯 模拟自测 + 错题本** — 随机抽题组卷，答错的自动进错题本，可反复清
- **👔 面试官模式** — 按岗位（Agent / 全栈）权重出题评分，含 23 道题库、评分决策线与 7 条红旗信号，也可以用来模拟「你当面试官」
- **工程细节拉满** — Ctrl+K 全局搜索、hash 路由（刷新/分享不丢位置）、深色模式、打印自动展开全部折叠（导出 PDF）、移动端抽屉式导航、进度自动存 localStorage

## 📦 内容规模

| 指南 | 模块 | 技能点 | 自测题 |
|---|---|---|---|
| 🧠 ① LLM 基础与 Prompt（公共必读） | 2 | 18 | 9 |
| 🤖 ② Agent 工程 | 6 | 47 | 11 |
| 🌐 ③ AI 全栈工程 | 6 | 42 | 10 |
| **合计** | **14** | **107** | **30** |

另有：16 个代码教程 · 17 个 ⭐ 必考核心 · 15 篇重点精讲 · 12 个可视化 · 23 题面试官题库 · 7 条红旗信号。

## 🚀 快速开始

零依赖、无构建。三种方式任选：

```bash
# 方式一：直接用浏览器打开
open index.html

# 方式二：起一个本地静态服务器（推荐，路径行为与线上一致）
npx serve .

# 方式三：python
python3 -m http.server 8080
```

修改数据后跑一下完整性自检（仅用 Node 标准库，无需 `npm install`）：

```bash
npm test        # 等价于 node scripts/check.js
```

## 📁 目录结构

```
├── index.html              # 入口（单页）
├── css/styles.css          # 全部样式
├── js/
│   ├── app.js              # 渲染逻辑：路由 / 搜索 / 自测 / 错题本 / 面试官模式
│   ├── data-guide1.js      # 指南① LLM 基础与 Prompt
│   ├── data-guide2.js      # 指南② Agent 工程
│   ├── data-guide3.js      # 指南③ AI 全栈工程
│   ├── data-deepdive.js    # 重点精讲（挂在技能点上）
│   ├── data-diagrams.js    # 可视化注册表（按技能点 id 挂载）
│   └── data-interview.js   # 面试官模式：权重 / 题库 / 红旗 / 决策线
├── diagrams/
│   ├── *.html              # 7 张交互图表（每张自包含）
│   ├── anims/*.html        # 5 个亲手操作的交互动画
│   └── specs/*.json        # 图表的 sequence / lifecycle 规格源
├── scripts/check.js        # 数据完整性自检（CI 同款）
└── docs/DATA.md            # 数据结构文档（贡献内容前先读）
```

## 🧩 想加内容？

所有内容都是纯数据，不改渲染代码就能加：新技能点、追问链、教程、精讲、图表、面试题库。数据结构约定见 **[docs/DATA.md](docs/DATA.md)**，贡献流程见 **[CONTRIBUTING.md](CONTRIBUTING.md)**。提交 PR 前跑 `npm test`，CI 也会跑同样的校验。

## 🔒 隐私与离线

- 纯前端、无后端、无埋点、无账号体系；学习进度/错题本只存在你浏览器的 localStorage，不离开本机
- 除 7 张图表页会**可选**加载 Google Fonts（JetBrains Mono，异步加载、失败自动回退系统等宽字体）外，完全离线可用

## 📄 协议

[MIT](LICENSE)；图表运行时与字体等第三方组件的许可声明见 [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md)。

---

## English

**AI Interview Prep Center** — a zero-dependency, build-free single-page study app for AI engineering job interviews, covering the two most in-demand roles: **Agent Engineer** and **AI Full-Stack Engineer**.

### Features

- **Learn / Self-test modes** — self-test hides content so you recall first, then reveal
- **3 structured guides, 107 skill points** — each with a one-line definition, essentials, and interviewer follow-up chains
- **16 hands-on code tutorials** (write a minimal Agent Loop from scratch, consume SSE on the frontend, …) and **15 deep dives**
- **12 interactive visualizations** — Agent Loop, tool-call data flow, RAG pipeline, circuit breaker, MCP handshake, HITL approval, plus step-by-step animations for KV Cache, token cost, context budgeting, SSE parsing, and tool-call delta stitching
- **Mock exam + wrong-answer notebook** persisted in localStorage
- **Interviewer mode** — role-weighted scoring, 23-question bank, red flags, hire/no-hire decision lines
- **Polished details** — Ctrl+K search, hash routing, dark mode, print-to-PDF, mobile drawer, zero tracking

### Quick start

```bash
open index.html        # or: npx serve .
npm test               # data integrity check (Node stdlib only, no install)
```

Live demo: <https://blacksheepxu.github.io/ai-interview-prep/>

Content and docs are written in Chinese (the interview prep material targets the Chinese job market), but the app itself is self-explanatory. Contributions welcome — see [CONTRIBUTING.md](CONTRIBUTING.md) and [docs/DATA.md](docs/DATA.md).

### License

[MIT](LICENSE)

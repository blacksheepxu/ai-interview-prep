# 数据结构文档

本应用是「数据 + 渲染」彻底分离的结构：`js/app.js` 只负责渲染，所有内容都在 `js/data-*.js` 里，以纯数据形式挂到全局 `window.APP_DATA` 上。**加内容不需要碰任何渲染代码。**

```
window.APP_DATA
├── guides[]      三份复习指南（data-guide1/2/3.js）
├── deepDives{}   重点精讲，key = 技能点 id（data-deepdive.js）
├── diagrams{}    可视化注册表，key = 技能点 id（data-diagrams.js）
└── interview{}   面试官模式数据（data-interview.js）
```

加载机制：`index.html` 按固定顺序引入各数据文件，每个文件先 `window.APP_DATA = window.APP_DATA || { guides: [] }` 再往里挂载自己的部分；`app.js` 最后引入并整体消费。

---

## guides[]：指南 → 模块 → 技能点

```js
{
  id: "g2",                       // 指南 id：g1 / g2 / g3
  icon: "🤖", accent: "#7c3aed",  // 侧栏图标与主题色
  title: "复习指南 ② · Agent 工程",
  tagline: "一句话定位（显示在指南封面）",
  modules: [ /* 见下 */ ],
  selftest: [ "自测问题字符串", ... ],   // 指南级自测题
}
```

module（模块）：

```js
{
  id: "g2c",          // 模块 id：指南 id + 字母，面试官模式权重引用它
  code: "C",          // 展示编号
  title: "Agent 核心架构",
  note: "⭐ 核心重点", // 模块备注徽标（可省略）
  points: [ /* 见下 */ ],
}
```

point（技能点）——内容的最小单元：

```js
{
  id: "g2c1",            // 全局唯一！格式 g{指南}{模块字母}{序号}
  code: "C1",
  title: "Agent Loop 本质",
  star: true,            // ⭐ 必考核心（可省略）
  oneliner: "一句话定义", // 必填
  essentials: [ "核心要点，每条一个独立得分点", ... ],   // 可省略
  followups: [           // 追问链：面试官往深里问的问题 + 参考答案（可省略）
    { q: "追问问题", a: "参考答案" },
  ],
  tutorial: {            // 代码教程（可省略），渲染为可展开面板
    code: "2-1", title: "徒手写最小 Agent Loop", tag: "必背 · 现场编码题原题",
    blocks: [ /* 见下方 block 类型 */ ],
  },
}
```

## blocks：教程 / 精讲共用的内容块

`tutorial.blocks` 和精讲的 `blocks` 用同一套 7 种 block：

| 类型 | 结构 | 说明 |
|---|---|---|
| `p` | `{ t: "p", x: "段落文本" }` | 普通段落 |
| `h` | `{ t: "h", x: "小标题" }` | 小节标题 |
| `note` | `{ t: "note", x: "提示文本" }` | 提示框 |
| `list` | `{ t: "list", x: ["条目", ...] }` | 列表 |
| `code` | `{ t: "code", x: "代码", cap?: "标题", lang?: "python" }` | 代码块，`cap`/`lang` 可省略 |
| `table` | `{ t: "table", head: ["列", ...], rows: [["单元格", ...], ...] }` | 表格 |
| `flow` | `{ t: "flow", x: [{ x: "步骤", note: "说明" }, ...] }` | 步骤流，`note` 可省略 |

**行内格式**（所有 `x` 文本通用）：

- `**加粗**`
- `` `行内代码` ``
- `[[技能点id|链接文字]]` — 站内跳转，如 `[[g2c2|Function Calling]]`

## deepDives{}：重点精讲

key 必须是已存在的技能点 id（check.js 会校验挂载目标），渲染为该技能点下默认展开的深度讲解：

```js
"g1a1": {
  title: "重点精讲：Prefill / Decode 两阶段与 KV cache 的工程意义",
  blocks: [ /* 同上 7 种 block */ ],
},
```

## diagrams{}：可视化注册表

key 同样必须是已存在的技能点 id。`kind` 决定渲染方式：

```js
"g2c1": { kind: "diagram", src: "diagrams/agent-loop.html", title: "...", desc: "..." },
"g1a1": { kind: "anim",    src: "diagrams/anims/kv-cache.html",  title: "...", desc: "..." },
```

- `diagram`：archify 生成的交互图表页，每个 HTML 自包含，规格源（sequence/lifecycle JSON）放在 `diagrams/specs/`
- `anim`：手写的原生交互动画，放在 `diagrams/anims/`

两种都是通过 `<iframe>` 按需加载的独立页面，只要路径对、页面自包含即可。

## interview{}：面试官模式

```js
{
  roles: [ { id: "agent", label: "Agent 工程师" }, ... ],

  // 每个岗位一套模块权重，权重和必须 = 100（check.js 强制）
  weights: {
    agent: [
      { id: "g2c", label: "Agent 架构", w: 28 },   // id 必须是真实存在的模块 id
      ...
    ],
    fullstack: [ ... ],
  },

  redflags: [ "红旗信号描述", ... ],                // 命中即预警

  // 评分 → 结论的决策线（按 min 降序匹配）
  decision: [ { min: 85, label: "Strong Hire", desc: "..." }, ... ],

  // 题库：roles 声明用于哪些岗位
  questionSets: [
    { id: "basic", code: "Q1", title: "基础筛选题", roles: ["agent", "fullstack"],
      open: true, questions: [ "问题字符串", ... ] },
  ],
}
```

---

## 完整性校验

`node scripts/check.js`（即 `npm test`）会校验：

- 三份指南结构完整、技能点 id 全局唯一
- `deepDives` / `diagrams` 的 key 都指向真实存在的技能点
- 每个 `weights` 组权重和 = 100 且引用的模块 id 存在
- 面试官数据（redflags / decision / questionSets）非空
- block 类型只允许上述 7 种

改完数据跑一遍，绿了再提交。

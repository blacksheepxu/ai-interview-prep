# 贡献指南

感谢愿意为这个项目添砖加瓦！本项目**内容与渲染彻底分离**——绝大部分贡献都是纯数据改动，不需要碰 `js/app.js`。

## 环境要求

- 任意现代浏览器（查看效果）
- Node.js（仅跑自检，只用标准库，无需 `npm install`）

```bash
npm test     # 即 node scripts/check.js
```

## 开始之前

先读 **[docs/DATA.md](docs/DATA.md)**，里面有全部数据结构的字段说明和示例。改动类型对号入座：

### 1. 加 / 改技能点

在对应指南的 `js/data-guide{1,2,3}.js` 里找到模块，往 `points` 数组里加一个 point 对象：

- `id` 全局唯一（格式 `g{指南}{模块字母}{序号}`，如 `g2c9`）
- `oneliner` 必填——一句话说清这个点是什么，这是自测模式的全部提示
- 建议补 `essentials`（可独立得分的要点）和 `followups`（追问链：面试官会怎么往深问）
- 真正的高频考点再加 `star: true`

### 2. 加代码教程 / 重点精讲

- 教程：挂在技能点的 `tutorial` 字段；精讲：在 `js/data-deepdive.js` 以技能点 id 为 key 加一篇
- 两者共用 7 种 block（`p / h / note / list / code / table / flow`），见 DATA.md
- 精讲的价值在「再往工程里走一层」：算过账、对比过方案、踩过坑，而不是复述教程

### 3. 加可视化

- 交互图表：自包含 HTML 放 `diagrams/`（规格源放 `diagrams/specs/`）；手写动画放 `diagrams/anims/`
- 在 `js/data-diagrams.js` 注册，key = 技能点 id，`kind` 用 `diagram` 或 `anim`

### 4. 加面试官题库 / 调权重

编辑 `js/data-interview.js`：

- `questionSets` 加题或新增题组（`roles` 声明适用岗位）
- 调 `weights` 时注意**每个岗位的权重和必须等于 100**，check.js 会拦截

### 5. 改渲染逻辑

如需动 `js/app.js` 或 `css/styles.css`，请保持零依赖原则：不引入框架、构建步骤和运行时网络请求；保持现有代码风格（紧凑、中文注释）。

## 提交 PR

1. Fork → 建分支（`feat/guide2-memory-system` 这类名字）
2. 改完数据后本地跑 `npm test`，必须通过（CI 会跑同样的校验）
3. PR 描述写清：加了什么 / 为什么值得进面试考点 / 自检是否通过
4. 内容用中文（本项目面向中文面试市场），术语首次出现可附英文

## 内容原则

- 面向**面试场景**写：答案是「得分点序列」，不是教科书
- 完整答案链优先：概念 → 为什么需要 → 工程细节 → 常见坑
- 数字和成本要能算出来（token 怎么数、一次调用多少钱），这是区分「背过」和「会算」的分水岭

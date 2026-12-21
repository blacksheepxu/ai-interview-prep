/* 面试官模式数据 — 题库 + 模块权重 + 红旗 + 决策规则（源自清单第三/四部分） */
window.APP_DATA = window.APP_DATA || { guides: [] };
window.APP_DATA.interview = {
  roles: [
    { id: "agent", label: "Agent 工程师" },
    { id: "fullstack", label: "AI 全栈开发工程师" },
  ],
  /* 模块权重（百分制，可在调整后自行改数字） */
  weights: {
    agent: [
      { id: "g1a", label: "LLM 基础", w: 15 },
      { id: "g1b", label: "Prompt 工程", w: 8 },
      { id: "g2c", label: "Agent 架构", w: 28 },
      { id: "g2d", label: "框架与协议", w: 10 },
      { id: "g2e", label: "RAG", w: 14 },
      { id: "g2f", label: "评估可观测", w: 10 },
      { id: "g2g", label: "工程基础", w: 10 },
      { id: "g2h", label: "项目与软技能", w: 5 },
    ],
    fullstack: [
      { id: "g1a", label: "LLM 基础", w: 10 },
      { id: "g1b", label: "Prompt 工程", w: 4 },
      { id: "g2c", label: "Agent 架构", w: 10 },
      { id: "g2e", label: "RAG", w: 8 },
      { id: "g3a", label: "前端", w: 20 },
      { id: "g3b", label: "后端", w: 18 },
      { id: "g3c", label: "AI 集成层", w: 14 },
      { id: "g3d", label: "数据工程", w: 4 },
      { id: "g3e", label: "部署成本", w: 7 },
      { id: "g3f", label: "系统设计", w: 5 },
    ],
  },
  redflags: [
    "只会调包：讲不清 function calling 的数据流细节",
    "所有项目都是 demo 级：说不出任何量化结果（调用量、成本、成功率）",
    "夸大经历：声称做了多 agent 系统，但讲不清子 agent 间如何通信与容错",
    "对成本完全无概念：不知道自己的系统一次调用花多少钱",
    "对 prompt 注入毫无概念（做过 agent 产品却不知道）",
    "从未用过 tracing / eval 工具，也没有看 trace 排查问题的习惯",
    "把 LangChain 当黑盒吹捧，无法评价其局限",
  ],
  decision: [
    { min: 85, label: "Strong Hire", desc: "核心模块 ≥4.5，无红旗" },
    { min: 70, label: "Hire", desc: "核心模块 ≥4.0，至多 1 个软肋且不在核心模块" },
    { min: 55, label: "Hold（加面）", desc: "分数存疑，需第二轮针对性确认" },
    { min: 0, label: "No Hire", desc: "或命中 ≥2 条红旗直接触发" },
  ],
  questionSets: [
    {
      id: "basic", code: "Q1", title: "基础筛选题（10–15 分钟摸底）", roles: ["agent", "fullstack"], open: true,
      questions: [
        "讲一次 tool call 的完整数据流：从模型输出到工具执行再到结果回填。",
        "temperature 和 top_p 分别控制什么？什么场景用低 temperature？",
        "RAG 的基本链路是什么？检索为什么经常不够准？",
        "SSE 和 WebSocket 的区别？LLM 流式输出为什么普遍用 SSE？",
        "你最近半年在用什么模型？为什么选它？多少钱一次调用？",
      ],
    },
    {
      id: "core", code: "Q2", title: "核心能力题（区分度主要在这里）", roles: ["agent", "fullstack"], open: true,
      questions: [
        "你的 agent 系统里，工具返回错误后模型如何自愈？举一个真实设计。",
        "长任务上下文爆掉怎么办？你实际用过的压缩/外置方案是什么？丢了什么信息，代价如何？",
        "如何评估一个 agent 的好坏？如果只有一周时间，你会建哪几个最小指标？",
        "prompt 注入是什么？讲一次你真实处理（或见过）的注入场景与防线。",
        "多 agent 什么情况下反而不如单 agent？你踩过什么坑？",
        "换新模型上线前，你的验证清单是什么？",
        "用户反馈「答错了」，你的归因流程是什么？",
      ],
    },
    {
      id: "coding", code: "Q3", title: "现场编码题（任选 1–2 道，30–40 分钟）", roles: ["agent", "fullstack"], open: true,
      questions: [
        "[Agent] 徒手写最小 agent loop（伪代码 ≤30 行）：模型可调工具、循环执行直到完成。考察：agent 本质理解，能否脱离框架。",
        "[通用] 实现带重试 + JSON 校验的 LLM 调用封装（指数退避、schema 校验失败重试）。考察：工程健壮性。",
        "[Agent] 设计「发邮件」工具的 tool schema 并解释每个字段设计理由。考察：工具设计原则、错误信息可自愈。",
        "[全栈] 用 fetch 处理 SSE 流并逐段渲染，支持 AbortController 中断。考察：流式前端。",
        "[全栈] 设计「会话-消息」表结构（支持消息分叉/重新生成），写出关键 SQL。考察：数据建模。",
        "[通用] 写一个并发限流器：最多同时 5 个 LLM 请求，超出排队。考察：asyncio / 并发控制。",
      ],
    },
    {
      id: "design", code: "Q4", title: "系统设计题（必做一道，25 分钟，按 8 步框架答）", roles: ["agent", "fullstack"], open: true,
      questions: [
        "设计一个企业知识库问答系统（1000 名员工，10 万份文档，要求权限隔离）。",
        "设计一个 AI 客服系统（要求支持转人工、多轮、可用性 99.9%）。",
        "设计一个类 Cursor 的编程助手（IDE 插件 + 补全 + 对话）。",
        "设计一个 deep research agent（输入一个问题，输出带引用的研究报告）。",
        "每道题通用检查清单：☐ 架构分层清晰 ☐ 模型选型与成本估算有具体数字 ☐ 失败与兜底路径 ☐ 评估与迭代方案 ☐ 安全与合规（权限/注入/审核）",
      ],
    },
  ],
};

/* 重要度分级（① lv1 必学 / ② 未列出=掌握 / ③ lv3 了解即可）
   依据：Agent / AI 全栈岗的面试出现频率 + 清单的模块权重与红旗项。经验判断，按目标 JD 可改。 */
window.APP_DATA.triage = {
  lv1: ["g1a2", "g1a3", "g1a7", "g1a9", "g1a11", "g1b5", "g2c1", "g2c2", "g2c3", "g2c6", "g2c11", "g2d6", "g2d8", "g2e2", "g2e8", "g2f1", "g2f4", "g2g1", "g2g3", "g2h1", "g3a4", "g3a5", "g3b3", "g3b5", "g3b7", "g3c2", "g3c3", "g3f1", "g3f2"],
  lv3: ["g1a8", "g1b6", "g2d2", "g2d3", "g2d4", "g2d7", "g2e7", "g2g7", "g2h5", "g3a8", "g3a9", "g3b9", "g3c6", "g3c7", "g3e3", "g3e4"],
};

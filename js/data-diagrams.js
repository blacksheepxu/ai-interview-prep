/* 可视化注册表 — 📈 archify 交互图表（已 trace 动线模式）+ 🎬 原生交互动画 */
window.APP_DATA = window.APP_DATA || { guides: [] };
window.APP_DATA.diagrams = {
  /* ---- 📈 archify 交互图表 ---- */
  "g2c1": { kind: "diagram", src: "diagrams/agent-loop.html", title: "Agent Loop：感知 → 推理 → 行动 → 观察", desc: "泳道式全流程 + trace 动线演示，可缩放、切主题、按「循环主链/护栏熔断」分视角" },
  "g2c2": { kind: "diagram", src: "diagrams/tool-call.html", title: "一次 Tool Call 的完整数据流", desc: "时序图 + trace 动线：上下文 ↔ 业务代码 ↔ LLM ↔ 工具函数" },
  "g2e8": { kind: "diagram", src: "diagrams/rag-pipeline.html", title: "RAG 全链路：离线入库 + 在线查询", desc: "五阶段数据流 + trace 动线，可按「离线 / 在线 / 权限」分视角查看" },
  "g3b7": { kind: "diagram", src: "diagrams/async-task.html", title: "长耗时任务：受理与执行解耦", desc: "时序图 + trace 动线：202 受理 → 队列 → Worker → 进度查询 → 死信兜底" },
  "g3c2": { kind: "diagram", src: "diagrams/circuit-breaker.html", title: "模型故障降级：熔断器生命周期", desc: "状态机：正常 → 熔断 → 备用 → 完全降级 → 半开试探 → 恢复" },
  /* ---- 🎬 原生交互动画 ---- */
  "g1a1": { kind: "anim", src: "diagrams/anims/kv-cache.html", title: "KV Cache 逐步生成动画", desc: "亲手逐 token 生成：看 K/V 缓存怎么增长、注意力权重怎么分配、每步省了多少计算" },
  "g1a2": { kind: "anim", src: "diagrams/anims/cost-calc.html", title: "Token 成本计算器", desc: "拖动滑块实时试算：DAU、轮次、系统提示大小、缓存折扣……看哪个参数最烧钱" },
  "g2c3": { kind: "anim", src: "diagrams/anims/context-budget.html", title: "上下文预算管理动画", desc: "投喂消息、未治理的大 JSON 和已外置的工具结果，看预算条越过 75% 线后滚动压缩（摘要合并 + 截断外置）怎么触发、释放多少" },
  "g3a4": { kind: "anim", src: "diagrams/anims/sse-stream.html", title: "SSE 流式解析动画", desc: "逐个网络包喂入：亲眼看 buf 攒半截事件、按空行切分、心跳被忽略、逐字渲染" },
  "g3c3": { kind: "anim", src: "diagrams/anims/tool-call-delta.html", title: "tool call 分片拼接动画", desc: "逐 chunk 喂入：两个并行调用的参数分片交错增长，finish_reason 触发解析执行" },
  /* ---- 新增精讲配图 ---- */
  "g2d6": { kind: "diagram", src: "diagrams/mcp-handshake.html", title: "MCP 握手与工具调用的完整旅程", desc: "时序图 + trace 动线：initialize → tools/list → 转 function calling → tools/call 回填" },
  "g2c7": { kind: "diagram", src: "diagrams/hitl.html", title: "HITL：危险工具审批的生命周期", desc: "状态机：拦截 → checkpoint 挂起 → 批准/拒绝 → 恢复执行，拒绝也是有效输入" },
};

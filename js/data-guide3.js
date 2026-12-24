/* 复习指南 ③ · AI 全栈工程 — 结构化数据 */
window.APP_DATA = window.APP_DATA || { guides: [] };
window.APP_DATA.guides.push({
  id: "g3",
  icon: "🌐",
  accent: "#059669",
  title: "复习指南 ③ · AI 全栈工程",
  tagline: "AI 全栈岗全模块 — 核心差异点是「流式链路」（A/B/C 反复出现）；前置：指南① 全读，指南② 教程通读",
  modules: [
    {
      id: "g3a", code: "A", title: "前端",
      points: [
        {
          id: "g3a1", code: "A1", title: "React 核心",
          oneliner: "函数组件 + hooks；AI 应用前端的特殊点是「消息流状态」和「频繁局部更新」。",
          essentials: [
            "hooks 陷阱（必被问）：useEffect 依赖数组漏项导致闭包过期值；流式更新高频 setState 要合并/节流；列表渲染 key 用稳定 ID 不用 index",
            "性能：长消息列表虚拟化（react-window / TanStack Virtual）、重渲染隔离（markdown 块 memo，只重渲正在生成的最后一条）",
          ],
        },
        {
          id: "g3a2", code: "A2", title: "Next.js / 框架",
          oneliner: "App Router 的 RSC 概念（服务端组件不参与交互、减少客户端 bundle）；API Routes / Route Handlers 做后端；Vue3/Nuxt 能否迁移上手也要认。",
        },
        {
          id: "g3a3", code: "A3", title: "TypeScript",
          oneliner: "AI 场景高频类型——SSE 事件的 union type、zod schema 与类型同源；泛型、类型收窄、工具类型（Pick/Omit/infer）。",
        },
        {
          id: "g3a4", code: "A4", title: "流式 UI",
          oneliner: "用 fetch + ReadableStream 逐块读响应，按 SSE 格式切分事件、增量更新 state，AbortController 实现「停止生成」。",
          essentials: [
            "**为什么用 fetch 而不是 EventSource？** EventSource 只支持 GET、不能带 body/自定义 header（如 Authorization）",
            "**为什么自己维护 buf？** 网络分块边界和 SSE 事件边界不对齐，半截 JSON 直接 parse 会炸",
            "`decode(value, {stream: true})`：一个中文字符 3 字节可能被切在两个 chunk 里",
            "abort 后：前端保留已生成文本、标记消息为「已中断」、后端收到断连要**停止继续调用 LLM**（否则钱照烧）",
          ],
          followups: [
            { q: "「点停止时前后端各发生什么」标准答案？", a: "前端 AbortController 中断 fetch、保留部分内容；后端检测到连接断开（res.close 事件）→ 取消对上游 LLM 的请求（AbortSignal 透传）→ 已产生 token 照常计量入库。**漏答「后端要取消上游调用」是最常见失分点。**" },
          ],
          tutorial: {
            code: "3-1", title: "前端消费 SSE 流", tag: "必背代码",
            blocks: [
              { t: "code", lang: "tsx", x: "async function streamChat(prompt: string, onDelta: (t: string) => void) {\n  const ctrl = new AbortController();          // \"停止生成\"的开关\n  const res = await fetch(\"/api/chat\", {\n    method: \"POST\",\n    headers: { \"Content-Type\": \"application/json\" },\n    body: JSON.stringify({ prompt }),\n    signal: ctrl.signal,\n  });\n  const reader = res.body!.getReader();\n  const decoder = new TextDecoder();\n  let buf = \"\";\n  while (true) {\n    const { done, value } = await reader.read();\n    if (done) break;\n    buf += decoder.decode(value, { stream: true });  // stream:true 处理多字节中文被切断\n    const events = buf.split(\"\\n\\n\");                // SSE 以空行分隔事件\n    buf = events.pop()!;                             // 最后一段可能不完整，留下轮\n    for (const ev of events) {\n      for (const line of ev.split(\"\\n\")) {\n        if (line.startsWith(\"data: \")) {\n          const payload = JSON.parse(line.slice(6));\n          if (payload.type === \"delta\") onDelta(payload.text);\n          if (payload.type === \"tool_call\") setToolStatus(payload);  // 过程可视化\n          if (payload.type === \"done\") return;\n        }\n      }\n    }\n  }\n}\n// 停止按钮：ctrl.abort() → fetch 抛 AbortError → 前端保留已生成内容 → 通知后端中断" },
            ],
          },
        },
        {
          id: "g3a5", code: "A5", title: "Chat UI 工程化",
          oneliner: "长会话虚拟列表 + 安全渲染 markdown（XSS 重灾区）+ 消息交互（重新生成分叉、复制、编辑重发）。",
          essentials: [
            "**虚拟列表**：几千条消息不能全渲染；难点是「高度不定 + 流式时高度变化」的滚动锚定（用户看历史时不要自动滚，靠近底部时跟随新 token 滚动）",
            "**安全渲染 markdown（重灾区）**：LLM 输出是不可信输入，`dangerouslySetInnerHTML` 直接渲染 = XSS。正确姿势：react-markdown / marked + **DOMPurify 消毒**，代码高亮库选默认转义的方案；链接加 `rel=\"noopener noreferrer\"`，禁 javascript: 协议",
            "消息交互：重新生成（分叉）、复制、编辑重发、LaTeX/表格/代码块渲染",
            "附件：图片粘贴压缩后再传、PDF 分页预览、上传进度与失败重试",
          ],
        },
        {
          id: "g3a6", code: "A6", title: "Agent 过程可视化",
          oneliner: "工具调用渲染成卡片（参数摘要 + 执行状态），思考过程默认折叠，需审批的调用弹确认框，长任务显示步骤 checklist 而非无限转圈。",
          essentials: [
            "工具调用卡片：工具名 + 参数摘要 + 执行状态（pending/success/error）+ 可展开看结果",
            "思考/过程内容默认折叠（用户要的是答案不是流水账），出错时展开供排查",
            "人工审批：说明将执行什么、影响范围，批准/拒绝后继续——对应指南② C7 的 HITL",
            "进度：长任务显示步骤 checklist（对应 plan）",
          ],
        },
        {
          id: "g3a7", code: "A7", title: "状态管理",
          oneliner: "**服务端状态**（会话列表、历史消息 → TanStack Query，缓存+重取）与**客户端状态**（输入框草稿、UI 开关 → Zustand）分开管理。",
          essentials: [
            "流式消息的状态机：`idle → sending → streaming → done | aborted | error`，UI 按状态渲染（发送中禁用输入、错误可重试）——把这个状态机说清楚是加分项",
          ],
        },
        {
          id: "g3a8", code: "A8", title: "多模态交互",
          oneliner: "录音用 MediaRecorder + 权限处理；大文件分片上传/断点续传；图片粘贴时 canvas 压缩。",
        },
        {
          id: "g3a9", code: "A9", title: "基础体验",
          oneliner: "暗色模式（CSS 变量方案）、移动端（虚拟键盘弹起遮挡输入框的处理）、i18n、可访问性。",
        },
        {
          id: "g3a10", code: "A10", title: "前端安全",
          oneliner: "markdown 渲染 XSS（见 A5）+ CSP 策略 + **LLM API key 绝不能出现在前端代码**——前端只调自己的后端，key 放服务端环境变量。",
        },
      ],
    },
    {
      id: "g3b", code: "B", title: "后端",
      points: [
        {
          id: "g3b1", code: "B1", title: "语言与框架",
          oneliner: "Node.js：NestJS（大项目结构化）或 Fastify/Hono（轻量高性能）；Python：FastAPI（原生 async + pydantic）；Go 是加分项。两个都会更稳。",
        },
        {
          id: "g3b2", code: "B2", title: "API 设计",
          oneliner: "统一错误结构 `{code, message, requestId}`、版本化（/v1/）、幂等键 header、OpenAPI 文档生成、消息列表用游标分页（created_at+id 游标，不用 offset）。",
        },
        {
          id: "g3b3", code: "B3", title: "流式后端链路",
          oneliner: "后端收到对话请求 → 转发 LLM 流式 API → 边收边解析边转发给前端 → 连接断开时取消上游 → 全程计量。",
          essentials: [
            "三个响应头缺一不可（Content-Type / Cache-Control / Connection）；某些反向代理（Nginx）要配 `proxy_buffering off` 才能真正流起来（高频实战坑）",
            "`req.on(\"close\") → abort` 是**成本安全带**：不挂的话用户关页面，LLM 照样生成完毕照常计费",
            "心跳：长思考期间没有任何事件，代理/客户端可能超时断连 → 定时写 SSE 注释行 `: ping\\n\\n`",
            "断线恢复：前端重连后带 `last_message_id`，服务端把已生成部分从库里返回再续传（或简单方案：整条消息重拉）",
          ],
          tutorial: {
            code: "3-2", title: "Node.js 流式代理", tag: "必背骨架",
            blocks: [
              { t: "code", lang: "js", x: "app.post(\"/api/chat\", auth, async (req, res) => {\n  res.setHeader(\"Content-Type\", \"text/event-stream\");\n  res.setHeader(\"Cache-Control\", \"no-cache\");\n  res.setHeader(\"Connection\", \"keep-alive\");\n  res.flushHeaders();\n\n  const upstream = new AbortController();\n  req.on(\"close\", () => upstream.abort());      // 用户断开 → 取消 LLM，止血省钱\n\n  let usage = { input: 0, output: 0 };\n  try {\n    const stream = await llm.chat.stream({ messages: buildCtx(req), signal: upstream.signal });\n    for await (const ev of stream) {\n      if (ev.usage) usage = ev.usage;                        // 计量\n      res.write(`data: ${JSON.stringify({ type: \"delta\", text: ev.delta })}\\n\\n`);\n    }\n    res.write(`data: ${JSON.stringify({ type: \"done\", usage })}\\n\\n`);\n    await saveMessage(req, usage);                            // 异步落库别阻塞流\n  } catch (e) {\n    res.write(`data: ${JSON.stringify({ type: \"error\", message: \"生成失败，请重试\" })}\\n\\n`);\n  } finally {\n    res.end();\n  }\n});" },
            ],
          },
        },
        {
          id: "g3b4", code: "B4", title: "认证授权",
          oneliner: "对话接口 JWT/session 鉴权 + 会话归属校验（user 只能读自己的 conversation_id——**越权访问是最常见漏洞**）。",
          essentials: [
            "API key 体系：面向开发者产品要支持 key 生成/轮换/权限范围/用量统计",
            "多租户：所有数据模型带 tenant_id，所有查询强制 scope（配合指南② E9 的检索权限过滤）",
          ],
        },
        {
          id: "g3b5", code: "B5", title: "数据库设计（会话-消息表）",
          oneliner: "树形消息表（parent_id + variant）天然支持「重新生成/分叉」；content 用 JSONB 统一多形态消息；usage 每条落库支撑计费。",
          essentials: [
            "**树形而非线性**：`parent_id` 让「重新生成」变成插入兄弟节点（同 parent，variant+1），历史版本不丢；消息链 = 从叶子沿 parent 回溯到根",
            "`content` 用 JSONB：纯文本、工具调用、多模态附件结构不同，JSONB 免得为每种消息建一张表；GIN 索引支持按内容检索",
            "`usage` 每条落库：月度账单、按用户计费、异常用量检测全靠它",
            "长会话加载：游标分页（`WHERE conversation_id=? AND created_at < ? ORDER BY created_at DESC LIMIT 50`）",
          ],
          tutorial: {
            code: "3-3", title: "会话-消息表设计", tag: "现场题原题 · 支持分叉/重新生成",
            blocks: [
              { t: "code", lang: "sql", x: "CREATE TABLE conversations (\n  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),\n  user_id     UUID NOT NULL REFERENCES users(id),\n  title       TEXT,\n  created_at  TIMESTAMPTZ DEFAULT now()\n);\n\nCREATE TABLE messages (\n  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),\n  conversation_id UUID NOT NULL REFERENCES conversations(id),\n  parent_id       UUID REFERENCES messages(id),   -- 指向上一条消息，形成树\n  role            TEXT NOT NULL,                  -- user / assistant / tool\n  content         JSONB NOT NULL,                 -- 文本/工具调用/多模态统一结构\n  variant         INT  NOT NULL DEFAULT 0,        -- 同一 parent 下第几个版本\n  model           TEXT,                           -- 溯源：哪次调用生成的\n  usage           JSONB,                          -- token 计量，计费对账用\n  status          TEXT DEFAULT 'done',            -- streaming/done/aborted/error\n  created_at      TIMESTAMPTZ DEFAULT now()\n);\nCREATE INDEX idx_msg_tree ON messages(conversation_id, parent_id, variant);\nCREATE INDEX idx_msg_time ON messages(conversation_id, created_at);" },
            ],
          },
        },
        {
          id: "g3b6", code: "B6", title: "缓存",
          oneliner: "会话上下文 Redis 缓存（避免每轮重建历史全查库）；限流计数器（INCR + EXPIRE）；注意缓存失效一致性。",
        },
        {
          id: "g3b7", code: "B7", title: "异步任务设计",
          oneliner: "把 HTTP 请求和任务执行解耦，请求只负责「受理」：POST 立即返回 202 + task_id，Worker 消费队列，前端轮询或订阅进度。",
          essentials: [
            "**必答细节**：任务状态机 `queued → running → done | failed | dead`；幂等（同一文件重复提交返回同一 task）；断点续跑（切分后逐块向量化，记录已完成的块）；死信队列 + 告警",
          ],
          tutorial: {
            code: "3-4", title: "长耗时任务链路设计", tag: "「10 分钟文档解析怎么设计」标准答案",
            blocks: [
              { t: "flow", x: [
                { x: "POST /documents", note: "校验 + 存对象存储(OSS/S3) + 生成 task_id" },
                { x: "立即返回 202 {task_id}", note: "HTTP 绝不挂着等" },
                { x: "任务消息推入队列（BullMQ / Celery）" },
                { x: "Worker 池领任务 → 解析/切分/向量化（分钟级）" },
                { x: "进度实时写 Redis", note: "task_id → {status, progress}" },
                { x: "失败处理", note: "自动重试 N 次(退避) → 进死信队列人工介入" },
                { x: "前端轮询 GET /tasks/{id} 或 SSE/WebSocket 订阅 → 完成后刷新" },
              ] },
            ],
          },
        },
        {
          id: "g3b8", code: "B8", title: "高并发设计",
          oneliner: "无状态服务水平扩展（状态全在 DB/Redis）；LLM 上游是瓶颈方，出口并发要用 Semaphore/连接池限制；熔断降级（上游故障时排队/限流而非全部超时打爆）。",
        },
        {
          id: "g3b9", code: "B9", title: "事件驱动",
          oneliner: "第三方 webhook 必须幂等（按事件 ID 去重）、快速返回 200（重活丢队列）。",
        },
      ],
    },
    {
      id: "g3c", code: "C", title: "AI 集成层",
      points: [
        {
          id: "g3c1", code: "C1", title: "多模型统一网关",
          oneliner: "业务代码只面向「统一的消息格式」，网关层适配各家 API 差异（请求/响应/流式协议/错误码归一化），可基于 LiteLLM/OneAPI 或自建薄适配层。",
          essentials: [
            "适配的脏活：各家的 tool call 事件格式不同、usage 字段位置不同、错误码体系不同",
            "网关附加职责：鉴权、按 key 限流、计量计费、日志、模型路由（见 C2）、故障切换",
            "自建 vs 现成：量小用 LiteLLM；有特殊路由/计费需求自建薄层（本质就是适配器模式）",
          ],
        },
        {
          id: "g3c2", code: "C2", title: "模型路由与降级",
          oneliner: "路由 = 按任务特征选模型（规则/分类器/置信度升级）；降级 = 主模型故障时的自动切换链，用户无感。",
          essentials: [
            "切换时的兼容性——不同模型行为有差异，prompt 和解析层要对多模型做兼容测试；故障期间在响应 header 打标（用了哪个模型）便于事后分析",
          ],
          followups: [
            { q: "「主模型故障 10 分钟用户看到什么」标准答案？", a: "错误检测(连续失败/超时率) → 熔断器打开 → 流量切到备用模型(能力相近) → 备用也没有 → 降级模式：排队 + 提示「当前繁忙」+ 只保留核心功能 → 恢复探测 → 半开试探 → 关闭熔断。" },
          ],
          flow: { x: [
            "错误检测：连续失败 / 超时率超阈值",
            "熔断器打开：流量切到备用模型（能力相近）",
            "备用也没有 → 降级模式：排队 + 提示「当前繁忙」+ 只保留核心功能",
            "恢复探测：半开试探少量流量",
            "关闭熔断，恢复正常",
          ] },
        },
        {
          id: "g3c3", code: "C3", title: "流式协议细节（tool call 分片拼接）",
          oneliner: "流式模式下 tool_calls 的 arguments 按 index 分片到达，要在内存拼接，收到 finish_reason 才完整解析并执行；期间前端只显示「正在调用工具…」占位。",
          essentials: [
            "**不要**把半截参数流式渲染给用户（会闪现乱码）",
            "拼接完成前前端显示「正在调用 get_weather…」的占位卡片",
          ],
          tutorial: {
            code: "3-5", title: "tool call 增量分片拼接", tag: "全栈岗最细节的考点",
            blocks: [
              { t: "p", x: "流式模式下，工具调用不是一次性到达，而是按 index 分片的 delta：" },
              { t: "code", lang: "text", x: "chunk1: tool_calls[0] {index:0, id:\"call_1\", name:\"get_weather\", arguments:\"\"}\nchunk2: tool_calls[0] {index:0, arguments:\"{\\\"ci\"}\nchunk3: tool_calls[0] {index:0, arguments:\"ty\\\": \\\"上海\\\"}\"}\nchunk4: (可能有 index:1 的第二个并行调用…)" },
              { t: "code", lang: "js", x: "const pending = new Map();   // index → {id, name, argumentsBuf}\nfor (const tc of delta.tool_calls ?? []) {\n  const cur = pending.get(tc.index) ?? { id: tc.id, name: tc.function?.name, buf: \"\" };\n  cur.id   ??= tc.id;\n  cur.name ??= tc.function?.name;\n  cur.buf  += tc.function?.arguments ?? \"\";\n  pending.set(tc.index, cur);\n}\n// 收到 finish_reason === \"tool_calls\" 时：\nfor (const [, t] of pending) {\n  const args = safeJsonParse(t.buf);        // 可能非法 → 回传错误让模型重试\n  results.push(await execute(t.name, args));\n}" },
            ],
          },
        },
        {
          id: "g3c4", code: "C4", title: "Token 计量与计费",
          oneliner: "流式响应的 usage 通常在最后一个 chunk；工具调用轮次多，成本 = 所有轮次 token 累加，**按任务而非按请求计量**。",
          essentials: [
            "有的 API 要 `stream_options: {\"include_usage\": true}` 才返回 usage",
            "计费/配额：用户维度余额/配额表 + 预扣（任务开始冻结预估额度，结束按实际结算）；预算熔断（余额不足直接拒绝，别先烧钱后催缴）",
            "防刷：按用户+IP 限流、异常用量告警（突然 10 倍用量可能是攻击或 bug）",
          ],
        },
        {
          id: "g3c5", code: "C5", title: "Caching 工程接入",
          oneliner: "把稳定内容（系统提示、工具 schema、历史前缀）放在请求最前面才能命中缓存——**缓存是前缀匹配**，所以 prompt 结构要「稳定的在前，易变的在后」，这直接影响 prompt 组织方式。",
        },
        {
          id: "g3c6", code: "C6", title: "语音链路",
          oneliner: "ASR（Whisper 本地/云服务，或 Paraformer 类中文优化）→ LLM → TTS（流式合成，边生成边播，首包延迟是体验关键）；实时语音走 WebRTC + 端点检测(VAD)打断处理。",
        },
        {
          id: "g3c7", code: "C7", title: "图像 / 视频生成集成",
          oneliner: "生成 API 是异步任务（提交 → 轮询/webhook → 取结果 URL）；URL 是临时的要转存对象存储；分辨率/张数与计费挂钩，要预检用户配额。",
        },
        {
          id: "g3c8", code: "C8", title: "内容安全与合规（国内重点）",
          oneliner: "输入输出双向审核（云厂商审核 API 或自建敏感词）→ 命中即拦截并记录；日志留存 ≥ 6 个月（网安法要求）；生成式 AI 服务要算法备案。",
          essentials: [
            "面试提到「备案意识」即可，细节说明你知道边界在哪",
          ],
        },
      ],
    },
    {
      id: "g3d", code: "D", title: "数据与 RAG 工程（全栈视角）",
      points: [
        {
          id: "g3d1", code: "D1", title: "数据管道",
          oneliner: "可靠性三件套——幂等（按文件 hash 跳过已处理）、断点续跑（块级进度记录）、失败重补（死信队列）；解析/切分/向量化/入库各步骤独立可重跑。",
        },
        {
          id: "g3d2", code: "D2", title: "文件处理",
          oneliner: "直传对象存储用**预签名 URL**（文件流不过自己服务器，省带宽省内存）；大文件服务端处理用流式（别一次性读进内存）。",
        },
        {
          id: "g3d3", code: "D3", title: "向量库运维",
          oneliner: "pgvector HNSW 参数（m、ef_construction/ef_search）平衡召回与速度；内存估算 = 向量数 × 维度 × 4B × 索引系数（≈2）；备份 = 普通 PG 备份，索引可重建。",
        },
        {
          id: "g3d4", code: "D4", title: "Embedding 服务化",
          oneliner: "批量接口（一次几百条比逐条快一个量级）；入库任务队列化；模型升级 = 新索引双写 → 灰度切读 → 下旧索引（蓝绿）。",
          essentials: [
            "追问「10 万份文档要重建索引，怎么不停服、可断点续跑？」→ 双写新索引 + 按文档 ID 记录进度 + 失败重补 + 灰度切读",
          ],
        },
      ],
    },
    {
      id: "g3e", code: "E", title: "部署、运维与成本",
      points: [
        {
          id: "g3e1", code: "E1", title: "容器化",
          oneliner: "Docker 多阶段构建（builder 装依赖 → runtime 只拷产物，镜像从 1GB 缩到 200MB）；K8s 最小集：Deployment + HPA + Service/Ingress。",
          essentials: [
            "依赖锁文件进镜像层缓存加速构建",
            "LLM 服务特殊性：**长连接多**（SSE/WebSocket），HPA 和负载均衡要考虑连接数指标而非纯 CPU",
          ],
        },
        {
          id: "g3e2", code: "E2", title: "CI/CD",
          oneliner: "PR → lint/test → 构建 → 部署 staging → 验收 → 灰度生产；LLM 应用特有：**部署前跑 eval 集**（对应指南② F7 回归门禁）。",
        },
        {
          id: "g3e3", code: "E3", title: "云服务",
          oneliner: "Vercel / 云函数、VPC、对象存储（S3/OSS）、CDN。",
        },
        {
          id: "g3e4", code: "E4", title: "自托管推理（加分项）",
          oneliner: "vLLM / SGLang / Ollama；GPU 选型的关键是**推理过程**：权重显存 → KV cache → 并发 → batching → 对比云 API。",
          essentials: [
            "提到 vLLM 的 PagedAttention（KV cache 分页管理，显存碎片大幅减少）是加分项",
            "面试要点：数字可以是数量级，但推理过程必须完整",
          ],
          tutorial: {
            code: "3-6", title: "GPU 选型估算", tag: "「QPS 10 的 7B 模型要什么 GPU」标准思考过程",
            blocks: [
              { t: "code", x: "第 1 步：权重显存\n  7B 参数 × 2 字节（FP16）= 14GB；4bit 量化 ≈ 4GB\n\n第 2 步：需要多少并发（Little 定律）\n  QPS 10、平均输出 500 token、单路解码约 30~40 token/s\n  → 每个请求约 13~17 秒 → 平均在途请求 = 10 × 15 ≈ 150 路并发\n\n第 3 步：KV cache 显存（随「并发 × 上下文」线性膨胀）\n  每 token ≈ 128KB（32 层 · 8 个 KV 头 · head_dim 128 · FP16；无 GQA 的模型是 512KB）\n  150 路 × 平均 2K 上下文 = 30 万 token × 128KB ≈ 40GB\n  → 合计 14 + 40 + 运行开销 ≈ 56GB：KV cache 接近权重的 3 倍\n\n第 4 步：吞吐\n  聚合需求 = 10 × 500 = 5000 token/s\n  每一步解码都要读一遍全部权重 + 全部在途请求的 KV cache（所以 decode 受显存带宽限制）\n  单张 24GB 卡批量解码约 1000~2000 token/s（上下文越长越低）\n  → 显存与吞吐取大者：约 4~5 张 24GB 卡，或 1 张 80GB 的 H100（数量级估算，以实测为准）\n\n第 5 步：别忘了对比云端 API\n  自托管的价值 = 数据私有 + 长期量大成本更低 + 可微调；\n  调用频次低或波动大 → 云 API 更划算" },
            ],
          },
        },
        {
          id: "g3e5", code: "E5", title: "监控告警",
          oneliner: "Prometheus+Grafana（QPS/P95/错误率）+ Loki/ELK（日志）+ Sentry（前端与异常堆栈）；LLM 专项看板：token 消耗趋势、单任务成本分布、各模型调用量占比、熔断/降级触发次数。",
        },
        {
          id: "g3e6", code: "E6", title: "成本管理",
          oneliner: "预算告警（日消耗超阈值通知）→ 异常检测（某用户成本突增 → 可能 bug 死循环在烧钱——agent 产品的真实高频事故）→ 硬熔断。",
        },
        {
          id: "g3e7", code: "E7", title: "安全",
          oneliner: "密钥进 KMS/Vault 或环境变量，**代码仓库里永不出现明文 key**（加 pre-commit 扫描）；对外接口一律 rate limit；审计日志。",
        },
      ],
    },
    {
      id: "g3f", code: "F", title: "系统设计与软技能",
      points: [
        {
          id: "g3f1", code: "F1", title: "系统设计 8 步答题框架",
          oneliner: "任何设计题都套：澄清需求 → 顶层架构 → 核心流程与兜底 → 模型选型 → 数据设计 → 评估与迭代 → 容量成本 → 风险清单。",
          essentials: [
            "第 6 步「评估与迭代」90% 候选人漏掉，讲了就领先",
          ],
          tutorial: {
            code: "3-7", title: "8 步框架（任何题都套）", tag: "每题约 25 分钟",
            blocks: [
              { t: "flow", x: [
                { x: "澄清需求（2min）", note: "用户规模? 核心场景? 延迟要求? 预算? 准确率要求?" },
                { x: "顶层架构（3min）", note: "客户端 → 网关 → 业务服务 → agent/编排层 → 模型层 → 数据层" },
                { x: "核心流程（5min）", note: "主链路逐 token 讲一遍 + 每个环节的失败兜底" },
                { x: "模型选型（3min）", note: "分层路由 + 成本对比数字" },
                { x: "数据设计（3min）", note: "会话/消息/文档/向量，引用教程 3-3" },
                { x: "评估与迭代（3min）", note: "建 eval 集 + 指标 + bad case 闭环 ← 90% 候选人漏掉" },
                { x: "容量与成本（2min）", note: "给公式和数字" },
                { x: "风险清单（2min）", note: "注入/幻觉/成本失控/延迟，各配缓解措施" },
              ] },
            ],
          },
        },
        {
          id: "g3f2", code: "F2", title: "四道设计题破题要点",
          oneliner: "每题准备「架构草图 + 3 个关键决策 + 1 个风险」。",
          essentials: [
            "**① 企业知识库问答（10 万文档，权限隔离）**：检索时元数据权限过滤（安全前提）；父子块 + 混合检索 + rerank；无权限内容宁可答「无权限」不可泄漏。风险：跨租户泄漏 = 最高优先级安全项",
            "**② AI 客服（转人工，99.9%）**：意图路由（简单 FAQ 走 RAG，复杂/情绪激动提前转人工）；「转人工」是一等工具（模型可主动调用 + 规则强转双通道）；降级链主模型→备模型→FAQ 缓存。可用性：99.9% 靠降级设计而非祈祷主模型不挂",
            "**③ 类 Cursor 编程助手**：补全用小模型（延迟 <300ms 才有用）与对话用大模型分离；代码上下文构建（当前文件 + 相关文件检索 + 语法树裁剪）；生成结果沙箱验证（能编译/测试通过才算好）。风险：suggestions 注入（代码里藏恶意指令）",
            "**④ Deep Research Agent**：规划-并行子检索-汇总三层（对应指南② C6 上下文隔离收益的典型场景）；每个结论必须带引用；步数/成本预算硬上限。风险：子 agent 返回结论失真 → 要求带证据；死循环烧钱 → 预算熔断",
          ],
        },
        {
          id: "g3f3", code: "F3", title: "容量与成本估算（公式卡）",
          oneliner: "面试时**主动给数字**（哪怕是数量级）——这一句话的价值超过十分钟空谈。",
          essentials: [
            "`QPS ≈ DAU × 日均请求 ÷ 86400 × 峰值系数(3~5)`",
            "`月输入/输出token = DAU × 会话数/日 × Σ每轮输入(含重发历史)/输出 × 30`",
            "`月成本 = (月输入token × 输入单价 + 月输出token × 输出单价) ÷ 10⁶`",
            "开缓存时输入拆三档：`命中 × 读价 + 写入缓存 × 写价 + 其余 × 原价`（主流读价约 1 折、写入 125%）",
            "`月成本 × (1 + 20~30%)`：rerank / embedding / 审核等周边成本（经验值，按业务实测）",
            "`GPU：显存 = 权重 + KV cache×并发；吞吐 = 单路速度 × batch 效率`",
            "示例话术：「假设 10 万 DAU、人均 5 轮、每轮 3K token，月消耗约 450 亿 token；按输入:输出 = 5:1、输入 ¥8/M、输出 ¥32/M 算，约 ¥54 万/月」",
          ],
        },
        {
          id: "g3f4", code: "F4", title: "产品思维 / 跨端协作 / 判断力",
          oneliner: "MVP 裁剪案例准备一个；接口契约先行；准备一个「决定不跟进」的案例——比「我什么都学」更有说服力。",
          essentials: [
            "产品思维：MVP 裁剪案例（先砍了什么功能才上线的）；数据驱动（上线后看什么指标决定下一步）",
            "跨端协作：接口契约先行（OpenAPI/事件协议）、流式协议联调经验、给移动端的降级方案（SSE 不可用时轮询）",
            "判断力：「决定不跟进」案例（热度高但不适合自己场景，说清判断依据：维护成本/成熟度/收益估算）",
          ],
        },
      ],
    },
  ],
  selftest: [
    "讲清「一个 token 从模型到屏幕」的全链路（含心跳、断连、计量）",
    "前端 SSE 消费代码：buf 为什么必须自己维护？EventSource 为什么不够用？",
    "点「停止生成」后前后端各发生什么？（漏「后端取消上游」必扣分）",
    "会话-消息表：树形结构怎么支持重新生成？usage 字段为什么每条都要存？",
    "10 分钟长任务的完整异步链路（202 + 队列 + 状态机 + 死信）",
    "tool call 增量分片怎么拼？拼接期间前端显示什么？",
    "主模型故障 10 分钟的降级链",
    "GPU 估算的推理过程（权重→KV cache→batching→对比云 API）",
    "系统设计 8 步框架 + 至少一道题的完整讲稿",
    "容量估算公式卡，能给出一组自洽的数字",
  ],
});

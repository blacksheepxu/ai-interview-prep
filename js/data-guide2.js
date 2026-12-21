/* 复习指南 ② · Agent 工程 — 结构化数据 */
window.APP_DATA = window.APP_DATA || { guides: [] };
window.APP_DATA.guides.push({
  id: "g2",
  icon: "🤖",
  accent: "#7c3aed",
  title: "复习指南 ② · Agent 工程",
  tagline: "Agent 工程师岗的核心（模块 C 权重 30%）— 前置：先读完指南①",
  modules: [
    {
      id: "g2c", code: "C", title: "Agent 核心架构", note: "⭐ 核心重点",
      points: [
        {
          id: "g2c1", code: "C1", title: "Agent Loop 本质", star: true,
          oneliner: "agent = 「LLM 在循环里反复调用工具直到任务完成」；和 chatbot 的区别是自主决策调用什么工具、循环多少次，和固定 workflow 的区别是路径由模型现场决定。",
          essentials: [
            "循环四步：①把当前上下文发给模型 → ②模型输出「我要调工具 X」或「任务完成，最终回答」→ ③执行工具，把结果回填上下文 → ④回到①",
            "什么时候该用固定 workflow 而不是自由 agent：流程确定、步骤可枚举、对延迟/成本敏感 → 用编排好的 pipeline（每步一次 LLM 调用），只在需要「现场判断」的环节放开自由循环",
            "面试金句：**「agent 的自由度是产品决策，不是技术炫技——自由度越高，成本、延迟、风险都越高。」**",
          ],
          followups: [
            { q: "agent 和带工具的 chatbot 区别？", a: "chatbot：一次调用，用户主导每一步；agent：模型自主规划多步调用链，用户只给目标。本质区别是**控制流的归属**。" },
          ],
          tutorial: {
            code: "2-1", title: "徒手写最小 Agent Loop", tag: "必背 · 现场编码题原题",
            blocks: [
              { t: "p", x: "不用任何框架，一个完整的 agent loop 核心就 30 行。理解了这段代码，LangChain 之类的框架对你来说只是「这段代码 + 工程周边」。" },
              { t: "code", lang: "python", x: "import json\n\n# 1. 用 JSON Schema 声明工具（这段文字是写给\"模型\"看的说明书）\nTOOLS_SPEC = [{\n    \"type\": \"function\",\n    \"function\": {\n        \"name\": \"get_weather\",\n        \"description\": \"查询中国城市当前天气。当用户询问天气时使用。\",\n        \"parameters\": {\n            \"type\": \"object\",\n            \"properties\": {\"city\": {\"type\": \"string\", \"description\": \"中文城市名，如'上海'\"}},\n            \"required\": [\"city\"],\n        },\n    },\n}]\n\n# 2. 工具的真实实现（模型不执行它，只是\"点菜\"）\ndef get_weather(city: str) -> str:\n    return json.dumps({\"city\": city, \"temp\": \"26°C\", \"cond\": \"晴\"}, ensure_ascii=False)\n\nTOOLBOX = {\"get_weather\": get_weather}\n\n# 3. 循环本体\ndef run_agent(user_input: str, max_steps: int = 20):\n    messages = [{\"role\": \"user\", \"content\": user_input}]\n    for _ in range(max_steps):                          # 步数上限防死循环\n        resp = llm_create(messages, tools=TOOLS_SPEC)   # 任意兼容 SDK\n        msg = resp.choices[0].message\n        messages.append(msg)                            # 模型的这条消息必须先入列\n        if not msg.tool_calls:                          # 没有工具调用 => 最终回答\n            return msg.content\n        for tc in msg.tool_calls:                       # 可能要求并行调多个工具\n            fn = TOOLBOX[tc.function.name]\n            result = fn(**json.loads(tc.function.arguments))\n            messages.append({                           # 结果回填，id 必须对应\n                \"role\": \"tool\",\n                \"tool_call_id\": tc.id,\n                \"content\": result,\n            })\n    return \"达到步数上限，任务中止\"" },
              { t: "h", x: "逐行可考点（背这 6 条）" },
              { t: "list", x: [
                "`TOOLS_SPEC` 的 description 是给模型看的，决定模型会不会「想到」用它（见教程 2-2）",
                "模型输出的 `tool_calls` 只是**意图**（名字+JSON 参数），执行永远发生在你的代码里",
                "`arguments` 是字符串，要 `json.loads`；模型可能给非法 JSON → 生产代码要 try/except 并把错误回传让模型重试",
                "工具结果用 `role: \"tool\"` + `tool_call_id` 对应回填，漏了或 id 错配 API 会直接报错",
                "`max_steps` 是安全带：防死循环烧钱",
                "没有 tool_calls 的那条消息就是最终回答，退出循环",
              ] },
            ],
          },
        },
        {
          id: "g2c2", code: "C2", title: "Function Calling 机制细节", star: true,
          oneliner: "工具列表以 JSON Schema 随请求发给模型；模型在需要时输出结构化的「调用意图」；你的代码执行后把结果以 tool 消息回填，进入下一轮。",
          essentials: [
            "**并行工具调用**：模型一次输出多个 tool_calls，可并发执行后统一回填",
            "**强制工具**：`tool_choice` 可强制指定必须调某工具（如强制走检索）",
            "流式场景：tool_calls 的 arguments 是**分片到达**的，要在内存里按 index 拼接，结束后才能解析（全栈岗重点，见指南③ 教程 3-5）",
          ],
          followups: [
            { q: "模型真的在执行工具吗？", a: "不是。模型只输出文本形式的调用意图；执行方是你。所谓「agent 会用工具」其实是「模型会表达意图 + 你实现了执行」。" },
          ],
          flow: { x: [
            "请求：messages + tools（schema 列表）",
            "模型推理：判断是否需要工具",
            "模型输出：tool_calls=[{id, name, arguments(JSON字符串)}] —— 只是意图",
            "你的代码：解析 arguments → 执行本地函数 → 拿到结果",
            "回填：{role:\"tool\", tool_call_id, content:结果}",
            "下一轮请求：模型看到工具结果 → 决定继续调工具 or 输出最终回答",
          ] },
          tutorial: {
            code: "2-2", title: "工具设计原则", tag: "资深分水岭 · 必考",
            blocks: [
              { t: "note", x: "核心认知：工具的 name/description/参数描述是写给模型看的「API 文档」。模型选错工具、填错参数，90% 是设计问题，不是模型问题。" },
              { t: "table", head: ["维度", "差的设计", "好的设计"], rows: [
                ["命名", "`run`、`do2`", "动词+名词+命名空间：`github_create_issue`"],
                ["description", "「发送邮件」", "「给指定收件人发送邮件。当用户明确要求发送邮件时使用；只是草拟正文时不要用。收件人必须是完整邮箱地址」"],
                ["参数", "8 个参数全 required，含 3 个嵌套对象", "最小集合、扁平结构、枚举约束（`priority: enum[\"high\",\"normal\",\"low\"]`）、给默认值"],
                ["返回值", "返回整个数据库行 / 10KB JSON", "只返回模型需要的字段；大结果截断并注明「已截断，完整内容存于 file_id」"],
                ["错误", "返回 `{\"code\": 500}`", "返回可自愈的信息：`{\"error\": \"城市'北京市'未找到。请使用'北京'格式重试\"}`"],
                ["幂等", "重试会重复下单", "带 idempotency_key，重复请求返回同一结果"],
              ] },
              { t: "p", x: "**「可自愈错误」是高频考点**：错误信息要写成「模型看了就知道怎么改」的程度——说清哪里错、正确格式是什么。这样模型下一轮自己就修正了，不需要人工干预。**反例**：`\"Error: invalid input\"`——模型只能瞎猜。" },
            ],
          },
        },
        {
          id: "g2c3", code: "C3", title: "上下文工程（Context Engineering）",
          oneliner: "上下文是 agent 最稀缺的资源，要做预算管理：给系统提示、工具 schema、历史、当前任务、输出预留分别设额度，超了就压缩。",
          essentials: [
            "一个 20 工具的 agent，光工具 schema 就可能吃掉几千 token；上下文预算要显式分配",
            "压缩手段（详见指南① A3）：旧轮次滚动摘要、工具结果截断、大文件外置（写文件留引用）、无用轮次裁剪",
            "策略：每 N 轮做一次「检查点压缩」——把到目前为止的进展总结成任务状态，替换原始历史",
            "丢信息的代价控制：关键决策/ID/数字存结构化状态，不依赖摘要保真",
          ],
          followups: [
            { q: "长任务上下文爆了怎么办？", a: "完整答案链：实时监控 token 占用 → 接近阈值触发压缩（旧历史 → 摘要）→ 工具大结果已实时外置 → 压缩后保留「任务目标 + 已完成进展 + 待办」三要素 → 摘要丢失关键信息的兜底是结构化状态文件。" },
          ],
        },
        {
          id: "g2c4", code: "C4", title: "记忆系统",
          oneliner: "短期记忆 = 当前上下文；长期记忆 = 外部存储（向量库/结构化记录/文件），难点在「什么时候写、写什么、怎么防污染」。",
          essentials: [
            "写入策略：①显式工具（模型调 `save_memory`）②会话结束自动抽取 ③重要性打分（用户偏好/事实/决定 才写）",
            "读取策略：新会话开始时检索相关记忆注入；或让模型主动查询记忆工具",
            "防污染：记忆去重、冲突时以新覆旧 + 留版本、TTL 过期、错误记忆要可删除（用户说「记错了」）",
            "面试金句：「记忆不是越多越好，**错误记忆比没有记忆更糟**——所以写入门槛和纠错机制比容量重要。」",
          ],
        },
        {
          id: "g2c5", code: "C5", title: "规划与分解",
          oneliner: "复杂任务先让模型产出显式计划（todo list），执行中按计划推进并随实际情况修订，比「一路走到黑」可控得多。",
          essentials: [
            "实现：一个 `update_todo` 工具让模型维护任务清单；或 Plan-and-Execute 两阶段",
            "价值：①计划本身可展示给用户/可审批 ②上下文爆掉后计划是恢复执行的「锚点」③死循环检测有参照（是否卡在同一子任务）",
            "反思（reflection）：每步或每阶段自检「结果是否符合子目标」，不符则重试/换路径，设最大反思轮数防发散",
          ],
        },
        {
          id: "g2c6", code: "C6", title: "多 Agent 架构", star: true,
          oneliner: "多 agent 的本质收益是**上下文隔离**（每个子 agent 有自己的窗口和工具集），代价是协调开销；默认用单 agent，拆分要有明确理由。",
          essentials: [
            "两种主流模式：**Supervisor/Orchestrator**（主 agent 接收任务 → 派发给子 agent → 汇总结果，子 agent 只拿到子任务描述）；**Handoff**（agent 之间直接移交控制权，如客服「售前 → 售后」）",
            "**什么时候该拆**：①不同阶段需要的工具集完全不同 ②子任务彼此独立可并行 ③单 agent 上下文装不下（deep research 场景：每个子 agent 自己检索总结，只返回结论）",
            "**什么时候不该拆**：任务步骤紧密依赖共享状态；拆了只是「看起来高级」（反模式：为了简历好看拆 5 个 agent，互相传的还是同一坨上下文，延迟翻倍）",
            "通信方式：消息传递（干净、隔离好）vs 共享黑板（方便但耦合）；跨系统互操作看协议层（MCP/A2A，见 D 模块）",
          ],
          followups: [
            { q: "拆多 agent 最大的坑？", a: "状态同步与错误传播：子 agent 失败，主 agent 要能重试/换路径；信息在传递中失真（子 agent 只返回结论，主 agent 缺上下文判断结论可信度）。所以子 agent 返回要带证据/引用。" },
          ],
        },
        {
          id: "g2c7", code: "C7", title: "状态与持久化 / Human-in-the-loop",
          oneliner: "把「消息列表 + 步数 + 任务状态」持久化（checkpointer），agent 就可中断、可审批、可恢复——长任务和人工审批的基础设施。",
          essentials: [
            "checkpoint 内容：完整 messages、当前步数、待审批的工具调用、时间戳",
            "**HITL 流程**：模型要求调危险工具 → 系统拦截，保存 checkpoint，状态置为「待审批」→ 人工在 UI 上批准/拒绝/修改 → 恢复执行（批准：真执行；拒绝：把「用户拒绝了，原因 X」作为工具结果回填，让模型换路径）",
            "实现：LangGraph 的 checkpointer + interrupt 是现成方案；自研就是「状态存 DB + API 查询恢复」",
            "幂等：恢复后工具重试要防重复执行（幂等键）",
          ],
        },
        {
          id: "g2c8", code: "C8", title: "安全与沙箱",
          oneliner: "给工具分权限等级（只读/写入/执行/危险），能真正执行代码的工具必须进沙箱（容器隔离、无网或白名单、资源限额、超时）。",
          essentials: [
            "权限分级：read-only（默认放行）→ write（日志+限流）→ dangerous/irreversible（删除、转账、对外发送 → 强制人工审批）",
            "代码执行沙箱：Docker 容器（no network 或出站白名单）、CPU/内存/时长限额、文件系统只挂载工作目录",
            "审计日志：每次工具调用记录（谁、什么时候、调了什么、参数、结果摘要）——出事能回溯",
            "面试金句：「agent 安全的底线不是『防住模型』，是**就算模型完全被注入控制了，系统损失也有上界**。」",
          ],
        },
        {
          id: "g2c9", code: "C9", title: "确定性控制与护栏（Guardrails）",
          oneliner: "在「自由 agent」外围加确定性护栏：输入校验、输出 schema 校验、行为规则（黑名单工具/话题）、越界即拦截降级。",
          essentials: [
            "三种护栏位置：输入侧（注入检测、越权请求拦截）、过程侧（工具调用白名单、参数范围校验、步数/预算上限）、输出侧（格式校验、敏感内容审核、事实性抽查）",
            "混合策略：主链路用固定 workflow（确定性），只在判断环节用 LLM；或者「LLM 决策 + 规则引擎复核」",
            "降级路径：agent 失败 N 次 → 转人工/返回兜底话术，**宁可降级不可死循环**",
          ],
        },
        {
          id: "g2c10", code: "C10", title: "延迟与体验优化",
          oneliner: "首 token 时间（TTFT）决定体感，优化三板斧：流式输出、工具并行、模型路由（首响应用快模型）。",
          essentials: [
            "流式：逐 token 透传（前端边生成边渲染）；工具调用阶段给「正在查询 X...」的过程提示",
            "并行：无依赖的工具调用并发执行；独立的检索+计算同时发起",
            "路由：先小模型秒回「我正在处理」，后台大模型跑完再补充——分阶段响应",
            "量指标：TTFT、每步耗时分布、端到端 P95；优化前先建 trace 定位慢在哪一步",
          ],
        },
        {
          id: "g2c11", code: "C11", title: "失败处理",
          oneliner: "agent 必然失败，工程目标是：快速发现（监控）、自动止损（重试预算/熔断）、体面兜底（降级/转人工）。",
          essentials: [
            "死循环检测：同一工具+相似参数连续调用 N 次 → 强制中断",
            "重试预算：总步数、总 token、总成本三重上限，任一超限即熔断",
            "失败分类处理：工具临时故障（退避重试）→ 永久失败（换路径/放弃该子目标）→ 模型「幻觉成功」（结果校验：让工具返回明确的 success/failure 状态，别让模型猜）",
            "兜底：失败时给用户明确反馈 + 已完成部分的部分结果 + 转人工入口",
          ],
        },
      ],
    },
    {
      id: "g2d", code: "D", title: "框架与协议",
      points: [
        {
          id: "g2d1", code: "D1", title: "LangChain / LangGraph",
          oneliner: "LangChain 是组件工具箱（模型/向量库/工具的适配层），LangGraph 是它的状态机编排引擎（节点=步骤，边=流转，支持循环、checkpoint、interrupt）。",
          essentials: [
            "LangGraph 核心概念：`StateGraph`（共享状态字典）→ 节点函数读写状态 → 条件边决定下一节点 → `compile(checkpointer=...)` 获得持久化 → `interrupt` 实现人工审批",
            "会评价才有区分度：「LangChain 抽象层多、链式调用调试不直观，简单任务我更愿意手写 loop；复杂状态流转、需要 checkpoint/回放时用 LangGraph 划算。」",
            "高频追问：「LangChain 的坑？」→ 抽象泄漏（出问题要读源码）、版本迭代快 API 不稳定、简单场景过度封装",
          ],
        },
        {
          id: "g2d2", code: "D2", title: "OpenAI 系（Responses API / Agents SDK）",
          oneliner: "Responses API 把「模型调用+工具+状态」打包成一个会话式接口；Agents SDK 提供 handoff、guardrail、session 等编排原语，轻量贴近原生。",
          essentials: [
            "相比 Chat Completions：Responses API 服务端可托管对话状态（previous_response_id）、内置工具（检索/代码执行）",
            "Agents SDK 三原语：Agent（指令+工具集）、Handoff（控制权移交）、Guardrail（输入输出护栏）",
            "立场表达：知道各家的演进方向（API 越来越「agent-native」）比背 API 细节更重要",
          ],
        },
        {
          id: "g2d3", code: "D3", title: "Anthropic 系（Messages API / Claude Agent SDK / Computer Use）",
          oneliner: "Claude 的 tool use 设计是行业参考实现；Agent SDK 把 Claude Code 的工程实践封装成库；Computer Use 让模型操作 GUI（截图→决策→点击坐标）。",
          essentials: [
            "Computer Use 流程：截图发给模型 → 模型输出坐标动作（click(x,y)/type()）→ 执行 → 新截图回填 → 循环；安全上必须隔离环境 + 人工监督",
            "可谈点：Anthropic 的 prompt 工程文档（XML 标签、long-context 技巧）是行业事实标准之一",
          ],
        },
        {
          id: "g2d4", code: "D4", title: "CrewAI / AutoGen",
          oneliner: "CrewAI 用「角色扮演团队」隐喻编排（Role/Goal/Backstory），AutoGen 是微软的多 agent 会话框架（agent 间群聊协作）；两者都适合原型验证，生产环境要慎重评估可控性。",
        },
        {
          id: "g2d5", code: "D5", title: "Vercel AI SDK（TS 栈必备）",
          oneliner: "TS 生态的 AI 开发标准库——前端 `useChat` 钩子 + 后端 `streamText`/`generateObject` 统一各家模型 API，流式协议开箱即用。",
          essentials: [
            "`useChat`：消息状态管理 + 流式渲染 + 工具调用 UI 状态，全栈岗必知",
            "`generateObject` + zod schema = 结构化输出的 TS 版（对应指南① 教程 1-3）",
            "会自己封装 transport 才见功力：默认走它的 `/api/chat` 约定，非标场景要自定义",
          ],
        },
        {
          id: "g2d6", code: "D6", title: "MCP 协议", star: true,
          oneliner: "MCP 是「AI 应用的 USB-C」——一个开放协议，统一了模型应用（host）接入外部工具和数据源（server）的方式，底层是 JSON-RPC 2.0；它解决的是 M×N 集成问题（M 个应用 × N 个工具各自适配 → 各自只实现一次 MCP）。",
          essentials: [
            "与 function calling 的关系（必考）：function calling 是**模型层**能力（模型表达调用意图的格式）；MCP 是**应用层**协议（host 怎么发现工具、怎么传输调用、怎么接第三方 server）。MCP server 里的工具最终还是要通过 function calling 呈现给模型。**两者不是竞争关系，是不同层。**",
            "三类核心原语：**Tools**（模型可调用的函数）、**Resources**（可读取的数据/文件上下文）、**Prompts**（预置提示词模板）；进阶：**Sampling**（server 反向请求 host 的 LLM 生成）、**Roots**（约定文件系统边界）",
            "传输方式：**stdio**（本地子进程，最常见）与 **Streamable HTTP**（远程，取代早期 HTTP+SSE 方案），远程要处理认证（OAuth）",
            "安全三坑（能说出这个就超过 90% 候选人）：①**Tool poisoning**——恶意 server 在工具 description 里藏指令（description 会进入模型上下文）②**Rug pull**——批准时的工具描述之后被偷换 → 客户端要固定版本/校验 ③**跨 server 混淆**——一个 server 的恶意描述操纵模型滥用另一个 server 的工具",
            "防御：只装可信来源 server、安装时人工审读工具描述、固定版本、敏感工具调用前展示给用户确认",
          ],
          tutorial: {
            code: "2-3", title: "MCP Server 最小实现", tag: "理解验证",
            blocks: [
              { t: "code", lang: "python", x: "# pip install \"mcp[cli]\"\nfrom mcp.server.fastmcp import FastMCP\n\nmcp = FastMCP(\"weather-tools\")   # server 名字，host 用它标识来源\n\n@mcp.tool()\ndef get_weather(city: str) -> str:\n    \"\"\"查询中国城市当前天气。\n\n    Args:\n        city: 中文城市名，如\"上海\"。不要带\"市\"后缀。\n    \"\"\"\n    # 真实实现：调天气 API；docstring 就是给模型看的说明书\n    return f\"{city}：26°C，晴，湿度 60%\"\n\nif __name__ == \"__main__\":\n    mcp.run()   # 默认 stdio 传输：host 以子进程方式拉起，stdin/stdout 传 JSON-RPC" },
              { t: "h", x: "理解验证题（自测）" },
              { t: "list", x: [
                "这段代码里「协议层」和「业务层」分别是哪些？→ 装饰器注册 + `mcp.run()` 的 JSON-RPC 收发是协议层（框架处理）；函数体是业务层",
                "host 拿到这个 server 后做什么？→ 调 `tools/list` 拿到所有工具的 name/description/schema → 转成 function calling 的 tools 参数发给模型 → 模型点了某个工具 → host 通过 `tools/call` 请求 server 执行 → 结果回填给模型",
              ] },
            ],
          },
        },
        {
          id: "g2d7", code: "D7", title: "协议生态趋势（A2A 等）",
          oneliner: "MCP 解决「模型接工具」，A2A 解决「agent 之间互通」（不同厂商的 agent 互相发现、协商能力、委托任务）；回答时表达「分层互操作」的行业判断即可，细节掌握度量力而行。",
        },
        {
          id: "g2d8", code: "D8", title: "自研 loop 能力",
          oneliner: "直接回答「能」，然后白板写出教程 2-1 的骨架（循环 + tools spec + 执行回填 + 步数上限），主动补一句生产化要加的东西：参数解析容错、重试、tracing、限流。",
        },
      ],
    },
    {
      id: "g2e", code: "E", title: "RAG 与知识增强",
      points: [
        {
          id: "g2e1", code: "E1", title: "文档解析",
          oneliner: "PDF 是重灾区——版面（双栏/表格/图片混排）会让纯文本抽取乱序。",
          essentials: [
            "方案阶梯：轻量 `pymupdf` → 版面感知（marker、unstructured）→ 扫描件 OCR（PaddleOCR）",
            "表格单独抽取为结构化数据，别让表格被切碎进正文",
          ],
        },
        {
          id: "g2e2", code: "E2", title: "Chunking 策略",
          oneliner: "没有万能参数，先给机制再给经验值：固定长度是基线，父子块是解决「越大越全越小越准」矛盾的进阶亮点。",
          essentials: [
            "固定长度（300~500 token，overlap 10~20%）是基线；按标题/分隔符递归切分保留语义边界",
            "**父子块（small-to-big）**：用小子块（精准命中）检索，命中后返回其父块（上下文完整）",
            "追问「chunk 大小怎么定」→ 答「没有万能值，取决于文档结构和答案粒度，要靠检索评估集对比选型」",
          ],
        },
        {
          id: "g2e3", code: "E3", title: "入库工程",
          oneliner: "向量 + 元数据一起存，增量更新靠 hash 判断，入库要幂等。",
          essentials: [
            "向量 + 元数据（来源、时间、章节、租户、权限标签）一起存",
            "增量更新按文档 hash 判断重算；幂等（重复入库不产生重复向量）",
          ],
        },
        {
          id: "g2e4", code: "E4", title: "向量数据库",
          oneliner: "选型逻辑：已有 PostgreSQL 且量不大（<千万级）直接 pgvector，运维零新增；亿级/高并发选 Milvus/Qdrant。",
          essentials: [
            "索引原理级一句话：**HNSW 是多层跳表式近邻图，查询快但内存占用高；IVF 是先聚类再在簇内搜，省内存但召回率略降**",
            "容量估算：向量数 × 维度 × 4 字节（float32）+ 索引开销 ×1.5~2",
          ],
        },
        {
          id: "g2e5", code: "E5", title: "混合检索",
          oneliner: "dense（语义）+ BM25（关键词精确命中：型号、人名、报错码）互补，RRF 融合后 rerank 精排。",
          essentials: [
            "用 **RRF**（倒数排名融合）合并两路排名，再用 rerank 精排 top-50 取 top-5 进 prompt",
            "追问「rerank 的代价」→ 每个候选过一次 cross-encoder，增加 100~500ms 延迟和成本，所以要控制精排候选数",
          ],
        },
        {
          id: "g2e6", code: "E6", title: "查询优化",
          oneliner: "query 改写、multi-query、HyDE、意图路由——先把「用户的问法」变成「检索友好的问法」。",
          essentials: [
            "query 改写（口语→检索友好表述）、multi-query（一问变多问分别检索再合并）",
            "HyDE：让模型先生成假设答案，用假设答案的向量去检索，相似度更对齐",
            "意图路由：闲聊不检索、事实问题才检索",
          ],
        },
        {
          id: "g2e7", code: "E7", title: "进阶方向",
          oneliner: "GraphRAG 适合「关系型」问题；Agentic RAG 让模型自评检索结果够不够；多模态 RAG 处理图表/扫描件。",
          essentials: [
            "GraphRAG（实体关系建图，适合「A 和 C 之间有什么联系」类问题）",
            "Agentic RAG（检索后让模型自评「结果够不够答」，不够就改写再检索——Self-RAG/CRAG 思想）",
            "多模态 RAG（图表/扫描件的图片级检索）",
          ],
        },
        {
          id: "g2e8", code: "E8", title: "RAG 评估与归因", star: true,
          oneliner: "检索指标看「正确 chunk 进没进 top-k、排多前」，生成指标看「忠于材料吗、答到点吗」；用户说答错了，先手动重放检索做归因。",
          essentials: [
            "检索层：hit rate@k（正确 chunk 进没进 top-k）、MRR（正确 chunk 排多前）",
            "生成层：faithfulness（答案是否忠于材料，防幻觉）、answer relevance（是否答到点上）；工具：RAGAS 思想，或自建小评测集 + LLM-as-judge",
          ],
          followups: [
            { q: "用户反馈「答错了」，你怎么定位？", a: "手动重放检索：正确答案所在 chunk 在 top-k 里吗？**不在** → 检索问题（查 chunking 是否切碎答案、query 改写是否偏了、embedding 是否不适合领域）；**在** → 生成问题（看它排在哪，lost in the middle → 调排序/截短上下文/加强「仅根据材料回答」）；都正常还错 → 评估集问题或新 case，回流进测试集。" },
          ],
          tutorial: {
            code: "2-4", title: "RAG 全链路", tag: "把整条链背下来",
            blocks: [
              { t: "flow", x: [
                { x: "上传 / 爬取", note: "离线入库开始" },
                { x: "清洗 → 解析", note: "版面 / 表格 / OCR" },
                { x: "切分 chunk", note: "固定 / 递归 / 父子块" },
                { x: "embedding 批量向量化" },
                { x: "入库", note: "向量 + 元数据（含权限标签）" },
                { x: "用户 query → 改写 / 路由", note: "在线查询开始" },
                { x: "混合检索", note: "dense + BM25，权限 filter" },
                { x: "RRF 融合 → rerank 精排 → 取 top-k" },
                { x: "拼进 prompt → LLM 生成（要求带引用）", note: "输出 + 引用来源" },
              ] },
            ],
          },
        },
        {
          id: "g2e9", code: "E9", title: "数据治理",
          oneliner: "多租户权限必须在检索时过滤（元数据 filter），绝不能检索后再过滤——这是安全 bug 不是性能问题。",
          essentials: [
            "**后过滤可能 top-k 全是别的租户的文档，合法文档反而被挤掉**——检索时 filter 是唯一正确做法",
            "文档版本新鲜度（过期文档降权/下线）、重复内容去重",
          ],
        },
      ],
    },
    {
      id: "g2f", code: "F", title: "评估、可观测性与质量保障",
      points: [
        {
          id: "g2f1", code: "F1", title: "Eval 体系设计",
          oneliner: "两层四象限——离线单步 + 离线端到端 + 在线指标 + 在线抽样；只有端到端没有单步，坏了不知道坏在哪层。",
          essentials: [
            "离线单步：工具选择对不对、抽取准不准，可精确断言",
            "离线端到端：整个任务成功与否，LLM-as-judge/人工评判",
            "在线指标 + 在线抽样人工评审（见 F5、F6）",
          ],
        },
        {
          id: "g2f2", code: "F2", title: "测试集构建",
          oneliner: "真实 case 回流是金矿 + 边界构造 + 分层 + 版本化防过拟合。",
          essentials: [
            "真实 case 回流（线上 bad case 是金矿）+ 边界构造（空输入、超长输入、对抗输入）",
            "分层（简单/中等/难）+ 版本化（每季度翻新防止过拟合）",
          ],
        },
        {
          id: "g2f3", code: "F3", title: "LLM-as-judge",
          oneliner: "给 judge 明确 rubric（评分维度+分档描述+示例），并知道三个已知偏差及对策。",
          essentials: [
            "别问「这个回答好吗」这种空泛问题——rubric 要具体到可执行",
            "三个偏差：**位置偏差**（偏好先出现的答案→成对评测时交换顺序）、**自偏好**（模型偏好自己的输出→用不同家族的模型当 judge）、苛刻度漂移（→定期用人工标注校准）",
          ],
        },
        {
          id: "g2f4", code: "F4", title: "Tracing",
          oneliner: "一条 trace = 一次任务的完整调用树（每次 LLM 调用/工具执行是一个 span，带输入输出/耗时/token/成本）。",
          essentials: [
            "工具：LangSmith、Langfuse（开源自托管）、OpenTelemetry GenAI 语义约定",
            "价值：没有 trace 的 agent 调试 = 盲人摸象",
          ],
        },
        {
          id: "g2f5", code: "F5", title: "指标体系",
          oneliner: "任务完成率、工具调用成功率、死循环/熔断率、P50/P95 延迟、单任务平均成本、平均轮次、用户赞踩率——每个指标要有健康阈值和告警。",
        },
        {
          id: "g2f6", code: "F6", title: "线上质量闭环",
          oneliner: "抽样评审 → bad case 归因分类 → 回流测试集 → 修复 → 回归验证；用户赞踩/重试行为作为弱标注信号。",
        },
        {
          id: "g2f7", code: "F7", title: "回归门禁",
          oneliner: "换模型/改 prompt = 改「运行时引擎」，必须过 eval 线才上线。",
          essentials: [
            "验证清单：核心 eval 集全量跑 + 对比指标（成功率/成本/延迟三维对比）+ 灰度（5% 流量观察一周）+ 快速回滚方案",
            "追问「换模型上线前做哪些验证」→ 按此清单答",
          ],
        },
      ],
    },
    {
      id: "g2g", code: "G", title: "工程基础",
      points: [
        {
          id: "g2g1", code: "G1", title: "Python / asyncio", star: true,
          oneliner: "LLM 应用 80% 的工程复杂度在 I/O 等待上，asyncio 是处理并发的核心；必须会 `gather` + `Semaphore` + 指数退避重试三件套。",
          essentials: [],
          tutorial: {
            code: "2-5", title: "asyncio 并发三件套", tag: "必背代码",
            blocks: [
              { t: "code", lang: "python", x: "import asyncio, random\n\nSEM = asyncio.Semaphore(5)          # 全局并发上限 5\n\nasync def call_llm(prompt: str) -> str:\n    async with SEM:                 # 超出并发的协程在这里排队\n        for attempt in range(4):\n            try:\n                return await llm_client.chat(prompt)\n            except RateLimitError:              # 429 / 临时错误\n                delay = 2 ** attempt + random.random()   # 指数退避 + 抖动\n                await asyncio.sleep(delay)\n        raise RuntimeError(\"重试耗尽\")\n\nasync def main():\n    prompts = [p1, p2, p3]                # 100 个任务\n    results = await asyncio.gather(       # 并发跑，按序返回结果\n        *[call_llm(p) for p in prompts],\n        return_exceptions=True,           # 单个失败不炸全局\n    )" },
              { t: "h", x: "三个必考点" },
              { t: "list", x: [
                "为什么并发而不是多线程？LLM 调用是纯 I/O 等待，协程在等待时让出控制权，单线程即可高并发，无线程切换开销",
                "为什么重试要加**抖动**（jitter）？限流触发时所有请求如果整齐地同时重试，会再次同时撞限流；抖动把重试打散",
                "`gather(return_exceptions=True)` 的取舍：失败不中断全局，但要记得事后检查每个结果是不是异常",
              ] },
            ],
          },
        },
        {
          id: "g2g2", code: "G2", title: "TypeScript 读写能力",
          oneliner: "能读懂 agent 前端/服务代码即可，重点：`Promise.all` vs `allSettled`、泛型约束、zod 校验。",
        },
        {
          id: "g2g3", code: "G3", title: "HTTP 与流式",
          oneliner: "SSE 是单向服务器推送（`text/event-stream`，`data:` 行 + 空行分隔事件），基于普通 HTTP；WebSocket 是双向全双工。LLM 流式输出选 SSE：单向、自动重连语义、过代理友好。",
          essentials: [
            "前端消费代码见指南③ 教程 3-1",
          ],
        },
        {
          id: "g2g4", code: "G4", title: "客户端工程化",
          oneliner: "超时（连接/读取分开设）→ 重试（指数退避+抖动，只重试幂等请求和临时错误如 429/5xx）→ 限流（客户端 Semaphore + 服务端按 user 限流）→ 幂等键。",
        },
        {
          id: "g2g5", code: "G5", title: "数据库",
          oneliner: "PostgreSQL 会话消息表设计见指南③ 教程 3-3；Redis 三用途——会话缓存、限流计数器、任务队列（BullMQ 的底层）。",
        },
        {
          id: "g2g6", code: "G6", title: "测试",
          oneliner: "LLM 应用测试金字塔——工具函数纯单测 → prompt 用录制回放（CI 不花钱不漂移）→ 少量真模型冒烟测试。",
          essentials: [
            "录制回放（VCR 类）：真实响应录成 fixture，CI 里回放，不调真 API",
            "真模型冒烟测试定期跑，标记「允许漂移」",
          ],
        },
        {
          id: "g2g7", code: "G7", title: "协作",
          oneliner: "能讲清 PR 流程和 review 关注点（正确性/可读性/边界情况）即可。",
        },
      ],
    },
    {
      id: "g2h", code: "H", title: "项目深挖与软技能",
      points: [
        {
          id: "g2h1", code: "H1", title: "项目讲述（STAR 模板）", star: true,
          oneliner: "每个项目准备 3 分钟版本 + 10 分钟深挖版本：情境任务 30 秒、行动 2 分钟、结果必须量化。",
          essentials: [
            "**S/T 情境任务**（30 秒）：业务问题 + 为什么需要 agent 方案（而非规则/workflow）",
            "**A 行动**（2 分钟）：架构图（白板画得出）→ 我负责的部分 → 2~3 个技术决策及**当时的备选方案和放弃理由**（这是区分「参与」和「负责」的关键）",
            "**R 结果**（必须量化）：任务成功率 X%、单次成本 ¥Y、P95 延迟 Z 秒、替代了多少人力",
          ],
          tutorial: {
            code: "H1", title: "面试前必备素材清单", tag: "写下来背熟",
            blocks: [
              { t: "list", x: [
                "最难的一个 bug：现象 → 排查过程（怎么用 trace 定位）→ 根因 → 修复 → 防复发",
                "一次失败的方案：选了什么 → 为什么失败 → 学到什么（讲失败是高级加分项）",
                "一个权衡决策：成本 vs 质量 vs 延迟，你选了什么放弃了什么",
              ] },
            ],
          },
        },
        {
          id: "g2h2", code: "H2", title: "Debug 方法论",
          oneliner: "复现 → 看 trace 定位坏在哪一步（检索没召回？工具报错？模型选错？）→ 归因分类 → 最小修复 → 回归 eval → 上监控防复发。重点展示**系统性**而非瞎试。",
        },
        {
          id: "g2h3", code: "H3", title: "权衡思维",
          oneliner: "每个技术选型都主动说出 trade-off；金句：「工程没有『最好的方案』，只有『当前约束下最合适的方案』，关键是想清楚放弃了什么。」",
        },
        {
          id: "g2h4", code: "H4", title: "前沿跟进",
          oneliner: "准备 2~3 个近期关注点，要有**自己的判断**（不只复述新闻），例如对某框架/协议/模型趋势的看法及其依据。",
        },
        {
          id: "g2h5", code: "H5", title: "沟通协作",
          oneliner: "准备一个「向产品/非技术同学解释技术限制」的例子（如解释 agent 为什么会出错、为什么不能承诺 100% 准确）。",
        },
      ],
    },
  ],
  selftest: [
    "白板默写 agent loop（教程 2-1），并说出 6 个逐行考点",
    "讲清一次 tool call 的完整数据流（6 步）",
    "说出「可自愈错误信息」和普通错误信息的差别（举例）",
    "长任务上下文爆掉的完整处理链",
    "多 agent 什么时候该拆、什么时候不该拆（各 2 个理由）",
    "MCP 和 function calling 的关系（层不同）+ 3 个安全坑",
    "RAG 全链路 + 「答错了」归因流程",
    "LLM-as-judge 的 3 个偏差及对策",
    "asyncio 三件套代码 + 为什么要加抖动",
    "你的项目的 3 分钟 STAR 讲稿 + 量化数字",
    "Agent 岗复习完毕；全栈岗继续《复习指南 ③：AI 全栈工程》",
  ],
});

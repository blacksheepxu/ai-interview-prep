/* 自检：数据文件可加载、结构统一、id 唯一、数量正确 */
const fs = require("fs");
const path = require("path");
global.window = { APP_DATA: { guides: [] } };
const dir = path.join(__dirname, "..", "js");
for (const f of ["data-guide1.js", "data-guide2.js", "data-guide3.js", "data-deepdive.js", "data-diagrams.js", "data-interview.js"]) {
  new Function("window", fs.readFileSync(path.join(dir, f), "utf8"))(global.window);
}
const { guides } = global.window.APP_DATA;
if (guides.length !== 3) throw new Error("应有 3 份指南，实际 " + guides.length);
const seen = new Set();
let total = 0, tuts = 0, stars = 0;
for (const g of guides) {
  if (!g.id || !g.title || !g.accent || !g.modules || !Array.isArray(g.selftest)) throw new Error(g.id + " 顶层字段缺失");
  for (const m of g.modules) {
    if (!m.id || !m.code || !m.title || !Array.isArray(m.points) || m.points.length === 0)
      throw new Error(g.id + "/" + m.code + " 模块字段缺失");
    for (const p of m.points) {
      if (seen.has(p.id)) throw new Error("重复 point id: " + p.id);
      seen.add(p.id);
      for (const k of ["id", "code", "title", "oneliner"]) if (!p[k]) throw new Error(p.id + " 缺 " + k);
      for (const k of ["essentials", "followups"])
        if (p[k] !== undefined && !Array.isArray(p[k])) throw new Error(p.id + " 字段 " + k + " 存在时必须是数组");
      if (p.star) stars++;
      if (p.tutorial) {
        tuts++;
        if (!p.tutorial.code || !p.tutorial.title || !Array.isArray(p.tutorial.blocks)) throw new Error(p.id + " tutorial 结构错误");
        for (const b of p.tutorial.blocks) if (!["p", "h", "note", "list", "code", "table", "flow"].includes(b.t)) throw new Error(p.id + " 未知 block 类型 " + b.t);
      }
      total++;
    }
  }
}
console.log("✅ 结构统一，id 唯一");
const deep = global.window.APP_DATA.deepDives || {};
const badDeep = Object.keys(deep).filter(k => !seen.has(k));
if (badDeep.length) throw new Error("重点精讲挂载到不存在的点: " + badDeep.join(","));
for (const [k, v] of Object.entries(deep)) {
  if (!v.title || !Array.isArray(v.blocks) || !v.blocks.length) throw new Error("精讲 " + k + " 结构错误");
  for (const b of v.blocks) if (!["p", "h", "note", "list", "code", "table", "flow"].includes(b.t)) throw new Error("精讲 " + k + " 未知 block " + b.t);
}
const dias = global.window.APP_DATA.diagrams || {};
const badDia = Object.keys(dias).filter(k => !seen.has(k));
if (badDia.length) throw new Error("图表挂载到不存在的点: " + badDia.join(","));
const moduleIds = new Set();
guides.forEach(g => g.modules.forEach(m => moduleIds.add(m.id)));
const iv = global.window.APP_DATA.interview || {};
for (const role of Object.keys(iv.weights || {})) {
  const sum = iv.weights[role].reduce((n, m) => n + m.w, 0);
  if (Math.abs(sum - 100) > 0.01) throw new Error(`权重和不为 100（${role} = ${sum}）`);
  for (const m of iv.weights[role]) if (!moduleIds.has(m.id)) throw new Error(`权重模块不存在: ${role}/${m.id}`);
}
if (!iv.redflags?.length || !iv.decision?.length || !iv.questionSets?.length) throw new Error("interview 数据不完整");
console.log(`   指南 ${guides.length} · 技能点 ${total} · 教程 ${tuts} · 必考核心 ${stars} · 重点精讲 ${Object.keys(deep).length} · 可视化 ${Object.keys(dias).length} · 题库 ${iv.questionSets.reduce((n, q) => n + q.questions.length, 0)} 题 · 红旗 ${iv.redflags.length} 条`);
guides.forEach(g => console.log(`   ${g.icon} ${g.title}: ${g.modules.length} 模块 / ${g.modules.reduce((n, m) => n + m.points.length, 0)} 点 / 自测 ${g.selftest.length} 条`));

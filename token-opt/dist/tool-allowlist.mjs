// plugins/tool-allowlist/index.ts
import { appendFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";

// ../../dsh-experiment/token-opt/node_modules/.pnpm/pure-rand@8.4.2/node_modules/pure-rand/lib/esm/distribution/uniformInt.js
var safeNumberMaxSafeInteger = Number.MAX_SAFE_INTEGER;

// plugins/tool-select/core.ts
var SECTION_TOOLS = {
  "tool:jobs": ["job_list", "job_output", "job_kill"],
  "tool:goal": ["create_goal", "update_goal", "get_goal"],
  "tool:web_fetch": ["web_fetch"],
  "tool:web_search": ["web_search"],
  "tool:grep": ["grep"],
  "tool:glob": ["glob"],
  "tool:read": ["read"],
  "tool:write": ["write"],
  "tool:edit": ["edit"],
  "tool:bash": ["bash"]
};
function sectionsToDrop(registered, offered) {
  return Object.entries(SECTION_TOOLS).filter(([, tools]) => tools.some((tool) => registered.has(tool)) && !tools.some((tool) => offered.has(tool))).map(([section]) => section);
}

// plugins/tool-allowlist/core.ts
function parseConfig(config) {
  const record = config ?? {};
  const unknown = Object.keys(record).filter((key) => key !== "allow" && key !== "statsFile");
  if (unknown.length > 0) throw new Error(`tool-allowlist: unknown config keys ${JSON.stringify(unknown)}`);
  const { allow, statsFile } = record;
  if (!Array.isArray(allow) || allow.length === 0 || allow.some((name2) => typeof name2 !== "string" || name2 === "")) {
    throw new Error(`tool-allowlist: allow must be a non-empty array of tool names, got ${JSON.stringify(allow)}`);
  }
  if (new Set(allow).size !== allow.length) throw new Error(`tool-allowlist: allow has duplicate names: ${JSON.stringify(allow)}`);
  if (typeof statsFile !== "string" || !statsFile.startsWith("/")) {
    throw new Error(`tool-allowlist: statsFile must be an absolute path, got ${JSON.stringify(statsFile)}`);
  }
  return { allow, statsFile };
}
function plan(registered, allow) {
  const known = new Set(registered);
  const missing = allow.filter((name2) => !known.has(name2));
  if (missing.length > 0) throw new Error(`tool-allowlist: allow names tools that are not registered: ${JSON.stringify(missing)}`);
  const allowed = new Set(allow);
  return {
    allowed: [...allow],
    denied: registered.filter((name2) => !allowed.has(name2)),
    droppedSections: sectionsToDrop(known, allowed)
  };
}

// plugins/tool-allowlist/index.ts
var name = "token-opt-tool-allowlist";
var inject = ["tools", "systemPrompt"];
function apply(ctx, rawConfig) {
  const config = parseConfig(rawConfig);
  mkdirSync(dirname(config.statsFile), { recursive: true });
  const plans = /* @__PURE__ */ new Map();
  const failures = /* @__PURE__ */ new Map();
  ctx.on("agent/inbox/inserted", ({ agent }) => {
    if (plans.has(agent)) return;
    let decided;
    try {
      decided = plan(ctx.tools.schemas(agent).map((schema) => schema.name), config.allow);
    } catch (error) {
      failures.set(agent, error);
      plans.set(agent, { allowed: [], denied: [], droppedSections: [] });
      return;
    }
    plans.set(agent, decided);
    if (decided.denied.length > 0) agent.ctx.tools.restrict({ deny: decided.denied });
    appendFileSync(config.statsFile, `${JSON.stringify({ plugin: "tool-allowlist", event: "allowlist", allowed: decided.allowed, denied: decided.denied, droppedSections: decided.droppedSections })}
`);
  });
  ctx.on("agent/pre-step", ({ agent }, next) => {
    const failure = failures.get(agent);
    if (failure !== void 0) throw failure;
    return next();
  }, { prepend: true });
  ctx.on("system-prompt/assemble", async (_assembly, { agent }, next) => {
    const assembly = await next();
    const decided = agent === void 0 ? void 0 : plans.get(agent);
    if (decided === void 0) return assembly;
    const drop = new Set(decided.droppedSections);
    return { ...assembly, sections: assembly.sections.filter((section) => !drop.has(section.name)) };
  });
}
export {
  apply,
  inject,
  name
};

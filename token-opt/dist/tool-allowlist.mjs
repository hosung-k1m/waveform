// shared/stats.ts
import { appendFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
function statsWriter(plugin, statsFile) {
  mkdirSync(dirname(statsFile), { recursive: true });
  return (fields) => appendFileSync(statsFile, `${JSON.stringify({ plugin, ...fields })}
`);
}

// shared/config.ts
function field(check, def) {
  return def.length === 0 ? { check } : { check, default: def[0] };
}
function reject(plugin, key, expected, value) {
  throw new Error(`${plugin}: ${key} must be ${expected}, got ${JSON.stringify(value)}`);
}
var absolutePath = () => field((plugin, key, value) => typeof value === "string" && value.startsWith("/") ? value : reject(plugin, key, "an absolute path", value), []);
var stringList = (description, accept = (item) => item !== "") => field((plugin, key, value) => Array.isArray(value) && value.length > 0 && value.every((item) => typeof item === "string" && accept(item)) ? value : reject(plugin, key, `a non-empty array of ${description}`, value), []);
function readConfig(plugin, raw, spec) {
  if (raw !== void 0 && (typeof raw !== "object" || raw === null || Array.isArray(raw))) throw new Error(`${plugin}: config must be an object, got ${JSON.stringify(raw)}`);
  const record = raw ?? {};
  const unknown = Object.keys(record).filter((key) => !Object.hasOwn(spec, key));
  if (unknown.length > 0) throw new Error(`${plugin}: unknown config keys ${JSON.stringify(unknown)}`);
  const config = {};
  for (const [key, entry] of Object.entries(spec)) {
    const value = record[key];
    config[key] = value === void 0 && "default" in entry ? entry.default : entry.check(plugin, key, value);
  }
  return config;
}

// plugins/tool-allowlist/core.ts
function parseConfig(config) {
  const parsed = readConfig("tool-allowlist", config, { allow: stringList("tool names"), statsFile: absolutePath() });
  if (new Set(parsed.allow).size !== parsed.allow.length) throw new Error(`tool-allowlist: allow has duplicate names: ${JSON.stringify(parsed.allow)}`);
  return parsed;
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

// plugins/tool-allowlist/index.ts
var name = "token-opt-tool-allowlist";
var inject = ["tools", "systemPrompt"];
function apply(ctx, rawConfig) {
  const config = parseConfig(rawConfig);
  const stat = statsWriter("tool-allowlist", config.statsFile);
  const plans = /* @__PURE__ */ new WeakMap();
  const failures = /* @__PURE__ */ new WeakMap();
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
    stat({ event: "allowlist", allowed: decided.allowed, denied: decided.denied, droppedSections: decided.droppedSections });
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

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

// plugins/schema-trim/core.ts
var EVERY_TOOL = "*";
var dropParams = {
  check: (plugin, key, value) => {
    const entries = typeof value === "object" && value !== null && !Array.isArray(value) ? Object.entries(value) : [];
    const valid = entries.length > 0 && entries.every(([tool, names]) => tool !== "" && Array.isArray(names) && names.length > 0 && names.every((name2) => typeof name2 === "string" && name2 !== ""));
    if (!valid) throw new Error(`${plugin}: ${key} must be a non-empty object of tool name (or "${EVERY_TOOL}") to a non-empty array of parameter names, got ${JSON.stringify(value)}`);
    return value;
  }
};
function parseConfig(config) {
  return readConfig("schema-trim", config, { dropParams, statsFile: absolutePath() });
}
function paramsFor(drop, tool) {
  return [.../* @__PURE__ */ new Set([...drop[EVERY_TOOL] ?? [], ...Object.hasOwn(drop, tool) ? drop[tool] : []])];
}
function trimSchema(schema, dropParams2) {
  const { properties, required } = schema.parameters;
  const chars = JSON.stringify(schema).length;
  const dropped = dropParams2.filter((name2) => properties !== void 0 && Object.hasOwn(properties, name2));
  const drop = new Set(dropParams2);
  const staleRequired = required?.some((name2) => drop.has(name2)) === true;
  if (dropped.length === 0 && !staleRequired) return { schema, dropped, chars, newChars: chars };
  const parameters = { ...schema.parameters };
  if (properties !== void 0) parameters.properties = Object.fromEntries(Object.entries(properties).filter(([name2]) => !drop.has(name2)));
  if (required !== void 0) parameters.required = required.filter((name2) => !drop.has(name2));
  const trimmed = { ...schema, parameters };
  return { schema: trimmed, dropped, chars, newChars: JSON.stringify(trimmed).length };
}
var FILL_VALUE = "n/a";
function fillDropped(args, parameters, dropParams2) {
  if (typeof args !== "object" || args === null || Array.isArray(args)) return void 0;
  const { properties, required } = parameters;
  const missing = (required ?? []).filter((name2) => dropParams2.includes(name2) && properties?.[name2]?.type === "string" && !Object.hasOwn(args, name2));
  if (missing.length === 0) return void 0;
  return { ...args, ...Object.fromEntries(missing.map((name2) => [name2, FILL_VALUE])) };
}

// plugins/schema-trim/index.ts
var name = "token-opt-schema-trim";
var inject = ["systemPrompt", "approval", "tools"];
function apply(ctx, rawConfig) {
  const config = parseConfig(rawConfig);
  const stat = statsWriter("schema-trim", config.statsFile);
  const reported = /* @__PURE__ */ new Set();
  const approval = ctx.approval;
  const systemPrompt = ctx.systemPrompt;
  const original = systemPrompt.assemble;
  const never = (session) => (approval.overrideOf(session) ?? approval.config.policy) === "never";
  systemPrompt.assemble = async function(context = {}) {
    const assembly = await original.call(this, context);
    if (context.agent === void 0 || !never(context.agent.session)) return assembly;
    const tools = assembly.tools.map((tool) => {
      const trimmed = trimSchema(tool, paramsFor(config.dropParams, tool.name));
      if (trimmed.dropped.length > 0 && !reported.has(tool.name)) {
        reported.add(tool.name);
        stat({ event: "trim", tool: tool.name, dropped: trimmed.dropped, chars: trimmed.chars, newChars: trimmed.newChars });
      }
      return trimmed.schema;
    });
    return { ...assembly, tools };
  };
  ctx.effect(() => () => {
    systemPrompt.assemble = original;
  });
  ctx.on("tools/execute", async (exec, next) => {
    const session = exec.agent?.session;
    const parameters = ctx.tools.get(exec.name, exec.agent)?.parameters;
    if (session !== void 0 && parameters !== void 0 && never(session)) {
      const filled = fillDropped(exec.arguments, parameters, paramsFor(config.dropParams, exec.name));
      if (filled !== void 0) exec.arguments = Object.freeze(filled);
    }
    return next();
  });
}
export {
  apply,
  inject,
  name
};

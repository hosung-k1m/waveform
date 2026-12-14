// plugins/skill-preload/index.ts
import { randomUUID } from "node:crypto";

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
var nonNegativeInt = (...def) => field((plugin, key, value) => Number.isInteger(value) && value >= 0 ? value : reject(plugin, key, "a non-negative integer", value), def);
var bool = (...def) => field((plugin, key, value) => typeof value === "boolean" ? value : reject(plugin, key, "a boolean", value), def);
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

// plugins/skill-preload/core.ts
function parseConfig(config) {
  return readConfig("skill-preload", config, { maxSkills: nonNegativeInt(), dropCatalog: bool(), statsFile: absolutePath() });
}
function selectPreload(catalog, maxSkills) {
  const names = catalog.filter((skill) => skill.modelInvocable).map((skill) => skill.name);
  return names.length > maxSkills ? void 0 : names;
}
function injectionFor(name2, text) {
  return { role: "user", content: [{ type: "text", text }], source: { kind: "skill-invocation", name: name2, form: "instructions" } };
}
function withInjections(messages, injections) {
  return [...messages, ...injections];
}
function repeatedSkillCall(call, preloaded) {
  if (call.name !== "skill") return void 0;
  const { name: name2 } = JSON.parse(call.arguments);
  return typeof name2 === "string" && preloaded.has(name2) ? name2 : void 0;
}
function withoutCatalog(messages) {
  return messages.filter((message) => message.source.kind !== "skill-catalog");
}

// plugins/skill-preload/index.ts
var name = "token-opt-skill-preload";
var inject = ["agents", "tools", "skills", "workingDirectory"];
function apply(ctx, rawConfig) {
  const config = parseConfig(rawConfig);
  const stat = statsWriter("skill-preload", config.statsFile);
  const decided = /* @__PURE__ */ new WeakSet();
  const catalogDropped = /* @__PURE__ */ new WeakSet();
  const preloaded = /* @__PURE__ */ new WeakMap();
  ctx.on("agent/pre-step", async ({ agent, signal }, next) => {
    const decision = await next();
    if (decision.kind === "reject") return decision;
    if (catalogDropped.has(agent)) return { ...decision, messages: withoutCatalog(decision.messages) };
    if (decided.has(agent)) return decision;
    const skillTool = ctx.tools.get("skill", agent);
    if (skillTool === void 0) return decision;
    decided.add(agent);
    signal.throwIfAborted();
    const lookup = { cwd: await ctx.workingDirectory.ensure(agent, signal), signal, scope: agent };
    const catalog = (await ctx.skills.list(lookup)).map((skill) => ({ name: skill.name, modelInvocable: skill.invocation.modelInvocable }));
    const names = selectPreload(catalog, config.maxSkills);
    if (names === void 0) {
      stat({ event: "skipped", catalog: catalog.length, preloaded: 0, chars: 0, maxSkills: config.maxSkills });
      return decision;
    }
    const injections = [];
    const preloadedNames = /* @__PURE__ */ new Set();
    let chars = 0;
    for (const skillName of names) {
      const skill = await ctx.skills.get(skillName, lookup);
      if (skill === void 0) throw new Error(`skill-preload: skill "${skillName}" is in the catalog but cannot be loaded`);
      const [block, ...rest] = skillTool.output.render({ name: skillName }, {
        name: skill.name,
        provider: skill.provider,
        ...skill.resourceBase === void 0 ? {} : { resourceBase: { ...skill.resourceBase } },
        content: skill.content
      });
      if (block?.type !== "text" || rest.length > 0) throw new Error("skill-preload: the skill tool rendered something other than one text block");
      chars += block.text.length;
      preloadedNames.add(skillName);
      injections.push({ id: randomUUID(), ...injectionFor(skillName, block.text) });
    }
    preloaded.set(agent.session, preloadedNames);
    stat({ event: "preloaded", catalog: catalog.length, preloaded: names.length, chars, dropCatalog: config.dropCatalog });
    if (config.dropCatalog) catalogDropped.add(agent);
    const messages = config.dropCatalog ? withoutCatalog(decision.messages) : decision.messages;
    return { ...decision, messages: withInjections(messages, injections) };
  }, { prepend: true });
  ctx.on("session/event", (session, event) => {
    if (event.type !== "tool/call") return;
    const repeated = repeatedSkillCall(event.data, preloaded.get(session) ?? /* @__PURE__ */ new Set());
    if (repeated !== void 0) stat({ event: "repeat-skill-call", skill: repeated });
  });
}
export {
  apply,
  inject,
  name
};

// plugins/skill-preload/index.ts
import { randomUUID } from "node:crypto";
import { appendFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";

// plugins/skill-preload/core.ts
function parseConfig(config) {
  const { maxSkills, dropCatalog, statsFile } = config ?? {};
  if (typeof maxSkills !== "number" || !Number.isInteger(maxSkills) || maxSkills < 0) {
    throw new Error(`skill-preload: maxSkills must be a non-negative integer, got ${JSON.stringify(maxSkills)}`);
  }
  if (typeof dropCatalog !== "boolean") {
    throw new Error(`skill-preload: dropCatalog must be a boolean, got ${JSON.stringify(dropCatalog)}`);
  }
  if (typeof statsFile !== "string" || !statsFile.startsWith("/")) {
    throw new Error(`skill-preload: statsFile must be an absolute path, got ${JSON.stringify(statsFile)}`);
  }
  return { maxSkills, dropCatalog, statsFile };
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
function statsLine(fields) {
  return `${JSON.stringify({ plugin: "skill-preload", ...fields })}
`;
}

// plugins/skill-preload/index.ts
var name = "token-opt-skill-preload";
var inject = ["agents", "tools", "skills", "workingDirectory"];
function apply(ctx, rawConfig) {
  const config = parseConfig(rawConfig);
  mkdirSync(dirname(config.statsFile), { recursive: true });
  const record = (fields) => appendFileSync(config.statsFile, statsLine(fields));
  const decided = /* @__PURE__ */ new WeakSet();
  const catalogDropped = /* @__PURE__ */ new WeakSet();
  const preloaded = /* @__PURE__ */ new Set();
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
      record({ event: "skipped", catalog: catalog.length, preloaded: 0, chars: 0, maxSkills: config.maxSkills });
      return decision;
    }
    const injections = [];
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
      preloaded.add(skillName);
      injections.push({ id: randomUUID(), ...injectionFor(skillName, block.text) });
    }
    record({ event: "preloaded", catalog: catalog.length, preloaded: names.length, chars, dropCatalog: config.dropCatalog });
    if (config.dropCatalog) catalogDropped.add(agent);
    const messages = config.dropCatalog ? withoutCatalog(decision.messages) : decision.messages;
    return { ...decision, messages: withInjections(messages, injections) };
  }, { prepend: true });
  ctx.on("session/event", (_session, event) => {
    if (event.type !== "tool/call") return;
    const repeated = repeatedSkillCall(event.data, preloaded);
    if (repeated !== void 0) record({ event: "repeat-skill-call", skill: repeated });
  });
}
export {
  apply,
  inject,
  name
};

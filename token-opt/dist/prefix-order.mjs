// plugins/prefix-order/index.ts
import { homedir } from "node:os";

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

// plugins/prefix-order/core.ts
var KINDS = ["hints", "skill", "rest"];
function parseConfig(config) {
  return readConfig("prefix-order", config, { statsFile: absolutePath() });
}
function classify(message) {
  if (message.source.kind === "run-hints") return "hints";
  if (message.source.kind === "skill-invocation") return "skill";
  return "rest";
}
function orderMessages(messages) {
  const kinds = messages.map(classify);
  const ordered = KINDS.flatMap((kind) => messages.filter((_, index) => kinds[index] === kind));
  return {
    messages: ordered,
    kinds: ordered.map(classify),
    moved: ordered.some((message, index) => message !== messages[index])
  };
}
var BASE_DIRECTORY = /^(Base directory for this skill: )(.+)$/m;
function stabilizeBaseDirectory(text, home) {
  if (!home.startsWith("/") || home.endsWith("/")) throw new Error(`prefix-order: home must be an absolute path without a trailing slash, got ${JSON.stringify(home)}`);
  let rewritten = false;
  const result = text.replace(BASE_DIRECTORY, (whole, label, path) => {
    if (!path.startsWith(`${home}/`)) return whole;
    rewritten = true;
    return `${label}~${path.slice(home.length)}`;
  });
  return { text: result, rewritten };
}
function stabilizeMessage(message, home) {
  let rewritten = false;
  const content = message.content.map((block) => {
    if (block.type !== "text" || block.text === void 0) return block;
    const result = stabilizeBaseDirectory(block.text, home);
    if (!result.rewritten) return block;
    rewritten = true;
    return { ...block, text: result.text };
  });
  return rewritten ? { message: { ...message, content }, rewritten } : { message, rewritten };
}

// plugins/prefix-order/index.ts
var name = "token-opt-prefix-order";
var inject = ["agents"];
function apply(ctx, rawConfig) {
  const config = parseConfig(rawConfig);
  const stat = statsWriter("prefix-order", config.statsFile);
  const decided = /* @__PURE__ */ new WeakSet();
  const preStep = async ({ agent }, next) => {
    const decision = await next();
    if (decision.kind === "reject" || decided.has(agent)) return decision;
    decided.add(agent);
    let baseDirectoriesRewritten = 0;
    const stabilized = decision.messages.map((message) => {
      if (classify(message) !== "skill") return message;
      const result = stabilizeMessage(message, homedir());
      if (result.rewritten) baseDirectoriesRewritten++;
      return result.message;
    });
    const ordered = orderMessages(stabilized);
    stat({ event: "ordered", order: ordered.kinds, moved: ordered.moved, baseDirectoriesRewritten });
    return { ...decision, messages: ordered.messages };
  };
  ctx.once("agent/inbox/inserted", () => {
    ctx.on("agent/pre-step", preStep, { prepend: true });
  });
}
export {
  apply,
  inject,
  name
};

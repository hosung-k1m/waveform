// shared/inject.ts
import { randomUUID } from "node:crypto";
function injectedMessage(injection) {
  return { id: randomUUID(), ...injection };
}
function appendOnFirstStep(ctx, build) {
  const decided = /* @__PURE__ */ new WeakSet();
  ctx.on("agent/pre-step", async ({ agent, signal }, next) => {
    const decision = await next();
    if (decision.kind === "reject" || decided.has(agent)) return decision;
    decided.add(agent);
    return { ...decision, messages: [...decision.messages, ...await build({ agent, signal })] };
  }, { prepend: true });
}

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

// plugins/run-hints/core.ts
function parseConfig(config) {
  return readConfig("run-hints", config, {
    hints: stringList("non-empty single-line strings", (hint) => hint.trim() !== "" && !hint.includes("\n")),
    statsFile: absolutePath()
  });
}
function injectionFor(hints) {
  return { role: "user", content: [{ type: "text", text: hints.join("\n") }], source: { kind: "run-hints", form: "instructions" } };
}

// plugins/run-hints/index.ts
var name = "token-opt-run-hints";
var inject = ["agents"];
function apply(ctx, rawConfig) {
  const config = parseConfig(rawConfig);
  const stat = statsWriter("run-hints", config.statsFile);
  appendOnFirstStep(ctx, () => {
    const injection = injectionFor(config.hints);
    stat({ event: "injected", chars: injection.content[0].text.length });
    return [injectedMessage(injection)];
  });
}
export {
  apply,
  inject,
  name
};

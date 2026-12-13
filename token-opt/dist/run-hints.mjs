// plugins/run-hints/index.ts
import { randomUUID } from "node:crypto";
import { appendFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";

// plugins/run-hints/core.ts
function parseConfig(config) {
  const record = config ?? {};
  const unknown = Object.keys(record).filter((key) => key !== "hints" && key !== "statsFile");
  if (unknown.length > 0) throw new Error(`run-hints: unknown config keys ${JSON.stringify(unknown)}`);
  const { hints, statsFile } = record;
  if (!Array.isArray(hints) || hints.length === 0 || hints.some((hint) => typeof hint !== "string" || hint.trim() === "" || hint.includes("\n"))) {
    throw new Error(`run-hints: hints must be a non-empty array of non-empty single-line strings, got ${JSON.stringify(hints)}`);
  }
  if (typeof statsFile !== "string" || !statsFile.startsWith("/")) {
    throw new Error(`run-hints: statsFile must be an absolute path, got ${JSON.stringify(statsFile)}`);
  }
  return { hints, statsFile };
}
function injectionFor(hints) {
  return { role: "user", content: [{ type: "text", text: hints.join("\n") }], source: { kind: "run-hints", form: "instructions" } };
}

// plugins/run-hints/index.ts
var name = "token-opt-run-hints";
var inject = ["agents"];
function apply(ctx, rawConfig) {
  const config = parseConfig(rawConfig);
  mkdirSync(dirname(config.statsFile), { recursive: true });
  const decided = /* @__PURE__ */ new WeakSet();
  ctx.on("agent/pre-step", async ({ agent }, next) => {
    const decision = await next();
    if (decision.kind === "reject" || decided.has(agent)) return decision;
    decided.add(agent);
    const injection = injectionFor(config.hints);
    appendFileSync(config.statsFile, `${JSON.stringify({ plugin: "run-hints", event: "injected", chars: injection.content[0].text.length })}
`);
    return { ...decision, messages: [...decision.messages, { id: randomUUID(), ...injection }] };
  }, { prepend: true });
}
export {
  apply,
  inject,
  name
};

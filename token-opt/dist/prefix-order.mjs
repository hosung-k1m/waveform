// plugins/prefix-order/index.ts
import { appendFileSync, mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { dirname } from "node:path";

// plugins/prefix-order/core.ts
var KINDS = ["hints", "skill", "rest"];
function parseConfig(config) {
  const record = config ?? {};
  const unknown = Object.keys(record).filter((key) => key !== "statsFile");
  if (unknown.length > 0) throw new Error(`prefix-order: unknown config keys ${JSON.stringify(unknown)}`);
  const { statsFile } = record;
  if (typeof statsFile !== "string" || !statsFile.startsWith("/")) {
    throw new Error(`prefix-order: statsFile must be an absolute path, got ${JSON.stringify(statsFile)}`);
  }
  return { statsFile };
}
function classify(message) {
  if (message.source.kind === "run-hints") return "hints";
  if (message.source.kind === "skill-invocation" && message.source.name !== "workspace-preview") return "skill";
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
function statsLine(fields) {
  return `${JSON.stringify({ plugin: "prefix-order", ...fields })}
`;
}

// plugins/prefix-order/index.ts
var name = "token-opt-prefix-order";
var inject = ["agents"];
function apply(ctx, rawConfig) {
  const config = parseConfig(rawConfig);
  mkdirSync(dirname(config.statsFile), { recursive: true });
  const decided = /* @__PURE__ */ new WeakSet();
  const preStep = async ({ agent, turn, step }, next) => {
    const decision = await next();
    if (decision.kind === "reject") return decision;
    if (decided.has(agent)) {
      appendFileSync(config.statsFile, statsLine({ event: "step", turn, step, applied: "persisted" }));
      return decision;
    }
    decided.add(agent);
    let baseDirectoriesRewritten = 0;
    const stabilized = decision.messages.map((message) => {
      if (classify(message) !== "skill") return message;
      const result = stabilizeMessage(message, homedir());
      if (result.rewritten) baseDirectoriesRewritten++;
      return result.message;
    });
    const ordered = orderMessages(stabilized);
    appendFileSync(config.statsFile, statsLine({
      event: "step",
      turn,
      step,
      applied: "ordered",
      order: ordered.kinds,
      moved: ordered.moved,
      baseDirectoriesRewritten
    }));
    return { ...decision, messages: ordered.messages };
  };
  let registered = false;
  ctx.on("agent/inbox/inserted", () => {
    if (registered) return;
    registered = true;
    ctx.on("agent/pre-step", preStep, { prepend: true });
  });
}
export {
  apply,
  inject,
  name
};

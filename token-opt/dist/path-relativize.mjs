// shared/result.ts
function isModelFacing(exec, result, decision) {
  return decision.kind === "accept" && !Object.hasOwn(decision, "value") && exec.parent === void 0 && !result.isError;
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

// plugins/path-relativize/core.ts
var TOOLS = ["read", "write", "read_image", "edit"];
function parseConfig(config) {
  return readConfig("path-relativize", config, { statsFile: absolutePath() });
}
function relativePath(path, root) {
  if (root === "/" || root.endsWith("/")) throw new Error(`path-relativize: root must be an absolute path other than / without a trailing slash, got ${JSON.stringify(root)}`);
  return path.startsWith(`${root}/`) && path.length > root.length + 1 ? path.slice(root.length + 1) : path;
}
var ENVELOPE_PATH = /^<path>([^\n]*)<\/path>(?=\n)/;
var EDIT_SENTENCE = /^The file (.+?) has been updated/;
function relativizeText(tool, text, root) {
  if (tool === "edit") {
    return text.replace(EDIT_SENTENCE, (whole, path) => whole.replace(path, relativePath(path, root)));
  }
  if (tool === "read" || tool === "write" || tool === "read_image") {
    return text.replace(ENVELOPE_PATH, (_whole, path) => `<path>${relativePath(path, root)}</path>`);
  }
  return text;
}

// plugins/path-relativize/index.ts
var name = "token-opt-path-relativize";
var inject = ["tools", "fs", "workingDirectory"];
function apply(ctx, rawConfig) {
  const config = parseConfig(rawConfig);
  const stat = statsWriter("path-relativize", config.statsFile);
  ctx.on("tools/post-execute", async (exec, result, next) => {
    const decision = await next();
    if (!isModelFacing(exec, result, decision)) return decision;
    if (!TOOLS.includes(exec.name)) return decision;
    const agent = exec.agent;
    if (agent === void 0) throw new Error(`path-relativize: no agent for ${exec.name} ${exec.callId}`);
    const cwd = await ctx.workingDirectory.ensure(agent, exec.signal);
    const root = ctx.fs.processPath(await ctx.fs.resolve(".", { cwd, signal: exec.signal }));
    const content = decision.content ?? result.content;
    let before = 0;
    let after = 0;
    const rewritten = content.map((block) => {
      if (block.type !== "text") return block;
      const text = relativizeText(exec.name, block.text, root);
      if (text === block.text) return block;
      before += block.text.length;
      after += text.length;
      return { ...block, text };
    });
    if (before === 0) return decision;
    stat({ event: "rewritten", callId: exec.callId, tool: exec.name, chars: before, newChars: after });
    return { kind: "accept", content: rewritten, ...decision.additionalContexts === void 0 ? {} : { additionalContexts: decision.additionalContexts } };
  });
}
export {
  apply,
  inject,
  name
};

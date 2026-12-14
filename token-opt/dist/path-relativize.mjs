// plugins/path-relativize/index.ts
import { appendFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";

// plugins/path-relativize/core.ts
var TOOLS = ["read", "write", "read_image", "edit"];
function parseConfig(config) {
  const record = config ?? {};
  const unknown = Object.keys(record).filter((key) => key !== "statsFile");
  if (unknown.length > 0) throw new Error(`path-relativize: unknown config keys ${JSON.stringify(unknown)}`);
  const { statsFile } = record;
  if (typeof statsFile !== "string" || !statsFile.startsWith("/")) {
    throw new Error(`path-relativize: statsFile must be an absolute path, got ${JSON.stringify(statsFile)}`);
  }
  return { statsFile };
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
function statsLine(fields) {
  return `${JSON.stringify({ plugin: "path-relativize", ...fields })}
`;
}

// plugins/path-relativize/index.ts
var name = "token-opt-path-relativize";
var inject = ["tools", "fs", "workingDirectory"];
function apply(ctx, rawConfig) {
  const config = parseConfig(rawConfig);
  mkdirSync(dirname(config.statsFile), { recursive: true });
  ctx.on("tools/post-execute", async (exec, result, next) => {
    const decision = await next();
    if (decision.kind !== "accept" || Object.hasOwn(decision, "value") || exec.parent !== void 0 || result.isError) return decision;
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
    appendFileSync(config.statsFile, statsLine({ event: "rewritten", callId: exec.callId, tool: exec.name, charsBefore: before, charsAfter: after }));
    return { kind: "accept", content: rewritten, ...decision.additionalContexts === void 0 ? {} : { additionalContexts: decision.additionalContexts } };
  });
}
export {
  apply,
  inject,
  name
};

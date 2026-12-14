// plugins/workspace-preview/index.ts
import { randomUUID } from "node:crypto";
import { appendFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";

// plugins/workspace-preview/core.ts
var MAX_LINE_LENGTH = 2e3;
function parseConfig(config) {
  const raw = config ?? {};
  for (const key of ["maxDepth", "maxEntries", "maxFileBytes", "maxTotalBytes"]) {
    const value = raw[key];
    if (typeof value !== "number" || !Number.isInteger(value) || value < 1) {
      throw new Error(`workspace-preview: ${key} must be a positive integer, got ${JSON.stringify(value)}`);
    }
  }
  if (raw.relativePaths !== void 0 && typeof raw.relativePaths !== "boolean") {
    throw new Error(`workspace-preview: relativePaths must be a boolean, got ${JSON.stringify(raw.relativePaths)}`);
  }
  if (typeof raw.statsFile !== "string" || !raw.statsFile.startsWith("/")) {
    throw new Error(`workspace-preview: statsFile must be an absolute path, got ${JSON.stringify(raw.statsFile)}`);
  }
  return raw;
}
function decodeText(bytes) {
  if (bytes.includes(0)) return void 0;
  try {
    return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
  } catch {
    return void 0;
  }
}
async function inlineFiles(entries, config, read) {
  const files = [];
  const skipped = [];
  let bytes = 0;
  for (const entry of entries) {
    if (entry.type !== "file") continue;
    const size = entry.size ?? Infinity;
    if (size > config.maxFileBytes || bytes + size > config.maxTotalBytes) {
      skipped.push(entry);
      continue;
    }
    const raw = await read(entry);
    const text = decodeText(raw);
    if (text === void 0 || bytes + raw.length > config.maxTotalBytes) {
      skipped.push(entry);
      continue;
    }
    bytes += raw.length;
    files.push({ entry, text });
  }
  return { files, skipped, bytes };
}
function renderFile(displayPath, text) {
  const lines = text.split("\n");
  if (lines.at(-1) === "") lines.pop();
  const numbered = lines.map((line, index) => {
    const stripped = line.endsWith("\r") ? line.slice(0, -1) : line;
    const bounded = stripped.length > MAX_LINE_LENGTH ? `${stripped.slice(0, MAX_LINE_LENGTH)}... (line truncated to ${MAX_LINE_LENGTH} chars)` : stripped;
    return `${index + 1}: ${bounded}`;
  });
  const footer = `(End of file - total ${lines.length} lines)`;
  const body = numbered.length > 0 ? `${numbered.join("\n")}

${footer}` : footer;
  return `<path>${displayPath}</path>
<type>file</type>
<content>
${body}
</content>`;
}
function renderListing(entries, truncated) {
  const lines = entries.map((entry) => entry.type === "directory" ? `${entry.path}/` : entry.size === void 0 ? entry.path : `${entry.path} (${entry.size} bytes)`);
  if (truncated) lines.push("(listing truncated: more entries exist than are shown)");
  return lines.length > 0 ? lines.join("\n") : "(empty)";
}
function renderPreview(entries, truncated, inlined, displayPath) {
  const parts = [
    "<workspace_preview>",
    "These are the working directory's files as they were when the session started.",
    "",
    "<listing>",
    renderListing(entries, truncated),
    "</listing>"
  ];
  for (const file of inlined.files) parts.push("", renderFile(displayPath(file.entry), file.text));
  if (inlined.skipped.length > 0) {
    parts.push("", `Not inlined (binary, too large, or over budget; use read): ${inlined.skipped.map((entry) => entry.path).join(", ")}`);
  }
  parts.push("</workspace_preview>");
  return parts.join("\n");
}
function injectionFor(text) {
  return {
    role: "user",
    content: [{ type: "text", text }],
    source: { kind: "skill-invocation", name: "workspace-preview", form: "instructions" }
  };
}
function withInjections(messages, injections) {
  return [...messages, ...injections];
}
function statsLine(fields) {
  return `${JSON.stringify({ plugin: "workspace-preview", ...fields })}
`;
}

// plugins/workspace-preview/index.ts
var name = "token-opt-workspace-preview";
var inject = ["agents", "fs", "workingDirectory"];
function apply(ctx, rawConfig) {
  const config = parseConfig(rawConfig);
  mkdirSync(dirname(config.statsFile), { recursive: true });
  const decided = /* @__PURE__ */ new WeakSet();
  async function walk(root, signal, limits) {
    const entries = [];
    const targets = /* @__PURE__ */ new Map();
    let truncated = false;
    async function visit(dir, prefix, depth) {
      for (const child of await ctx.fs.listDir(dir, signal)) {
        if (entries.length >= limits.maxEntries) {
          truncated = true;
          return;
        }
        const path = `${prefix}${child.name}`;
        entries.push({ path, type: child.type, ...child.size === void 0 ? {} : { size: child.size } });
        targets.set(path, child.target);
        if (child.type !== "directory") continue;
        if (depth >= limits.maxDepth) truncated = true;
        else await visit(child.target, `${path}/`, depth + 1);
        if (truncated && entries.length >= limits.maxEntries) return;
      }
    }
    await visit(root, "", 1);
    return { entries, targets, truncated };
  }
  ctx.on("agent/pre-step", async ({ agent, signal }, next) => {
    const decision = await next();
    if (decision.kind === "reject" || decided.has(agent)) return decision;
    decided.add(agent);
    const started = performance.now();
    signal.throwIfAborted();
    const cwd = await ctx.workingDirectory.ensure(agent, signal);
    const root = await ctx.fs.resolve(".", { cwd, signal });
    const { entries, targets, truncated } = await walk(root, signal, config);
    const target = (entry) => targets.get(entry.path) ?? (() => {
      throw new Error(`workspace-preview: no target for ${entry.path}`);
    })();
    const inlined = await inlineFiles(entries, config, (entry) => ctx.fs.readBytes(target(entry), signal, config.maxFileBytes));
    for (const file of inlined.files) {
      const info = await ctx.fs.stat(target(file.entry), signal);
      if (info?.type === "file") ctx.emit("fs/observed", target(file.entry), { kind: "present", version: info.version }, { agent });
    }
    const text = renderPreview(entries, truncated, inlined, (entry) => config.relativePaths === true ? entry.path : ctx.fs.processPath(target(entry)));
    appendFileSync(config.statsFile, statsLine({
      event: "injected",
      entries: entries.length,
      truncated,
      files: inlined.files.length,
      bytes: inlined.bytes,
      skipped: inlined.skipped.length,
      chars: text.length,
      micros: Math.round((performance.now() - started) * 1e3)
    }));
    return { ...decision, messages: withInjections(decision.messages, [{ id: randomUUID(), ...injectionFor(text) }]) };
  }, { prepend: true });
}
export {
  apply,
  inject,
  name
};

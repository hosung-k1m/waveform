// plugins/hashline/index.ts
import { appendFileSync, mkdirSync } from "node:fs";
import { dirname, isAbsolute } from "node:path";

// plugins/hashline/core.ts
import { createHash } from "node:crypto";
var HASHED_LINE_CAP = 2e3;
var STALE_CONTEXT = 3;
function hashLine(text, hashChars) {
  return createHash("sha1").update(text.slice(0, HASHED_LINE_CAP)).digest("hex").slice(0, hashChars);
}
function tagLine(number, text, hashChars) {
  return `${number}#${hashLine(text, hashChars)}: ${text}`;
}
var READ_ENVELOPE = /^(<path>[^\n]*<\/path>\n<type>file<\/type>\n<content>\n)([\s\S]*?)(\n<\/content>)$/;
var READ_FOOTER = /(?:^|\n\n)\((?:Output capped|Showing lines|End of file)[^\n]*\)$/;
var TRUNCATION_SUFFIX = /\.\.\. \(line truncated to (\d+) chars\)$/;
function tagReadOutput(output, hashChars) {
  const envelope = READ_ENVELOPE.exec(output);
  if (envelope === null) throw new Error("hashline: read output does not match the expected <content> envelope");
  const [, head, body, tail] = envelope;
  const footer = READ_FOOTER.exec(body);
  if (footer === null) throw new Error("hashline: read output has no footer");
  const lineBlock = body.slice(0, footer.index);
  const footerText = body.slice(footer.index);
  const tagged = [];
  let expected;
  if (lineBlock.length > 0) {
    for (const raw of lineBlock.split("\n")) {
      const match = /^(\d+): ([\s\S]*)$/.exec(raw);
      if (match === null) throw new Error(`hashline: read line is not "N: text": ${JSON.stringify(raw.slice(0, 40))}`);
      const number = Number(match[1]);
      if (expected !== void 0 && number !== expected) throw new Error(`hashline: read line numbers are not consecutive at ${number}`);
      expected = number + 1;
      const shown = match[2];
      const cut = TRUNCATION_SUFFIX.exec(shown)?.index ?? shown.length;
      tagged.push(`${number}#${hashLine(shown.slice(0, cut), hashChars)}: ${shown}`);
    }
  }
  const text = head + tagged.join("\n") + footerText + tail;
  return { text, addedChars: text.length - output.length, lines: tagged.length };
}
function splitLines(content) {
  const lines = [];
  for (const piece of content.match(/[^\n]*\n|[^\n]+$/g) ?? []) {
    const eol = piece.endsWith("\r\n") ? "\r\n" : piece.endsWith("\n") ? "\n" : "";
    lines.push({ text: piece.slice(0, piece.length - eol.length), eol });
  }
  return lines;
}
function joinLines(lines) {
  return lines.map((line) => line.text + line.eol).join("");
}
var REF_HASH = /^[0-9a-f]{2,3}$/;
function parseRef(value, where, hashChars) {
  if (typeof value !== "object" || value === null) throw new Error(`${where} must be {line, hash}`);
  const { line, hash } = value;
  if (typeof line !== "number" || !Number.isInteger(line) || line < 1) throw new Error(`${where}.line must be a positive integer`);
  if (typeof hash !== "string" || !REF_HASH.test(hash) || hash.length !== hashChars) {
    throw new Error(`${where}.hash must be the ${hashChars} hex characters after "#" in the read output`);
  }
  return { line, hash };
}
function parseEditArgs(args, hashChars) {
  const { file_path: filePath, edits } = args ?? {};
  if (typeof filePath !== "string" || filePath.trim().length === 0) throw new Error("file_path must be a non-empty string");
  if (!Array.isArray(edits) || edits.length === 0) throw new Error("edits must be a non-empty array");
  return {
    filePath,
    edits: edits.map((raw, index) => {
      const { start, end, new_text: newText } = raw ?? {};
      if (typeof newText !== "string") throw new Error(`edits[${index}].new_text must be a string`);
      const edit = { start: parseRef(start, `edits[${index}].start`, hashChars), end: parseRef(end, `edits[${index}].end`, hashChars), newText };
      if (edit.end.line < edit.start.line) throw new Error(`edits[${index}]: end line ${edit.end.line} is before start line ${edit.start.line}`);
      return edit;
    })
  };
}
function renderAround(lines, from, to, hashChars) {
  const first = Math.max(1, from - STALE_CONTEXT);
  const last = Math.min(lines.length, to + STALE_CONTEXT);
  const out = [];
  for (let number = first; number <= last; number++) out.push(tagLine(number, lines[number - 1].text, hashChars));
  return out.join("\n");
}
function newLines(newText, eol, lastEol) {
  if (newText.length === 0) return [];
  const body = newText.endsWith("\n") ? newText.slice(0, newText.endsWith("\r\n") ? -2 : -1) : newText;
  const texts = body.split(/\r?\n/);
  return texts.map((text, i) => ({ text, eol: i === texts.length - 1 ? lastEol : eol }));
}
function applyEdits(content, edits, filePath, hashChars) {
  const lines = splitLines(content);
  const mismatches = [];
  const freshBlocks = [];
  for (const edit of edits) {
    const bad = [];
    for (const ref of [edit.start, edit.end]) {
      const label = `${ref.line}#${ref.hash}`;
      const actual = lines[ref.line - 1];
      if (actual === void 0) bad.push({ ref: label, reason: `line ${ref.line} does not exist (file has ${lines.length} lines)` });
      else if (hashLine(actual.text, hashChars) !== ref.hash) bad.push({ ref: label, reason: `line ${ref.line} now hashes to ${hashLine(actual.text, hashChars)}` });
    }
    if (bad.length > 0) {
      mismatches.push(...bad);
      const clampedFrom = Math.min(edit.start.line, Math.max(1, lines.length));
      const clampedTo = Math.min(edit.end.line, Math.max(1, lines.length));
      freshBlocks.push(renderAround(lines, clampedFrom, clampedTo, hashChars));
    }
  }
  if (mismatches.length > 0) return { kind: "stale", mismatches, fresh: freshBlocks.join("\n...\n") };
  const ordered = [...edits].sort((a, b) => a.start.line - b.start.line);
  for (let i = 1; i < ordered.length; i++) {
    const previous = ordered[i - 1];
    const current = ordered[i];
    if (current.start.line <= previous.end.line) {
      throw new Error(`edits overlap: lines ${previous.start.line}-${previous.end.line} and ${current.start.line}-${current.end.line}`);
    }
  }
  const dominantEol = lines.find((line) => line.eol !== "")?.eol ?? "\n";
  let oldStringChars = 0;
  let newStringChars = 0;
  let baselineRequestChars = 0;
  const result = [...lines];
  for (const edit of [...ordered].reverse()) {
    const count = edit.end.line - edit.start.line + 1;
    const replaced = result.slice(edit.start.line - 1, edit.end.line);
    const lastEol = replaced.at(-1).eol;
    const oldString = replaced.map((line) => line.text).join("\n");
    oldStringChars += oldString.length;
    newStringChars += edit.newText.length;
    baselineRequestChars += JSON.stringify({ file_path: filePath, old_string: oldString, new_string: edit.newText }).length;
    const inserted = newLines(edit.newText, replaced.find((line) => line.eol !== "")?.eol ?? dominantEol, lastEol);
    result.splice(edit.start.line - 1, count, ...inserted);
    if (inserted.length === 0 && lastEol === "" && edit.start.line > 1) {
      const before = result[edit.start.line - 2];
      result[edit.start.line - 2] = { text: before.text, eol: "" };
    }
  }
  return { kind: "ok", content: joinLines(result), applied: edits.length, oldStringChars, newStringChars, baselineRequestChars };
}
function renderStaleError(filePath, mismatches, fresh) {
  return `hashline_edit rejected, nothing written to ${filePath}: ${mismatches.map((m) => `${m.ref} (${m.reason})`).join("; ")}.
Current lines around the stale range, as N#hash: text:
${fresh}
Retry with these references.`;
}

// plugins/hashline/index.ts
var name = "token-opt-hashline";
var inject = ["tools", "fs", "workingDirectory"];
var DESCRIPTION = 'Edit an existing UTF-8 text file by replacing line ranges, using the N#hash references that `read` prints (each line is shown as `N#hash: text`). Each edit gives start and end references copied from the read output, as {line: N, hash: "hash"}, and new_text, which replaces lines start..end inclusive (empty string deletes them; to insert, replace a line with itself plus the new lines). new_text holds the replacement lines without N#hash prefixes. Edits in one call must not overlap; they are applied together, and if any hash no longer matches the file nothing is written and the error shows the current tagged lines so you can retry without reading again.';
var REF_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["line", "hash"],
  properties: { line: { type: "integer", minimum: 1 }, hash: { type: "string" } }
};
function validate(config) {
  if (typeof config !== "object" || config === null) throw new Error("token-opt-hashline: config is required");
  const { hashChars, statsFile, hideEdit } = config;
  if (hashChars !== 2 && hashChars !== 3) throw new Error(`token-opt-hashline: hashChars must be 2 or 3 (got ${String(hashChars)})`);
  if (typeof statsFile !== "string" || !isAbsolute(statsFile)) throw new Error(`token-opt-hashline: statsFile must be an absolute path (got ${String(statsFile)})`);
  if (typeof hideEdit !== "boolean") throw new Error(`token-opt-hashline: hideEdit must be true or false (got ${String(hideEdit)})`);
  return { hashChars, statsFile, hideEdit };
}
function apply(ctx, rawConfig) {
  const { hashChars, statsFile, hideEdit } = validate(rawConfig);
  mkdirSync(dirname(statsFile), { recursive: true });
  const stat = (record) => {
    appendFileSync(statsFile, `${JSON.stringify({ plugin: "hashline", ...record })}
`);
  };
  ctx.on("tools/post-execute", async (exec, result, next) => {
    const decision = await next();
    if (exec.name !== "read" || result.isError || decision.kind !== "accept" || Object.hasOwn(decision, "value")) return decision;
    const started = performance.now();
    const content = decision.content ?? result.content;
    const [only] = content;
    if (content.length !== 1 || only?.type !== "text") throw new Error("hashline: read result is not a single text block");
    const tagged = tagReadOutput(only.text, hashChars);
    stat({ event: "read", lines: tagged.lines, addedChars: tagged.addedChars, originalChars: only.text.length, micros: Math.round((performance.now() - started) * 1e3) });
    return {
      kind: "accept",
      content: [{ type: "text", text: tagged.text }],
      ...decision.additionalContexts === void 0 ? {} : { additionalContexts: decision.additionalContexts }
    };
  });
  const tool = {
    name: "hashline_edit",
    description: DESCRIPTION,
    parameters: {
      type: "object",
      additionalProperties: false,
      required: ["file_path", "edits"],
      properties: {
        file_path: { type: "string", description: "Path to edit, as given to read." },
        edits: {
          type: "array",
          minItems: 1,
          items: {
            type: "object",
            additionalProperties: false,
            required: ["start", "end", "new_text"],
            properties: {
              start: { ...REF_SCHEMA, description: "First line to replace, from the read output." },
              end: { ...REF_SCHEMA, description: "Last line to replace (same as start for one line)." },
              new_text: { type: "string", description: "Replacement lines, without N#hash prefixes. Empty string deletes the range." }
            }
          }
        }
      }
    },
    output: {
      schema: { type: "object", additionalProperties: false, required: ["path", "applied"], properties: { path: { type: "string" }, applied: { type: "integer" } } },
      render: (_args, value) => {
        const { path, applied } = value;
        return [{ type: "text", text: `The file ${path} has been updated: ${applied} edit${applied === 1 ? "" : "s"} applied.` }];
      }
    },
    async execute(args, exec) {
      const started = performance.now();
      const input = parseEditArgs(args, hashChars);
      const cwd = exec.agent === void 0 ? void 0 : await ctx.workingDirectory.ensure(exec.agent, exec.signal);
      const target = await ctx.fs.resolve(input.filePath, { ...cwd !== void 0 ? { cwd } : {}, signal: exec.signal });
      const before = await ctx.fs.readText(target, exec.signal);
      const outcome = applyEdits(before, input.edits, input.filePath, hashChars);
      const requestChars = JSON.stringify(args).length;
      if (outcome.kind === "stale") {
        stat({ event: "hashline_edit", edits: input.edits.length, applied: 0, mismatches: outcome.mismatches.length, requestChars, micros: Math.round((performance.now() - started) * 1e3) });
        throw new Error(renderStaleError(target.displayPath, outcome.mismatches, outcome.fresh));
      }
      const intent = await ctx.waterfall("fs/write-intent", target, exec, () => void 0);
      const written = await ctx.fs.writeText(target, outcome.content, intent, exec.signal);
      ctx.emit("fs/observed", target, { kind: "present", version: written.version }, exec);
      stat({
        event: "hashline_edit",
        edits: input.edits.length,
        applied: outcome.applied,
        mismatches: 0,
        requestChars,
        baselineRequestChars: outcome.baselineRequestChars,
        oldStringChars: outcome.oldStringChars,
        newTextChars: outcome.newStringChars,
        micros: Math.round((performance.now() - started) * 1e3)
      });
      return { path: ctx.fs.processPath(target), applied: outcome.applied };
    }
  };
  ctx.tools.register(tool);
  if (hideEdit) {
    ctx.on("agent/created", ({ agent }) => {
      agent.ctx.tools.restrict({ deny: ["edit"] });
      return void 0;
    });
  }
}
export {
  apply,
  inject,
  name
};

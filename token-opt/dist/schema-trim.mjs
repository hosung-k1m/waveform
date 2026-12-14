// plugins/schema-trim/index.ts
import { appendFileSync, mkdirSync } from "node:fs";
import { dirname, isAbsolute } from "node:path";

// plugins/schema-trim/core.ts
function validateDropParams(value) {
  if (!Array.isArray(value) || value.length === 0 || value.some((name2) => typeof name2 !== "string" || name2 === "")) {
    throw new Error(`schema-trim: dropParams must be a non-empty list of parameter names, got ${JSON.stringify(value)}`);
  }
  return value;
}
function trimSchema(schema, dropParams) {
  const { properties, required } = schema.parameters;
  const dropped = dropParams.filter((name2) => properties !== void 0 && Object.hasOwn(properties, name2));
  const drop = new Set(dropParams);
  const staleRequired = required?.some((name2) => drop.has(name2)) === true;
  if (dropped.length === 0 && !staleRequired) return { schema, dropped, savedChars: 0 };
  const parameters = { ...schema.parameters };
  if (properties !== void 0) parameters.properties = Object.fromEntries(Object.entries(properties).filter(([name2]) => !drop.has(name2)));
  if (required !== void 0) parameters.required = required.filter((name2) => !drop.has(name2));
  const trimmed = { ...schema, parameters };
  return { schema: trimmed, dropped, savedChars: JSON.stringify(schema).length - JSON.stringify(trimmed).length };
}
var FILL_VALUE = "n/a";
function fillDropped(args, parameters, dropParams) {
  if (typeof args !== "object" || args === null || Array.isArray(args)) return void 0;
  const { properties, required } = parameters;
  const missing = (required ?? []).filter((name2) => dropParams.includes(name2) && properties?.[name2]?.type === "string" && !Object.hasOwn(args, name2));
  if (missing.length === 0) return void 0;
  return { ...args, ...Object.fromEntries(missing.map((name2) => [name2, FILL_VALUE])) };
}

// plugins/schema-trim/index.ts
var name = "token-opt-schema-trim";
var inject = ["systemPrompt", "approval", "tools"];
function apply(ctx, config) {
  if (typeof config?.statsFile !== "string" || !isAbsolute(config.statsFile)) throw new Error(`schema-trim: statsFile must be an absolute path, got ${JSON.stringify(config?.statsFile)}`);
  const dropParams = validateDropParams(config.dropParams);
  mkdirSync(dirname(config.statsFile), { recursive: true });
  const reported = /* @__PURE__ */ new Set();
  const approval = ctx.approval;
  const systemPrompt = ctx.systemPrompt;
  const original = systemPrompt.assemble;
  const never = (session) => (approval.overrideOf(session) ?? approval.config.policy) === "never";
  systemPrompt.assemble = async function(context = {}) {
    const assembly = await original.call(this, context);
    if (context.agent === void 0 || !never(context.agent.session)) return assembly;
    const tools = assembly.tools.map((tool) => {
      const trimmed = trimSchema(tool, dropParams);
      if (trimmed.dropped.length > 0 && !reported.has(tool.name)) {
        reported.add(tool.name);
        appendFileSync(config.statsFile, `${JSON.stringify({ plugin: "schema-trim", event: "trim", tool: tool.name, dropped: trimmed.dropped, savedChars: trimmed.savedChars })}
`);
      }
      return trimmed.schema;
    });
    return { ...assembly, tools };
  };
  ctx.effect(() => () => {
    systemPrompt.assemble = original;
  });
  ctx.on("tools/execute", async (exec, next) => {
    const session = exec.agent?.session;
    const parameters = ctx.tools.get(exec.name, exec.agent)?.parameters;
    if (session !== void 0 && parameters !== void 0 && never(session)) {
      const filled = fillDropped(exec.arguments, parameters, dropParams);
      if (filled !== void 0) exec.arguments = Object.freeze(filled);
    }
    return next();
  });
}
export {
  apply,
  inject,
  name
};

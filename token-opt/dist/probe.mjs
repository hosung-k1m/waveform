// plugins/probe/index.ts
import { writeFileSync } from "node:fs";
var name = "token-opt-probe";
var inject = ["tools"];
function apply(ctx, config) {
  writeFileSync(config.marker, `tools service: ${typeof ctx.tools}`);
}
export {
  apply,
  inject,
  name
};

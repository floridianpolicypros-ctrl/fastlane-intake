import { toE164 } from "../../../bbrc-release-alerts/src/outbound.js";
import { BBRC } from "../../../bbrc-release-alerts/src/config.js";

export { toE164 };

export function phoneForAgent(agentId, env) {
  const map = {
    louis: env && env.LOUIS_PHONE,
    maurice: env && env.MAURICE_PHONE,
    carlos: (env && env.CARLOS_CELL) || BBRC.carlosCell,
  };
  return toE164(map[agentId] || "");
}

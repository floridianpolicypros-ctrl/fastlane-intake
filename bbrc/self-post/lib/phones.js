import { toE164 } from "../../../bbrc-release-alerts/src/outbound.js";
import { BBRC } from "../../../bbrc-release-alerts/src/config.js";
import { agentById, agentEmail, agentPhone } from "./roster.js";

export { toE164 };

export function phoneForAgent(agentId, env) {
  if (agentId === "carlos") return toE164((env && env.CARLOS_CELL) || BBRC.carlosCell);
  return agentPhone(agentById(agentId), env);
}

export function emailForAgent(agentId, env) {
  return agentEmail(agentId, env);
}

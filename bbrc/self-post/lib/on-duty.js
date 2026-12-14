import { LOUIS_WINDOW } from "./booking.js";
import { etParts } from "./et.js";
import { agentById } from "./roster.js";

export function onDutyAgentId(now, env) {
  const override = env && env.ON_DUTY_AGENT_ID;
  if (override === "carlos" || agentById(override)) return override;
  const et = etParts(now);
  if (
    et.weekday >= 1 && et.weekday <= 6
    && et.minutes >= LOUIS_WINDOW.startMinute
    && et.minutes <= LOUIS_WINDOW.endMinute
  ) return "louis";
  return "carlos";
}

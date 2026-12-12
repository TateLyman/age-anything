import type { Rule } from "../context.ts";
import type { RuleMeta } from "../types.ts";
import { COGNITION_RULES } from "./cognition.ts";
import { HEARING_RULES } from "./hearing.ts";
import { MOTOR_RULES } from "./motor.ts";
import { VISION_RULES } from "./vision.ts";

export const ALL_RULES: Rule[] = [...VISION_RULES, ...MOTOR_RULES, ...COGNITION_RULES, ...HEARING_RULES];
export const RULE_METAS: RuleMeta[] = ALL_RULES.map((r) => r.meta);

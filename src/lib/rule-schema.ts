import { z } from "zod";
import { CURRENCIES } from "./types";

export const RuleConditionSchema = z.object({
  field: z.enum(["vendor", "total", "currency", "category", "docType", "confidence"]),
  operator: z.enum(["equals", "contains", "gt", "gte", "lt", "lte"]),
  value: z.union([z.string().max(120), z.number()]),
  currency: z.enum(CURRENCIES).optional(),
});

export const RuleInputSchema = z.object({
  name: z.string().trim().min(1).max(100),
  enabled: z.boolean(),
  trigger: z.enum(["extracted", "approved"]),
  match: z.enum(["all", "any"]),
  conditions: z.array(RuleConditionSchema).max(8),
  action: z.object({
    type: z.enum(["slack_approval", "webhook", "google_sheets", "auto_approve", "flag_review"]),
    target: z.string().max(120).optional(),
  }),
});
export type RuleInput = z.infer<typeof RuleInputSchema>;

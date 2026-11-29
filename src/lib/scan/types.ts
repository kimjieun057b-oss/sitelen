import { z } from "zod";
import type { AiExplanation } from "@/lib/ai/types";

export const ScanCategorySchema = z.enum([
  "performance",
  "seo",
  "accessibility",
  "security",
  "aeo",
]);
export type ScanCategory = z.infer<typeof ScanCategorySchema>;

export const CATEGORY_LABEL: Record<ScanCategory, string> = {
  performance: "성능",
  seo: "기본 SEO",
  accessibility: "접근성",
  security: "보안",
  aeo: "AEO/GEO",
};

export const ScanSeveritySchema = z.enum(["low", "medium", "high"]);
export type ScanSeverity = z.infer<typeof ScanSeveritySchema>;

export const SEVERITY_LABEL: Record<ScanSeverity, string> = {
  high: "높음",
  medium: "중간",
  low: "낮음",
};

export const ScanStatusSchema = z.enum([
  "found",
  "improved",
  "unresolved",
  "unverifiable",
]);
export type ScanStatus = z.infer<typeof ScanStatusSchema>;

export const CheckResultSchema = z.object({
  checkId: z.string(),
  category: ScanCategorySchema,
  severity: ScanSeveritySchema,
  evidence: z.string(),
  recommendation: z.string(),
  status: ScanStatusSchema,
  verificationMethod: z.string(),
  toolVersion: z.string(),
  timestamp: z.string(),
});
export type CheckResult = z.infer<typeof CheckResultSchema>;

export const CategoryResultSchema = z.object({
  category: ScanCategorySchema,
  label: z.string(),
  score: z.number().min(0).max(100),
  summary: z.string(),
});
export type CategoryResult = z.infer<typeof CategoryResultSchema>;

export const ScanStepStateSchema = z.enum([
  "pending",
  "in-progress",
  "done",
  "failed",
]);
export type ScanStepState = z.infer<typeof ScanStepStateSchema>;

export const ScanStepSchema = z.object({
  id: z.string(),
  label: z.string(),
  state: ScanStepStateSchema,
});
export type ScanStep = z.infer<typeof ScanStepSchema>;

export const ScanJobStatusSchema = z.enum([
  "queued",
  "running",
  "completed",
  "failed",
  "partial",
]);
export type ScanJobStatus = z.infer<typeof ScanJobStatusSchema>;

export type ScanJob = {
  jobId: string;
  targetUrl: string;
  status: ScanJobStatus;
  steps: ScanStep[];
  categoryResults: CategoryResult[];
  checkResults: CheckResult[];
  aiExplanation: AiExplanation | null;
  error: string | null;
  createdAt: string;
  finishedAt: string | null;
};

export const ScanRequestSchema = z.object({
  targetUrl: z.string().url(),
});
export type ScanRequest = z.infer<typeof ScanRequestSchema>;

export const JOB_STEP_DEFINITIONS: Array<{ id: string; label: string }> = [
  { id: "validate-url", label: "URL 검증" },
  { id: "performance", label: "성능 검사 (Lighthouse)" },
  { id: "accessibility", label: "접근성 검사 (axe-core)" },
  { id: "seo", label: "기본 SEO 검사" },
  { id: "normalize", label: "결과 정규화" },
];

export function createInitialSteps(): ScanStep[] {
  return JOB_STEP_DEFINITIONS.map((def, index) => ({
    id: def.id,
    label: def.label,
    state: index === 0 ? "in-progress" : "pending",
  }));
}

const SEVERITY_PENALTY: Record<ScanSeverity, number> = {
  high: 25,
  medium: 12,
  low: 5,
};

export function scoreFromIssues(issues: CheckResult[]): number {
  const penalty = issues.reduce(
    (sum, issue) => sum + SEVERITY_PENALTY[issue.severity],
    0,
  );
  return Math.max(0, 100 - penalty);
}

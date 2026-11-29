import { getSupabaseAdminClient } from "@/lib/supabase/server";
import type { AiExplanation } from "@/lib/ai/types";
import type {
  CategoryResult,
  CheckResult,
  ScanCategory,
  ScanJob,
  ScanStep,
  ScanStepState,
} from "@/lib/scan/types";

const REQUESTED_CHECKS: ScanCategory[] = ["performance", "seo", "accessibility"];

type ScanJobRow = {
  id: string;
  target_url: string;
  status: ScanJob["status"];
  steps_json: ScanStep[];
  category_results_json: CategoryResult[];
  ai_explanation_json: AiExplanation | null;
  error: string | null;
  created_at: string;
  finished_at: string | null;
};

type ScanResultRow = {
  check_id: string;
  category: CheckResult["category"];
  severity: CheckResult["severity"];
  evidence_json: string;
  recommendation: string;
  status: CheckResult["status"];
  verification_method: string;
  tool_version: string;
  created_at: string;
};

function rowToCheckResult(row: ScanResultRow): CheckResult {
  return {
    checkId: row.check_id,
    category: row.category,
    severity: row.severity,
    evidence: row.evidence_json,
    recommendation: row.recommendation,
    status: row.status,
    verificationMethod: row.verification_method,
    toolVersion: row.tool_version,
    timestamp: row.created_at,
  };
}

export async function createJob(
  jobId: string,
  targetUrl: string,
  steps: ScanStep[],
): Promise<ScanJob> {
  const supabase = getSupabaseAdminClient();
  const createdAt = new Date().toISOString();

  const { error } = await supabase.from("scan_jobs").insert({
    id: jobId,
    target_url: targetUrl,
    requested_checks: REQUESTED_CHECKS,
    status: "queued",
    steps_json: steps,
    category_results_json: [],
    ai_explanation_json: null,
    error: null,
    created_at: createdAt,
    finished_at: null,
  });
  if (error) throw error;

  return {
    jobId,
    targetUrl,
    status: "queued",
    steps,
    categoryResults: [],
    checkResults: [],
    aiExplanation: null,
    error: null,
    createdAt,
    finishedAt: null,
  };
}

export async function getJob(jobId: string): Promise<ScanJob | undefined> {
  const supabase = getSupabaseAdminClient();

  const { data: jobRow, error: jobError } = await supabase
    .from("scan_jobs")
    .select(
      "id, target_url, status, steps_json, category_results_json, ai_explanation_json, error, created_at, finished_at",
    )
    .eq("id", jobId)
    .maybeSingle<ScanJobRow>();
  if (jobError) throw jobError;
  if (!jobRow) return undefined;

  const { data: resultRows, error: resultsError } = await supabase
    .from("scan_results")
    .select("check_id, category, severity, evidence_json, recommendation, status, verification_method, tool_version, created_at")
    .eq("job_id", jobId)
    .order("created_at", { ascending: true })
    .returns<ScanResultRow[]>();
  if (resultsError) throw resultsError;

  return {
    jobId: jobRow.id,
    targetUrl: jobRow.target_url,
    status: jobRow.status,
    steps: jobRow.steps_json,
    categoryResults: jobRow.category_results_json,
    checkResults: (resultRows ?? []).map(rowToCheckResult),
    aiExplanation: jobRow.ai_explanation_json,
    error: jobRow.error,
    createdAt: jobRow.created_at,
    finishedAt: jobRow.finished_at,
  };
}

export async function updateJob(
  jobId: string,
  patch: Partial<ScanJob>,
): Promise<ScanJob | undefined> {
  const supabase = getSupabaseAdminClient();

  const jobPatch: Record<string, unknown> = {};
  if (patch.status !== undefined) jobPatch.status = patch.status;
  if (patch.error !== undefined) jobPatch.error = patch.error;
  if (patch.finishedAt !== undefined) jobPatch.finished_at = patch.finishedAt;
  if (patch.categoryResults !== undefined) jobPatch.category_results_json = patch.categoryResults;
  if (patch.steps !== undefined) jobPatch.steps_json = patch.steps;
  if (patch.aiExplanation !== undefined) jobPatch.ai_explanation_json = patch.aiExplanation;

  if (Object.keys(jobPatch).length > 0) {
    const { error } = await supabase.from("scan_jobs").update(jobPatch).eq("id", jobId);
    if (error) throw error;
  }

  if (patch.checkResults && patch.checkResults.length > 0) {
    const rows = patch.checkResults.map((check) => ({
      job_id: jobId,
      check_id: check.checkId,
      category: check.category,
      severity: check.severity,
      evidence_json: check.evidence,
      recommendation: check.recommendation,
      status: check.status,
      verification_method: check.verificationMethod,
      tool_version: check.toolVersion,
      created_at: check.timestamp,
    }));
    const { error } = await supabase.from("scan_results").insert(rows);
    if (error) throw error;
  }

  return getJob(jobId);
}

export async function updateStep(
  jobId: string,
  stepId: string,
  state: ScanStepState,
): Promise<void> {
  const supabase = getSupabaseAdminClient();

  const { data, error } = await supabase
    .from("scan_jobs")
    .select("steps_json")
    .eq("id", jobId)
    .maybeSingle<{ steps_json: ScanStep[] }>();
  if (error) throw error;
  if (!data) return;

  const steps = data.steps_json.map((step) => (step.id === stepId ? { ...step, state } : step));

  const { error: updateError } = await supabase
    .from("scan_jobs")
    .update({ steps_json: steps })
    .eq("id", jobId);
  if (updateError) throw updateError;
}

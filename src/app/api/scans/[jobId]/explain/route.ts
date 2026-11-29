import { getAiProvider } from "@/lib/ai/provider";
import { fail, ok } from "@/lib/api-response";
import { getJob, updateJob } from "@/lib/scan/store";

export async function POST(
  _request: Request,
  ctx: RouteContext<"/api/scans/[jobId]/explain">,
): Promise<Response> {
  const { jobId } = await ctx.params;

  let job;
  try {
    job = await getJob(jobId);
  } catch (error) {
    console.error(`[scan:${jobId}] failed to load job for explain`, error);
    return fail("INTERNAL_ERROR", "진단 결과를 불러오지 못했습니다.", 500);
  }

  if (!job) {
    return fail("NOT_FOUND", "해당 진단 작업을 찾을 수 없습니다.", 404);
  }

  if (job.status === "queued" || job.status === "running") {
    return fail("VALIDATION_ERROR", "진단이 아직 완료되지 않았습니다.", 409);
  }

  if (job.aiExplanation) {
    return ok({ aiExplanation: job.aiExplanation });
  }

  let aiExplanation;
  try {
    aiExplanation = await getAiProvider().explainScan(job);
  } catch (error) {
    console.error(`[scan:${jobId}] AI explanation failed`, error);
    return fail("AI_PROVIDER_ERROR", "AI 설명을 생성하지 못했습니다.", 502);
  }

  try {
    await updateJob(jobId, { aiExplanation });
  } catch (error) {
    console.error(`[scan:${jobId}] failed to save AI explanation`, error);
    return fail("INTERNAL_ERROR", "AI 설명을 저장하지 못했습니다.", 500);
  }

  return ok({ aiExplanation });
}

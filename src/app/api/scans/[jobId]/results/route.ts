import { fail, ok } from "@/lib/api-response";
import { getJob } from "@/lib/scan/store";

export async function GET(
  _request: Request,
  ctx: RouteContext<"/api/scans/[jobId]/results">,
): Promise<Response> {
  const { jobId } = await ctx.params;

  let job;
  try {
    job = await getJob(jobId);
  } catch (error) {
    console.error(`[scan:${jobId}] failed to load results`, error);
    return fail("INTERNAL_ERROR", "진단 결과를 불러오지 못했습니다.", 500);
  }

  if (!job) {
    return fail("NOT_FOUND", "해당 진단 작업을 찾을 수 없습니다.", 404);
  }

  return ok({
    status: job.status,
    categoryResults: job.categoryResults,
    checkResults: job.checkResults,
    aiExplanation: job.aiExplanation,
  });
}

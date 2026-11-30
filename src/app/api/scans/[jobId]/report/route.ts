import { fail } from "@/lib/api-response";
import { buildMarkdownReport, buildReportFilename } from "@/lib/scan/report";
import { getJob } from "@/lib/scan/store";

export async function GET(
  _request: Request,
  ctx: RouteContext<"/api/scans/[jobId]/report">,
): Promise<Response> {
  const { jobId } = await ctx.params;

  let job;
  try {
    job = await getJob(jobId);
  } catch (error) {
    console.error(`[scan:${jobId}] failed to load report`, error);
    return fail("INTERNAL_ERROR", "진단 결과를 불러오지 못했습니다.", 500);
  }

  if (!job) {
    return fail("NOT_FOUND", "해당 진단 작업을 찾을 수 없습니다.", 404);
  }

  if (job.status === "queued" || job.status === "running") {
    return fail("VALIDATION_ERROR", "진단이 아직 완료되지 않았습니다.", 409);
  }

  const markdown = buildMarkdownReport(job);
  return new Response(markdown, {
    status: 200,
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Content-Disposition": `attachment; filename="${buildReportFilename(job)}"`,
    },
  });
}

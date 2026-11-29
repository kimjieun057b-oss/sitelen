import { randomUUID } from "node:crypto";
import { fail, ok } from "@/lib/api-response";
import { runScanJob } from "@/lib/scan/runJob";
import { resolveValidatedUrl, SsrfBlockedError } from "@/lib/scan/ssrf";
import { createJob } from "@/lib/scan/store";
import { ScanRequestSchema, createInitialSteps } from "@/lib/scan/types";

export async function POST(request: Request): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return fail("VALIDATION_ERROR", "요청 본문이 올바른 JSON이 아닙니다.", 400);
  }

  const parsed = ScanRequestSchema.safeParse(body);
  if (!parsed.success) {
    return fail("VALIDATION_ERROR", "targetUrl이 올바르지 않습니다.", 400, parsed.error.flatten());
  }

  try {
    await resolveValidatedUrl(parsed.data.targetUrl);
  } catch (error) {
    if (error instanceof SsrfBlockedError) {
      return fail("SSRF_BLOCKED", error.message, 400);
    }
    return fail("VALIDATION_ERROR", "URL을 확인할 수 없습니다.", 400);
  }

  const jobId = randomUUID();
  try {
    await createJob(jobId, parsed.data.targetUrl, createInitialSteps());
  } catch (error) {
    console.error(`[scan:${jobId}] failed to create job`, error);
    return fail("INTERNAL_ERROR", "진단 작업을 생성하지 못했습니다.", 500);
  }

  // Fire-and-forget: the scan runs in the background while the client polls status.
  void runScanJob(jobId, parsed.data.targetUrl).catch((error: unknown) => {
    console.error(`[scan:${jobId}] unhandled error`, error);
  });

  return ok({ jobId, status: "queued" }, { status: 201 });
}

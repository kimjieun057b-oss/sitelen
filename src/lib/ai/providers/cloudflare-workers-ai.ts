import { STATE_LABEL, sortBySeverity } from "@/lib/scan/check-labels";
import { CATEGORY_LABEL, SEVERITY_LABEL, type ScanJob } from "@/lib/scan/types";
import type { AiExplanation, AiProvider } from "@/lib/ai/types";

const PROVIDER_NAME = "cloudflare-workers-ai";
const MODEL = "@cf/meta/llama-3.1-8b-instruct";

const SYSTEM_PROMPT =
  "당신은 웹사이트 진단 보고서를 설명하는 어시스턴트입니다. " +
  "아래에 주어진 검사 결과(근거)만을 바탕으로 한국어로 요약하고 우선순위를 설명하세요. " +
  "주어진 근거에 없는 내용을 지어내지 마세요. 심각도가 높은 항목을 먼저 설명하고, " +
  "각 항목에 대해 왜 중요한지와 어떤 순서로 고치면 좋을지 간단히 안내하세요. " +
  "'검증 불가' 상태인 항목은 문제가 없다고 말하지 말고 확인이 더 필요하다고 설명하세요.";

export class CloudflareWorkersAiProvider implements AiProvider {
  async explainScan(job: ScanJob): Promise<AiExplanation> {
    const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
    const apiToken = process.env.CLOUDFLARE_API_TOKEN;
    if (!accountId || !apiToken) {
      throw new Error(
        "CLOUDFLARE_ACCOUNT_ID / CLOUDFLARE_API_TOKEN 환경변수가 설정되지 않았습니다. .env.local을 확인하세요.",
      );
    }

    const prompt = buildPrompt(job);
    const url = `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/${MODEL}`;

    const response = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: prompt },
        ],
      }),
      signal: AbortSignal.timeout(30_000),
    });

    if (!response.ok) {
      const body = await response.text().catch(() => "");
      throw new Error(`Workers AI 요청 실패 (${response.status}): ${body.slice(0, 500)}`);
    }

    const data = (await response.json()) as {
      success?: boolean;
      result?: { response?: string };
      errors?: Array<{ message?: string }>;
    };

    if (!data.success || !data.result?.response) {
      const message = data.errors?.[0]?.message ?? "알 수 없는 오류";
      throw new Error(`Workers AI 응답 오류: ${message}`);
    }

    return {
      text: data.result.response.trim(),
      provider: PROVIDER_NAME,
      model: MODEL,
      generatedAt: new Date().toISOString(),
    };
  }
}

function buildPrompt(job: ScanJob): string {
  const lines: string[] = [];
  lines.push(`대상 URL: ${job.targetUrl}`);
  lines.push("");
  lines.push("카테고리별 점수:");
  for (const category of job.categoryResults) {
    lines.push(`- ${category.label}: ${category.score}점 (${category.summary})`);
  }
  lines.push("");
  lines.push("세부 검사 결과:");
  for (const check of sortBySeverity(job.checkResults)) {
    lines.push(
      `- [${CATEGORY_LABEL[check.category]}/${SEVERITY_LABEL[check.severity]}/${STATE_LABEL[check.status]}] ${check.evidence} → ${check.recommendation}`,
    );
  }
  return lines.join("\n");
}

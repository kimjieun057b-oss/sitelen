import { SCAN_DISCLAIMER, STATE_LABEL, getCheckTitle, sortBySeverity } from "@/lib/scan/check-labels";
import { CATEGORY_LABEL, SEVERITY_LABEL, type ScanJob } from "@/lib/scan/types";

export function buildMarkdownReport(job: ScanJob): string {
  const lines: string[] = [];

  lines.push("# Sitelen 진단 보고서");
  lines.push("");
  lines.push(`- 대상 URL: ${job.targetUrl}`);
  lines.push(`- 작업 ID: ${job.jobId}`);
  lines.push(`- 진단 시작: ${job.createdAt}`);
  if (job.finishedAt) lines.push(`- 진단 완료: ${job.finishedAt}`);
  lines.push(`- 상태: ${job.status}`);
  if (job.error) lines.push(`- 참고: ${job.error}`);
  lines.push("");

  lines.push("## 카테고리별 점수");
  lines.push("");
  lines.push("| 카테고리 | 점수 | 요약 |");
  lines.push("|---|---|---|");
  for (const category of job.categoryResults) {
    lines.push(`| ${category.label} | ${category.score} | ${category.summary} |`);
  }
  lines.push("");

  lines.push("## 세부 검사 결과");
  lines.push("");
  const sorted = sortBySeverity(job.checkResults);
  if (sorted.length === 0) {
    lines.push("발견된 항목이 없습니다.");
    lines.push("");
  }
  for (const check of sorted) {
    lines.push(`### ${getCheckTitle(check)}`);
    lines.push("");
    lines.push(`- 카테고리: ${CATEGORY_LABEL[check.category]}`);
    lines.push(`- 심각도: ${SEVERITY_LABEL[check.severity]}`);
    lines.push(`- 상태: ${STATE_LABEL[check.status]}`);
    lines.push(`- 근거: ${check.evidence}`);
    lines.push(`- 권장 조치: ${check.recommendation}`);
    lines.push("");
  }

  if (job.aiExplanation) {
    lines.push("## AI 해석 (참고용)");
    lines.push("");
    lines.push(`> 이 섹션은 AI(${job.aiExplanation.provider}/${job.aiExplanation.model})가 생성한 참고용 설명입니다. 위 세부 검사 결과가 근거의 원본입니다.`);
    lines.push("");
    lines.push(job.aiExplanation.text);
    lines.push("");
  }

  lines.push("---");
  lines.push("");
  lines.push(`※ ${SCAN_DISCLAIMER}`);

  return lines.join("\n");
}

/** 파일명 형식: yymmdd-검사한호스트명-siteLen.md */
export function buildReportFilename(job: ScanJob): string {
  const dateStr = formatDateYYMMDD(job.finishedAt ?? job.createdAt);

  let host: string;
  try {
    host = new URL(job.targetUrl).hostname;
  } catch {
    host = job.targetUrl.replace(/[^a-zA-Z0-9.-]/g, "-");
  }

  return `${dateStr}-${host}-siteLen.md`;
}

function formatDateYYMMDD(iso: string): string {
  const date = new Date(iso);
  const yy = String(date.getUTCFullYear()).slice(-2);
  const mm = String(date.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(date.getUTCDate()).padStart(2, "0");
  return `${yy}${mm}${dd}`;
}

import AxeBuilder from "@axe-core/playwright";
import type { Page } from "playwright";
import type { CheckResult, ScanSeverity } from "@/lib/scan/types";

const TOOL_VERSION = "axe-core@4.14.1";
const MAX_ATTEMPTS = 2;

const IMPACT_SEVERITY: Record<string, ScanSeverity> = {
  critical: "high",
  serious: "high",
  moderate: "medium",
  minor: "low",
};

export async function runAccessibilityChecks(page: Page): Promise<CheckResult[]> {
  // axe-core's injected-script analysis occasionally fails under headless
  // automation / machine load; one retry absorbs that before we report the
  // check itself as unverifiable rather than silently hiding the attempt.
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    const result = await runOnce(page);
    if (result) return result;
  }

  return [unverifiableCheck(new Date().toISOString())];
}

async function runOnce(page: Page): Promise<CheckResult[] | null> {
  const timestamp = new Date().toISOString();

  let results;
  try {
    results = await new AxeBuilder({ page }).analyze();
  } catch (error) {
    console.error("axe-core analyze() failed", error instanceof Error ? error.message : error);
    return null;
  }

  return results.violations.map((violation) => {
    const severity = IMPACT_SEVERITY[violation.impact ?? "moderate"] ?? "medium";
    const nodeCount = violation.nodes.length;

    return {
      checkId: `a11y.${violation.id}`,
      category: "accessibility",
      severity,
      evidence: `${violation.description} (영향받은 요소 ${nodeCount}개)`,
      recommendation: violation.help,
      status: "found",
      verificationMethod: "axe-core",
      toolVersion: TOOL_VERSION,
      timestamp,
    };
  });
}

function unverifiableCheck(timestamp: string): CheckResult {
  return {
    checkId: "a11y.axe-core",
    category: "accessibility",
    severity: "medium",
    evidence: "axe-core 실행에 실패했습니다.",
    recommendation: "대상 페이지가 정상적으로 로드되는지 확인한 뒤 다시 시도하세요.",
    status: "unverifiable",
    verificationMethod: "axe-core",
    toolVersion: TOOL_VERSION,
    timestamp,
  };
}

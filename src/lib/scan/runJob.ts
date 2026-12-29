import { chromium, type Page } from "playwright";
import { runAccessibilityChecks } from "@/lib/scan/checks/accessibility";
import { runPerformanceChecks } from "@/lib/scan/checks/performance";
import { runSeoChecks } from "@/lib/scan/checks/seo";
import { resolveValidatedUrl, SsrfBlockedError } from "@/lib/scan/ssrf";
import { getJob, updateJob, updateStep } from "@/lib/scan/store";
import {
  CATEGORY_LABEL,
  scoreFromIssues,
  type CategoryResult,
  type CheckResult,
  type ScanCategory,
} from "@/lib/scan/types";

const NAVIGATION_TIMEOUT_MS = 20_000;

export async function runScanJob(jobId: string, rawTargetUrl: string): Promise<void> {
  await updateJob(jobId, { status: "running" });

  const checkResults: CheckResult[] = [];
  let browser: Awaited<ReturnType<typeof chromium.launch>> | null = null;

  try {
    const validatedUrl = await resolveValidatedUrl(rawTargetUrl);

    browser = await chromium.launch({ headless: true });
    // @axe-core/playwright requires a page created from an explicit context
    // (browser.newPage() alone makes its internal cross-frame re-scan fail).
    const context = await browser.newContext();
    const page = await context.newPage();
    page.setDefaultNavigationTimeout(NAVIGATION_TIMEOUT_MS);
    await page.goto(validatedUrl, { waitUntil: "load" });

    await updateStep(jobId, "validate-url", "done");
    await updateStep(jobId, "performance", "in-progress");

    const performance = await runPerformanceStage(jobId, validatedUrl);
    checkResults.push(...performance.checks);
    await updateStep(jobId, "performance", "done");
    await updateStep(jobId, "accessibility", "in-progress");

    const accessibilityChecks = await runAccessibilityStage(jobId, page);
    checkResults.push(...accessibilityChecks);
    await updateStep(jobId, "accessibility", "done");
    await updateStep(jobId, "seo", "in-progress");

    const seo = await runSeoStage(jobId, page, validatedUrl);
    checkResults.push(...seo.checks);
    await updateStep(jobId, "seo", "done");
    await updateStep(jobId, "normalize", "in-progress");

    const categoryResults = buildCategoryResults(performance.score, seo.score, checkResults);

    await updateStep(jobId, "normalize", "done");
    await updateJob(jobId, {
      status: "completed",
      categoryResults,
      checkResults,
      finishedAt: new Date().toISOString(),
    });
  } catch (error) {
    const job = await getJob(jobId);
    const failedStep = job?.steps.find((step) => step.state === "in-progress");
    if (failedStep) await updateStep(jobId, failedStep.id, "failed");

    if (error instanceof SsrfBlockedError) {
      await updateJob(jobId, {
        status: "failed",
        error: error.message,
        finishedAt: new Date().toISOString(),
      });
      return;
    }

    // Partial results: report whatever checks did complete rather than discarding them.
    const categoryResults = buildCategoryResults(0, 0, checkResults);
    await updateJob(jobId, {
      status: checkResults.length > 0 ? "partial" : "failed",
      error: error instanceof Error ? error.message : "알 수 없는 오류가 발생했습니다.",
      categoryResults,
      checkResults,
      finishedAt: new Date().toISOString(),
    });
  } finally {
    await browser?.close();
  }
}

// Each check tool runs in its own isolated try/catch so one tool crashing
// (e.g. axe-core occasionally throwing from deep inside Playwright/Node
// internals) can't take down categories that would otherwise have succeeded
// — it degrades to "unverifiable" for that category instead of aborting the
// whole job.

async function runPerformanceStage(
  jobId: string,
  targetUrl: string,
): Promise<{ score: number; checks: CheckResult[] }> {
  try {
    return await runPerformanceChecks(targetUrl);
  } catch (error) {
    console.error(`[scan:${jobId}] performance check crashed`, error);
    return { score: 0, checks: [unverifiableCheck("performance", "perf.lighthouse", "Lighthouse", "lighthouse@13.6.0")] };
  }
}

async function runAccessibilityStage(jobId: string, page: Page): Promise<CheckResult[]> {
  try {
    return await runAccessibilityChecks(page);
  } catch (error) {
    console.error(`[scan:${jobId}] accessibility check crashed`, error);
    return [unverifiableCheck("accessibility", "a11y.axe-core", "axe-core", "axe-core@4.14.1")];
  }
}

async function runSeoStage(
  jobId: string,
  page: Page,
  targetUrl: string,
): Promise<{ score: number; checks: CheckResult[] }> {
  try {
    return await runSeoChecks(page, targetUrl);
  } catch (error) {
    console.error(`[scan:${jobId}] seo check crashed`, error);
    return {
      score: 0,
      checks: [unverifiableCheck("seo", "seo.checker", "렌더링된 DOM 파싱", "sitelen-seo-checker@0.2.0")],
    };
  }
}

function unverifiableCheck(
  category: ScanCategory,
  checkId: string,
  verificationMethod: string,
  toolVersion: string,
): CheckResult {
  return {
    checkId,
    category,
    severity: "medium",
    evidence: `${CATEGORY_LABEL[category]} 검사 중 예기치 않은 오류가 발생해 결과를 확인할 수 없습니다.`,
    recommendation: "대상 페이지가 정상적으로 로드되는지 확인한 뒤 다시 시도하세요.",
    status: "unverifiable",
    verificationMethod,
    toolVersion,
    timestamp: new Date().toISOString(),
  };
}

function buildCategoryResults(
  performanceScore: number,
  seoScore: number,
  checks: CheckResult[],
): CategoryResult[] {
  const seoIssues = checks.filter((c) => c.category === "seo");
  const a11yIssues = checks.filter((c) => c.category === "accessibility");

  const results: CategoryResult[] = [
    {
      category: "performance",
      label: CATEGORY_LABEL.performance,
      score: performanceScore,
      summary: summarize(checks.filter((c) => c.category === "performance")),
    },
    {
      category: "seo",
      label: CATEGORY_LABEL.seo,
      score: seoScore,
      summary: summarize(seoIssues),
    },
    {
      category: "accessibility",
      label: CATEGORY_LABEL.accessibility,
      score: scoreFromIssues(a11yIssues),
      summary: summarize(a11yIssues),
    },
  ];

  return results;
}

function summarize(issues: CheckResult[]): string {
  if (issues.length === 0) return "발견된 문제가 없습니다.";
  const top = issues.find((issue) => issue.severity === "high") ?? issues[0];
  return issues.length === 1 ? top.evidence : `${top.evidence} 외 ${issues.length - 1}건`;
}

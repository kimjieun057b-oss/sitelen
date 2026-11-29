import { chromium } from "playwright";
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
} from "@/lib/scan/types";

const NAVIGATION_TIMEOUT_MS = 20_000;

export async function runScanJob(jobId: string, rawTargetUrl: string): Promise<void> {
  updateJob(jobId, { status: "running" });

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

    updateStep(jobId, "validate-url", "done");
    updateStep(jobId, "performance", "in-progress");

    const performance = await runPerformanceChecks(validatedUrl);
    checkResults.push(...performance.checks);
    updateStep(jobId, "performance", "done");
    updateStep(jobId, "accessibility", "in-progress");

    const accessibilityChecks = await runAccessibilityChecks(page);
    checkResults.push(...accessibilityChecks);
    updateStep(jobId, "accessibility", "done");
    updateStep(jobId, "seo", "in-progress");

    const seoChecks = await runSeoChecks(page, validatedUrl);
    checkResults.push(...seoChecks);
    updateStep(jobId, "seo", "done");
    updateStep(jobId, "normalize", "in-progress");

    const categoryResults = buildCategoryResults(performance.score, checkResults);

    updateStep(jobId, "normalize", "done");
    updateJob(jobId, {
      status: "completed",
      categoryResults,
      checkResults,
      finishedAt: new Date().toISOString(),
    });
  } catch (error) {
    const job = getJob(jobId);
    const failedStep = job?.steps.find((step) => step.state === "in-progress");
    if (failedStep) updateStep(jobId, failedStep.id, "failed");

    if (error instanceof SsrfBlockedError) {
      updateJob(jobId, {
        status: "failed",
        error: error.message,
        finishedAt: new Date().toISOString(),
      });
      return;
    }

    // Partial results: report whatever checks did complete rather than discarding them.
    const categoryResults = buildCategoryResults(0, checkResults);
    updateJob(jobId, {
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

function buildCategoryResults(performanceScore: number, checks: CheckResult[]): CategoryResult[] {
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
      score: scoreFromIssues(seoIssues),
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

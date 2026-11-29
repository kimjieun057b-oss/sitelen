import * as chromeLauncher from "chrome-launcher";
import { chromium } from "playwright";
import lighthouse from "lighthouse";
import type { CheckResult, ScanSeverity } from "@/lib/scan/types";

const TOOL_VERSION = "lighthouse@13.6.0";
const MAX_ATTEMPTS = 2;

const METRIC_AUDITS: Array<{
  auditId: string;
  checkId: string;
  label: string;
  recommendation: string;
}> = [
  {
    auditId: "largest-contentful-paint",
    checkId: "perf.lcp",
    label: "LCP(최대 콘텐츠풀 페인트)",
    recommendation: "핵심 콘텐츠 이미지를 최적화하고 렌더링 차단 리소스를 줄이세요.",
  },
  {
    auditId: "total-blocking-time",
    checkId: "perf.tbt",
    label: "TBT(총 차단 시간)",
    recommendation: "긴 JavaScript 작업을 쪼개고 불필요한 스크립트를 지연 로드하세요.",
  },
  {
    auditId: "cumulative-layout-shift",
    checkId: "perf.cls",
    label: "CLS(누적 레이아웃 이동)",
    recommendation: "이미지·광고 요소에 명시적 크기를 지정해 레이아웃 이동을 줄이세요.",
  },
];

type PerformanceResult = {
  score: number;
  checks: CheckResult[];
};

export async function runPerformanceChecks(targetUrl: string): Promise<PerformanceResult> {
  // Lighthouse's trace collection is occasionally flaky under headless automation
  // (a dropped audit can null out the whole category score even when every
  // individual metric we track looks fine) — one retry absorbs that noise
  // before we report the run as unverifiable.
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    const result = await runOnce(targetUrl);
    if (result) return result;
  }
  return {
    score: 0,
    checks: [unverifiablePerformanceCheck(new Date().toISOString())],
  };
}

async function runOnce(targetUrl: string): Promise<PerformanceResult | null> {
  const timestamp = new Date().toISOString();
  const chrome = await chromeLauncher.launch({
    chromePath: chromium.executablePath(),
    chromeFlags: ["--headless=new", "--no-sandbox", "--disable-gpu"],
  });

  try {
    const runnerResult = await lighthouse(targetUrl, {
      port: chrome.port,
      output: "json",
      logLevel: "error",
      onlyCategories: ["performance"],
    });

    const categoryScore = runnerResult?.lhr?.categories.performance?.score;
    if (!runnerResult?.lhr || categoryScore === null || categoryScore === undefined) {
      return null;
    }

    const { lhr } = runnerResult;
    const score = Math.round(categoryScore * 100);

    const checks: CheckResult[] = [];
    for (const metric of METRIC_AUDITS) {
      const audit = lhr.audits[metric.auditId];
      const auditScore = audit?.score;
      if (auditScore === null || auditScore === undefined) continue;
      if (auditScore >= 0.9) continue; // within Lighthouse's "good" band, nothing to report

      const severity: ScanSeverity = auditScore < 0.5 ? "high" : "medium";
      checks.push({
        checkId: metric.checkId,
        category: "performance",
        severity,
        evidence: `${metric.label}: ${audit.displayValue ?? audit.numericValue}`,
        recommendation: metric.recommendation,
        status: "found",
        verificationMethod: "Lighthouse",
        toolVersion: TOOL_VERSION,
        timestamp,
      });
    }

    return { score, checks };
  } catch {
    return null;
  } finally {
    await chrome.kill();
  }
}

function unverifiablePerformanceCheck(timestamp: string): CheckResult {
  return {
    checkId: "perf.lighthouse",
    category: "performance",
    severity: "medium",
    evidence: "Lighthouse 실행에 실패했습니다.",
    recommendation: "대상 사이트가 응답하는지 확인한 뒤 다시 시도하세요.",
    status: "unverifiable",
    verificationMethod: "Lighthouse",
    toolVersion: TOOL_VERSION,
    timestamp,
  };
}

import type { Page } from "playwright";
import type { CheckResult } from "@/lib/scan/types";

const TOOL_VERSION = "sitelen-seo-checker@0.1.0";

type DomSeoSnapshot = {
  title: string;
  description: string;
  canonical: string;
  structuredDataCount: number;
};

export async function runSeoChecks(page: Page, targetUrl: string): Promise<CheckResult[]> {
  const timestamp = new Date().toISOString();
  const checks: CheckResult[] = [];

  const dom: DomSeoSnapshot = await page.evaluate(() => {
    const description =
      document.querySelector('meta[name="description"]')?.getAttribute("content")?.trim() ?? "";
    const canonical = document.querySelector('link[rel="canonical"]')?.getAttribute("href") ?? "";
    const structuredDataCount = document.querySelectorAll('script[type="application/ld+json"]').length;
    return {
      title: document.title?.trim() ?? "",
      description,
      canonical,
      structuredDataCount,
    };
  });

  if (!dom.title) {
    checks.push({
      checkId: "seo.title",
      category: "seo",
      severity: "high",
      evidence: "페이지에 <title> 태그가 없거나 비어 있습니다.",
      recommendation: "페이지 내용을 요약하는 고유한 <title>을 추가하세요.",
      status: "found",
      verificationMethod: "렌더링된 DOM 파싱",
      toolVersion: TOOL_VERSION,
      timestamp,
    });
  }

  if (!dom.description) {
    checks.push({
      checkId: "seo.meta-description",
      category: "seo",
      severity: "medium",
      evidence: 'meta[name="description"] 태그를 찾지 못했습니다.',
      recommendation: "150~160자 내외의 고유한 meta description을 추가하세요.",
      status: "found",
      verificationMethod: "렌더링된 DOM 파싱",
      toolVersion: TOOL_VERSION,
      timestamp,
    });
  }

  if (!dom.canonical) {
    checks.push({
      checkId: "seo.canonical",
      category: "seo",
      severity: "medium",
      evidence: 'link[rel="canonical"] 태그를 찾지 못했습니다.',
      recommendation: "중복 콘텐츠 방지를 위해 canonical URL을 지정하세요.",
      status: "found",
      verificationMethod: "렌더링된 DOM 파싱",
      toolVersion: TOOL_VERSION,
      timestamp,
    });
  }

  if (dom.structuredDataCount === 0) {
    checks.push({
      checkId: "seo.structured-data",
      category: "seo",
      severity: "low",
      evidence: "JSON-LD 구조화 데이터를 찾지 못했습니다.",
      recommendation: "검색 결과 리치 스니펫을 위해 schema.org 구조화 데이터 추가를 고려하세요.",
      status: "found",
      verificationMethod: "렌더링된 DOM 파싱",
      toolVersion: TOOL_VERSION,
      timestamp,
    });
  }

  const robotsCheck = await checkWellKnownFile(targetUrl, "/robots.txt", "seo.robots-txt", "robots.txt");
  if (robotsCheck) checks.push(robotsCheck);

  const sitemapCheck = await checkWellKnownFile(targetUrl, "/sitemap.xml", "seo.sitemap", "sitemap.xml");
  if (sitemapCheck) checks.push(sitemapCheck);

  return checks;
}

async function checkWellKnownFile(
  targetUrl: string,
  path: string,
  checkId: string,
  fileName: string,
): Promise<CheckResult | null> {
  const timestamp = new Date().toISOString();
  const url = new URL(path, targetUrl).toString();

  try {
    const response = await fetch(url, { method: "GET", signal: AbortSignal.timeout(8_000) });
    if (response.ok) return null;

    return {
      checkId,
      category: "seo",
      severity: "low",
      evidence: `${fileName} 요청이 ${response.status} 상태를 반환했습니다. (${url})`,
      recommendation: `크롤러 접근성을 위해 ${fileName}을 공개 경로에 제공하세요.`,
      status: "found",
      verificationMethod: "HTTP 요청",
      toolVersion: TOOL_VERSION,
      timestamp,
    };
  } catch {
    return {
      checkId,
      category: "seo",
      severity: "low",
      evidence: `${fileName} 요청이 실패했습니다. (${url})`,
      recommendation: `크롤러 접근성을 위해 ${fileName}을 공개 경로에 제공하세요.`,
      status: "unverifiable",
      verificationMethod: "HTTP 요청",
      toolVersion: TOOL_VERSION,
      timestamp,
    };
  }
}

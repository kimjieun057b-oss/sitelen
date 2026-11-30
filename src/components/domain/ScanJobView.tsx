"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Download, RotateCcw } from "lucide-react";
import AiExplanationCard from "@/components/domain/AiExplanationCard";
import ErrorMessage from "@/components/common/ErrorMessage";
import ScanProgress from "@/components/domain/ScanProgress";
import ScanResultSummary from "@/components/domain/ScanResultSummary";
import CheckResultList from "@/components/domain/CheckResultList";
import ReportDownloadButton from "@/components/domain/ReportDownloadButton";
import { SCAN_DISCLAIMER, getCheckTitle, sortBySeverity } from "@/lib/scan/check-labels";
import type { AiExplanation } from "@/lib/ai/types";
import { CATEGORY_LABEL, type CategoryResult, type CheckResult, type ScanJobStatus, type ScanStep } from "@/lib/scan/types";

const POLL_INTERVAL_MS = 1500;

type JobStatusResponse = {
  jobId: string;
  targetUrl: string;
  status: ScanJobStatus;
  steps: ScanStep[];
  error: string | null;
  createdAt: string;
  finishedAt: string | null;
};

type JobResultsResponse = {
  status: ScanJobStatus;
  categoryResults: CategoryResult[];
  checkResults: CheckResult[];
  aiExplanation: AiExplanation | null;
};

type ScanJobViewProps = {
  jobId: string;
};

const JOB_STATUS_LABEL: Record<ScanJobStatus, string> = {
  queued: "대기 중",
  running: "진행 중",
  completed: "완료",
  partial: "일부 완료",
  failed: "실패",
};

function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString("ko-KR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDuration(createdAt: string, finishedAt: string | null): string | null {
  if (!finishedAt) return null;
  const ms = new Date(finishedAt).getTime() - new Date(createdAt).getTime();
  if (!Number.isFinite(ms) || ms < 0) return null;
  return `${(ms / 1000).toFixed(1)}초`;
}

export default function ScanJobView({ jobId }: ScanJobViewProps) {
  const [job, setJob] = useState<JobStatusResponse | null>(null);
  const [results, setResults] = useState<JobResultsResponse | null>(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    async function poll() {
      try {
        const response = await fetch(`/api/scans/${jobId}`, { cache: "no-store" });
        if (cancelled) return;

        if (response.status === 404) {
          setNotFound(true);
          return;
        }

        const body = await response.json();
        const nextJob: JobStatusResponse = body.data;
        setJob(nextJob);

        const isDone = nextJob.status === "completed" || nextJob.status === "partial";
        if (isDone) {
          const resultsResponse = await fetch(`/api/scans/${jobId}/results`, { cache: "no-store" });
          if (cancelled) return;
          const resultsBody = await resultsResponse.json();
          setResults(resultsBody.data);
          return;
        }

        if (nextJob.status === "failed") return;

        timer = setTimeout(poll, POLL_INTERVAL_MS);
      } catch {
        if (!cancelled) timer = setTimeout(poll, POLL_INTERVAL_MS);
      }
    }

    poll();

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [jobId]);

  if (notFound) {
    return (
      <div className="py-20">
        <ErrorMessage
          title="진단 결과를 찾을 수 없습니다"
          message="요청하신 작업 ID가 존재하지 않거나 만료되었습니다. 메인 화면에서 새로 진단을 시작하세요."
        />
      </div>
    );
  }

  if (!job) {
    return (
      <div className="py-20">
        <p className="text-sm text-muted-foreground">진단 작업을 불러오는 중입니다...</p>
      </div>
    );
  }

  if (job.status === "failed") {
    return (
      <div className="py-20">
        <ErrorMessage
          title="진단에 실패했습니다"
          message={job.error ?? "알 수 없는 오류가 발생했습니다. 잠시 후 다시 시도하세요."}
        />
      </div>
    );
  }

  if (!results) {
    return <ScanProgress targetUrl={job.targetUrl} steps={job.steps} />;
  }

  const shortId = job.jobId.length > 8 ? job.jobId.slice(0, 8) : job.jobId;
  const sortedChecks = sortBySeverity(results.checkResults);
  const priorities = sortedChecks.slice(0, 3);
  const duration = formatDuration(job.createdAt, job.finishedAt);

  return (
    <div className="flex flex-col gap-8 py-9 sm:py-10">
      <div className="flex flex-col items-start justify-between gap-5 sm:flex-row">
        <div>
          <p className="mb-2 text-[11px] text-muted-foreground">
            WORKSPACE　/　SCAN REPORT　/
            <strong className="text-foreground/80">#{shortId}</strong>
          </p>
          <h1 className="text-[28px] font-bold tracking-[-0.04em] text-foreground">Website scan report</h1>
          <p className="mt-1.5 text-xs text-muted-foreground">
            웹사이트의 핵심 품질 진단 결과와 개선 우선순위를 확인하세요.
          </p>
          <div className="mt-3.5 flex flex-wrap items-center gap-4 text-[11px] text-muted-foreground">
            <span>
              ↗ <b className="font-semibold text-foreground/85">{job.targetUrl}</b>
            </span>
            <span>◷ {formatDateTime(job.finishedAt ?? job.createdAt)}</span>
            {duration && <span>⏱ {duration}</span>}
            <span>
              ⌁ 작업 ID <b className="font-semibold text-foreground/85">{job.jobId}</b>
            </span>
          </div>
        </div>
        <div className="flex w-full items-center gap-2 sm:w-auto">
          <Link
            href="/#scan"
            className="btn-soft flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3.5 py-2.5 text-sm font-semibold sm:flex-none"
          >
            <RotateCcw className="size-3.5" aria-hidden="true" />
            재검사
          </Link>
          <a
            href={`/api/scans/${job.jobId}/report`}
            className="btn-gradient flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3.5 py-2.5 text-sm font-semibold sm:flex-none"
          >
            <Download className="size-3.5" aria-hidden="true" />
            보고서 다운로드
          </a>
        </div>
      </div>

      {job.status === "partial" && (
        <ErrorMessage
          title="일부 검사가 완료되지 못했습니다"
          message={job.error ?? "일부 도구 실행에 실패해 가능한 결과만 표시합니다."}
        />
      )}

      <ScanResultSummary results={results.categoryResults} checkResults={results.checkResults} />

      <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-[minmax(0,1fr)_330px]">
        <section aria-labelledby="check-list-heading" className="panel p-5">
          <div className="mb-3.5 flex items-center justify-between">
            <div>
              <h3 id="check-list-heading" className="text-sm font-semibold text-foreground">
                Diagnostic findings
              </h3>
              <p className="mt-0.5 text-[10px] text-muted-foreground">
                검사 결과와 관찰 근거 · 총 {results.checkResults.length}개 항목
              </p>
            </div>
            <span className="hidden font-mono text-[10px] text-muted-foreground sm:inline">
              SORT: PRIORITY ↓
            </span>
          </div>
          <CheckResultList results={sortedChecks} />
        </section>

        <aside className="flex flex-col gap-3.5">
          {priorities.length > 0 && (
            <div className="panel side-card p-[18px]">
              <h3 className="mb-3.5 text-[13px] font-semibold text-foreground">Recommended priorities</h3>
              {priorities.map((issue, index) => (
                <div key={issue.checkId} className="priority-row flex gap-2.5 py-2.5">
                  <RankBadge rank={index + 1} />
                  <div>
                    <strong className="block text-[10px] font-semibold text-foreground">
                      {getCheckTitle(issue)}
                    </strong>
                    <small className="mt-0.5 block text-[9px] text-muted-foreground">
                      {CATEGORY_LABEL[issue.category]}
                    </small>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="panel side-card p-[18px]">
            <h3 className="mb-3.5 text-[13px] font-semibold text-foreground">Scan information</h3>
            <InfoRow label="검사 도구" value="Lighthouse · axe-core" />
            <InfoRow label="발견된 항목" value={`${results.checkResults.length}건`} />
            {duration && <InfoRow label="소요 시간" value={duration} />}
            <InfoRow
              label="결과 상태"
              value={JOB_STATUS_LABEL[job.status]}
              valueClassName={
                job.status === "completed"
                  ? "text-[color:var(--tone-green)]"
                  : job.status === "partial"
                    ? "text-[color:var(--tone-yellow)]"
                    : undefined
              }
              last
            />
          </div>

          <AiExplanationCard jobId={job.jobId} initialExplanation={results.aiExplanation} />

          <ReportDownloadButton reportUrl={`/api/scans/${job.jobId}/report`} />
        </aside>
      </div>

      <p className="text-[10px] leading-relaxed text-muted-foreground">※ {SCAN_DISCLAIMER}</p>
    </div>
  );
}

function RankBadge({ rank }: { rank: number }) {
  const tone = rank === 1 ? "var(--tone-red)" : rank === 2 ? "var(--tone-yellow)" : "var(--tone-blue)";
  return (
    <span
      className="grid size-[23px] shrink-0 place-items-center rounded-[7px] font-mono text-[10px]"
      style={{
        background: `color-mix(in oklch, ${tone} 20%, transparent), var(--tone-surface)`,
        color: tone,
      }}
    >
      {String(rank).padStart(2, "0")}
    </span>
  );
}

function InfoRow({
  label,
  value,
  valueClassName,
  last,
}: {
  label: string;
  value: string;
  valueClassName?: string;
  last?: boolean;
}) {
  return (
    <div
      className={`flex items-center justify-between py-2 text-[10px] ${last ? "" : "border-b border-border"}`}
    >
      <span className="text-muted-foreground">{label}</span>
      <b className={`font-semibold text-foreground ${valueClassName ?? ""}`}>{value}</b>
    </div>
  );
}

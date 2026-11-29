import { AlertTriangle, CheckCircle2, Circle, Loader2, XCircle } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import ProgressBar from "@/components/ui/ProgressBar";
import { cn } from "@/lib/utils";

export type ScanStep = {
  id: string;
  label: string;
  state: "pending" | "in-progress" | "done" | "failed";
};

const STEP_STATE_LABEL: Record<ScanStep["state"], string> = {
  pending: "대기",
  "in-progress": "진행 중",
  done: "완료",
  failed: "실패",
};

const STEP_ICON: Record<ScanStep["state"], LucideIcon> = {
  pending: Circle,
  "in-progress": Loader2,
  done: CheckCircle2,
  failed: XCircle,
};

const STEP_ICON_CLASSNAME: Record<ScanStep["state"], string> = {
  pending: "text-muted-foreground/40",
  "in-progress": "animate-spin text-foreground motion-reduce:animate-none",
  done: "text-[color:var(--tone-green)]",
  failed: "text-[color:var(--tone-red)]",
};

const STEP_LABEL_CLASSNAME: Record<ScanStep["state"], string> = {
  pending: "text-muted-foreground",
  "in-progress": "text-foreground",
  done: "text-foreground",
  failed: "text-[color:var(--tone-red)]",
};

type ScanProgressProps = {
  targetUrl: string;
  steps: ScanStep[];
};

export default function ScanProgress({ targetUrl, steps }: ScanProgressProps) {
  const doneCount = steps.filter((step) => step.state === "done").length;
  const percent = Math.round((doneCount / steps.length) * 100);
  const hasFailure = steps.some((step) => step.state === "failed");

  return (
    <section
      aria-live="polite"
      className="mx-auto flex w-full max-w-xl flex-col items-center gap-8 py-20 text-center sm:py-28"
    >
      <div className="flex flex-col items-center gap-3">
        <span className="flex size-14 items-center justify-center rounded-full bg-accent">
          {hasFailure ? (
            <AlertTriangle className="size-6 text-[color:var(--tone-red)]" aria-hidden="true" />
          ) : (
            <Loader2 className="size-6 animate-spin text-foreground motion-reduce:animate-none" aria-hidden="true" />
          )}
        </span>
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          {hasFailure ? "일부 검사에서 문제가 발생했습니다" : "웹사이트를 분석하고 있어요"}
        </h1>
        <p className="text-sm text-muted-foreground">
          <span className="font-medium text-foreground">{targetUrl}</span>의 성능, 기본 SEO, 접근성을
          검사합니다.
        </p>
      </div>

      <div className="panel w-full p-5 text-left">
        <ProgressBar value={percent} label="전체 진행률" />
        <ol className="mt-5 flex flex-col gap-5">
          {steps.map((step, index) => {
            const Icon = STEP_ICON[step.state];
            const isLast = index === steps.length - 1;
            return (
              <li key={step.id} className="relative flex gap-4 pb-5 last:pb-0">
                {!isLast && (
                  <span aria-hidden="true" className="absolute top-6 left-[11px] h-full w-px bg-border" />
                )}
                <Icon
                  className={cn("relative size-6 shrink-0", STEP_ICON_CLASSNAME[step.state])}
                  aria-hidden="true"
                />
                <div className="flex flex-1 items-baseline justify-between gap-2">
                  <span className={cn("text-sm font-medium", STEP_LABEL_CLASSNAME[step.state])}>
                    {step.label}
                  </span>
                  <span className="text-xs text-muted-foreground">{STEP_STATE_LABEL[step.state]}</span>
                </div>
              </li>
            );
          })}
        </ol>
      </div>

      <p className="text-xs text-muted-foreground">
        모든 검사는 격리된 실행 환경에서 수행되며, 사설 IP와 내부 주소로는 요청하지 않습니다.
      </p>
    </section>
  );
}

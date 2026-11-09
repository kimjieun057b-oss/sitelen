import ProgressBar from "@/components/ui/ProgressBar";
import Spinner from "@/components/ui/Spinner";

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

type ScanProgressProps = {
  targetUrl: string;
  steps: ScanStep[];
};

export default function ScanProgress({ targetUrl, steps }: ScanProgressProps) {
  const doneCount = steps.filter((step) => step.state === "done").length;
  const percent = Math.round((doneCount / steps.length) * 100);

  return (
    <section aria-live="polite">
      <p>{targetUrl} 진단을 진행하고 있습니다.</p>
      <ProgressBar value={percent} label="전체 진행률" />
      <ol>
        {steps.map((step) => (
          <li key={step.id}>
            <span>{step.label}</span>
            <span>{STEP_STATE_LABEL[step.state]}</span>
          </li>
        ))}
      </ol>
      <Spinner label="검사 도구 실행 중" />
    </section>
  );
}

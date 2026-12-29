import { AlertTriangle } from "lucide-react";

type ErrorMessageProps = {
  title?: string;
  message: string;
};

export default function ErrorMessage({ title = "오류가 발생했습니다", message }: ErrorMessageProps) {
  return (
    <div
      role="alert"
      className="flex gap-3 rounded-2xl border p-5"
      style={{
        borderColor: "color-mix(in oklch, var(--tone-red) 35%, var(--tone-line))",
        background: "color-mix(in oklch, var(--tone-red) 14%, transparent)",
        color: "color-mix(in oklch, var(--tone-red) 65%, var(--tone-text) 15%)",
      }}
    >
      <AlertTriangle className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
      <div className="flex flex-col gap-1">
        <p className="text-base font-semibold">{title}</p>
        <p className="text-base">{message}</p>
      </div>
    </div>
  );
}

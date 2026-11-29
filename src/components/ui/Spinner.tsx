import { Loader2 } from "lucide-react";

type SpinnerProps = {
  label?: string;
};

export default function Spinner({ label = "로딩 중" }: SpinnerProps) {
  return (
    <div role="status" aria-live="polite" className="flex items-center gap-2 text-sm text-muted-foreground">
      <Loader2 className="size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

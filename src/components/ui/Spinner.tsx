type SpinnerProps = {
  label?: string;
};

export default function Spinner({ label = "로딩 중" }: SpinnerProps) {
  return (
    <div role="status" aria-live="polite">
      <span aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

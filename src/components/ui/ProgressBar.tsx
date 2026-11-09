type ProgressBarProps = {
  value: number;
  max?: number;
  label?: string;
};

export default function ProgressBar({ value, max = 100, label }: ProgressBarProps) {
  return (
    <div>
      {label && <p>{label}</p>}
      <progress value={value} max={max}>
        {value}%
      </progress>
    </div>
  );
}

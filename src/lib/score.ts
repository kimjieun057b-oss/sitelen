export type ScoreTier = {
  label: string;
  tone: string;
  textClassName: string;
};

export function getScoreTier(score: number): ScoreTier {
  if (score >= 90) {
    return {
      label: "우수",
      tone: "var(--tone-green)",
      textClassName: "text-[color:color-mix(in_oklch,var(--tone-green)_75%,var(--tone-text)_10%)]",
    };
  }
  if (score >= 50) {
    return {
      label: "개선 필요",
      tone: "var(--tone-yellow)",
      textClassName: "text-[color:color-mix(in_oklch,var(--tone-yellow)_80%,var(--tone-text)_5%)]",
    };
  }
  return {
    label: "위험",
    tone: "var(--tone-red)",
    textClassName: "text-[color:color-mix(in_oklch,var(--tone-red)_75%,var(--tone-text)_5%)]",
  };
}

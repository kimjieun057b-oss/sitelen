export type EvidenceTone = "warning" | "success" | "neutral";

export type EvidenceItem = {
  id: string;
  metric: string;
  verdict: string;
  tone: EvidenceTone;
};

const DOT_TONE: Record<EvidenceTone, string> = {
  warning: "bg-amber-500",
  success: "bg-emerald-500",
  neutral: "bg-zinc-400",
};

type EvidenceMarqueeProps = {
  items: EvidenceItem[];
};

export default function EvidenceMarquee({ items }: EvidenceMarqueeProps) {
  const track = [...items, ...items];

  return (
    <div className="overflow-hidden" aria-hidden="true">
      <div className="marquee-track flex w-max gap-3">
        {track.map((item, index) => (
          <div
            key={`${item.id}-${index}`}
            className="flex items-center gap-2 whitespace-nowrap rounded-full border border-border/70 bg-background/70 px-4 py-2 text-xs text-foreground shadow-sm backdrop-blur-sm"
          >
            <span className={`h-1.5 w-1.5 rounded-full ${DOT_TONE[item.tone]}`} />
            <span className="font-medium">{item.metric}</span>
            <span className="text-muted-foreground">·</span>
            <span className="text-muted-foreground">{item.verdict}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

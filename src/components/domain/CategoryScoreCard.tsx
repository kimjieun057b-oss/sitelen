import type { LucideIcon } from "lucide-react";
import { Accessibility, Gauge, MessagesSquare, ShieldCheck, Tag } from "lucide-react";
import { getScoreTier } from "@/lib/score";
import type { ScanCategory } from "@/lib/scan/types";

export type { ScanCategory } from "@/lib/scan/types";

const CATEGORY_ICON: Record<ScanCategory, LucideIcon> = {
  performance: Gauge,
  seo: Tag,
  accessibility: Accessibility,
  security: ShieldCheck,
  aeo: MessagesSquare,
};

type CategoryScoreCardProps = {
  category: ScanCategory;
  label: string;
  score: number;
  summary: string;
};

export default function CategoryScoreCard({ category, label, score, summary }: CategoryScoreCardProps) {
  const Icon = CATEGORY_ICON[category];
  const tier = getScoreTier(score);
  const percent = Math.min(100, Math.max(0, score));

  return (
    <div className="metric-tile flex h-full flex-col p-3.5" title={summary}>
      <div className="mb-3 flex items-center justify-between">
        <Icon className="size-[15px] text-muted-foreground" aria-hidden="true" />
        <i className="size-[7px] rounded-full" style={{ background: tier.tone }} aria-hidden="true" />
      </div>
      <strong className="text-[25px] leading-none font-bold tracking-[-0.04em] text-foreground tabular-nums">
        {score}
      </strong>
      <small className="mt-0.5 block text-[10px] text-muted-foreground">{label}</small>
      <div className="mini-bar-track mt-3">
        <i
          className="block h-full rounded-[5px]"
          style={{ width: `${percent}%`, background: tier.tone }}
        />
      </div>
    </div>
  );
}

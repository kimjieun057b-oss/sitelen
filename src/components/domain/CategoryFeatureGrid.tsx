import type { LucideIcon } from "lucide-react";
import { Accessibility, Gauge, MessagesSquare, ShieldCheck, Tag } from "lucide-react";
import type { ScanCategory } from "@/lib/scan/types";

export type CategoryFeature = {
  category: ScanCategory;
  name: string;
  description: string;
};

const CATEGORY_ICON: Record<ScanCategory, LucideIcon> = {
  performance: Gauge,
  seo: Tag,
  accessibility: Accessibility,
  security: ShieldCheck,
  aeo: MessagesSquare,
};

const CATEGORY_TONE: Record<ScanCategory, string> = {
  performance: "var(--tone-blue)",
  seo: "var(--tone-cyan)",
  accessibility: "var(--tone-green)",
  security: "var(--tone-yellow)",
  aeo: "var(--tone-purple)",
};

type CategoryFeatureGridProps = {
  items: CategoryFeature[];
};

export default function CategoryFeatureGrid({ items }: CategoryFeatureGridProps) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {items.map((item) => {
        const Icon = CATEGORY_ICON[item.category];
        const tone = CATEGORY_TONE[item.category];
        return (
          <li key={item.category}>
            <article className="feature-card flex h-full min-h-[150px] flex-col gap-3.5 p-[19px]">
              <span
                className="grid size-[35px] place-items-center rounded-[10px]"
                style={{
                  background: `color-mix(in oklch, ${tone} 18%, transparent), var(--tone-surface)`,
                  color: tone,
                }}
              >
                <Icon className="size-[18px]" aria-hidden="true" />
              </span>
              <div className="flex flex-col gap-1">
                <h3 className="text-[13px] font-semibold text-foreground">{item.name}</h3>
                <p className="text-[11px] leading-relaxed text-muted-foreground">{item.description}</p>
              </div>
            </article>
          </li>
        );
      })}
    </ul>
  );
}

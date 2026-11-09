import type { LucideIcon } from "lucide-react";
import {
  Gauge,
  ImageDown,
  Tag,
  Map,
  Accessibility,
  Eye,
  ShieldCheck,
  Cookie,
  MessagesSquare,
  Bot,
} from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

export type CheckCoverageItem = {
  id: string;
  category: string;
  name: string;
  description: string;
};

const ICON_BY_ID: Record<string, LucideIcon> = {
  "perf-lighthouse": Gauge,
  "perf-resource": ImageDown,
  "seo-meta": Tag,
  "seo-sitemap": Map,
  "a11y-axe": Accessibility,
  "a11y-alt": Eye,
  "sec-https": ShieldCheck,
  "sec-cookie": Cookie,
  "aeo-structure": MessagesSquare,
  "aeo-crawler": Bot,
};

type CheckCoverageGridProps = {
  items: CheckCoverageItem[];
};

export default function CheckCoverageGrid({ items }: CheckCoverageGridProps) {
  return (
    <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
      {items.map((item) => {
        const Icon = ICON_BY_ID[item.id] ?? Gauge;
        return (
          <li key={item.id}>
            <Card className="glass-panel h-full rounded-2xl">
              <CardHeader className="gap-3">
                <span className="flex size-10 items-center justify-center rounded-xl bg-foreground/5 text-foreground">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <div className="flex flex-col gap-1">
                  <span className="text-xs font-medium text-muted-foreground">{item.category}</span>
                  <CardTitle>{item.name}</CardTitle>
                </div>
                <CardDescription>{item.description}</CardDescription>
              </CardHeader>
            </Card>
          </li>
        );
      })}
    </ul>
  );
}

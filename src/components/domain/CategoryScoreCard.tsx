import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

export type ScanCategory = "performance" | "seo" | "accessibility" | "security" | "aeo";

type CategoryScoreCardProps = {
  category: ScanCategory;
  label: string;
  score: number;
  summary: string;
};

export default function CategoryScoreCard({ label, score, summary }: CategoryScoreCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{label}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-1">
        <p className="text-2xl font-bold text-foreground">{score}점</p>
        <p className="text-sm text-muted-foreground">{summary}</p>
      </CardContent>
    </Card>
  );
}

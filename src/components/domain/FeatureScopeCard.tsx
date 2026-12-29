import Link from "next/link";
import { Check } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

export type FeatureScope = {
  id: string;
  eyebrow: string;
  name: string;
  statPrefix: string;
  stat: string;
  description: string;
  features: string[];
  available: boolean;
  primaryLabel: string;
  secondaryCta: { label: string; href: string };
};

type FeatureScopeCardProps = {
  scope: FeatureScope;
};

export default function FeatureScopeCard({ scope }: FeatureScopeCardProps) {
  return (
    <Card className="scope-card flex h-full flex-col">
      <CardHeader className="gap-3">
        <Badge variant={scope.available ? "default" : "outline"} className="w-fit text-base">
          {scope.eyebrow}
        </Badge>
        <CardTitle className="text-xl">{scope.name}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-6">
        <div className="flex flex-col gap-1">
          <span className="text-base text-muted-foreground">{scope.statPrefix}</span>
          <span className="text-2xl font-bold text-foreground">{scope.stat}</span>
        </div>
        <p className="text-base text-muted-foreground">{scope.description}</p>
        <Separator />
        <ul className="flex flex-col gap-3 text-base text-foreground">
          {scope.features.map((feature) => (
            <li key={feature} className="flex items-start gap-2">
              <Check className="mt-0.5 size-4 shrink-0 text-foreground" aria-hidden="true" />
              <span>{feature}</span>
            </li>
          ))}
        </ul>
      </CardContent>
      <CardFooter className="flex flex-col gap-2 bg-transparent p-(--card-spacing)">
        {scope.available ? (
          <Link
            href="#scan"
            className={cn(buttonVariants({ variant: "default" }), "w-full rounded-full text-base")}
          >
            {scope.primaryLabel}
          </Link>
        ) : (
          <Button disabled className="w-full rounded-full text-base">
            {scope.primaryLabel}
          </Button>
        )}
        <Link
          href={scope.secondaryCta.href}
          className={cn(buttonVariants({ variant: "ghost" }), "w-full rounded-full text-base")}
        >
          {scope.secondaryCta.label}
        </Link>
      </CardFooter>
    </Card>
  );
}

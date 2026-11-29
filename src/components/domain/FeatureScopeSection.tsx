import SectionHeading from "@/components/common/SectionHeading";
import FeatureScopeCard, { type FeatureScope } from "@/components/domain/FeatureScopeCard";

type FeatureScopeSectionProps = {
  scopes: FeatureScope[];
};

export default function FeatureScopeSection({ scopes }: FeatureScopeSectionProps) {
  return (
    <section aria-labelledby="scope-heading" className="flex flex-col gap-6 border-t border-border py-14 sm:py-16">
      <SectionHeading
        id="scope-heading"
        kicker="WHAT'S INCLUDED"
        title="지금과 다음에 제공되는 범위"
        description="무료로 제공되는 진단 범위와 앞으로 연결될 기능을 함께 확인하세요."
      />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {scopes.map((scope) => (
          <FeatureScopeCard key={scope.id} scope={scope} />
        ))}
      </div>
    </section>
  );
}

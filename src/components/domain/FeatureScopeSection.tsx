import SectionHeading from "@/components/common/SectionHeading";
import FeatureScopeCard, { type FeatureScope } from "@/components/domain/FeatureScopeCard";

type FeatureScopeSectionProps = {
  scopes: FeatureScope[];
};

export default function FeatureScopeSection({ scopes }: FeatureScopeSectionProps) {
  return (
    <section id="scope" aria-labelledby="scope-heading" className="relative flex flex-col gap-10 py-20 sm:py-28">
      <span className="ambient-blob -left-40 top-1/3 size-[26rem] bg-primary/10" aria-hidden="true" />
      <SectionHeading
        id="scope-heading"
        title="제공 범위"
        description="Phase별로 제공 범위가 달라집니다. 지금 쓸 수 있는 것과 다음에 올 것을 그대로 보여드립니다."
      />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {scopes.map((scope) => (
          <FeatureScopeCard key={scope.id} scope={scope} />
        ))}
      </div>
    </section>
  );
}

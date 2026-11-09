import FeatureScopeCard, { type FeatureScope } from "@/components/domain/FeatureScopeCard";

type FeatureScopeSectionProps = {
  scopes: FeatureScope[];
};

export default function FeatureScopeSection({ scopes }: FeatureScopeSectionProps) {
  return (
    <section id="scope" aria-labelledby="scope-heading" className="relative flex flex-col py-20 sm:py-28">
      <h2
        id="scope-heading"
        className="relative z-0 pb-16 text-center text-[3.25rem] leading-none font-bold tracking-tight text-foreground sm:pb-20 sm:text-[5.5rem] lg:text-[7rem]"
      >
        Scope
      </h2>
      <div className="relative z-10 -mt-16 grid grid-cols-1 gap-6 sm:-mt-20 lg:grid-cols-3">
        {scopes.map((scope) => (
          <FeatureScopeCard key={scope.id} scope={scope} />
        ))}
      </div>
    </section>
  );
}

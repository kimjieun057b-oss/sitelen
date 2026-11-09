import type { ReactNode } from "react";

type SectionHeadingProps = {
  id?: string;
  title: ReactNode;
  description?: string;
  size?: "lg" | "md";
  align?: "left" | "center";
};

export default function SectionHeading({
  id,
  title,
  description,
  size = "md",
  align = "left",
}: SectionHeadingProps) {
  const titleClassName =
    size === "lg"
      ? "text-4xl font-bold leading-[1.15] tracking-tight text-foreground sm:text-5xl lg:text-6xl"
      : "text-3xl font-bold leading-[1.2] tracking-tight text-foreground sm:text-4xl";

  const alignClassName = align === "center" ? "items-center text-center" : "items-start text-left";

  return (
    <div className={`flex flex-col gap-4 ${alignClassName}`}>
      <h2 id={id} className={titleClassName}>
        {title}
      </h2>
      {description && (
        <p className={`max-w-2xl text-base text-muted-foreground sm:text-lg ${align === "center" ? "mx-auto" : ""}`}>
          {description}
        </p>
      )}
    </div>
  );
}

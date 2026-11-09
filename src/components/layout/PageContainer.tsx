import type { ReactNode } from "react";

type PageContainerProps = {
  children: ReactNode;
};

export default function PageContainer({ children }: PageContainerProps) {
  return <main className="mx-auto flex w-full max-w-6xl flex-col px-6">{children}</main>;
}

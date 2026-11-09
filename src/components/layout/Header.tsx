import Link from "next/link";
import Logo from "@/components/common/Logo";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/70 backdrop-blur-lg">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-4">
        <Link href="/">
          <Logo />
        </Link>
        <nav aria-label="주요 메뉴">
          <ul className="flex items-center gap-6 text-sm text-foreground">
            <li>
              <Link href="/#checks" className="hover:text-muted-foreground">
                검사 항목
              </Link>
            </li>
            <li>
              <Link href="/#scope" className="hover:text-muted-foreground">
                제공 범위
              </Link>
            </li>
            <li>
              <Link href="/#scan" className={cn(buttonVariants({ variant: "default" }), "rounded-full px-4")}>
                진단 시작
              </Link>
            </li>
          </ul>
        </nav>
      </div>
    </header>
  );
}

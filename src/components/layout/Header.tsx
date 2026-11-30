import Link from "next/link";
import Logo from "@/components/common/Logo";
import ThemeToggle from "@/components/common/ThemeToggle";
import { cn } from "@/lib/utils";

export default function Header() {
  return (
    <header className="sticky top-0 z-40 flex h-[72px] items-center justify-between border-b border-border bg-background/88 px-6 backdrop-blur-xl">
      <Link href="/">
        <Logo />
      </Link>
      <nav aria-label="주요 메뉴" className="hidden items-center gap-1.5 sm:flex">
        <Link
          href="/#checks"
          className="rounded-lg px-4 py-2.5 text-base font-semibold text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          검사 항목
        </Link>
        <Link
          href="/#scope"
          className="rounded-lg px-4 py-2.5 text-base font-semibold text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          제공 범위
        </Link>
      </nav>
      <div className="flex items-center gap-3">
        <span className="status-pill hidden sm:flex">
          <i className="status-dot" aria-hidden="true" />
          SYSTEM OPERATIONAL
        </span>
        <ThemeToggle />
        <Link
          href="/#scan"
          className={cn("btn-gradient rounded-lg px-4 py-2.5 text-base font-semibold")}
        >
          진단 시작
        </Link>
      </div>
    </header>
  );
}

export default function Logo() {
  return (
    <span className="flex items-center gap-3 text-base font-extrabold tracking-[0.16em]">
      <span
        className="grid size-[30px] shrink-0 place-items-center rounded-[9px] shadow-[0_5px_20px_color-mix(in_oklch,var(--tone-blue-2)_35%,transparent)]"
        style={{ background: "linear-gradient(145deg, #79a5ff, #315fda)" }}
      >
        <svg viewBox="0 0 24 24" fill="none" className="w-[17px]" aria-hidden="true">
          <path
            d="M5 18V6l7 8 7-8v12"
            stroke="white"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <span className="text-foreground">
        SITELEN
        <small className="-mt-0.5 block text-[9px] font-medium tracking-[0.12em] text-muted-foreground">
          DIAGNOSE · IMPROVE · VERIFY
        </small>
      </span>
    </span>
  );
}

import Link from "next/link";

type Props = { compact?: boolean; linked?: boolean; className?: string };

export function VeloraLogo({ compact = false, linked = false, className = "" }: Props) {
  const mark = (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <span className="grid h-10 w-10 place-items-center rounded-[15px] bg-primary text-primary-foreground shadow-md shadow-primary/20">
        <svg viewBox="0 0 40 40" className="h-7 w-7" fill="none" aria-hidden="true">
          <path d="M7 21h6l3-8 6 16 4-11 2 3h5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M20 36S5 27 5 16.5A8.5 8.5 0 0 1 20 11a8.5 8.5 0 0 1 15 5.5C35 27 20 36 20 36Z" stroke="currentColor" strokeWidth="1.7" opacity=".72" />
        </svg>
      </span>
      {!compact && <span className="text-lg font-extrabold tracking-tight text-foreground">Velora<span className="text-primary">Health</span></span>}
    </span>
  );
  return linked ? <Link href="/" aria-label="Velora Health home">{mark}</Link> : mark;
}

import { Building2 } from "lucide-react";

export function HospitalDirectoryCard() {
  return (
    <section className="rounded-2xl border border-border bg-card/80 p-4" aria-labelledby="provider-directory-title">
      <div className="flex items-center gap-2">
        <Building2 className="h-4 w-4 text-primary" />
        <h3 id="provider-directory-title" className="text-xs font-bold uppercase tracking-wider text-foreground">
          Provider directory unavailable
        </h3>
      </div>
      <p className="mt-2 text-[11px] leading-5 text-muted-foreground">
        Velora does not have a connected, verified hospital directory yet. Confirm clinician credentials and availability directly with a licensed facility. This page does not verify or recommend providers.
      </p>
    </section>
  );
}

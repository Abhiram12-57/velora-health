import Link from "next/link";
import { ArrowLeft, Building2, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { VeloraLogo } from "@/components/brand/VeloraLogo";

export default function FacilityRegistrationPage() {
  return <main className="grid min-h-screen place-items-center bg-muted/30 px-4 py-12"><section className="w-full max-w-lg rounded-3xl border bg-card p-8 shadow-xl"><VeloraLogo linked/><span className="mt-8 grid h-12 w-12 place-items-center rounded-xl bg-primary/10 text-primary"><Building2/></span><h1 className="mt-5 text-2xl font-bold">Facility registration</h1><p className="mt-2 text-sm leading-6 text-muted-foreground">Clinic and hospital accounts require organization verification and an administrator review before facility access is enabled.</p><div className="mt-6 rounded-xl border bg-muted/30 p-4 text-sm"><p className="flex items-center gap-2 font-semibold"><ShieldCheck className="h-4 w-4 text-primary"/>Organization review required</p><p className="mt-2 text-muted-foreground">Please do not send patient information. Share the facility name, location, and an authorized contact with the onboarding team.</p></div><Button asChild className="mt-6 w-full"><a href="mailto:teamvelorahealth@gmail.com?subject=Velora%20facility%20onboarding">Request facility onboarding</a></Button><p className="mt-5 text-center text-sm"><Link className="inline-flex items-center gap-2 text-muted-foreground hover:text-primary" href="/register"><ArrowLeft className="h-4 w-4"/>All account types</Link></p></section></main>;
}

import Link from "next/link";
import { ArrowRight, Building2, Stethoscope, UserRound } from "lucide-react";
import { VeloraLogo } from "@/components/brand/VeloraLogo";

const paths = [
  { title: "Patient", detail: "Keep your health information and care in one place.", href: "/register/patient", icon: UserRound },
  { title: "Doctor", detail: "Create a clinician account and submit your professional details.", href: "/register/doctor", icon: Stethoscope },
  { title: "Facility", detail: "Register a clinic, hospital, or care organization.", href: "/register/facility", icon: Building2 },
];

export default function RegisterPage() {
  return <main className="min-h-screen bg-muted/30 px-4 py-12"><div className="mx-auto max-w-3xl">
    <div className="mb-10 text-center"><VeloraLogo className="justify-center" /><h1 className="mt-8 text-3xl font-bold">Create your Velora account</h1><p className="mt-2 text-muted-foreground">Choose the account that fits how you use Velora.</p></div>
    <div className="grid gap-4 sm:grid-cols-3">{paths.map(({title,detail,href,icon:Icon})=><Link key={title} href={href} className="group rounded-2xl border bg-card p-6 shadow-sm transition hover:-translate-y-1 hover:border-primary/50 hover:shadow-lg"><span className="mb-5 grid h-12 w-12 place-items-center rounded-xl bg-primary/10 text-primary"><Icon className="h-6 w-6"/></span><h2 className="text-lg font-bold">{title}</h2><p className="mt-2 min-h-12 text-sm text-muted-foreground">{detail}</p><span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-primary">Continue <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1"/></span></Link>)}</div>
    <p className="mt-8 text-center text-sm text-muted-foreground">Already have an account? <Link href="/login" className="font-semibold text-primary">Sign in</Link></p>
    <p className="mt-3 text-center text-xs text-muted-foreground"><Link href="/admin" className="hover:text-primary">Administrator sign in</Link></p>
  </div></main>;
}

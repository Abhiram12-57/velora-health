import Link from "next/link";
import Navbar from "@/components/landing/Navbar";
import Hero from "@/components/landing/Hero";

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <Navbar />
      <main className="flex-1"><Hero /></main>
      <footer className="bg-background">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>Velora Health · Your health information, easier to manage.</p>
          <div className="flex flex-wrap gap-x-5 gap-y-2"><Link className="hover:text-primary" href="/services">Services</Link><Link className="hover:text-primary" href="/login">Sign in</Link><Link className="hover:text-primary" href="/services#security">Privacy and safety</Link></div>
        </div>
      </footer>
    </div>
  );
}

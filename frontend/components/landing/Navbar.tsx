import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function Navbar() {
  return (
    <header className="sticky top-0 z-50 w-full border-b bg-white/80 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
        <Link href="/" className="text-2xl font-bold text-emerald-600">
          Velora Health
        </Link>

        <nav className="hidden items-center gap-8 md:flex">
          <Link href="#features" className="text-sm hover:text-emerald-600">
            Features
          </Link>

          <Link href="#how-it-works" className="text-sm hover:text-emerald-600">
            How It Works
          </Link>

          <Link href="#security" className="text-sm hover:text-emerald-600">
            Security
          </Link>

          <Link href="#contact" className="text-sm hover:text-emerald-600">
            Contact
          </Link>
        </nav>

        <div className="flex gap-3">
          <Button asChild variant="ghost"><Link href="/login">Login</Link></Button>
          <Button asChild><Link href="/register">Get Started</Link></Button>
        </div>
      </div>
    </header>
  );
}

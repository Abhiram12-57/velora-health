"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu } from "lucide-react";
import { VeloraLogo } from "@/components/brand/VeloraLogo";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { Sheet, SheetContent, SheetHeader, SheetTrigger } from "@/components/ui/sheet";

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { label: "Home", href: "/" },
    { label: "Services", href: "/services" },
    { label: "Doctors", href: "/services#doctors" },
    { label: "About", href: "/services#why-velora" },
  ];

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/80 bg-background/85 backdrop-blur-md transition-colors duration-200">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand Logo */}
        <VeloraLogo linked />

        {/* Desktop Navigation Links */}
        <nav className="hidden md:flex items-center gap-7 text-xs font-semibold text-muted-foreground" aria-label="Main Navigation">
          {navLinks.map((link) => (
            <Link
              key={link.label}
              href={link.href}
              className="hover:text-primary transition-colors duration-150"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Desktop Actions & Theme Toggle */}
        <div className="hidden sm:flex items-center gap-3">
          <ThemeToggle />

          <Button asChild variant="ghost" size="sm" className="text-xs font-semibold text-foreground hover:bg-muted/80">
            <Link href="/login">Login</Link>
          </Button>

          <Link href="/register" className="text-xs font-semibold text-muted-foreground hover:text-primary">Create account</Link>

          <Button asChild size="sm" className="bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-semibold shadow-md shadow-primary/20">
            <Link href="/dashboard/appointments/book">Book an Appointment</Link>
          </Button>
        </div>

        {/* Mobile Drawer Trigger */}
        <div className="flex items-center gap-2 sm:hidden">
          <ThemeToggle />
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label="Open navigation menu">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-72 bg-card border-border p-6 flex flex-col justify-between">
              <div>
                <SheetHeader className="pb-6 border-b border-border text-left">
                  <div className="flex items-center gap-2">
                    <VeloraLogo />
                  </div>
                </SheetHeader>

                <div className="flex flex-col gap-3 pt-6">
                  {navLinks.map((link) => (
                    <Link
                      key={link.label}
                      href={link.href}
                      onClick={() => setMobileOpen(false)}
                      className="rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition"
                    >
                      {link.label}
                    </Link>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-2 pt-6 border-t border-border">
                <Button asChild variant="outline" className="w-full text-xs" onClick={() => setMobileOpen(false)}>
                  <Link href="/login">Login</Link>
                </Button>
                <Button asChild variant="outline" className="w-full text-xs" onClick={() => setMobileOpen(false)}>
                  <Link href="/register">Create account</Link>
                </Button>
                <Button asChild className="w-full bg-primary text-primary-foreground text-xs" onClick={() => setMobileOpen(false)}>
                  <Link href="/dashboard/appointments/book">Book an Appointment</Link>
                </Button>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}

import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl items-center px-6">
      <section className="w-full rounded-xl border border-border/70 bg-card p-6">
        <h1 className="text-2xl font-semibold">Page not found</h1>
        <p className="mt-2 text-muted-foreground">The page you requested is unavailable or may have moved.</p>
        <Link href="/" className="mt-4 inline-block rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground">Return home</Link>
      </section>
    </main>
  );
}

export default function StatusPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl items-center px-6">
      <section aria-labelledby="status-heading" className="w-full rounded-xl border border-border/70 bg-card p-6">
        <h1 id="status-heading" className="text-2xl font-semibold">Service status</h1>
        <p className="mt-2 text-muted-foreground">Status monitoring is a deployment placeholder. Use the backend health endpoint for service probes.</p>
      </section>
    </main>
  );
}

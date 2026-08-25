"use client";

import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { ContactForm, EmptyState } from "@/components/notifications";
import { useContact } from "@/hooks/useContact";

export default function ContactPage() {
  const { submitted, loading, error, submit } = useContact();

  return (
    <DashboardShell title="Contact" subtitle="Reusable contact foundation.">
      {loading ? (
        <div className="rounded-xl border border-border/70 bg-muted/30 p-6 text-sm text-muted-foreground" role="status">
          Sending your message…
        </div>
      ) : error ? (
        <div className="space-y-4">
          <EmptyState title="Unable to send message" description={error} />
          <ContactForm onSubmit={submit} />
        </div>
      ) : submitted ? (
        <div className="space-y-4">
          <EmptyState title="Message sent" description="Thanks for contacting us. Our team will get back to you soon." />
          <ContactForm onSubmit={submit} />
        </div>
      ) : (
        <ContactForm onSubmit={submit} />
      )}
    </DashboardShell>
  );
}

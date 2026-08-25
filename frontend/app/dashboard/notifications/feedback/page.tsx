"use client";

import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { FeedbackForm, EmptyState } from "@/components/notifications";
import { useFeedback } from "@/hooks/useFeedback";

export default function FeedbackPage() {
  const { submitted, loading, error, submit } = useFeedback();

  return (
    <DashboardShell title="Feedback" subtitle="Reusable feedback foundation.">
      {loading ? (
        <div className="rounded-xl border border-border/70 bg-muted/30 p-6 text-sm text-muted-foreground" role="status">
          Submitting your feedback…
        </div>
      ) : error ? (
        <div className="space-y-4">
          <EmptyState title="Unable to submit feedback" description={error} />
          <FeedbackForm onSubmit={submit} />
        </div>
      ) : submitted ? (
        <div className="space-y-4">
          <EmptyState title="Feedback submitted" description="Thanks for helping us improve Velora Health." />
          <FeedbackForm onSubmit={submit} />
        </div>
      ) : (
        <FeedbackForm onSubmit={submit} />
      )}
    </DashboardShell>
  );
}

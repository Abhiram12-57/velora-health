"use client";

import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { DocumentCard, EmptyState } from "@/components/medical-records";
import { useDocuments } from "@/hooks/useDocuments";

export default function DocumentsPage() {
  const { data, loading, error } = useDocuments();

  return (
    <DashboardShell title="Documents" subtitle="Reusable documents foundation.">
      {loading ? (
        <div className="rounded-xl border border-border/70 bg-muted/30 p-6 text-sm text-muted-foreground" role="status">
          Loading documents…
        </div>
      ) : error ? (
        <EmptyState title="Unable to load documents" description={error} />
      ) : data.length === 0 ? (
        <EmptyState title="No documents found" description="Documents will appear here once available." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {data.map((document) => (
            <DocumentCard key={document.id} document={document} />
          ))}
        </div>
      )}
    </DashboardShell>
  );
}

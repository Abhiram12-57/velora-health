import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { EmptyState } from "@/components/medical-records/EmptyState";
import { MedicalRecordCard } from "@/components/medical-records/MedicalRecordCard";
import { MedicalRecordFilters } from "@/components/medical-records/MedicalRecordFilters";
import type { MedicalRecord } from "@/types/medical-record";

describe("Medical records foundation", () => {
  it("renders empty state messaging", () => {
    const markup = renderToStaticMarkup(
      <EmptyState title="No records yet" description="Medical records will appear here once available." />
    );

    expect(markup).toContain("No records yet");
    expect(markup).toContain("Medical records will appear here once available.");
  });

  it("renders a medical record card with summary content", () => {
    const record: MedicalRecord = {
      id: "record-1",
      title: "Annual Checkup",
      category: "diagnosis",
      date: "2026-07-01",
      summary: "Routine evaluation",
      status: "reviewed",
      doctorName: "Dr. Patel",
      patientName: "A. Chen",
    };

    const markup = renderToStaticMarkup(<MedicalRecordCard record={record} />);

    expect(markup).toContain("Annual Checkup");
    expect(markup).toContain("Routine evaluation");
  });

  it("composes filter controls with accessible labels", () => {
    const markup = renderToStaticMarkup(
      <MedicalRecordFilters
        value={{ searchTerm: "blood", category: "all", status: "all" }}
        onChange={() => undefined}
      />
    );

    expect(markup).toContain("Search records");
    expect(markup).toContain("Filter by category");
  });
});

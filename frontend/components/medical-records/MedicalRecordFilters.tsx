import type { MedicalRecordFilter } from "@/types/medical-record";

interface MedicalRecordFiltersProps {
  value: MedicalRecordFilter;
  onChange: (value: MedicalRecordFilter) => void;
}

export function MedicalRecordFilters({ value, onChange }: Readonly<MedicalRecordFiltersProps>) {
  return (
    <section className="rounded-xl border border-border/70 bg-card/80 p-4" aria-label="Medical record filters">
      <div className="flex flex-col gap-4 md:flex-row md:items-end">
        <label className="flex-1 text-sm font-medium text-foreground" htmlFor="medical-record-search">
          Search records
          <input
            id="medical-record-search"
            className="mt-1 w-full rounded-lg border border-border/70 bg-background px-3 py-2 text-sm"
            value={value.searchTerm}
            onChange={(event) => onChange({ ...value, searchTerm: event.target.value })}
            placeholder="Search by title or summary"
            aria-label="Search records"
          />
        </label>

        <label className="text-sm font-medium text-foreground" htmlFor="medical-record-category">
          Filter by category
          <select
            id="medical-record-category"
            className="mt-1 rounded-lg border border-border/70 bg-background px-3 py-2 text-sm"
            value={value.category}
            onChange={(event) => onChange({ ...value, category: event.target.value as MedicalRecordFilter["category"] })}
            aria-label="Filter by category"
          >
            <option value="all">All</option>
            <option value="diagnosis">Diagnosis</option>
            <option value="medication">Medication</option>
            <option value="lab">Lab</option>
            <option value="document">Document</option>
          </select>
        </label>

        <label className="text-sm font-medium text-foreground" htmlFor="medical-record-status">
          Filter by status
          <select
            id="medical-record-status"
            className="mt-1 rounded-lg border border-border/70 bg-background px-3 py-2 text-sm"
            value={value.status}
            onChange={(event) => onChange({ ...value, status: event.target.value as MedicalRecordFilter["status"] })}
            aria-label="Filter by status"
          >
            <option value="all">All</option>
            <option value="active">Active</option>
            <option value="reviewed">Reviewed</option>
            <option value="pending">Pending</option>
            <option value="completed">Completed</option>
          </select>
        </label>
      </div>
    </section>
  );
}

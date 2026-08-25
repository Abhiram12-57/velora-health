import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AdminDashboardCard, EmptyState, LoadingTable, RoleBadge, StatusBadge, UserTable } from "@/components/admin";
import type { AdminUser } from "@/types/admin";

const user: AdminUser = { id: "user-1", name: "Avery Admin", email: "avery@example.com", role: "ADMIN", status: "active", createdAt: "2026-07-21" };

describe("Admin foundation", () => {
  it("renders the dashboard card", () => {
    const markup = renderToStaticMarkup(<AdminDashboardCard title="Recent activity" description="Activity placeholder" />);
    expect(markup).toContain("Recent activity");
  });

  it("renders a user table", () => {
    const markup = renderToStaticMarkup(<UserTable users={[user]} />);
    expect(markup).toContain("Avery Admin");
    expect(markup).toContain("System users");
  });

  it("renders empty and loading states", () => {
    const markup = renderToStaticMarkup(<><EmptyState title="No results" description="Nothing is available." /><LoadingTable /></>);
    expect(markup).toContain("No results");
    expect(markup).toContain("Loading table");
  });

  it("renders role and status badges", () => {
    const markup = renderToStaticMarkup(<><RoleBadge role="ADMIN" /><StatusBadge status="active" /></>);
    expect(markup).toContain("admin");
    expect(markup).toContain("active");
  });
});

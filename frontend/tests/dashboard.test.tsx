import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DashboardShell } from "@/components/dashboard";

describe("DashboardShell", () => {
  it("renders the welcome header and supporting copy", () => {
    const markup = renderToStaticMarkup(
      <DashboardShell
        title="Welcome back"
        subtitle="Your care workspace is ready."
      >
        <div>Today&apos;s overview</div>
      </DashboardShell>
    );

    expect(markup).toContain("Welcome back");
    expect(markup).toContain("Your care workspace is ready.");
    expect(markup).toContain("Today&#x27;s overview");
  });
});

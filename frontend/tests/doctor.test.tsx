import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { EmptyState } from "@/components/doctor/EmptyState";

describe("EmptyState", () => {
  it("renders the provided title and description", () => {
    const markup = renderToStaticMarkup(
      <EmptyState title="Nothing to show" description="No doctor data is available yet." />
    );

    expect(markup).toContain("Nothing to show");
    expect(markup).toContain("No doctor data is available yet.");
  });
});

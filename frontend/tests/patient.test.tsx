import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { EmptyState } from "@/components/patient/EmptyState";

describe("EmptyState", () => {
  it("renders the provided title and description", () => {
    const markup = renderToStaticMarkup(
      <EmptyState title="Nothing to show" description="No patient items are available yet." />
    );

    expect(markup).toContain("Nothing to show");
    expect(markup).toContain("No patient items are available yet.");
  });
});

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ContactForm } from "@/components/notifications/ContactForm";
import { FeedbackForm } from "@/components/notifications/FeedbackForm";
import { NotificationBadge } from "@/components/notifications/NotificationBadge";
import { NotificationFilter } from "@/components/notifications/NotificationFilter";
import { getNotifications, markAllAsRead, markAsRead } from "@/lib/api/notifications";
import { afterEach, vi } from "vitest";

const fetchMock = vi.fn();

vi.stubGlobal("fetch", fetchMock);

afterEach(() => {
  fetchMock.mockReset();
});

describe("Notifications foundation", () => {
  it("renders contact and feedback forms with accessible labels", () => {
    const markup = renderToStaticMarkup(
      <>
        <ContactForm onSubmit={() => undefined} />
        <FeedbackForm onSubmit={() => undefined} />
      </>
    );

    expect(markup).toContain("Contact form");
    expect(markup).toContain("Feedback form");
    expect(markup).toContain("Contact email");
  });

  it("renders notification filters and the unread badge", () => {
    const markup = renderToStaticMarkup(
      <>
        <NotificationFilter
          value={{ status: "all", type: "all", searchTerm: "" }}
          onChange={() => undefined}
        />
        <NotificationBadge count={2} />
      </>
    );

    expect(markup).toContain("Search notifications");
    expect(markup).toContain("2 notifications");
  });
});

describe("notification API contract", () => {
  it("loads and updates notifications through BFF endpoints", async () => {
    fetchMock
      .mockResolvedValueOnce(new Response(JSON.stringify({ notifications: [{ id: 1, title: "Booked", message: "Appointment booked", type: "reminder", priority: "medium", is_read: false, created_at: "2030-01-01T00:00:00Z" }], unread_count: 1 }), { headers: { "content-type": "application/json" } }))
      .mockResolvedValueOnce(new Response(JSON.stringify({}), { headers: { "content-type": "application/json" } }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));

    await expect(getNotifications()).resolves.toMatchObject([{ id: "1", status: "unread" }]);
    await markAsRead("1");
    await markAllAsRead();

    expect(fetchMock.mock.calls.map(([url]) => new URL(url).pathname)).toEqual([
      "/api/notifications",
      "/api/notifications/1/read",
      "/api/notifications/read-all",
    ]);
    expect(fetchMock.mock.calls.slice(1).map(([, options]) => options.method)).toEqual(["PATCH", "PATCH"]);
  });
});

import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { EmptyState } from "@/components/appointments/EmptyState";
import {
  bookAppointment,
  cancelAppointment,
  getAvailableTimeSlots,
  getDoctors,
  getUpcomingAppointments,
} from "@/lib/api/appointments";

const fetchMock = vi.fn();

vi.stubGlobal("fetch", fetchMock);

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    headers: { "content-type": "application/json" },
    status,
  });
}

afterEach(() => {
  fetchMock.mockReset();
});

describe("EmptyState", () => {
  it("renders the provided title and description", () => {
    const markup = renderToStaticMarkup(
      <EmptyState title="Nothing to show" description="No appointment data is available yet." />
    );

    expect(markup).toContain("Nothing to show");
    expect(markup).toContain("No appointment data is available yet.");
  });
});

describe("appointment API contract", () => {
  it("uses authenticated BFF paths for doctors, availability, and upcoming appointments", async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse([{ id: 7, specialization: "Cardiology" }]))
      .mockResolvedValueOnce(jsonResponse({ slots: [{ start: "09:00:00", end: "09:30:00" }] }))
      .mockResolvedValueOnce(jsonResponse([]));

    await expect(getDoctors()).resolves.toEqual([{ id: 7, specialization: "Cardiology" }]);
    await expect(getAvailableTimeSlots(7, "2030-01-07")).resolves.toEqual([
      { id: "09:00:00", startsAt: "09:00:00", endsAt: "09:30:00", available: true },
    ]);
    await expect(getUpcomingAppointments()).resolves.toEqual([]);

    expect(fetchMock.mock.calls.map(([url]) => new URL(url).pathname)).toEqual([
      "/api/doctors",
      "/api/doctor/available-slots",
      "/api/appointments/upcoming",
    ]);
    expect(fetchMock.mock.calls.every(([, options]) => options.credentials === "include")).toBe(true);
  });

  it("books and cancels through appointment BFF endpoints", async () => {
    const response = {
      id: 42,
      doctor_id: 7,
      patient_id: 3,
      appointment_date: "2030-01-07",
      appointment_start: "09:00:00",
      appointment_end: "09:30:00",
      status: "PENDING",
      meeting_type: "ONLINE",
      reason: "Consultation",
    };
    fetchMock.mockResolvedValueOnce(jsonResponse(response)).mockResolvedValueOnce(jsonResponse({ ...response, status: "CANCELLED" }));

    await bookAppointment({
      doctorId: 7,
      appointmentDate: "2030-01-07",
      appointmentStart: "09:00:00",
      meetingType: "ONLINE",
      reason: "Consultation",
    });
    await cancelAppointment("42");

    expect(String(fetchMock.mock.calls[0][0])).toBe("http://localhost:3000/api/appointments");
    expect(fetchMock.mock.calls[0][1].method).toBe("POST");
    expect(String(fetchMock.mock.calls[1][0])).toBe("http://localhost:3000/api/appointments/42/cancel");
    expect(fetchMock.mock.calls[1][1].method).toBe("PATCH");
  });
});

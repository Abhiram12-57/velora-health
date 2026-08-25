import { afterEach, describe, expect, it, vi } from "vitest";
import { getAppointments, getDashboardMetrics, getUsers } from "@/lib/api/admin";

const fetchMock = vi.fn();
vi.stubGlobal("fetch", fetchMock);

const json = (body: unknown) => new Response(JSON.stringify(body), { headers: { "content-type": "application/json" } });

afterEach(() => fetchMock.mockReset());

describe("admin API client", () => {
  it("uses protected BFF routes and maps dashboard, users, and appointments", async () => {
    fetchMock
      .mockResolvedValueOnce(json({ total_users: 3, total_patients: 1, total_doctors: 1, total_appointments: 1, appointment_status_counts: { PENDING: 1 } }))
      .mockResolvedValueOnce(json([{ id: 1, full_name: "Admin", email: "admin@example.com", role: "ADMIN", is_active: true, is_verified: true, created_at: "2030-01-01T00:00:00Z" }]))
      .mockResolvedValueOnce(json([{ id: 2, patient_id: 1, patient_name: "Asha Rao", doctor_id: 1, doctor_name: "Doctor", appointment_date: "2030-01-01", appointment_start: "09:00:00", status: "PENDING" }]));

    await expect(getDashboardMetrics()).resolves.toEqual(expect.arrayContaining([expect.objectContaining({ id: "users", value: 3 })]));
    await expect(getUsers()).resolves.toMatchObject({ data: [{ name: "Admin", status: "active" }] });
    await expect(getAppointments()).resolves.toMatchObject({ data: [{ patientName: "Asha Rao", status: "pending" }] });

    expect(fetchMock.mock.calls.map(([url]) => new URL(url).pathname)).toEqual([
      "/api/admin/dashboard", "/api/admin/users", "/api/admin/appointments",
    ]);
    expect(fetchMock.mock.calls.every(([, options]) => options.credentials === "include")).toBe(true);
  });
});

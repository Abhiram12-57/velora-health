"use client";

import Link from "next/link";
import { AppointmentList } from "@/components/appointments/AppointmentList";
import { EmptyState } from "@/components/appointments/EmptyState";
import { Button } from "@/components/ui/button";
import { useAppointments } from "@/hooks/useAppointments";
import { Calendar, CalendarPlus, Clock, History } from "lucide-react";

export default function AppointmentsPage() {
  const { data, loading, error } = useAppointments();

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Appointments & Consultations</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">Schedule consultations, view upcoming visits, and review medical appointment history.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/dashboard/appointments/book">
            <Button className="bg-teal-600 hover:bg-teal-500 text-white font-medium text-xs gap-1.5 h-9">
              <CalendarPlus className="h-4 w-4" />
              Book Appointment
            </Button>
          </Link>
          <Link href="/dashboard/appointments/upcoming">
            <Button variant="outline" className="text-xs gap-1.5 h-9 border-slate-200 dark:border-slate-800">
              <Clock className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
              Upcoming
            </Button>
          </Link>
          <Link href="/dashboard/appointments/history">
            <Button variant="outline" className="text-xs gap-1.5 h-9 border-slate-200 dark:border-slate-800">
              <History className="h-3.5 w-3.5 text-slate-500" />
              History
            </Button>
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 text-xs text-slate-500" role="status">
          Loading appointments...
        </div>
      ) : error ? (
        <EmptyState title="Unable to load appointments" description={error} />
      ) : data.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-800 bg-white/60 dark:bg-slate-900/60 p-10 text-center space-y-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-500/10 text-teal-600 dark:text-teal-400 mx-auto">
            <Calendar className="h-6 w-6" />
          </div>
          <h3 className="font-bold text-slate-900 dark:text-white text-base">No appointments scheduled yet</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
            Select an available time slot with a qualified doctor to schedule your consultation.
          </p>
          <Link href="/dashboard/appointments/book">
            <Button className="bg-teal-600 hover:bg-teal-500 text-white font-medium text-xs gap-2 mt-2">
              <CalendarPlus className="h-4 w-4" />
              Book Your First Appointment
            </Button>
          </Link>
        </div>
      ) : (
        <AppointmentList appointments={data} />
      )}
    </div>
  );
}

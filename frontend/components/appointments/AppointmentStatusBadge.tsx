import { cn } from "@/lib/utils";
import type { AppointmentStatus } from "@/types/appointment";

interface AppointmentStatusBadgeProps {
  status: AppointmentStatus;
}

export function AppointmentStatusBadge({ status }: Readonly<AppointmentStatusBadgeProps>) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium",
        status === "CONFIRMED" && "bg-emerald-100 text-emerald-700",
        status === "COMPLETED" && "bg-sky-100 text-sky-700",
        status === "CANCELLED" && "bg-rose-100 text-rose-700",
        status === "PENDING" && "bg-amber-100 text-amber-700"
      )}
    >
      {status}
    </span>
  );
}

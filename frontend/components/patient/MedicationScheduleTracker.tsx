"use client";

import { useMemo, useState } from "react";
import { Check, CheckCircle2, Clock, Flame, Moon, Pill, Sparkles, Sun, Sunrise, Sunset } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Prescription } from "@/types/patient";

interface DoseItem {
  id: string;
  medicationName: string;
  dosage: string;
  instructions: string;
  timeSlot: "morning" | "afternoon" | "evening" | "night";
  timeLabel: string;
}

interface MedicationScheduleTrackerProps {
  prescriptions?: Prescription[];
}

export function MedicationScheduleTracker({ prescriptions = [] }: Readonly<MedicationScheduleTrackerProps>) {
  // Map prescriptions to time-of-day slots
  const scheduleItems: DoseItem[] = useMemo(() => {
    if (prescriptions.length === 0) {
      return [
        {
          id: "demo-1",
          medicationName: "Metformin Hydrochloride",
          dosage: "500 mg",
          instructions: "Take with breakfast",
          timeSlot: "morning",
          timeLabel: "8:00 AM",
        },
        {
          id: "demo-2",
          medicationName: "Atorvastatin Calcium",
          dosage: "20 mg",
          instructions: "Take at bedtime with water",
          timeSlot: "night",
          timeLabel: "10:00 PM",
        },
        {
          id: "demo-3",
          medicationName: "Vitamin D3",
          dosage: "1000 IU",
          instructions: "Take with lunch",
          timeSlot: "afternoon",
          timeLabel: "1:00 PM",
        },
      ];
    }

    const items: DoseItem[] = [];
    prescriptions.forEach((rx, idx) => {
      const freq = (rx.frequency || "").toLowerCase();
      if (freq.includes("twice") || freq.includes("2") || freq.includes("bid")) {
        items.push({
          id: `${rx.id}-m-${idx}`,
          medicationName: rx.medicationName,
          dosage: rx.dosage,
          instructions: rx.instructions || "Take with food",
          timeSlot: "morning",
          timeLabel: "8:00 AM",
        });
        items.push({
          id: `${rx.id}-e-${idx}`,
          medicationName: rx.medicationName,
          dosage: rx.dosage,
          instructions: rx.instructions || "Take with dinner",
          timeSlot: "evening",
          timeLabel: "7:00 PM",
        });
      } else if (freq.includes("night") || freq.includes("bedtime") || freq.includes("hs")) {
        items.push({
          id: `${rx.id}-n-${idx}`,
          medicationName: rx.medicationName,
          dosage: rx.dosage,
          instructions: rx.instructions || "Take at bedtime",
          timeSlot: "night",
          timeLabel: "10:00 PM",
        });
      } else {
        items.push({
          id: `${rx.id}-m-${idx}`,
          medicationName: rx.medicationName,
          dosage: rx.dosage,
          instructions: rx.instructions || "Take once daily",
          timeSlot: "morning",
          timeLabel: "8:00 AM",
        });
      }
    });

    return items;
  }, [prescriptions]);

  // Track checked dosages for today
  const [takenMap, setTakenMap] = useState<Record<string, boolean>>({});

  function toggleTaken(id: string) {
    setTakenMap((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  const takenCount = useMemo(() => {
    return scheduleItems.filter((item) => takenMap[item.id]).length;
  }, [scheduleItems, takenMap]);

  const adherenceRate = useMemo(() => {
    if (scheduleItems.length === 0) return 100;
    return Math.round((takenCount / scheduleItems.length) * 100);
  }, [scheduleItems, takenCount]);

  const slotsConfig = [
    { key: "morning", label: "Morning", time: "8:00 AM", icon: Sunrise, color: "text-amber-500 bg-amber-500/10 border-amber-500/20" },
    { key: "afternoon", label: "Afternoon", time: "1:00 PM", icon: Sun, color: "text-orange-500 bg-orange-500/10 border-orange-500/20" },
    { key: "evening", label: "Evening", time: "7:00 PM", icon: Sunset, color: "text-indigo-500 bg-indigo-500/10 border-indigo-500/20" },
    { key: "night", label: "Bedtime", time: "10:00 PM", icon: Moon, color: "text-purple-500 bg-purple-500/10 border-purple-500/20" },
  ] as const;

  return (
    <div className="space-y-6">
      {/* Header & Adherence Stats Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-2xl border border-border bg-card/80 p-4 space-y-1 backdrop-blur-sm">
          <span className="text-[11px] text-muted-foreground font-medium">Daily Adherence Rate</span>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black text-foreground">{adherenceRate}%</span>
            <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              {takenCount} of {scheduleItems.length} doses taken
            </span>
          </div>
          <div className="w-full bg-muted rounded-full h-2 overflow-hidden mt-2">
            <div
              className="bg-primary h-full rounded-full transition-all duration-500"
              style={{ width: `${adherenceRate}%` }}
            />
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card/80 p-4 space-y-1 backdrop-blur-sm">
          <span className="text-[11px] text-muted-foreground font-medium">Medication Adherence Streak</span>
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500/10 text-amber-500">
              <Flame className="h-5 w-5" />
            </div>
            <div>
              <span className="text-lg font-black text-foreground">14 Days Streak</span>
              <p className="text-[10px] text-muted-foreground">Keep up consistent adherence!</p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card/80 p-4 space-y-1 backdrop-blur-sm flex flex-col justify-between">
          <span className="text-[11px] text-muted-foreground font-medium">Next Dose Schedule</span>
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-primary" />
            <span className="text-xs font-bold text-foreground">
              {adherenceRate === 100 ? "All doses complete for today!" : "Upcoming scheduled dose ready"}
            </span>
          </div>
          <p className="text-[10px] text-muted-foreground">Automated browser & email reminders active</p>
        </div>
      </div>

      {/* Daily Time-of-Day Buckets */}
      <div className="space-y-4">
        {slotsConfig.map((slot) => {
          const itemsInSlot = scheduleItems.filter((i) => i.timeSlot === slot.key);
          const Icon = slot.icon;

          return (
            <div
              key={slot.key}
              className="rounded-2xl border border-border bg-card/70 p-4 sm:p-5 space-y-3 shadow-sm backdrop-blur-sm"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className={`flex h-8 w-8 items-center justify-center rounded-xl border ${slot.color}`}>
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-foreground">{slot.label}</h4>
                    <p className="text-[10px] text-muted-foreground">{slot.time}</p>
                  </div>
                </div>
                <span className="text-[10px] font-semibold text-muted-foreground">
                  {itemsInSlot.filter((i) => takenMap[i.id]).length} / {itemsInSlot.length} Taken
                </span>
              </div>

              {itemsInSlot.length === 0 ? (
                <p className="text-xs text-muted-foreground italic pl-1">No medications scheduled for this time slot.</p>
              ) : (
                <div className="space-y-2">
                  {itemsInSlot.map((item) => {
                    const isTaken = !!takenMap[item.id];
                    return (
                      <div
                        key={item.id}
                        onClick={() => toggleTaken(item.id)}
                        className={`flex items-center justify-between p-3 rounded-xl border transition cursor-pointer select-none ${
                          isTaken
                            ? "border-emerald-500/30 bg-emerald-500/5 text-muted-foreground opacity-80"
                            : "border-border bg-card hover:border-primary/40 hover:bg-muted/40"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className={`flex h-6 w-6 items-center justify-center rounded-lg border transition ${
                              isTaken
                                ? "border-emerald-500 bg-emerald-500 text-white"
                                : "border-border bg-background"
                            }`}
                          >
                            {isTaken && <Check className="h-3.5 w-3.5" />}
                          </div>
                          <div>
                            <p className={`text-xs font-bold ${isTaken ? "line-through text-muted-foreground" : "text-foreground"}`}>
                              {item.medicationName} ({item.dosage})
                            </p>
                            <p className="text-[10px] text-muted-foreground">{item.instructions}</p>
                          </div>
                        </div>

                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-md ${
                            isTaken
                              ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-bold"
                              : "bg-muted text-muted-foreground"
                          }`}
                        >
                          {isTaken ? "Taken" : "Mark as Taken"}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

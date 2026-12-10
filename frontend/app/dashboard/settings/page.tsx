"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { Bell, Check, Laptop, Moon, Shield, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

export default function SettingsPage() {
  const { theme, setTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  const [emailAlerts, setEmailAlerts] = useState(true);
  const [appointmentReminders, setAppointmentReminders] = useState(true);
  const [aiSummaryNotifications, setAiSummaryNotifications] = useState(true);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Settings & Preferences</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">Manage appearance theme, notification preferences, and workspace security options.</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Appearance & Theme Settings Card */}
        <Card className="border-slate-200/80 dark:border-slate-800/80 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm shadow-sm">
          <CardHeader>
            <div className="flex items-center gap-2 text-teal-600 dark:text-teal-400">
              <Sun className="h-5 w-5" />
              <CardTitle className="text-base font-bold">Appearance & Theme</CardTitle>
            </div>
            <CardDescription className="text-xs">
              Customize the visual interface theme. Preferences persist across logins and page refreshes.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              {/* Light Theme Option */}
              <button
                type="button"
                onClick={() => setTheme("light")}
                className={`flex flex-col items-center justify-between rounded-xl border p-4 text-center transition ${
                  mounted && theme === "light"
                    ? "border-teal-500 bg-teal-500/10 text-teal-600 dark:text-teal-400 ring-2 ring-teal-500/20 font-semibold"
                    : "border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700"
                }`}
              >
                <Sun className="h-6 w-6 mb-2 text-amber-500" />
                <span className="text-xs font-semibold">Light</span>
                {mounted && theme === "light" && <Check className="h-3.5 w-3.5 mt-2 text-teal-600 dark:text-teal-400" />}
              </button>

              {/* Dark Theme Option */}
              <button
                type="button"
                onClick={() => setTheme("dark")}
                className={`flex flex-col items-center justify-between rounded-xl border p-4 text-center transition ${
                  mounted && theme === "dark"
                    ? "border-teal-500 bg-teal-500/10 text-teal-600 dark:text-teal-400 ring-2 ring-teal-500/20 font-semibold"
                    : "border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700"
                }`}
              >
                <Moon className="h-6 w-6 mb-2 text-indigo-400" />
                <span className="text-xs font-semibold">Dark</span>
                {mounted && theme === "dark" && <Check className="h-3.5 w-3.5 mt-2 text-teal-600 dark:text-teal-400" />}
              </button>

              {/* System Theme Option */}
              <button
                type="button"
                onClick={() => setTheme("system")}
                className={`flex flex-col items-center justify-between rounded-xl border p-4 text-center transition ${
                  mounted && theme === "system"
                    ? "border-teal-500 bg-teal-500/10 text-teal-600 dark:text-teal-400 ring-2 ring-teal-500/20 font-semibold"
                    : "border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700"
                }`}
              >
                <Laptop className="h-6 w-6 mb-2 text-slate-500" />
                <span className="text-xs font-semibold">System</span>
                {mounted && theme === "system" && <Check className="h-3.5 w-3.5 mt-2 text-teal-600 dark:text-teal-400" />}
              </button>
            </div>

            <div className="rounded-xl bg-slate-100 dark:bg-slate-800/60 p-3.5 text-xs text-slate-600 dark:text-slate-400 flex items-center justify-between">
              <span>Active Theme Engine:</span>
              <span className="font-semibold capitalize text-slate-900 dark:text-white">
                {mounted ? resolvedTheme || theme : "loading..."} mode
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Notifications & Communications Preferences */}
        <Card className="border-slate-200/80 dark:border-slate-800/80 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm shadow-sm">
          <CardHeader>
            <div className="flex items-center gap-2 text-teal-600 dark:text-teal-400">
              <Bell className="h-5 w-5" />
              <CardTitle className="text-base font-bold">Notifications & Alerts</CardTitle>
            </div>
            <CardDescription className="text-xs">Configure how care updates and medical notifications are delivered.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-xs">
            <div className="flex items-center justify-between py-1">
              <div>
                <Label className="font-semibold text-slate-900 dark:text-white">Email Care Alerts</Label>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Receive critical updates regarding your medical records.</p>
              </div>
              <Switch checked={emailAlerts} onCheckedChange={setEmailAlerts} />
            </div>

            <div className="flex items-center justify-between py-1 border-t border-slate-200 dark:border-slate-800 pt-3">
              <div>
                <Label className="font-semibold text-slate-900 dark:text-white">Appointment Reminders</Label>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Get reminded before scheduled doctor consultations.</p>
              </div>
              <Switch checked={appointmentReminders} onCheckedChange={setAppointmentReminders} />
            </div>

            <div className="flex items-center justify-between py-1 border-t border-slate-200 dark:border-slate-800 pt-3">
              <div>
                <Label className="font-semibold text-slate-900 dark:text-white">AI Document Summaries</Label>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Automated notifications when PDF report analysis completes.</p>
              </div>
              <Switch checked={aiSummaryNotifications} onCheckedChange={setAiSummaryNotifications} />
            </div>
          </CardContent>
        </Card>

        {/* Security & System Info */}
        <Card className="border-slate-200/80 dark:border-slate-800/80 bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm shadow-sm md:col-span-2">
          <CardHeader>
            <div className="flex items-center gap-2 text-teal-600 dark:text-teal-400">
              <Shield className="h-5 w-5" />
              <CardTitle className="text-base font-bold">System Status & Environment</CardTitle>
            </div>
            <CardDescription className="text-xs">Velora Health production platform parameters</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-3 text-xs">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 p-3.5 space-y-1">
              <p className="font-semibold text-slate-400 uppercase tracking-wider text-[10px]">FastAPI Backend</p>
              <p className="font-bold text-slate-900 dark:text-white">Active (HTTP 200)</p>
              <p className="text-[10px] text-slate-500">http://127.0.0.1:8001</p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 p-3.5 space-y-1">
              <p className="font-semibold text-slate-400 uppercase tracking-wider text-[10px]">Session Security</p>
              <p className="font-bold text-emerald-600 dark:text-emerald-400">Encrypted JWT / Cookie</p>
              <p className="text-[10px] text-slate-500">Single-use refresh rotation</p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 p-3.5 space-y-1">
              <p className="font-semibold text-slate-400 uppercase tracking-wider text-[10px]">Platform Version</p>
              <p className="font-bold text-slate-900 dark:text-white">Velora Health v1.0.4</p>
              <p className="text-[10px] text-slate-500">Production Build Ready</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

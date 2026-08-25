"use client";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { AdminDashboardCard, AdminStatCard, EmptyState, LoadingTable } from "@/components/admin";
import { useAdminDashboard } from "@/hooks/useAdminDashboard";
export default function AdminPage() { const { data, loading, error } = useAdminDashboard(); return <DashboardShell title="Admin" subtitle="System management foundation.">{loading ? <LoadingTable /> : error ? <EmptyState title="Unable to load dashboard" description={error} /> : <div className="grid gap-4"><div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">{data?.map((metric) => <AdminStatCard key={metric.id} metric={metric} />)}</div><AdminDashboardCard title="Charts" description="Analytics visualizations will be available after data integration." /><AdminDashboardCard title="Recent activity" description="System activity will appear here once audit logging is connected." /></div>}</DashboardShell>; }

"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";

export default function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const { loading, user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && user?.role !== "ADMIN") router.replace("/dashboard");
  }, [loading, router, user]);

  if (loading || user?.role !== "ADMIN") return <p role="status">Checking admin access…</p>;
  return children;
}

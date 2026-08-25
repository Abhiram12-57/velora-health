import type { SystemRole } from "@/types/admin";
export function RoleBadge({ role }: Readonly<{ role: SystemRole }>) { return <span className="rounded-full bg-muted px-2 py-1 text-xs font-medium text-foreground">{role.toLowerCase()}</span>; }

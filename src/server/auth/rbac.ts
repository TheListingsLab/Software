import type { Role } from "@/server/db/schema/rbac";

export function hasRole(userRoles: Role[], required: Role | Role[]): boolean {
  if (userRoles.includes("admin")) return true;
  const list = Array.isArray(required) ? required : [required];
  return list.some((r) => userRoles.includes(r));
}

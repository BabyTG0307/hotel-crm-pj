export type StaffRole = "front_desk" | "manager" | "admin";

export function hasRequiredRole(role: StaffRole, allowed?: StaffRole[]) {
  return !allowed || allowed.includes(role);
}

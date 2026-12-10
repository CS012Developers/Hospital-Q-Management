import type { AppUser } from "./types";

// This demo gates routes in the browser. A real application must verify roles on the server too.
export function showScreenForRole(user: AppUser) {
  if (user.role === "staff") return "/staff";
  if (user.role === "admin") return "/admin";
  return "/";
}

export function canUserAccessPath(user: AppUser, path: string) {
  if (user.role === "patient") return path === "/" || path.startsWith("/hospital/") || path.startsWith("/book") || path.startsWith("/track");
  if (user.role === "staff") return path === "/staff" || path.startsWith("/staff/") || path === "/display";
  return path === "/admin" || path.startsWith("/admin/") || path === "/staff" || path.startsWith("/staff/") || path === "/display";
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { SignOutButton } from "@/components/sign-out-button";

const nav = [
  { href: "/", label: "Overview", num: "01" },
  { href: "/guests", label: "Guests", num: "02" },
  { href: "/bookings", label: "Bookings", num: "03" },
  { href: "/interactions", label: "Complaints", num: "04" },
  { href: "/staff", label: "Staff", num: "05" },
  { href: "/audit", label: "Audit", num: "06", adminOnly: true },
  { href: "/rooms", label: "Inventory", num: "07", adminOnly: true },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { data: session } = useSession();
  if (pathname === "/login") return <>{children}</>;

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">Meridian</div>
        <div className="brand-subtitle">Front-of-house registry</div>
        <nav className="sidebar-nav">
          {nav.filter((item) => !item.adminOnly || session?.user.role === "admin").map((item) => {
            const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <Link key={item.href} href={item.href} className={active ? "nav-link active" : "nav-link"}>
                <span className="mono nav-number">{item.num}</span>
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="sidebar-footer">
          {session?.user && (
            <div className="staff-summary">
              <div>{session.user.name}</div>
              <span>{session.user.role.replace("_", " ")}</span>
            </div>
          )}
          <SignOutButton />
        </div>
      </aside>
      <main className="main-content">{children}</main>
    </div>
  );
}

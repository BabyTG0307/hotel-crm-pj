"use client";

import { signOut } from "next-auth/react";

export function SignOutButton() {
  return (
    <button
      onClick={() => signOut({ callbackUrl: "/login" })}
      style={{
        background: "none",
        border: "1px solid rgba(255,255,255,0.2)",
        color: "var(--paper)",
        borderRadius: 5,
        padding: "8px 12px",
        fontSize: 12.5,
        cursor: "pointer",
        width: "100%",
      }}
    >
      Sign out
    </button>
  );
}

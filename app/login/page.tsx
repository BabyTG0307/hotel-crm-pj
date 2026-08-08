"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const res = await signIn("credentials", {
      email,
      password,
      redirect: false,
    });
    if (res?.error) {
      setError("อีเมลหรือรหัสผ่านไม่ถูกต้อง");
    } else {
      window.location.assign("/");
    }
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "var(--ink)",
        fontFamily: "var(--font-body)",
      }}
    >
      <form
        onSubmit={handleSubmit}
        style={{
          background: "var(--paper)",
          padding: "40px 36px",
          borderRadius: 8,
          width: 340,
        }}
      >
        <div
          style={{
            fontFamily: "var(--font-display)",
            fontSize: 26,
            fontWeight: 600,
            marginBottom: 2,
          }}
        >
          Meridian
        </div>
        <div
          style={{
            fontSize: 11,
            letterSpacing: "0.1em",
            textTransform: "uppercase",
            color: "var(--brass)",
            marginBottom: 28,
          }}
        >
          Staff sign-in
        </div>

        <label style={{ fontSize: 12.5, color: "var(--ink-soft)" }}>Email</label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          style={{
            display: "block",
            width: "100%",
            padding: "9px 11px",
            marginTop: 5,
            marginBottom: 16,
            borderRadius: 5,
            border: "1px solid var(--line)",
            fontSize: 13.5,
          }}
        />

        <label style={{ fontSize: 12.5, color: "var(--ink-soft)" }}>Password</label>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          style={{
            display: "block",
            width: "100%",
            padding: "9px 11px",
            marginTop: 5,
            marginBottom: 20,
            borderRadius: 5,
            border: "1px solid var(--line)",
            fontSize: 13.5,
          }}
        />

        {error && (
          <div style={{ color: "var(--rust)", fontSize: 12.5, marginBottom: 14 }}>
            {error}
          </div>
        )}

        <button
          type="submit"
          style={{
            width: "100%",
            padding: "10px 0",
            background: "var(--teal)",
            color: "white",
            border: "none",
            borderRadius: 5,
            fontSize: 14,
            fontWeight: 500,
            cursor: "pointer",
          }}
        >
          Sign in
        </button>
      </form>
    </div>
  );
}

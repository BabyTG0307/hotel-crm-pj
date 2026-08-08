"use client";

import { StatCard } from "@/components/ui";
import { useEffect, useState } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
} from "recharts";

type Summary = {
  totalBookings: number;
  cancellationRate: number;
  totalRevenue: number;
  avgAdr: number;
  openComplaints: number;
  hotelBreakdown: Array<{ name: string; bookings: number }>;
  monthlyRevenue: Array<{ month: string; revenue: number }>;
};

export default function OverviewPage() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/dashboard", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error((await response.json()).error ?? "โหลดข้อมูลไม่สำเร็จ");
        return response.json();
      })
      .then(setSummary)
      .catch((reason) => setError(reason.message));
  }, []);

  if (error) return <div className="error-message">{error}</div>;
  if (!summary) return <div className="page-message">กำลังโหลดภาพรวมจากฐานข้อมูล…</div>;

  return (
    <div>
      <header style={{ marginBottom: 32 }}>
        <div
          style={{
            fontSize: 11,
            letterSpacing: "0.1em",
            textTransform: "uppercase",
            color: "var(--brass)",
            marginBottom: 6,
          }}
        >
          01 — Overview
        </div>
        <h1
          style={{
            fontFamily: "var(--font-display)",
            fontSize: 34,
            margin: 0,
            fontWeight: 600,
          }}
        >
          The ledger, at a glance
        </h1>
        <p style={{ color: "var(--ink-soft)", marginTop: 8, maxWidth: 560 }}>
          สรุปภาพรวมจากข้อมูล PostgreSQL ปัจจุบัน
        </p>
      </header>

      <div style={{ display: "flex", gap: 16, flexWrap: "wrap", marginBottom: 32 }}>
        <StatCard
          label="Total bookings"
          value={summary.totalBookings.toLocaleString()}
          sub={`${summary.hotelBreakdown[0].name} ${summary.hotelBreakdown[0].bookings.toLocaleString()} · ${summary.hotelBreakdown[1].name} ${summary.hotelBreakdown[1].bookings.toLocaleString()}`}
          accent="teal"
        />
        <StatCard
          label="Cancellation rate"
          value={`${summary.cancellationRate}%`}
          sub="ของการจองทั้งหมด"
          accent="rust"
        />
        <StatCard
          label="Revenue (paid)"
          value={`€${(summary.totalRevenue / 1_000_000).toFixed(2)}M`}
          sub={`ADR เฉลี่ย €${summary.avgAdr}/คืน`}
          accent="brass"
        />
        <StatCard
          label="Open complaints"
          value={summary.openComplaints.toLocaleString()}
          sub="ยังไม่ resolved"
          accent="rust"
        />
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1.4fr 1fr",
          gap: 16,
        }}
      >
        <div
          style={{
            background: "var(--paper-raised)",
            border: "1px solid var(--line)",
            borderRadius: 6,
            padding: "20px 20px 8px",
          }}
        >
          <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 14 }}>
            Revenue by month
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={summary.monthlyRevenue}>
              <defs>
                <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--teal)" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="var(--teal)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="var(--line)" vertical={false} />
              <XAxis
                dataKey="month"
                tick={{ fontSize: 11, fill: "var(--ink-soft)" }}
                axisLine={{ stroke: "var(--line)" }}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 11, fill: "var(--ink-soft)" }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => `€${(v / 1000).toFixed(0)}k`}
              />
              <Tooltip
                formatter={(v: number) => [`€${v.toLocaleString()}`, "Revenue"]}
                contentStyle={{
                  fontSize: 12,
                  borderRadius: 6,
                  border: "1px solid var(--line)",
                }}
              />
              <Area
                type="monotone"
                dataKey="revenue"
                stroke="var(--teal)"
                strokeWidth={2}
                fill="url(#rev)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div
          style={{
            background: "var(--paper-raised)",
            border: "1px solid var(--line)",
            borderRadius: 6,
            padding: "20px 20px 8px",
          }}
        >
          <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 14 }}>
            Bookings by property
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={summary.hotelBreakdown} layout="vertical">
              <CartesianGrid stroke="var(--line)" horizontal={false} />
              <XAxis type="number" hide />
              <YAxis
                type="category"
                dataKey="name"
                tick={{ fontSize: 12, fill: "var(--ink)" }}
                axisLine={false}
                tickLine={false}
                width={90}
              />
              <Tooltip
                contentStyle={{
                  fontSize: 12,
                  borderRadius: 6,
                  border: "1px solid var(--line)",
                }}
              />
              <Bar dataKey="bookings" fill="var(--brass)" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

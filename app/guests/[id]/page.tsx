"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { StatCard, StatusPill, TierPill } from "@/components/ui";

type Guest360 = {
  guest: {
    firstName: string; lastName: string; email: string; phone: string; country: string;
    bookings: Array<{ id: number; arrivalDate: string; adr: number; isCanceled: boolean; reservationStatus: string; hotel: { name: string }; roomType: { code: string }; payment: { amount: number; paymentStatus: string } | null }>;
    interactions: Array<{ id: number; category: string; channel: string; status: string; reportedAt: string }>;
  };
  summary: { totalBookings: number; totalStays: number; totalSpend: number; cancellationRate: number; openComplaints: number; loyaltyTier: string; tierPerks: string[]; segmentLabel: string };
};

export default function GuestDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<Guest360 | null>(null);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);
  const [message, setMessage] = useState("");

  function load() {
    fetch(`/api/guests/${id}`, { cache: "no-store" })
      .then(async (response) => { if (!response.ok) throw new Error((await response.json()).error ?? "โหลดข้อมูลแขกไม่สำเร็จ"); return response.json(); })
      .then(setData).catch((reason) => setError(reason.message));
  }
  useEffect(load, [id]);

  async function saveGuest(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError(""); setMessage("");
    const response = await fetch(`/api/guests/${id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(Object.fromEntries(form)) });
    const result = await response.json();
    if (!response.ok) return setError(result.error ?? "แก้ไขแขกไม่สำเร็จ");
    setEditing(false); setMessage("อัปเดตข้อมูลแขกแล้ว"); load();
  }

  if (error) return <div className="error-message">{error}</div>;
  if (!data) return <div className="page-message">กำลังโหลด Customer 360…</div>;
  const { guest, summary } = data;

  return <div>
    <header style={{ marginBottom: 24 }}><div style={{ fontSize: 11, textTransform: "uppercase", color: "var(--brass)", marginBottom: 6 }}>Guest 360 — #{id}</div><h1 style={{ fontFamily: "var(--font-display)", fontSize: 34, margin: 0 }}>{guest.firstName} {guest.lastName}</h1><p style={{ color: "var(--ink-soft)" }}>{guest.email} · {guest.phone} · {guest.country}</p><div style={{ display: "flex", gap: 8, alignItems: "center" }}><TierPill tier={summary.loyaltyTier} /><span style={{ fontSize: 13 }}>{summary.segmentLabel}</span><button className="secondary-button" onClick={() => setEditing((value) => !value)}>แก้ไขข้อมูล</button></div></header>
    {message && <div className="success-message">{message}</div>}{error && <div className="error-message">{error}</div>}
    {editing && <form onSubmit={saveGuest} className="editor-card"><h2>Edit guest</h2><div className="form-grid"><label>ชื่อ<input name="firstName" defaultValue={guest.firstName} required /></label><label>นามสกุล<input name="lastName" defaultValue={guest.lastName} required /></label><label>อีเมล<input name="email" type="email" defaultValue={guest.email} required /></label><label>โทรศัพท์<input name="phone" defaultValue={guest.phone} required /></label><label>ประเทศ<input name="country" defaultValue={guest.country} required /></label></div><button className="primary-button">บันทึก</button></form>}
    <div style={{ display: "flex", gap: 16, flexWrap: "wrap", marginBottom: 28 }}><StatCard label="Bookings" value={String(summary.totalBookings)} sub={`${summary.totalStays} completed stays`} /><StatCard label="Paid spend" value={`€${summary.totalSpend.toLocaleString()}`} accent="teal" /><StatCard label="Cancellation" value={`${(summary.cancellationRate * 100).toFixed(1)}%`} accent="rust" /><StatCard label="Open cases" value={String(summary.openComplaints)} accent="brass" /></div>
    <section style={{ background: "white", border: "1px solid var(--line)", borderRadius: 6, padding: 20, marginBottom: 18 }}><h2 style={{ fontSize: 16, marginTop: 0 }}>Tier benefits</h2><ul>{summary.tierPerks.map((perk) => <li key={perk}>{perk}</li>)}</ul></section>
    <section className="table-wrap" style={{ background: "white", border: "1px solid var(--line)", borderRadius: 6, marginBottom: 18 }}><h2 style={{ fontSize: 16, padding: "0 16px" }}>Booking history</h2><table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}><tbody>{guest.bookings.map((booking) => <tr key={booking.id} style={{ borderTop: "1px solid var(--line)" }}><td className="mono" style={{ padding: 10 }}>#{booking.id}</td><td style={{ padding: 10 }}>{booking.hotel.name} · Room {booking.roomType.code}</td><td style={{ padding: 10 }}>{new Date(booking.arrivalDate).toLocaleDateString("th-TH")}</td><td style={{ padding: 10 }}>€{booking.adr.toFixed(2)}</td><td style={{ padding: 10 }}><StatusPill status={booking.payment?.paymentStatus ?? booking.reservationStatus} /></td></tr>)}</tbody></table></section>
    <section className="table-wrap" style={{ background: "white", border: "1px solid var(--line)", borderRadius: 6 }}><h2 style={{ fontSize: 16, padding: "0 16px" }}>Interactions</h2>{guest.interactions.length === 0 ? <p style={{ padding: "0 16px 16px", color: "var(--ink-soft)" }}>ไม่มีประวัติการติดต่อ</p> : <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}><tbody>{guest.interactions.map((item) => <tr key={item.id} style={{ borderTop: "1px solid var(--line)" }}><td style={{ padding: 10 }}>{item.category}</td><td style={{ padding: 10 }}>{item.channel}</td><td style={{ padding: 10 }}>{new Date(item.reportedAt).toLocaleDateString("th-TH")}</td><td style={{ padding: 10 }}><StatusPill status={item.status} /></td></tr>)}</tbody></table>}</section>
  </div>;
}

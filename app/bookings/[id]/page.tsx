"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { StatusPill } from "@/components/ui";

type Booking = {
  id: number; arrivalDate: string; nightsWeekend: number; nightsWeek: number; adults: number; children: number; babies: number; adr: number; isCanceled: boolean; reservationStatus: string; marketSegment: string; distributionChannel: string; depositType: string; specialRequests: number;
  guest: { id: number; firstName: string; lastName: string; email: string };
  hotel: { name: string }; roomType: { code: string };
  payment: { id: number; amount: number; paymentStatus: string; paymentMethod: string } | null;
  interactions: Array<{ id: number; category: string; status: string }>;
};

export default function BookingDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data: session } = useSession();
  const [booking, setBooking] = useState<Booking | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const canEdit = session?.user.role === "manager" || session?.user.role === "admin";

  function load() {
    fetch(`/api/bookings/${id}`, { cache: "no-store" }).then(async (response) => { if (!response.ok) throw new Error((await response.json()).error ?? "โหลด Booking ไม่สำเร็จ"); return response.json(); }).then(setBooking).catch((reason) => setError(reason.message));
  }
  useEffect(load, [id]);

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError("");
    const form = new FormData(event.currentTarget);
    const response = await fetch(`/api/bookings/${id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ arrivalDate: form.get("arrivalDate"), adr: Number(form.get("adr")), reservationStatus: form.get("reservationStatus"), isCanceled: form.get("isCanceled") === "true" }) });
    const result = await response.json(); setSaving(false);
    if (!response.ok) return setError(result.error ?? "แก้ไข Booking ไม่สำเร็จ");
    load();
  }

  async function createPayment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = new FormData(event.currentTarget); setError("");
    const response = await fetch("/api/payments", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ bookingId: Number(id), amount: Number(form.get("amount")), paymentMethod: form.get("paymentMethod") }) });
    const result = await response.json(); if (!response.ok) return setError(result.error ?? "บันทึก Payment ไม่สำเร็จ");
    setMessage("บันทึกการชำระเงินแล้ว"); load();
  }

  async function refundPayment() {
    if (!booking?.payment || !window.confirm("ยืนยันการคืนเงินรายการนี้?")) return;
    const response = await fetch(`/api/payments/${booking.payment.id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ paymentStatus: "Refunded" }) });
    const result = await response.json(); if (!response.ok) return setError(result.error ?? "คืนเงินไม่สำเร็จ");
    setMessage("เปลี่ยนสถานะเป็น Refunded แล้ว"); load();
  }

  if (error && !booking) return <div className="error-message">{error}</div>;
  if (!booking) return <div className="page-message">กำลังโหลด Booking…</div>;
  return <div><header style={{ marginBottom: 24 }}><div style={{ fontSize: 11, textTransform: "uppercase", color: "var(--brass)", marginBottom: 6 }}>Reservation — #{booking.id}</div><h1 style={{ fontFamily: "var(--font-display)", fontSize: 34, margin: 0 }}>{booking.hotel.name}</h1><p><Link href={`/guests/${booking.guest.id}`}>{booking.guest.firstName} {booking.guest.lastName}</Link> · {booking.guest.email}</p><StatusPill status={booking.payment?.paymentStatus ?? booking.reservationStatus} /></header>
    {error && <div className="error-message" style={{ marginBottom: 16 }}>{error}</div>}{message && <div className="success-message">{message}</div>}
    <section className="editor-card"><h2>Reservation details</h2><div className="form-grid"><div>Room<br/><strong>{booking.roomType.code}</strong></div><div>Guests<br/><strong>{booking.adults} adults · {booking.children} children · {booking.babies} babies</strong></div><div>Nights<br/><strong>{booking.nightsWeek + booking.nightsWeekend}</strong></div><div>Market<br/><strong>{booking.marketSegment}</strong></div><div>Deposit<br/><strong>{booking.depositType}</strong></div><div>Special requests<br/><strong>{booking.specialRequests}</strong></div></div></section>
    {canEdit ? <form onSubmit={save} className="editor-card"><h2>Edit reservation</h2><div className="form-grid"><label>Arrival date<input name="arrivalDate" type="date" defaultValue={booking.arrivalDate.slice(0, 10)} required /></label><label>ADR (€)<input name="adr" type="number" min="0" step="0.01" defaultValue={booking.adr} required /></label><label>Status<select name="reservationStatus" defaultValue={booking.reservationStatus}><option>Confirmed</option><option>Check-In</option><option>Check-Out</option><option>Canceled</option><option>No-Show</option></select></label><label>Cancellation<select name="isCanceled" defaultValue={String(booking.isCanceled)}><option value="false">Active</option><option value="true">Canceled</option></select></label></div><button className="primary-button" disabled={saving}>{saving ? "กำลังบันทึก…" : "บันทึกการแก้ไข"}</button></form> : <div className="editor-card">เฉพาะ Manager หรือ Admin เท่านั้นที่แก้ไข Booking ได้</div>}
    <section className="editor-card"><h2>Payment</h2>{booking.payment ? <div><p>{booking.payment.paymentMethod} · €{booking.payment.amount.toLocaleString()} · <StatusPill status={booking.payment.paymentStatus} /></p>{canEdit && booking.payment.paymentStatus === "Paid" && <button className="danger-button" onClick={refundPayment}>Refund</button>}</div> : <form onSubmit={createPayment}><div className="form-grid"><label>Amount (€)<input name="amount" type="number" min="0.01" step="0.01" required /></label><label>Method<select name="paymentMethod"><option>Credit Card</option><option>Cash</option><option>Bank Transfer</option></select></label></div><button className="primary-button">Record payment</button></form>}</section>
  </div>;
}

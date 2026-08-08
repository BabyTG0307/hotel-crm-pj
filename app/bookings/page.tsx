"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { StatusPill } from "@/components/ui";

type Booking = { id: number; arrivalDate: string; adr: number; isCanceled: boolean; reservationStatus: string; guest: { id: number; firstName: string; lastName: string }; hotel: { name: string }; payment: { paymentStatus: string } | null };
type BookingResponse = { bookings: Booking[]; total: number; page: number; pageSize: number };
type ReferenceData = { hotels: Array<{ id: number; name: string; roomTypes: Array<{ id: number; code: string; inventory: number }> }> };

export default function BookingsPage() {
  const [page, setPage] = useState(1);
  const [canceled, setCanceled] = useState("");
  const [data, setData] = useState<BookingResponse | null>(null);
  const [error, setError] = useState("");
  const [reference, setReference] = useState<ReferenceData | null>(null);
  const [selectedHotel, setSelectedHotel] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [search, setSearch] = useState("");
  const [arrivalFrom, setArrivalFrom] = useState("");
  const [arrivalTo, setArrivalTo] = useState("");
  const [availability, setAvailability] = useState<{ configured: boolean; available: number | null; booked: number } | null>(null);

  useEffect(() => {
    fetch("/api/reference-data").then((response) => response.json()).then(setReference);
  }, []);

  useEffect(() => {
    const query = new URLSearchParams({ page: String(page), pageSize: "20" });
    if (canceled) query.set("isCanceled", canceled);
    if (search) query.set("search", search);
    if (arrivalFrom) query.set("arrivalFrom", arrivalFrom);
    if (arrivalTo) query.set("arrivalTo", arrivalTo);
    fetch(`/api/bookings?${query}`, { cache: "no-store" })
      .then(async (response) => { if (!response.ok) throw new Error((await response.json()).error ?? "โหลดการจองไม่สำเร็จ"); return response.json(); })
      .then(setData)
      .catch((reason) => setError(reason.message));
  }, [page, canceled, search, arrivalFrom, arrivalTo, refresh]);

  async function createBooking(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const numberFields = ["guestId", "hotelId", "roomTypeId", "nightsWeekend", "nightsWeek", "leadTime", "adults", "children", "babies", "adr", "specialRequests"];
    const body: Record<string, unknown> = Object.fromEntries(form);
    for (const field of numberFields) body[field] = Number(body[field]);
    setSaving(true); setError("");
    const response = await fetch("/api/bookings", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const result = await response.json(); setSaving(false);
    if (!response.ok) return setError(result.error ?? "สร้างการจองไม่สำเร็จ");
    formElement.reset(); setSelectedHotel(""); setShowForm(false); setPage(1); setRefresh((value) => value + 1);
  }

  async function checkAvailability(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = new FormData(event.currentTarget);
    const query = new URLSearchParams({ roomTypeId: String(form.get("availabilityRoomTypeId")), arrivalDate: String(form.get("availabilityDate")), nights: String(form.get("availabilityNights")) });
    const response = await fetch(`/api/availability?${query}`); const result = await response.json();
    if (!response.ok) return setError(result.error); setAvailability(result);
  }

  return <div>
    <header style={{ marginBottom: 24 }}><div style={{ fontSize: 11, letterSpacing: ".1em", textTransform: "uppercase", color: "var(--brass)", marginBottom: 6 }}>03 — Bookings</div><h1 style={{ fontFamily: "var(--font-display)", fontSize: 34, margin: 0, fontWeight: 600 }}>Reservation ledger</h1>{data && <p style={{ color: "var(--ink-soft)", fontSize: 13 }}>{data.total.toLocaleString()} bookings</p>}</header>
    <div style={{ display: "flex", gap: 10, marginBottom: 10, flexWrap: "wrap" }}><input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="เลข Booking, ชื่อ, อีเมล" style={{ padding: 8, border: "1px solid var(--line)", borderRadius: 5 }} /><input type="date" value={arrivalFrom} onChange={(event) => { setArrivalFrom(event.target.value); setPage(1); }} title="Arrival from" /><input type="date" value={arrivalTo} onChange={(event) => { setArrivalTo(event.target.value); setPage(1); }} title="Arrival to" /></div>
    <div style={{ display: "flex", gap: 10, marginBottom: 18 }}><select value={canceled} onChange={(event) => { setCanceled(event.target.value); setPage(1); }} style={{ padding: "8px 10px", border: "1px solid var(--line)", borderRadius: 5, background: "white" }}><option value="">ทุกสถานะ</option><option value="false">ไม่ยกเลิก</option><option value="true">ยกเลิกแล้ว</option></select><button className="primary-button" onClick={() => setShowForm((value) => !value)}>{showForm ? "ยกเลิก" : "+ สร้าง Booking"}</button></div>
    {showForm && <form onSubmit={checkAvailability} className="editor-card"><h2>Check availability</h2><div className="form-grid"><label>Hotel<select value={selectedHotel} onChange={(event) => setSelectedHotel(event.target.value)} required><option value="">เลือกโรงแรม</option>{reference?.hotels.map((hotel) => <option key={hotel.id} value={hotel.id}>{hotel.name}</option>)}</select></label><label>Room type<select name="availabilityRoomTypeId" required><option value="">เลือกประเภทห้อง</option>{reference?.hotels.find((hotel) => String(hotel.id) === selectedHotel)?.roomTypes.map((room) => <option key={room.id} value={room.id}>{room.code}</option>)}</select></label><label>Arrival<input name="availabilityDate" type="date" required /></label><label>Nights<input name="availabilityNights" type="number" min="1" defaultValue="1" required /></label></div><button className="secondary-button">ตรวจห้องว่าง</button>{availability && <p style={{ color: availability.configured && availability.available === 0 ? "var(--rust)" : "var(--sage)" }}>{availability.configured ? `ว่าง ${availability.available} ห้อง (จองแล้ว ${availability.booked})` : "ยังไม่ได้ตั้งจำนวนห้องใน Inventory—ระบบจะแจ้งเตือนแต่ไม่บล็อกการจอง"}</p>}</form>}
    {showForm && <form onSubmit={createBooking} className="editor-card"><h2>New reservation</h2><div className="form-grid"><label>Guest ID<input name="guestId" type="number" min="1" required /></label><label>โรงแรม<select name="hotelId" required value={selectedHotel} onChange={(event) => setSelectedHotel(event.target.value)}><option value="">เลือกโรงแรม</option>{reference?.hotels.map((hotel) => <option key={hotel.id} value={hotel.id}>{hotel.name}</option>)}</select></label><label>ประเภทห้อง<select name="roomTypeId" required disabled={!selectedHotel}><option value="">เลือกห้อง</option>{reference?.hotels.find((hotel) => String(hotel.id) === selectedHotel)?.roomTypes.map((room) => <option key={room.id} value={room.id}>{room.code}</option>)}</select></label><label>วันเข้าพัก<input name="arrivalDate" type="date" required /></label><label>คืนวันธรรมดา<input name="nightsWeek" type="number" min="0" defaultValue="1" required /></label><label>คืนวันหยุด<input name="nightsWeekend" type="number" min="0" defaultValue="0" required /></label><label>Lead time<input name="leadTime" type="number" min="0" defaultValue="0" required /></label><label>ผู้ใหญ่<input name="adults" type="number" min="1" defaultValue="1" required /></label><label>เด็ก<input name="children" type="number" min="0" defaultValue="0" required /></label><label>ทารก<input name="babies" type="number" min="0" defaultValue="0" required /></label><label>ADR (€)<input name="adr" type="number" min="0" step="0.01" required /></label><label>คำขอพิเศษ<input name="specialRequests" type="number" min="0" defaultValue="0" required /></label><label>Market segment<input name="marketSegment" defaultValue="Direct" required /></label><label>Distribution<input name="distributionChannel" defaultValue="Direct" required /></label><label>Deposit<input name="depositType" defaultValue="No Deposit" required /></label><label>Customer type<input name="customerType" defaultValue="Transient" required /></label></div><button className="primary-button" disabled={saving}>{saving ? "กำลังบันทึก…" : "สร้าง Booking"}</button></form>}
    {error && <div className="error-message">{error}</div>}
    <div className="table-wrap" style={{ background: "white", border: "1px solid var(--line)", borderRadius: 6 }}><table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13.5 }}><thead><tr>{["Booking #", "Guest", "Hotel", "Arrival", "ADR", "Canceled", "Payment"].map((heading) => <th key={heading} style={{ textAlign: "left", padding: "10px 16px", fontSize: 11, textTransform: "uppercase", color: "var(--ink-soft)", borderBottom: "1px solid var(--line)" }}>{heading}</th>)}</tr></thead><tbody>
      {data?.bookings.map((booking) => <tr key={booking.id} style={{ borderBottom: "1px solid var(--line)" }}><td className="mono" style={{ padding: "10px 16px", color: "var(--brass)" }}><Link href={`/bookings/${booking.id}`}>#{booking.id}</Link></td><td style={{ padding: "10px 16px" }}><Link href={`/guests/${booking.guest.id}`}>{booking.guest.firstName} {booking.guest.lastName}</Link></td><td style={{ padding: "10px 16px" }}>{booking.hotel.name}</td><td className="mono" style={{ padding: "10px 16px" }}>{new Date(booking.arrivalDate).toLocaleDateString("th-TH")}</td><td className="mono" style={{ padding: "10px 16px" }}>€{booking.adr.toFixed(2)}</td><td style={{ padding: "10px 16px", color: booking.isCanceled ? "var(--rust)" : "var(--ink-soft)" }}>{booking.isCanceled ? "Yes" : "No"}</td><td style={{ padding: "10px 16px" }}><StatusPill status={booking.payment?.paymentStatus ?? booking.reservationStatus} /></td></tr>)}
    </tbody></table></div>
    {data && <div className="pagination"><span>หน้า {page} / {Math.max(1, Math.ceil(data.total / data.pageSize))}</span><div><button disabled={page === 1} onClick={() => setPage((value) => value - 1)}>ก่อนหน้า</button> <button disabled={page * data.pageSize >= data.total} onClick={() => setPage((value) => value + 1)}>ถัดไป</button></div></div>}
  </div>;
}

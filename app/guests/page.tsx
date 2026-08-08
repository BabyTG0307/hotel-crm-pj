"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Guest = {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  country: string;
  isRepeatedGuest: boolean;
  _count: { bookings: number; interactions: number };
};

type GuestResponse = { guests: Guest[]; total: number; page: number; pageSize: number };

export default function GuestsPage() {
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<GuestResponse | null>(null);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => { setSearch(query); setPage(1); }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    const controller = new AbortController();
    setError("");
    fetch(`/api/guests?search=${encodeURIComponent(search)}&page=${page}&pageSize=20`, {
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw new Error((await response.json()).error ?? "โหลดรายชื่อแขกไม่สำเร็จ");
        return response.json();
      })
      .then(setData)
      .catch((reason) => { if (reason.name !== "AbortError") setError(reason.message); });
    return () => controller.abort();
  }, [search, page, refresh]);

  async function createGuest(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    setSaving(true);
    setError("");
    const form = new FormData(formElement);
    const response = await fetch("/api/guests", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(Object.fromEntries(form)),
    });
    const result = await response.json();
    setSaving(false);
    if (!response.ok) return setError(result.error ?? "เพิ่มแขกไม่สำเร็จ");
    formElement.reset();
    setShowForm(false);
    setQuery(result.email);
    setRefresh((value) => value + 1);
  }

  return (
    <div>
      <header style={{ marginBottom: 24 }}>
        <div style={{ fontSize: 11, letterSpacing: ".1em", textTransform: "uppercase", color: "var(--brass)", marginBottom: 6 }}>02 — Guests</div>
        <h1 style={{ fontFamily: "var(--font-display)", fontSize: 34, margin: 0, fontWeight: 600 }}>Guest registry</h1>
        {data && <p style={{ color: "var(--ink-soft)", fontSize: 13 }}>{data.total.toLocaleString()} guests in PostgreSQL</p>}
      </header>

      <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 18 }}><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="ค้นหาด้วยชื่อหรืออีเมล…" style={{ width: "100%", maxWidth: 380, padding: "9px 12px", borderRadius: 5, border: "1px solid var(--line)", fontSize: 13.5, background: "white" }} /><button className="primary-button" onClick={() => setShowForm((value) => !value)}>{showForm ? "ยกเลิก" : "+ เพิ่มแขก"}</button></div>
      {showForm && <form onSubmit={createGuest} className="editor-card"><h2>New guest</h2><div className="form-grid"><label>ชื่อ<input name="firstName" required maxLength={100} /></label><label>นามสกุล<input name="lastName" required maxLength={100} /></label><label>อีเมล<input name="email" type="email" required /></label><label>โทรศัพท์<input name="phone" required maxLength={50} /></label><label>ประเทศ<input name="country" required maxLength={10} placeholder="THA" /></label></div><button className="primary-button" disabled={saving}>{saving ? "กำลังบันทึก…" : "บันทึกแขก"}</button></form>}
      {error && <div className="error-message">{error}</div>}

      <div className="table-wrap" style={{ background: "white", border: "1px solid var(--line)", borderRadius: 6 }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13.5 }}>
          <thead><tr>{["ID", "Guest", "Email", "Phone", "Country", "Bookings", "Cases"].map((heading) => <th key={heading} style={{ textAlign: "left", padding: "10px 16px", fontSize: 11, textTransform: "uppercase", color: "var(--ink-soft)", borderBottom: "1px solid var(--line)" }}>{heading}</th>)}</tr></thead>
          <tbody>
            {data?.guests.map((guest) => (
              <tr key={guest.id} style={{ borderBottom: "1px solid var(--line)" }}>
                <td className="mono" style={{ padding: "10px 16px", color: "var(--brass)" }}>#{guest.id}</td>
                <td style={{ padding: "10px 16px", fontWeight: 500 }}><Link href={`/guests/${guest.id}`}>{guest.firstName} {guest.lastName}</Link></td>
                <td style={{ padding: "10px 16px", color: "var(--ink-soft)" }}>{guest.email}</td>
                <td className="mono" style={{ padding: "10px 16px" }}>{guest.phone}</td>
                <td style={{ padding: "10px 16px" }}>{guest.country}</td>
                <td className="mono" style={{ padding: "10px 16px" }}>{guest._count.bookings}</td>
                <td className="mono" style={{ padding: "10px 16px" }}>{guest._count.interactions}</td>
              </tr>
            ))}
            {data?.guests.length === 0 && <tr><td colSpan={7} className="page-message" style={{ textAlign: "center" }}>ไม่พบแขกที่ตรงกับคำค้นหา</td></tr>}
          </tbody>
        </table>
      </div>
      {data && <div className="pagination"><span>หน้า {page} / {Math.max(1, Math.ceil(data.total / data.pageSize))}</span><div><button disabled={page === 1} onClick={() => setPage((value) => value - 1)}>ก่อนหน้า</button> <button disabled={page * data.pageSize >= data.total} onClick={() => setPage((value) => value + 1)}>ถัดไป</button></div></div>}
    </div>
  );
}

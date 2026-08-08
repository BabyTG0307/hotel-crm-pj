"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { StatusPill } from "@/components/ui";

type Interaction = { id: number; category: string; channel: string; status: string; priority: string; dueAt: string | null; reportedAt: string; assignedTo: { id: number; name: string } | null; guest: { id: number; firstName: string; lastName: string }; hotel: { name: string }; booking: { id: number } };
type Response = { interactions: Interaction[]; total: number; pageSize: number };

export default function InteractionsPage() {
  const { data: session } = useSession();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [data, setData] = useState<Response | null>(null);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const canManage = session?.user.role === "manager" || session?.user.role === "admin";
  useEffect(() => {
    const query = new URLSearchParams({ page: String(page), pageSize: "20" });
    if (status) query.set("status", status);
    fetch(`/api/interactions?${query}`, { cache: "no-store" }).then(async (response) => { if (!response.ok) throw new Error((await response.json()).error ?? "โหลดข้อร้องเรียนไม่สำเร็จ"); return response.json(); }).then(setData).catch((reason) => setError(reason.message));
  }, [page, status, refresh]);

  async function createInteraction(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); const formElement = event.currentTarget; const form = new FormData(formElement); setSaving(true); setError("");
    const response = await fetch("/api/interactions", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ bookingId: Number(form.get("bookingId")), category: form.get("category"), channel: form.get("channel"), priority: form.get("priority"), description: form.get("description") }) });
    const result = await response.json(); setSaving(false);
    if (!response.ok) return setError(result.error ?? "บันทึก Interaction ไม่สำเร็จ");
    formElement.reset(); setShowForm(false); setStatus(""); setPage(1); setRefresh((value) => value + 1);
  }

  async function updateStatus(id: number, nextStatus: string) {
    setError("");
    const resolutionNotes = nextStatus === "Resolved" ? window.prompt("Resolution notes") : null;
    if (nextStatus === "Resolved" && !resolutionNotes) return;
    const response = await fetch(`/api/interactions/${id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ status: nextStatus, ...(resolutionNotes ? { resolutionNotes } : {}) }) });
    const result = await response.json();
    if (!response.ok) return setError(result.error ?? "เปลี่ยนสถานะไม่สำเร็จ");
    setRefresh((value) => value + 1);
  }

  return <div><header style={{ marginBottom: 24 }}><div style={{ fontSize: 11, textTransform: "uppercase", color: "var(--brass)", marginBottom: 6 }}>04 — Complaints</div><h1 style={{ fontFamily: "var(--font-display)", fontSize: 34, margin: 0 }}>Service ledger</h1>{data && <p style={{ color: "var(--ink-soft)", fontSize: 13 }}>{data.total.toLocaleString()} cases</p>}</header>
    <div style={{ display: "flex", gap: 10, marginBottom: 18 }}><select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} style={{ padding: "8px 10px", border: "1px solid var(--line)", borderRadius: 5, background: "white" }}><option value="">ทุกสถานะ</option><option value="Open">Open</option><option value="Escalated">Escalated</option><option value="Resolved">Resolved</option></select><button className="primary-button" onClick={() => setShowForm((value) => !value)}>{showForm ? "ยกเลิก" : "+ บันทึก Case"}</button></div>
    {showForm && <form onSubmit={createInteraction} className="editor-card"><h2>New service case</h2><div className="form-grid"><label>Booking ID<input name="bookingId" type="number" min="1" required /></label><label>Category<input name="category" placeholder="Complaint" required maxLength={50} /></label><label>Channel<select name="channel" defaultValue="Front Desk"><option>Front Desk</option><option>Phone</option><option>Email</option><option>Online</option></select></label><label>Priority<select name="priority" defaultValue="Normal"><option>Urgent</option><option>High</option><option>Normal</option><option>Low</option></select></label><label style={{ gridColumn: "1 / -1" }}>รายละเอียด<input name="description" required maxLength={5000} /></label></div><button className="primary-button" disabled={saving}>{saving ? "กำลังบันทึก…" : "เปิด Case"}</button></form>}
    {error && <div className="error-message">{error}</div>}<div className="table-wrap" style={{ background: "white", border: "1px solid var(--line)", borderRadius: 6 }}><table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}><thead><tr>{["Case", "Guest", "Hotel", "Booking", "Category", "Priority / SLA", "Owner", "Status"].map((heading) => <th key={heading} style={{ padding: 10, textAlign: "left", fontSize: 11, textTransform: "uppercase", borderBottom: "1px solid var(--line)" }}>{heading}</th>)}</tr></thead><tbody>{data?.interactions.map((item) => { const overdue = item.dueAt && item.status !== "Resolved" && new Date(item.dueAt) < new Date(); return <tr key={item.id} style={{ borderBottom: "1px solid var(--line)" }}><td className="mono" style={{ padding: 10 }}><Link href={`/interactions/${item.id}`}>#{item.id}</Link></td><td style={{ padding: 10 }}><Link href={`/guests/${item.guest.id}`}>{item.guest.firstName} {item.guest.lastName}</Link></td><td style={{ padding: 10 }}>{item.hotel.name}</td><td className="mono" style={{ padding: 10 }}><Link href={`/bookings/${item.booking.id}`}>#{item.booking.id}</Link></td><td style={{ padding: 10 }}>{item.category}</td><td style={{ padding: 10, color: overdue ? "var(--rust)" : undefined }}>{item.priority}<br/><small>{item.dueAt ? new Date(item.dueAt).toLocaleString("th-TH") : "No SLA"}</small></td><td style={{ padding: 10 }}>{item.assignedTo?.name ?? "Unassigned"}</td><td style={{ padding: 10 }}><StatusPill status={item.status} />{canManage && <div style={{ display: "flex", gap: 4, marginTop: 6 }}>{item.status !== "Escalated" && <button className="secondary-button" onClick={() => updateStatus(item.id, "Escalated")}>Escalate</button>}{item.status !== "Resolved" && <button className="secondary-button" onClick={() => updateStatus(item.id, "Resolved")}>Resolve</button>}</div>}</td></tr>; })}</tbody></table></div>
    {data && <div className="pagination"><span>หน้า {page} / {Math.max(1, Math.ceil(data.total / data.pageSize))}</span><div><button disabled={page === 1} onClick={() => setPage((value) => value - 1)}>ก่อนหน้า</button> <button disabled={page * data.pageSize >= data.total} onClick={() => setPage((value) => value + 1)}>ถัดไป</button></div></div>}
  </div>;
}

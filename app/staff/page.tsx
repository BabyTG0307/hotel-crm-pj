"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";

type Staff = { id: number; name: string; email: string; role: string; isActive: boolean; failedLoginAttempts: number; lockedUntil: string | null; createdAt: string };

export default function StaffPage() {
  const { data: session } = useSession();
  const [staff, setStaff] = useState<Staff[]>([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const isAdmin = session?.user.role === "admin";

  useEffect(() => {
    if (!isAdmin) return;
    fetch("/api/staff", { cache: "no-store" }).then(async (response) => { if (!response.ok) throw new Error((await response.json()).error); return response.json(); }).then((data) => setStaff(data.staff)).catch((reason) => setError(reason.message));
  }, [isAdmin, refresh]);

  async function send(path: string, method: string, body: unknown) {
    setError(""); setMessage("");
    const response = await fetch(path, { method, headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const result = await response.json();
    if (!response.ok) { setError(result.error ?? "ดำเนินการไม่สำเร็จ"); return false; }
    setRefresh((value) => value + 1); return true;
  }

  async function createStaff(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); const formElement = event.currentTarget; const form = new FormData(formElement);
    if (await send("/api/staff", "POST", Object.fromEntries(form))) { formElement.reset(); setShowCreate(false); setMessage("สร้างบัญชีพนักงานแล้ว"); }
  }

  async function changePassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); const formElement = event.currentTarget; const form = new FormData(formElement);
    if (form.get("newPassword") !== form.get("confirmPassword")) return setError("รหัสผ่านใหม่ไม่ตรงกัน");
    if (await send("/api/staff/change-password", "POST", { currentPassword: form.get("currentPassword"), newPassword: form.get("newPassword") })) { formElement.reset(); setMessage("เปลี่ยนรหัสผ่านแล้ว"); }
  }

  async function updateStaff(member: Staff, changes: Record<string, unknown>) {
    if (await send(`/api/staff/${member.id}`, "PATCH", changes)) setMessage("อัปเดตบัญชีแล้ว");
  }

  async function resetPassword(member: Staff) {
    const password = window.prompt(`Temporary password for ${member.email}`);
    if (!password) return;
    if (await send(`/api/staff/${member.id}/password`, "PUT", { password })) setMessage("รีเซ็ตรหัสผ่านแล้ว");
  }

  return <div><header style={{ marginBottom: 24 }}><div style={{ fontSize: 11, textTransform: "uppercase", color: "var(--brass)" }}>05 — Staff</div><h1 style={{ fontFamily: "var(--font-display)", fontSize: 34, margin: "6px 0" }}>Staff & security</h1></header>
    {error && <div className="error-message" style={{ marginBottom: 14 }}>{error}</div>}{message && <div className="success-message">{message}</div>}
    <form onSubmit={changePassword} className="editor-card"><h2>เปลี่ยนรหัสผ่านของฉัน</h2><div className="form-grid"><label>รหัสปัจจุบัน<input name="currentPassword" type="password" required /></label><label>รหัสใหม่<input name="newPassword" type="password" minLength={12} required /></label><label>ยืนยันรหัสใหม่<input name="confirmPassword" type="password" minLength={12} required /></label></div><p style={{ fontSize: 12, color: "var(--ink-soft)" }}>อย่างน้อย 12 ตัว พร้อมตัวพิมพ์ใหญ่ พิมพ์เล็ก ตัวเลข และอักขระพิเศษ</p><button className="primary-button">เปลี่ยนรหัสผ่าน</button></form>
    {isAdmin && <><div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", margin: "24px 0 12px" }}><h2>Staff accounts</h2><button className="primary-button" onClick={() => setShowCreate((value) => !value)}>{showCreate ? "ยกเลิก" : "+ เพิ่ม Staff"}</button></div>
      {showCreate && <form onSubmit={createStaff} className="editor-card"><div className="form-grid"><label>ชื่อ<input name="name" required /></label><label>อีเมล<input name="email" type="email" required /></label><label>Role<select name="role"><option value="front_desk">Front desk</option><option value="manager">Manager</option><option value="admin">Admin</option></select></label><label>รหัสผ่านเริ่มต้น<input name="password" type="password" minLength={12} required /></label></div><button className="primary-button">สร้างบัญชี</button></form>}
      <div className="table-wrap" style={{ background: "white", border: "1px solid var(--line)", borderRadius: 6 }}><table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}><thead><tr>{["Staff", "Email", "Role", "Status", "Security", "Actions"].map((heading) => <th key={heading} style={{ padding: 10, textAlign: "left", borderBottom: "1px solid var(--line)" }}>{heading}</th>)}</tr></thead><tbody>{staff.map((member) => <tr key={member.id} style={{ borderBottom: "1px solid var(--line)" }}><td style={{ padding: 10 }}>{member.name}</td><td style={{ padding: 10 }}>{member.email}</td><td style={{ padding: 10 }}><select value={member.role} onChange={(event) => updateStaff(member, { role: event.target.value })}><option value="front_desk">Front desk</option><option value="manager">Manager</option><option value="admin">Admin</option></select></td><td style={{ padding: 10 }}>{member.isActive ? "Active" : "Disabled"}</td><td style={{ padding: 10 }}>{member.lockedUntil ? "Locked" : member.failedLoginAttempts ? `${member.failedLoginAttempts} failed` : "OK"}</td><td style={{ padding: 10 }}><div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}><button className="secondary-button" onClick={() => resetPassword(member)}>Reset password</button>{member.lockedUntil && <button className="secondary-button" onClick={() => updateStaff(member, { unlock: true })}>Unlock</button>}<button className={member.isActive ? "danger-button" : "secondary-button"} onClick={() => updateStaff(member, { isActive: !member.isActive })}>{member.isActive ? "Disable" : "Enable"}</button></div></td></tr>)}</tbody></table></div></>}
  </div>;
}

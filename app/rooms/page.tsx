"use client";

import { useEffect, useState } from "react";

type Hotel = { id: number; name: string; roomTypes: Array<{ id: number; code: string; inventory: number }> };

export default function RoomsPage() {
  const [hotels, setHotels] = useState<Hotel[]>([]); const [message, setMessage] = useState(""); const [error, setError] = useState("");
  function load() { fetch("/api/reference-data", { cache: "no-store" }).then((response) => response.json()).then((data) => setHotels(data.hotels ?? [])); }
  useEffect(load, []);
  async function update(id: number, inventory: number) { const response = await fetch(`/api/room-types/${id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ inventory }) }); const result = await response.json(); if (!response.ok) return setError(result.error); setMessage("อัปเดตจำนวนห้องแล้ว"); load(); }
  return <div><header style={{ marginBottom: 24 }}><div style={{ color: "var(--brass)", fontSize: 11 }}>07 — INVENTORY</div><h1 style={{ fontFamily: "var(--font-display)", fontSize: 34, margin: "6px 0" }}>Room availability settings</h1><p>กำหนดจำนวนห้องจริงต่อ Room Type เพื่อเปิดใช้ availability check</p></header>{error && <div className="error-message">{error}</div>}{message && <div className="success-message">{message}</div>}{hotels.map((hotel) => <section key={hotel.id} className="editor-card"><h2>{hotel.name}</h2><div className="form-grid">{hotel.roomTypes.map((room) => <label key={room.id}>Room type {room.code}<input type="number" min="0" defaultValue={room.inventory} onBlur={(event) => update(room.id, Number(event.target.value))} /></label>)}</div></section>)}</div>;
}

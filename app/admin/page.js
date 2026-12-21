"use client";
import { useEffect, useState } from "react";


import { IconShield } from "@/components/Icons";

export default function AdminPage() {
  const [orders, setOrders] = useState([]);
  const [msg, setMsg] = useState("");

  async function load() {
    const res = await fetch("/api/admin/orders").then((r) => r.json());
    if (res.ok) setOrders(res.orders);
    else setMsg(res.error || "Gagal memuat");
  }

  useEffect(() => { load(); }, []);

  async function setStatus(id, status) {
    const res = await fetch("/api/admin/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    const d = await res.json();
    if (d.ok) { setMsg(`Order diupdate ke ${status}`); load(); }
    else setMsg(d.error || "Gagal");
  }

  return (
    <div className="min-h-screen flex flex-col">

      <main className="flex-1 max-w-5xl w-full mx-auto px-5 py-8 space-y-5">
        <div className="flex items-center gap-2 text-amber-400 font-bold">
          <IconShield className="w-5 h-5" /> Panel Admin — Validasi Pembayaran
        </div>
        {msg && <p className="text-sm text-cyan-300">{msg}</p>}
        <div className="glass rounded-2xl overflow-x-auto p-4">
          <table className="w-full text-sm text-left">
            <thead className="text-slate-400 border-b border-slate-800">
              <tr>
                <th className="py-2.5">Order ID</th>
                <th>User</th>
                <th>Tipe</th>
                <th>Total</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {orders.length === 0 && (
                <tr><td colSpan={6} className="py-6 text-center text-slate-500">Belum ada order.</td></tr>
              )}
              {orders.map((o) => (
                <tr key={o.id} className="border-b border-slate-800/70">
                  <td className="py-3 font-mono text-xs">{o.id.slice(0, 8)}</td>
                  <td>{o.user_email}</td>
                  <td className="uppercase text-xs">{o.type || "order"}</td>
                  <td>Rp {Number(o.amount).toLocaleString("id-ID")}</td>
                  <td>{o.status}</td>
                  <td className="space-x-2 py-2">
                    {o.status === "pending" && (
                      <button
                        onClick={() => setStatus(o.id, "paid")}
                        className="px-3 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-xs font-bold"
                      >
                        Approve Paid
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>

    </div>
  );
}
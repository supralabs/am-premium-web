"use client";
import { useEffect, useState } from "react";


import { IconUser } from "@/components/Icons";

export default function ProfilePage() {
  const [data, setData] = useState(null);
  const [name, setName] = useState("");
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [msg, setMsg] = useState("");

  async function load() {
    const res = await fetch("/api/profile").then((r) => r.json());
    if (res.ok) { setData(res); setName(res.user.name || ""); }
  }

  useEffect(() => { load(); }, []);

  async function save(e) {
    e.preventDefault(); setMsg("");
    const res = await fetch("/api/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, oldPassword, newPassword }),
    });
    const d = await res.json();
    if (d.ok) { setMsg("Profil berhasil disimpan!"); setOldPassword(""); setNewPassword(""); load(); }
    else setMsg("Gagal: " + (d.error || "Unknown"));
  }

  return (
    <div className="min-h-screen flex flex-col">
      
      <main className="flex-1 max-w-2xl w-full mx-auto px-5 py-8 space-y-6">
        {!data ? (
          <p className="text-slate-400 text-center py-10">Memuat profil...</p>
        ) : (
          <>
            <div className="glass p-6 rounded-2xl flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-cyan-400 to-indigo-600 flex items-center justify-center font-black text-2xl text-slate-950">
                {(data.user.name || data.user.email)[0].toUpperCase()}
              </div>
              <div>
                <h1 className="text-xl font-bold text-white">{data.user.name || "User"}</h1>
                <p className="text-sm text-slate-400">{data.user.email}</p>
                <span className="text-[10px] px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 uppercase font-bold">{data.user.role}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="glass p-4 rounded-2xl text-center">
                <div className="text-xs text-slate-400">Total Transaksi</div>
                <div className="text-2xl font-black text-cyan-400">{data.stats.totalOrders}</div>
              </div>
              <div className="glass p-4 rounded-2xl text-center">
                <div className="text-xs text-slate-400">Transaksi Lunas</div>
                <div className="text-2xl font-black text-emerald-400">{data.stats.paidOrders}</div>
              </div>
            </div>

            <form onSubmit={save} className="glass p-6 rounded-2xl space-y-4">
              <h2 className="font-bold text-lg flex items-center gap-2 text-white">
                <IconUser className="w-5 h-5 text-cyan-400" /> Edit Profil
              </h2>
              <input className="input-dark" placeholder="Nama" value={name} onChange={(e) => setName(e.target.value)} />
              <p className="text-xs text-slate-400">Kosongkan password jika tidak ingin mengubahnya</p>
              <input className="input-dark" type="password" placeholder="Password lama" value={oldPassword} onChange={(e) => setOldPassword(e.target.value)} />
              <input className="input-dark" type="password" placeholder="Password baru" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
              <button className="btn-primary px-6 py-2.5 rounded-xl font-bold text-white">Simpan Perubahan</button>
              {msg && <p className="text-sm text-amber-300">{msg}</p>}
            </form>
          </>
        )}
      </main>

    </div>
  );
}
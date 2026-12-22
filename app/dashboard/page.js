"use client";
import { useEffect, useState, useCallback } from "react";
import {
  IconWallet,
  IconZap,
  IconRocket,
  IconHistory,
  IconBook,
  IconCheck,
  IconX,
  IconWhatsApp,
} from "@/components/Icons";

const WA_LINK =
  "https://wa.me/6285607281080?text=" +
  encodeURIComponent("Halo Admin AM Premium, saya butuh bantuan.");

const BASE_PRICE = 1000;
const PROMOS = {
  hidupjokowi: { code: "hidupjokowi", percent: 100, label: "Gratis 100%" },
};

function applyPromo(baseAmount, code) {
  const key = (code || "").trim().toLowerCase();
  const promo = PROMOS[key];
  if (!promo) {
    return { valid: false, finalAmount: baseAmount, discount: 0, promo: null };
  }
  const discount = Math.round((baseAmount * promo.percent) / 100);
  return {
    valid: true,
    finalAmount: Math.max(0, baseAmount - discount),
    discount,
    promo,
  };
}

function formatTime(ms) {
  if (ms <= 0) return "00:00";
  const total = Math.floor(ms / 1000);
  const m = String(Math.floor(total / 60)).padStart(2, "0");
  const s = String(total % 60).padStart(2, "0");
  return `${m}:${s}`;
}

export default function Dashboard() {
  const [user, setUser] = useState(null);
  const [orders, setOrders] = useState([]);
  const [hasPaidOrder, setHasPaidOrder] = useState(false);
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const [method, setMethod] = useState("qris");
  const [promo, setPromo] = useState("");
  const [orderInfo, setOrderInfo] = useState(null);
  const [topupInfo, setTopupInfo] = useState(null);
  const [topupAmount, setTopupAmount] = useState(10000);

  const [alightEmail, setAlightEmail] = useState("");
  const [link, setLink] = useState("");
  const [now, setNow] = useState(Date.now());

  const promoResult = applyPromo(BASE_PRICE, promo);

  const loadData = useCallback(async () => {
    try {
      const [meRes, ordRes] = await Promise.all([
        fetch("/api/auth/me").then((r) => r.json()),
        fetch("/api/orders").then((r) => r.json()),
      ]);
      if (meRes.ok) setUser(meRes.user);
      if (ordRes.ok) {
        setOrders(ordRes.orders);
        setHasPaidOrder(ordRes.hasPaidOrder);
      }
      const latest = await fetch("/api/orders/latest").then((r) => r.json());
      if (latest.ok) {
        setOrderInfo(latest.order || null);
        setTopupInfo(latest.topup || null);
      }
    } catch (e) {
      console.error("loadData:", e);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  async function pay() {
    setLoading(true);
    setMsg("");
    try {
      const res = await fetch("/api/payment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ method, type: "order", promo }),
      });
      const data = await res.json();
      if (data.ok) {
        setOrderInfo(data.order);
        setMsg(data.instruction || "Order berhasil dibuat.");
        await loadData();
      } else {
        setMsg("Gagal: " + (data.error || JSON.stringify(data)));
      }
    } catch (e) {
      setMsg(e.message);
    }
    setLoading(false);
  }

  async function topup() {
    setLoading(true);
    setMsg("");
    try {
      const res = await fetch("/api/payment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          method: "qris",
          type: "topup",
          amount: Number(topupAmount),
        }),
      });
      const data = await res.json();
      if (data.ok) {
        setTopupInfo(data.order);
        setMsg(data.instruction || "Order top up dibuat.");
        await loadData();
      } else {
        setMsg("Gagal: " + (data.error || JSON.stringify(data)));
      }
    } catch (e) {
      setMsg(e.message);
    }
    setLoading(false);
  }

  async function checkPayment(orderId, isTopup = false) {
    setLoading(true);
    setMsg("");
    try {
      const res = await fetch("/api/payment/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId }),
      });
      const data = await res.json();
      if (data.ok && data.paid) {
        setMsg("Pembayaran sudah terverifikasi.");
        if (isTopup) setTopupInfo(null);
        else setOrderInfo(null);
        await loadData();
      } else if (data.ok && data.expired) {
        setMsg("Order kedaluwarsa (> 1 jam).");
        if (isTopup) setTopupInfo(null);
        else setOrderInfo(null);
        await loadData();
      } else {
        setMsg("Status masih pending. Menunggu validasi admin.");
      }
    } catch (e) {
      setMsg(e.message);
    }
    setLoading(false);
  }

  async function cancelOrder(orderId, isTopup = false) {
    if (!confirm("Yakin ingin membatalkan order ini?")) return;
    setLoading(true);
    setMsg("");
    try {
      const res = await fetch("/api/payment/cancel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId }),
      });
      const data = await res.json();
      if (data.ok) {
        setMsg("Order berhasil dibatalkan.");
        if (isTopup) setTopupInfo(null);
        else setOrderInfo(null);
        await loadData();
      } else {
        setMsg("Gagal batal: " + (data.error || JSON.stringify(data)));
      }
    } catch (e) {
      setMsg(e.message);
    }
    setLoading(false);
  }

  async function sendLink() {
    setLoading(true);
    setMsg("");
    try {
      const res = await fetch("/api/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: alightEmail }),
      });
      const data = await res.json();
      setMsg(
        data.ok
          ? "Link verifikasi berhasil dikirim ke email."
          : "Gagal: " + (data.error || JSON.stringify(data))
      );
    } catch (e) {
      setMsg(e.message);
    }
    setLoading(false);
  }

  async function verify() {
    setLoading(true);
    setMsg("");
    try {
      const res = await fetch("/api/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: alightEmail, link }),
      });
      const data = await res.json();
      setMsg(
        data.ok
          ? `Premium aktif! UID: ${data.uid}`
          : "Gagal: " + (data.error || JSON.stringify(data))
      );
      await loadData();
    } catch (e) {
      setMsg(e.message);
    }
    setLoading(false);
  }

  function renderCountdown(order) {
    if (!order || order.status !== "pending") return null;
    const expireAt = new Date(order.created_at).getTime() + 60 * 60 * 1000;
    const remain = expireAt - now;
    if (remain <= 0) {
      return (
        <span className="text-xs font-bold px-2 py-0.5 rounded bg-red-500/15 text-red-300 border border-red-500/25">
          Kedaluwarsa
        </span>
      );
    }
    return (
      <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/25">
        {formatTime(remain)}
      </span>
    );
  }

  return (
    <div className="max-w-5xl w-full mx-auto px-5 py-8 space-y-8">
      {/* HEADER USER */}
      <div className="glass p-6 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white">
            Hai, <span className="text-gradient">{user?.name || user?.email || "User"}</span>
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Status:{" "}
            {hasPaidOrder ? (
              <span className="text-emerald-400 font-semibold">Siap Aktivasi Premium</span>
            ) : (
              <span className="text-amber-400 font-semibold">Belum Ada Pembayaran Lunas</span>
            )}
          </p>
        </div>
        <div className="bg-slate-900/80 px-5 py-3 rounded-xl border border-slate-700/80 w-full sm:w-auto">
          <div className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
            Saldo Akun
          </div>
          <div className="text-2xl font-extrabold text-cyan-400">
            Rp {Number(user?.saldo || 0).toLocaleString("id-ID")}
          </div>
        </div>
      </div>

      {/* 1. TOP UP SALDO */}
      <section className="glass p-6 rounded-2xl space-y-4 border-l-4 border-cyan-400">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h2 className="text-lg font-bold flex items-center gap-2 text-white">
            <IconWallet className="w-5 h-5 text-cyan-400" />
            Top Up Saldo (QRIS)
          </h2>
          <span className="text-xs px-2.5 py-1 rounded-full bg-cyan-500/10 text-cyan-300 border border-cyan-500/25">
            Otomatis masuk setelah approve admin
          </span>
        </div>

        <div className="split-row">
          <input
            type="number"
            min={1000}
            step={1000}
            className="input-dark"
            value={topupAmount}
            onChange={(e) => setTopupAmount(e.target.value)}
            placeholder="Nominal top up (min Rp 1.000)"
          />
          <button onClick={topup} disabled={loading} className="btn btn-primary">
            {loading ? "Memproses..." : "Buat Top Up QRIS"}
          </button>
        </div>

        {topupInfo && (
          <div className="p-4 rounded-xl bg-slate-950/80 border border-cyan-500/30 space-y-3">
            <div className="flex justify-between items-center flex-wrap gap-2">
              <span className="text-sm text-slate-300">
                Top Up ID:{" "}
                <code className="text-cyan-400 font-bold">{topupInfo.id.slice(0, 8)}</code>
              </span>
              {renderCountdown(topupInfo)}
            </div>
            <div className="text-sm">
              Total Bayar:{" "}
              <strong className="text-yellow-400 text-lg">
                Rp {Number(topupInfo.amount).toLocaleString("id-ID")}
              </strong>
            </div>
            {topupInfo.qris_url && (
              <img
                src={topupInfo.qris_url}
                alt="QRIS Top Up"
                className="w-52 rounded-xl border border-slate-700"
              />
            )}
            {topupInfo.status === "pending" && (
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => checkPayment(topupInfo.id, true)}
                  disabled={loading}
                  className="btn btn-sm btn-success"
                >
                  <IconCheck /> Cek Status
                </button>
                <button
                  onClick={() => cancelOrder(topupInfo.id, true)}
                  disabled={loading}
                  className="btn btn-sm btn-danger"
                >
                  <IconX /> Batalkan
                </button>
              </div>
            )}
          </div>
        )}
      </section>

      {/* 2. PEMBAYARAN PREMIUM */}
      <section className="glass p-6 rounded-2xl space-y-4 border-l-4 border-indigo-400">
        <h2 className="text-lg font-bold flex items-center gap-2 text-white">
          <IconZap className="w-5 h-5 text-indigo-400" />
          Pembayaran Premium (Rp 1.000)
        </h2>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 font-semibold">
            Promo 100% Gratis
          </span>
          <span className="text-slate-400">
            Pakai kode <code className="text-cyan-400 font-mono">hidupjokowi</code> → gratis penuh
          </span>
        </div>

        <div className="pay-row">
          <select
            className="input-dark"
            value={method}
            onChange={(e) => setMethod(e.target.value)}
          >
            <option value="qris">QRIS (Manual)</option>
            <option value="saldo">Saldo Akun (Otomatis)</option>
          </select>
          <button onClick={pay} disabled={loading} className="btn btn-primary">
            {loading
              ? "Memproses..."
              : promoResult.valid
              ? `Buat Order Rp ${promoResult.finalAmount.toLocaleString("id-ID")}`
              : "Buat Order Rp 1.000"}
          </button>
        </div>

        <div className="input-dark flex items-center gap-2" style={{ padding: 0 }}>
          <input
            className="w-full bg-transparent px-3 py-2 text-sm text-white outline-none"
            placeholder="Kode promo (contoh: hidupjokowi)"
            value={promo}
            onChange={(e) => setPromo(e.target.value)}
          />
        </div>

        {promo && (
          <p className="text-xs">
            {promoResult.valid ? (
              <span className="text-emerald-400">
                Promo <strong>{promoResult.promo.code}</strong> aktif — diskon{" "}
                {promoResult.promo.percent}% (hemat Rp{" "}
                {promoResult.discount.toLocaleString("id-ID")}). Harga akhir:{" "}
                <strong>Rp {promoResult.finalAmount.toLocaleString("id-ID")}</strong>.
              </span>
            ) : (
              <span className="text-rose-400">Kode promo tidak valid.</span>
            )}
          </p>
        )}

        {orderInfo && (
          <div className="p-4 rounded-xl bg-slate-950/80 border border-indigo-500/30 space-y-3">
            <div className="flex justify-between items-center flex-wrap gap-2">
              <span className="text-sm text-slate-300">
                Order ID:{" "}
                <code className="text-cyan-400 font-bold">{orderInfo.id.slice(0, 8)}</code>
              </span>
              {renderCountdown(orderInfo)}
            </div>
            <div className="text-sm">
              Total Bayar:{" "}
              <strong className="text-yellow-400 text-lg">
                Rp {Number(orderInfo.amount).toLocaleString("id-ID")}
              </strong>
              {orderInfo.promo && (
                <span className="ml-2 text-xs text-emerald-300">
                  (promo {orderInfo.promo} — 100%)
                </span>
              )}
            </div>
            {orderInfo.status === "pending" && orderInfo.qris_url && (
              <img
                src={orderInfo.qris_url}
                alt="QRIS"
                className="w-52 rounded-xl border border-slate-700"
              />
            )}
            {orderInfo.status === "paid" && orderInfo.promo && (
              <div className="text-xs text-emerald-300">
                Order lunas via promo — aktivasi sudah terbuka.
              </div>
            )}
            {orderInfo.status === "pending" && (
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => checkPayment(orderInfo.id, false)}
                  disabled={loading}
                  className="btn btn-sm btn-success"
                >
                  <IconCheck /> Cek Status
                </button>
                <button
                  onClick={() => cancelOrder(orderInfo.id, false)}
                  disabled={loading}
                  className="btn btn-sm btn-danger"
                >
                  <IconX /> Batalkan
                </button>
              </div>
            )}
          </div>
        )}
      </section>

      {/* 3. AKTIVASI */}
      <section
        className={`glass p-6 rounded-2xl space-y-4 border-l-4 ${
          hasPaidOrder ? "border-emerald-400" : "border-slate-700 opacity-75"
        }`}
      >
        <div className="flex justify-between items-center flex-wrap gap-2">
          <h2 className="text-lg font-bold flex items-center gap-2 text-white">
            <IconRocket className="w-5 h-5 text-emerald-400" />
            Aktivasi AlightMotion
          </h2>
          {!hasPaidOrder && (
            <span className="text-xs px-3 py-1 rounded-full bg-rose-500/15 text-rose-300 border border-rose-500/25">
              Terkunci — Bayar Dulu
            </span>
          )}
        </div>

        <input
          className="input-dark"
          placeholder="Email AlightMotion tujuan"
          value={alightEmail}
          onChange={(e) => setAlightEmail(e.target.value)}
        />

        <div className="activation-actions">
          <button
            onClick={sendLink}
            disabled={loading || !alightEmail || !hasPaidOrder}
            className="btn btn-primary"
          >
            Kirim Link Verifikasi
          </button>
        </div>

        <textarea
          className="input-dark"
          rows={4}
          placeholder="Paste URL / oobCode dari email di sini"
          value={link}
          onChange={(e) => setLink(e.target.value)}
        />

        <div className="activation-actions">
          <button
            onClick={verify}
            disabled={loading || !link || !hasPaidOrder}
            className="btn btn-primary"
          >
            Verifikasi & Unlock Premium
          </button>
        </div>
      </section>

      {msg && (
        <div className="glass p-4 rounded-xl text-sm text-cyan-300 whitespace-pre-wrap break-all border border-cyan-500/20">
          {msg}
        </div>
      )}

      {/* 4. RIWAYAT */}
      <section className="glass p-6 rounded-2xl space-y-4">
        <h2 className="text-lg font-bold flex items-center gap-2 text-white">
          <IconHistory className="w-5 h-5 text-slate-300" />
          Riwayat Transaksi
        </h2>
        {orders.length === 0 ? (
          <p className="text-sm text-slate-500">Belum ada transaksi.</p>
        ) : (
          <div className="overflow-x-auto -mx-2 px-2">
            <table className="w-full text-sm text-left min-w-[640px]">
              <thead className="text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="py-2.5 pr-4">Order ID</th>
                  <th className="pr-4">Tipe</th>
                  <th className="pr-4">Metode</th>
                  <th className="pr-4">Total</th>
                  <th className="pr-4">Status</th>
                  <th>Akun AlightMotion</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr
                    key={o.id}
                    className="border-b border-slate-800/70 hover:bg-slate-800/30"
                  >
                    <td className="py-3 pr-4 font-mono text-xs text-slate-300 whitespace-nowrap">
                      {o.id.slice(0, 8)}...
                    </td>
                    <td className="pr-4 uppercase text-xs font-semibold text-slate-300 whitespace-nowrap">
                      {o.type || "order"}
                    </td>
                    <td className="pr-4 uppercase text-xs whitespace-nowrap">{o.method}</td>
                    <td className="pr-4 whitespace-nowrap">
                      Rp {Number(o.amount).toLocaleString("id-ID")}
                    </td>
                    <td className="pr-4 whitespace-nowrap">
                      <span
                        className={`px-2 py-0.5 rounded text-xs font-bold ${
                          o.status === "paid"
                            ? "bg-emerald-500/20 text-emerald-300"
                            : o.status === "used"
                            ? "bg-cyan-500/20 text-cyan-300"
                            : o.status === "cancelled"
                            ? "bg-rose-500/20 text-rose-300"
                            : "bg-amber-500/20 text-amber-300"
                        }`}
                      >
                        {o.status}
                      </span>
                    </td>
                    <td className="text-xs text-slate-300 break-all">
                      {o.alight_email || "-"}
                      {o.uid && (
                        <div className="text-[10px] text-slate-500 font-mono">
                          UID: {o.uid}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* 5. TUTORIAL */}
      <section
        id="tutorial"
        className="glass p-6 rounded-2xl space-y-4 border border-indigo-500/20"
      >
        <h2 className="text-lg font-bold flex items-center gap-2 text-white">
          <IconBook className="w-5 h-5 text-cyan-400" />
          Tutorial Singkat
        </h2>
        <div className="grid sm:grid-cols-2 gap-4 text-sm">
          <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800/80">
            <div className="font-bold text-cyan-300 mb-1">1. Top Up atau Bayar QRIS</div>
            <p className="text-slate-400 text-xs leading-relaxed">
              Isi saldo atau buat order Rp 1.000, lalu scan QRIS DANA tepat sesuai nominal unik.
              Atau pakai kode promo <strong>hidupjokowi</strong> untuk gratis 100%.
            </p>
          </div>
          <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800/80">
            <div className="font-bold text-cyan-300 mb-1">2. Konfirmasi Pembayaran</div>
            <p className="text-slate-400 text-xs leading-relaxed">
              Klik Cek Status. Admin akan memverifikasi dan status berubah menjadi paid.
              Order promo gratis langsung berstatus paid.
            </p>
          </div>
          <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800/80">
            <div className="font-bold text-cyan-300 mb-1">3. Kirim Link Verifikasi</div>
            <p className="text-slate-400 text-xs leading-relaxed">
              Masukkan email AlightMotion lalu klik Kirim Link Verifikasi.
            </p>
          </div>
          <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800/80">
            <div className="font-bold text-cyan-300 mb-1">4. Unlock Premium</div>
            <p className="text-slate-400 text-xs leading-relaxed">
              Copy URL dari email, paste di kotak verifikasi, lalu klik Verifikasi & Unlock.
            </p>
          </div>
        </div>
      </section>

      <a
        href={WA_LINK}
        target="_blank"
        rel="noopener noreferrer"
        className="fixed bottom-6 right-6 z-50 flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-white px-4 py-3 rounded-full shadow-2xl shadow-emerald-900/50 wa-pulse transition"
      >
        <IconWhatsApp className="w-6 h-6" />
        <span className="font-bold text-sm hidden sm:inline">Bantuan</span>
      </a>
    </div>
  );
}
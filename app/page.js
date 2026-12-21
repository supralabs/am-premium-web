"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  IconWhatsApp,
  IconWallet,
  IconZap,
  IconRocket,
  IconBook,
} from "@/components/Icons";

const WA_LINK =
  "https://wa.me/6285607281080?text=" +
  encodeURIComponent("Halo Admin AM Premium, saya butuh bantuan.");

export default function Home() {
  const [user, setUser] = useState(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.ok) setUser(d.user);
      })
      .finally(() => setLoaded(true));
  }, []);

  const ctaHref = user ? "/dashboard" : "/login";

  return (
    <main className="max-w-6xl mx-auto w-full px-5 py-14 space-y-24">
      {/* HERO */}
      <section className="hero">
        <div className="hero-pill">
          <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
          AlightMotion Premium Annual • Hanya Rp 1.000
        </div>

        <h1>
          Aktivasi Premium <br />
          <span className="grad-text">Murah, Cepat & Aman</span>
        </h1>

        <p className="hero-sub">
          Kirim magic link verifikasi ke email AlightMotion kamu, bayar sekali hanya{" "}
          <strong className="text-cyan-300">Rp 1.000</strong> via QRIS DANA atau Saldo, dan
          nikmati seluruh fitur premium selama 1 tahun.
        </p>

        <div className="flex flex-wrap justify-center gap-4 pt-2">
          <Link href={ctaHref} className="btn-primary btn-lg">
            {loaded && user ? "Buka Dashboard" : "Mulai Sekarang"}
          </Link>
          <a href="#tutorial" className="btn-ghost btn-lg">
            Lihat Tutorial
          </a>
        </div>
      </section>

      {/* FITUR */}
      <section id="fitur" className="features scroll-mt-24">
        <div className="section-head">
          <span className="eyebrow">Kemampuan</span>
          <h2>Cepat, aman, dan otomatis</h2>
        </div>

        <div className="features-grid">
          {[
            {
              icon: <IconWallet className="w-5 h-5" />,
              title: "Bayar QRIS / Saldo",
              desc: "Top up saldo atau bayar langsung Rp 1.000 via QRIS DANA dengan kode unik otomatis.",
            },
            {
              icon: <IconZap className="w-5 h-5" />,
              title: "Magic Link Cepat",
              desc: "Kirim link verifikasi langsung ke email AlightMotion kamu dalam hitungan detik.",
            },
            {
              icon: <IconRocket className="w-5 h-5" />,
              title: "Unlock Instan",
              desc: "Paste link verifikasi dan akun otomatis aktif premium selama 1 tahun penuh.",
            },
            {
              icon: <IconBook className="w-5 h-5" />,
              title: "Panduan Lengkap",
              desc: "Tutorial langkah demi langkah tersedia langsung di halaman ini.",
            },
          ].map((f, i) => (
            <div key={i} className="feature-card">
              <span className="feature-icon">{f.icon}</span>
              <strong>{f.title}</strong>
              <p>{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CARA KERJA / HARGA */}
<section id="cara-kerja" className="how-it-works scroll-mt-24">
  <div className="section-head">
    <span className="eyebrow">Paket Tahunan</span>
    <h2>AlightMotion Premium 1 Tahun</h2>
  </div>

  <div className="cta-banner">
    <div className="cta-left">
      <h3 className="text-2xl font-extrabold text-white mb-2">
        AlightMotion Premium 1 Tahun
      </h3>
      <p className="text-slate-400 text-sm max-w-md">
        Tanpa langganan tersembunyi. Tanpa watermark. Semua efek & fitur premium terbuka penuh.
      </p>
    </div>

    <div className="cta-right">
      <div className="cta-price">Rp 1.000</div>
      <Link href={ctaHref} className="btn-primary btn-lg">
        Pesan Sekarang
      </Link>
    </div>
  </div>
</section>

      {/* TUTORIAL */}
      <section id="tutorial" className="scroll-mt-24">
        <div className="section-head">
          <span className="eyebrow">Panduan Singkat</span>
          <h2>Cara Aktivasi Premium</h2>
        </div>

        <div className="steps-grid">
          {[
            { num: "01", title: "Login / Daftar", desc: "Masuk menggunakan email atau akun Google kamu." },
            { num: "02", title: "Bayar Rp 1.000", desc: "Pilih QRIS DANA atau potong Saldo di dashboard." },
            { num: "03", title: "Kirim Link", desc: "Masukkan email AlightMotion & klik Kirim Link Verifikasi." },
            { num: "04", title: "Unlock Premium", desc: "Paste link dari email dan klik Verifikasi & Unlock." },
          ].map((s, i) => (
            <div key={i} className="step-card">
              <span className="step-num">{s.num}</span>
              <h3>{s.title}</h3>
              <p>{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* FLOATING WHATSAPP */}
      <a
        href={WA_LINK}
        target="_blank"
        rel="noopener noreferrer"
        className="fixed bottom-6 right-6 z-50 flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-white px-4 py-3 rounded-full shadow-2xl shadow-emerald-900/50 wa-pulse transition"
      >
        <IconWhatsApp className="w-6 h-6" />
        <span className="font-bold text-sm hidden sm:inline">Bantuan</span>
      </a>
    </main>
  );
}
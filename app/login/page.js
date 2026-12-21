"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Brand from "@/components/Brand";
import { createSupabaseBrowser } from "@/lib/supabaseClient";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [msg, setMsg] = useState("");
  const [mode, setMode] = useState("login");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const p = new URLSearchParams(window.location.search);
      if (p.get("mode") === "register") setMode("register");
      if (p.get("error")) setMsg("Login gagal: " + p.get("error"));
    }
  }, []);

  async function submit(e) {
    e.preventDefault();
    setMsg(""); setLoading(true);
    try {
      const url = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, name }),
      });
      const data = await res.json();
      if (data.ok) {
        if (mode === "login") router.push("/dashboard");
        else { setMsg("Registrasi berhasil! Silakan login."); setMode("login"); }
      } else setMsg(data.error || "Gagal");
    } catch (err) { setMsg(err.message); }
    setLoading(false);
  }

  async function loginGoogle() {
    setMsg(""); setLoading(true);
    try {
      const supabase = createSupabaseBrowser();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: `${window.location.origin}/auth/callback` },
      });
      if (error) { setMsg("Google login gagal: " + error.message); setLoading(false); }
    } catch (err) { setMsg(err.message); setLoading(false); }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 relative">
      

      <div className="glass w-full max-w-md p-8 rounded-3xl space-y-6 border border-slate-700/60">
        <div className="text-center space-y-2">
          <h1 className="text-2xl font-black text-gradient">
            {mode === "login" ? "Masuk Akun" : "Daftar Akun"}
          </h1>
          <p className="text-xs text-slate-400">Gunakan email atau akun Google kamu</p>
        </div>

        <button
          onClick={loginGoogle}
          type="button"
          disabled={loading}
          className="w-full flex items-center justify-center gap-3 bg-white text-slate-900 font-semibold py-3 rounded-xl hover:bg-slate-100 transition disabled:opacity-60"
        >
          <svg className="w-5 h-5" viewBox="0 0 48 48">
            <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
            <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
            <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
            <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
          </svg>
          Lanjutkan dengan Google
        </button>

        <div className="flex items-center gap-3 text-xs text-slate-500">
          <div className="h-px bg-slate-800 flex-1" /> atau <div className="h-px bg-slate-800 flex-1" />
        </div>

        <form onSubmit={submit} className="space-y-3.5">
          {mode === "register" && (
            <input className="input-dark" placeholder="Nama (opsional)" value={name} onChange={(e) => setName(e.target.value)} />
          )}
          <input className="input-dark" type="email" required placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <input className="input-dark" type="password" required placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <button type="submit" disabled={loading} className="btn-primary w-full py-3 rounded-xl font-bold text-white disabled:opacity-60">
            {loading ? "Memproses..." : mode === "login" ? "Masuk" : "Daftar"}
          </button>
        </form>

        {msg && <p className="text-xs text-center text-amber-400 whitespace-pre-wrap">{msg}</p>}

        <button onClick={() => setMode(mode === "login" ? "register" : "login")} className="w-full text-center text-sm text-slate-400 hover:text-white underline">
          {mode === "login" ? "Belum punya akun? Daftar" : "Sudah punya akun? Masuk"}
        </button>
      </div>
    </div>
  );
}
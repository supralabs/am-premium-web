"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Brand from "./Brand";
import { IconUser, IconLogout, IconShield } from "./Icons";

export default function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setUser(d?.ok ? d.user : null))
      .catch(() => setUser(null));
  }, [pathname]);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const isHome = pathname === "/";

  return (
    <header className="landing-nav">
      <Brand href="/" />

      <div className="landing-nav-actions">
        {user ? (
          <>
            {isHome ? (
              <Link href="/dashboard" className="nav-btn">Dashboard</Link>
            ) : (
              <Link href="/" className="nav-btn">Beranda</Link>
            )}
            {user.role === "admin" && (
              <Link href="/admin" className="nav-btn">
                <IconShield className="w-4 h-4" />
                <span className="hidden md:inline">Admin</span>
              </Link>
            )}
            <Link href="/profile" className="nav-btn">
              <IconUser className="w-4 h-4" />
              <span className="hidden md:inline">Profile</span>
            </Link>
            <button onClick={logout} className="nav-btn">
              <IconLogout className="w-4 h-4" />
              <span className="hidden md:inline">Logout</span>
            </button>
          </>
        ) : (
          <Link href="/login" className="nav-btn">Masuk</Link>
        )}

        <button
          type="button"
          className="nav-toggle"
          aria-label="Buka menu"
          onClick={() => setMenuOpen((v) => !v)}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
      </div>

      {menuOpen && (
        <div className="mobile-menu">
          {user ? (
            <>
              {isHome ? (
                <Link href="/dashboard" onClick={() => setMenuOpen(false)}>Dashboard</Link>
              ) : (
                <Link href="/" onClick={() => setMenuOpen(false)}>Beranda</Link>
              )}
              <Link href="/profile" onClick={() => setMenuOpen(false)}>Profile</Link>
              {user.role === "admin" && (
                <Link href="/admin" onClick={() => setMenuOpen(false)}>Admin</Link>
              )}
              <button onClick={() => { setMenuOpen(false); logout(); }}>Logout</button>
            </>
          ) : (
            <Link href="/login" onClick={() => setMenuOpen(false)}>Masuk</Link>
          )}
        </div>
      )}
    </header>
  );
}
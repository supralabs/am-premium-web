import Link from "next/link";
import Brand from "./Brand";

const WA_LINK =
  "https://wa.me/6285607281080?text=" +
  encodeURIComponent("Halo Admin AM Premium, saya butuh bantuan.");

export default function Footer() {
  return (
    <footer className="landing-footer">
      <div className="footer-top">
        <div className="footer-brand">
          <Brand href="/" />
          <p>
            Aktivasi AlightMotion Premium cepat, transparan, dan otomatis.
            Dibayar via QRIS DANA atau saldo akun — Rp 1.000 saja.
          </p>
          <div className="footer-badges">
            <span className="footer-badge">QRIS DANA</span>
            <span className="footer-badge">Otomatis</span>
            <span className="footer-badge">Magic Link</span>
            <span className="footer-badge">1 Tahun</span>
          </div>
        </div>

        <div className="footer-cols">
          <div className="footer-col">
            <h4>Produk</h4>
            <ul>
              <li><Link href="/dashboard">Dashboard</Link></li>
              <li><Link href="/profile">Profile</Link></li>
              <li><Link href="/#tutorial">Tutorial</Link></li>
            </ul>
          </div>
          <div className="footer-col">
            <h4>Bantuan</h4>
            <ul>
              <li>
                <a href={WA_LINK} target="_blank" rel="noopener noreferrer">
                  WhatsApp Admin
                </a>
              </li>
              <li>
                <a href={WA_LINK} target="_blank" rel="noopener noreferrer">
                  0856-0728-1080
                </a>
              </li>
              <li><Link href="/login">Login / Daftar</Link></li>
            </ul>
          </div>
          <div className="footer-col">
            <h4>Tentang</h4>
            <ul>
              <li><Link href="/">am premium</Link></li>
              <li>
                <a href={WA_LINK} target="_blank" rel="noopener noreferrer">
                  by ardika.tech
                </a>
              </li>
              <li><span>AlightMotion Premium</span></li>
            </ul>
          </div>
        </div>
      </div>

      <div className="footer-bottom">
        <p>© {new Date().getFullYear()} am premium — by ardika.tech. Semua hak dilindungi.</p>
        <p className="footer-note">Next.js + Supabase · AlightMotion Premium</p>
      </div>
    </footer>
  );
}
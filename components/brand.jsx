import Link from "next/link";

export default function Brand({ href = "/", onClick }) {
  const Comp = onClick ? "button" : Link;
  return (
    <Comp
      href={onClick ? undefined : href}
      onClick={onClick}
      type={onClick ? "button" : undefined}
      className="brand brand-btn"
      aria-label="am premium — by ardika.tech"
    >
      <span className="logo-mark" style={{ padding: 0, overflow: "hidden", background: "transparent", border: "none", boxShadow: "none" }}>
        <img
          src="/logo-am.svg"
          alt="am premium"
          width="36"
          height="36"
          style={{ width: "36px", height: "36px", display: "block", borderRadius: "10px" }}
        />
      </span>
      <span className="brand-text">
        am <span className="brand-accent">premium</span>
        <span className="brand-sub">by ardika.tech</span>
      </span>
    </Comp>
  );
}
"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { useState } from "react";
import { useAuth } from "./providers";

export function Brand({ light = false }: { light?: boolean }) {
  return (
    <Link
      href="/"
      className={`brand ${light ? "brand-light" : ""}`}
      aria-label="Courtly home"
    >
      <span className="brand-mark">
        <i />
        <i />
      </span>
      courtly<span className="brand-dot">.</span>
    </Link>
  );
}
export function Header() {
  const { user, loading } = useAuth();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  return (
    <header className="site-header">
      <div className="header-inner">
        <Brand />
        <nav className={open ? "nav open" : "nav"} aria-label="Main navigation">
          <Link
            className={pathname === "/courts" ? "active" : ""}
            href="/courts"
            onClick={() => setOpen(false)}
          >
            Find a court
          </Link>
          <Link href="/#how-it-works" onClick={() => setOpen(false)}>
            How it works
          </Link>
          <Link href="/host" onClick={() => setOpen(false)}>
            For court owners <ArrowUpRight size={13} />
          </Link>
        </nav>
        <div className="header-actions">
          {user ? (
            <Link
              className="button button-dark small"
              href={`/dashboard/${user.role}`}
            >
              My dashboard <ArrowUpRight size={16} />
            </Link>
          ) : (
            <>
              <Link className="login-link" href="/login">
                Log in
              </Link>
              <Link className="button button-dark small" href="/register">
                {loading ? "Get started" : "Join the game"}{" "}
                <ArrowUpRight size={16} />
              </Link>
            </>
          )}
          <button
            className="mobile-menu icon-button"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  );
}
export function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-top">
        <div>
          <Brand />
          <p>Less planning. More playing.</p>
        </div>
        <div className="footer-links">
          <Link href="/courts">Find your court</Link>
          <Link href="/host">List your space</Link>
          <Link href="/#how-it-works">How it works</Link>
        </div>
        <span className="footer-note">
          Good games start here. <span>↗</span>
        </span>
      </div>
      <div className="container footer-bottom">
        <span>© {new Date().getFullYear()} Courtly</span>
        <span>Dhaka, Bangladesh · All times GMT+6</span>
        <span>Built for the love of the game.</span>
      </div>
    </footer>
  );
}

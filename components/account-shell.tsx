import Link from "next/link";
import type { ReactNode } from "react";

export function AccountShell({ children }: { children: ReactNode }) {
  return (
    <main className="account-page">
      <header className="account-header">
        <Link href="/" className="brand-lockup" aria-label="Cambo PC Build home">
          <span className="brand-icon">C</span>
          <span className="brand-word">
            CAMBO<span>PC BUILD</span>
          </span>
        </Link>
        <Link href="/" className="account-back">
          ← Back to store
        </Link>
      </header>
      <div className="account-content">{children}</div>
    </main>
  );
}

export function AccountLoading({ title }: { title: string }) {
  return (
    <section className="account-card" aria-live="polite">
      <p className="account-eyebrow">CAMBO PC BUILD</p>
      <h1>{title}</h1>
      <p className="account-description">Loading your account…</p>
    </section>
  );
}

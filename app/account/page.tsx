import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AccountLoading, AccountShell } from "@/components/account-shell";
import { signOutAction } from "@/app/auth/actions";
import { getCurrentProfile } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export default function AccountPage({
  searchParams,
}: PageProps<"/account">) {
  return (
    <AccountShell>
      <Suspense fallback={<AccountLoading title="Customer account" />}>
        <AccountDetails searchParams={searchParams} />
      </Suspense>
    </AccountShell>
  );
}

async function AccountDetails({
  searchParams,
}: {
  searchParams: PageProps<"/account">["searchParams"];
}) {
  const params = await searchParams;

  if (!isSupabaseConfigured()) {
    return (
        <section className="account-card">
          <p className="account-eyebrow">CUSTOMER ACCOUNT</p>
          <h1>Set up accounts</h1>
          <p className="account-description">
            Add your Supabase project URL and publishable key to .env.local,
            then follow the setup steps in the README.
          </p>
          <Link className="account-submit account-submit-link" href="/login">
            Go to sign in
          </Link>
        </section>
    );
  }

  const result = await getCurrentProfile();
  if (result.state === "signed-out") {
    redirect("/login");
  }

  if (result.state === "error") {
    return (
        <section className="account-card">
          <p className="account-eyebrow">CUSTOMER ACCOUNT</p>
          <h1>Account unavailable</h1>
          <p className="account-message account-message-error" role="alert">
            We could not load your profile. Confirm the Supabase schema is
            installed, then try again.
          </p>
          <Link href="/login" className="account-submit account-submit-link">
            Return to sign in
          </Link>
        </section>
    );
  }

  return (
      <section className="account-card account-dashboard">
        <p className="account-eyebrow">CUSTOMER ACCOUNT</p>
        <h1>Welcome{result.profile.fullName ? `, ${result.profile.fullName}` : ""}</h1>
        <p className="account-description">
          Signed in as <strong>{result.profile.email ?? "your account"}</strong>
        </p>
        {params.error === "signout" && (
          <p className="account-message account-message-error" role="alert">
            We could not sign you out. Please try again.
          </p>
        )}
        <div className="account-role">
          <span>ACCOUNT TYPE</span>
          <strong>{result.profile.role === "admin" ? "Administrator" : "Customer"}</strong>
        </div>
        {result.profile.role === "admin" && (
          <Link href="/admin" className="account-submit account-submit-link">
            Open admin dashboard
          </Link>
        )}
        <p className="account-footnote">
          Order history and saved products will be available when checkout and
          database storage are connected.
        </p>
        <form action={signOutAction}>
          <button type="submit" className="account-secondary">
            Sign out
          </button>
        </form>
      </section>
  );
}

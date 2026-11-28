import { Suspense } from "react";
import Link from "next/link";
import { AccountLoading, AccountShell } from "@/components/account-shell";
import { signUpAction } from "@/app/auth/actions";
import { isSupabaseConfigured } from "@/lib/supabase/env";

const errorMessages: Record<string, string> = {
  setup: "Account services are not configured yet. Follow the Supabase setup in the README.",
  invalid: "Enter your name, a valid email address, and a password of at least 8 characters.",
  signup: "We could not create your account. Please check the details and try again.",
};

export default async function RegisterPage({
  searchParams,
}: PageProps<"/register">) {
  return (
    <AccountShell>
      <Suspense fallback={<AccountLoading title="Create account" />}>
        <RegisterForm searchParams={searchParams} />
      </Suspense>
    </AccountShell>
  );
}

async function RegisterForm({
  searchParams,
}: {
  searchParams: PageProps<"/register">["searchParams"];
}) {
  const params = await searchParams;
  const error = typeof params.error === "string" ? params.error : undefined;
  const configured = isSupabaseConfigured();

  return (
      <section className="account-card">
        <p className="account-eyebrow">JOIN CAMBO PC BUILD</p>
        <h1>Create account</h1>
        <p className="account-description">
          Create a customer account to keep your store profile in one place.
        </p>
        {error && (
          <p className="account-message account-message-error" role="alert">
            {errorMessages[error] ?? "Something went wrong. Please try again."}
          </p>
        )}
        {!configured && !error && (
          <p className="account-message" role="status">
            Add your Supabase project URL and publishable key to .env.local to
            enable registration.
          </p>
        )}
        <form action={signUpAction} className="account-form">
          <fieldset disabled={!configured}>
            <label>
              Full name
              <input
                type="text"
                name="full_name"
                autoComplete="name"
                minLength={2}
                required
              />
            </label>
            <label>
              Email
              <input
                type="email"
                name="email"
                autoComplete="email"
                required
              />
            </label>
            <label>
              Password
              <input
                type="password"
                name="password"
                autoComplete="new-password"
                minLength={8}
                required
              />
            </label>
            <button type="submit" className="account-submit">
              Create customer account
            </button>
          </fieldset>
        </form>
        <p className="account-switch">
          Already have an account? <Link href="/login">Sign in</Link>
        </p>
        <p className="account-footnote">
          New registrations receive customer access. Admin access is assigned
          privately in Supabase.
        </p>
      </section>
  );
}

import { Suspense } from "react";
import Link from "next/link";
import { AccountLoading, AccountShell } from "@/components/account-shell";
import { signInAction } from "@/app/auth/actions";
import { isSupabaseConfigured } from "@/lib/supabase/env";

const errorMessages: Record<string, string> = {
  setup: "Account services are not configured yet. Follow the Supabase setup in the README.",
  invalid: "That email or password is not correct.",
  profile: "We could not load your account. Check that the Supabase schema has been applied.",
  confirmation: "That confirmation link is invalid or expired. Please register again.",
  signout: "We could not sign you out. Please try again.",
};

export default async function LoginPage({
  searchParams,
}: PageProps<"/login">) {
  return (
    <AccountShell>
      <Suspense fallback={<AccountLoading title="Sign in" />}>
        <LoginForm searchParams={searchParams} />
      </Suspense>
    </AccountShell>
  );
}

async function LoginForm({
  searchParams,
}: {
  searchParams: PageProps<"/login">["searchParams"];
}) {
  const params = await searchParams;
  const error = typeof params.error === "string" ? params.error : undefined;
  const configured = isSupabaseConfigured();

  return (
      <section className="account-card">
        <p className="account-eyebrow">WELCOME BACK</p>
        <h1>Sign in</h1>
        <p className="account-description">
          Sign in to manage your Cambo PC Build account.
        </p>
        {params.registered === "1" && (
          <p className="account-message" role="status">
            Account created. Check your email to confirm it, then sign in.
          </p>
        )}
        {error && (
          <p className="account-message account-message-error" role="alert">
            {errorMessages[error] ?? "Something went wrong. Please try again."}
          </p>
        )}
        {!configured && !error && (
          <p className="account-message" role="status">
            Add your Supabase project URL and publishable key to .env.local to
            enable sign-in.
          </p>
        )}
        <form action={signInAction} className="account-form">
          <fieldset disabled={!configured}>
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
                autoComplete="current-password"
                required
              />
            </label>
            <button type="submit" className="account-submit">
              Sign in
            </button>
          </fieldset>
        </form>
        <p className="account-switch">
          New to Cambo PC Build? <Link href="/register">Create an account</Link>
        </p>
      </section>
  );
}

"use server";

import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";

function getStringField(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function getPassword(formData: FormData) {
  const value = formData.get("password");
  return typeof value === "string" ? value : "";
}

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export async function signInAction(formData: FormData) {
  if (!isSupabaseConfigured()) {
    redirect("/login?error=setup");
  }

  const email = getStringField(formData, "email");
  const password = getPassword(formData);
  if (!isValidEmail(email) || !password) {
    redirect("/login?error=invalid");
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    redirect("/login?error=invalid");
  }

  const { data: claimsData, error: claimsError } =
    await supabase.auth.getClaims();
  if (claimsError || !claimsData) {
    if (claimsError) {
      console.error("Could not verify the newly signed-in user.", claimsError);
    } else {
      console.error("Supabase returned no claims after sign-in.");
    }
    redirect("/login?error=profile");
  }

  const userId = claimsData.claims?.sub;
  if (typeof userId !== "string") {
    redirect("/login?error=profile");
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .maybeSingle();

  if (profileError) {
    console.error("Could not load the signed-in user's profile.", profileError);
    redirect("/login?error=profile");
  }

  if (!profile) {
    console.error(
      "The signed-in user has no profile. Apply supabase/schema.sql in the Supabase SQL Editor.",
    );
    redirect("/login?error=profile");
  }

  redirect(profile.role === "admin" ? "/admin" : "/account");
}

export async function signUpAction(formData: FormData) {
  if (!isSupabaseConfigured()) {
    redirect("/register?error=setup");
  }

  const fullName = getStringField(formData, "full_name");
  const email = getStringField(formData, "email");
  const password = getPassword(formData);
  if (
    fullName.length < 2 ||
    !isValidEmail(email) ||
    password.length < 8
  ) {
    redirect("/register?error=invalid");
  }

  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") ||
    "http://localhost:3000";
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName },
      emailRedirectTo: `${siteUrl}/auth/confirm`,
    },
  });

  if (error) {
    redirect("/register?error=signup");
  }

  if (data.session) {
    redirect("/account");
  }

  redirect("/login?registered=1");
}

export async function signOutAction() {
  if (!isSupabaseConfigured()) {
    redirect("/");
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signOut();
  if (error) {
    console.error("Could not sign out the current user.", error);
    redirect("/account?error=signout");
  }

  redirect("/");
}

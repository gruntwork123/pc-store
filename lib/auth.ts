import "server-only";

import { createSupabaseServerClient } from "@/lib/supabase/server";

export type AccountProfile = {
  id: string;
  email: string | null;
  fullName: string | null;
  role: "customer" | "admin";
};

export type ProfileResult =
  | { state: "signed-out" }
  | { state: "error" }
  | { state: "ready"; profile: AccountProfile };

export async function getCurrentProfile(): Promise<ProfileResult> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getClaims();

  if (error) {
    console.error("Could not verify the current Supabase session.", error);
    return { state: "error" };
  }
  if (!data) {
    return { state: "signed-out" };
  }

  const userId = data.claims?.sub;
  if (typeof userId !== "string") {
    return { state: "signed-out" };
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, full_name, role")
    .eq("id", userId)
    .maybeSingle();

  if (profileError) {
    console.error("Could not load the current user's profile.", profileError);
    return { state: "error" };
  }

  if (!profile) {
    console.error(
      "The authenticated user has no profile. Apply supabase/schema.sql in the Supabase SQL Editor.",
    );
    return { state: "error" };
  }

  return {
    state: "ready",
    profile: {
      id: profile.id,
      email:
        typeof data.claims.email === "string" ? data.claims.email : null,
      fullName: profile.full_name,
      role: profile.role === "admin" ? "admin" : "customer",
    },
  };
}

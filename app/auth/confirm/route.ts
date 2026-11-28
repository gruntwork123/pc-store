import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");

  if (!isSupabaseConfigured()) {
    return NextResponse.redirect(new URL("/login?error=setup", origin));
  }

  if (!code) {
    return NextResponse.redirect(new URL("/login?error=confirmation", origin));
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    console.error("Could not complete the Supabase email confirmation.", error);
    return NextResponse.redirect(
      new URL("/login?error=confirmation", origin),
    );
  }

  return NextResponse.redirect(new URL("/account", origin));
}

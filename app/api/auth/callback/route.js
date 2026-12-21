import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { supabaseAdmin } from "@/lib/db";
import { createSession } from "@/lib/auth";

export async function GET(request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");

  if (!code) {
    return NextResponse.redirect(`${origin}/login?error=oauth`);
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error || !data?.user?.email) {
    return NextResponse.redirect(`${origin}/login?error=oauth`);
  }

  const email = data.user.email;
  const meta = data.user.user_metadata || {};

  const { data: existing } = await supabaseAdmin
    .from("users")
    .select("*")
    .eq("email", email)
    .maybeSingle();

  if (!existing) {
    await supabaseAdmin.from("users").insert({
      email,
      name: meta.full_name || meta.name || email.split("@")[0],
      avatar_url: meta.avatar_url || "",
      role: email === process.env.ADMIN_EMAIL ? "admin" : "user",
      saldo: 0,
    });
  } else if (meta.avatar_url && !existing.avatar_url) {
    await supabaseAdmin
      .from("users")
      .update({ avatar_url: meta.avatar_url, name: existing.name || meta.full_name || "" })
      .eq("email", email);
  }

  const token = await createSession(email);
  const res = NextResponse.redirect(`${origin}/dashboard`);
  res.cookies.set("session", token, { httpOnly: true, path: "/", maxAge: 60 * 60 * 24 * 7 });
  return res;
}
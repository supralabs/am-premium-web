import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { supabaseAdmin } from "@/lib/db";
import { createSession } from "@/lib/auth";
export const maxDuration = 30;

export async function GET(request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const errorDesc = searchParams.get("error_description") || searchParams.get("error");

  if (errorDesc) {
    return NextResponse.redirect(`${origin}/login?error=${encodeURIComponent(errorDesc)}`);
  }
  if (!code) {
    return NextResponse.redirect(`${origin}/login?error=oauth_no_code`);
  }

  const cookieStore = await cookies();

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            try {
              cookieStore.set(name, value, options);
            } catch {}
          });
        },
      },
    }
  );

  const { data, error } = await supabase.auth.exchangeCodeForSession(code);

  if (error || !data?.user?.email) {
    console.error("exchange error:", error);
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent(error?.message || "oauth_exchange_failed")}`
    );
  }

  const email = data.user.email;
  const meta = data.user.user_metadata || {};

  const { data: existing, error: findErr } = await supabaseAdmin
    .from("users")
    .select("*")
    .eq("email", email)
    .maybeSingle();

  if (findErr) {
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent("db_find:" + findErr.message)}`
    );
  }

  if (!existing) {
    const { error: insErr } = await supabaseAdmin.from("users").insert({
      email,
      name: meta.full_name || meta.name || email.split("@")[0],
      avatar_url: meta.avatar_url || "",
      role: email === process.env.ADMIN_EMAIL ? "admin" : "user",
      saldo: 0,
    });
    if (insErr) {
      return NextResponse.redirect(
        `${origin}/login?error=${encodeURIComponent("db_insert:" + insErr.message)}`
      );
    }
  } else if (meta.avatar_url && !existing.avatar_url) {
    await supabaseAdmin
      .from("users")
      .update({
        avatar_url: meta.avatar_url,
        name: existing.name || meta.full_name || "",
      })
      .eq("email", email);
  }

  const token = await createSession(email);
  const res = NextResponse.redirect(`${origin}/dashboard`);
  res.cookies.set("session", token, {
    httpOnly: true,
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
    sameSite: "lax",
  });
  return res;
}

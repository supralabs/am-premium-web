import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/db";
import { hashPassword } from "@/lib/auth";

export async function POST(req) {
  const { email, password, name } = await req.json();
  if (!email || !password) {
    return NextResponse.json({ ok: false, error: "Email/password kosong" }, { status: 400 });
  }

  const { data: existing } = await supabaseAdmin
    .from("users")
    .select("email")
    .eq("email", email)
    .maybeSingle();

  if (existing) {
    return NextResponse.json({ ok: false, error: "Email sudah terdaftar" }, { status: 400 });
  }

  const role = email === process.env.ADMIN_EMAIL ? "admin" : "user";

  const { error } = await supabaseAdmin.from("users").insert({
    email,
    name: name || email.split("@")[0],
    password: hashPassword(password),
    role,
    saldo: 0,
  });

  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
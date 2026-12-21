import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/db";
import { hashPassword, createSession } from "@/lib/auth";

export async function POST(req) {
  const { email, password } = await req.json();

  const { data: user } = await supabaseAdmin
    .from("users")
    .select("*")
    .eq("email", email)
    .maybeSingle();

  if (!user || user.password !== hashPassword(password)) {
    return NextResponse.json({ ok: false, error: "Email/password salah" }, { status: 401 });
  }

  const token = await createSession(email);
  const res = NextResponse.json({
    ok: true,
    user: { email, role: user.role, saldo: user.saldo },
  });
  res.cookies.set("session", token, { httpOnly: true, path: "/" });
  return res;
}
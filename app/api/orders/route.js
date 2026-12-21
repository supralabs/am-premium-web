import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/db";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ ok: false, error: "Login dulu" }, { status: 401 });

  const { data: orders } = await supabaseAdmin
    .from("orders")
    .select("*")
    .eq("user_email", session.email)
    .order("created_at", { ascending: false });

  const hasPaidOrder = (orders || []).some((o) => o.status === "paid");
  return NextResponse.json({ ok: true, orders: orders || [], hasPaidOrder });
}
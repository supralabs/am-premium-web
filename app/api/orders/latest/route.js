import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ ok: false }, { status: 401 });

  const { data } = await supabaseAdmin
    .from("orders")
    .select("*")
    .eq("user_email", session.email)
    .eq("status", "pending")
    .order("created_at", { ascending: false })
    .limit(2);

  const orders = data || [];
  const order = orders.find((o) => o.type === "order") || null;
  const topup = orders.find((o) => o.type === "topup") || null;

  return NextResponse.json({ ok: true, order, topup });
}
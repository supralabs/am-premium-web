import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ ok: false, error: "Akses ditolak" }, { status: 403 });
  }
  const { data: orders } = await supabaseAdmin
    .from("orders")
    .select("*")
    .order("created_at", { ascending: false });

  return NextResponse.json({ ok: true, orders: orders || [] });
}

export async function PATCH(req) {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ ok: false, error: "Akses ditolak" }, { status: 403 });
  }

  const { id, status } = await req.json();
  if (!id || !["paid", "cancelled", "pending"].includes(status)) {
    return NextResponse.json({ ok: false, error: "Invalid payload" }, { status: 400 });
  }

  const { data: order } = await supabaseAdmin
    .from("orders")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (!order) return NextResponse.json({ ok: false, error: "Order tidak ditemukan" }, { status: 404 });

  const { error } = await supabaseAdmin
    .from("orders")
    .update({
      status,
      paid_at: status === "paid" ? new Date().toISOString() : null,
    })
    .eq("id", id);

  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });

  // Kalau topup diset paid -> tambah saldo user
  if (status === "paid" && order.type === "topup") {
    const { data: u } = await supabaseAdmin
      .from("users")
      .select("saldo")
      .eq("email", order.user_email)
      .maybeSingle();

    await supabaseAdmin
      .from("users")
      .update({ saldo: (u?.saldo || 0) + order.base_amount })
      .eq("email", order.user_email);
  }

  return NextResponse.json({ ok: true });
}
import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function POST(req) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ ok: false, error: "Login dulu" }, { status: 401 });
    }

    const { orderId } = await req.json();
    if (!orderId) {
      return NextResponse.json({ ok: false, error: "orderId kosong" }, { status: 400 });
    }

    const { data: order } = await supabaseAdmin
      .from("orders")
      .select("*")
      .eq("id", orderId)
      .eq("user_email", session.email)
      .maybeSingle();

    if (!order) {
      return NextResponse.json({ ok: false, error: "Order tidak ditemukan" }, { status: 404 });
    }

    if (order.status !== "pending") {
      return NextResponse.json(
        { ok: false, error: "Hanya order berstatus pending yang bisa dibatalkan" },
        { status: 400 }
      );
    }

    const { data: updated, error } = await supabaseAdmin
      .from("orders")
      .update({ status: "cancelled" })
      .eq("id", orderId)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true, order: updated });
  } catch (e) {
    return NextResponse.json({ ok: false, error: e.message }, { status: 500 });
  }
}
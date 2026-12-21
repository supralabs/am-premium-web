import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function POST(req) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json(
        { ok: false, error: "Login dulu" },
        { status: 401 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const orderId = body.orderId;

    if (!orderId) {
      return NextResponse.json(
        { ok: false, error: "orderId kosong" },
        { status: 400 }
      );
    }

    const { data: order, error } = await supabaseAdmin
      .from("orders")
      .select("*")
      .eq("id", orderId)
      .eq("user_email", session.email)
      .maybeSingle();

    if (error) {
      return NextResponse.json(
        { ok: false, error: error.message },
        { status: 500 }
      );
    }

    if (!order) {
      return NextResponse.json(
        { ok: false, error: "Order tidak ditemukan" },
        { status: 404 }
      );
    }

    // Jika masih pending dan sudah lebih dari 1 jam -> kedaluwarsa
    if (
      order.status === "pending" &&
      new Date(order.created_at).getTime() < Date.now() - 60 * 60 * 1000
    ) {
      const { data: updated } = await supabaseAdmin
        .from("orders")
        .update({ status: "cancelled" })
        .eq("id", order.id)
        .select()
        .single();

      return NextResponse.json({
        ok: true,
        paid: false,
        expired: true,
        status: "cancelled",
        order: updated || { ...order, status: "cancelled" },
      });
    }

    const paid = order.status === "paid" || order.status === "used";

    return NextResponse.json({
      ok: true,
      paid,
      expired: false,
      status: order.status,
      order,
    });
  } catch (e) {
    return NextResponse.json(
      { ok: false, error: e.message },
      { status: 500 }
    );
  }
}
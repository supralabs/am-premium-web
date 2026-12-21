import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/db";

export async function POST(req) {
  try {
    const body = await req.json();
    // Format fleksibel: { orderId, amount, status } atau { external_id, status }
    const orderId = body.orderId || body.external_id || body.merchant_ref;
    const status = body.status || body.transaction_status;

    if (!orderId || !["paid", "success", "settlement"].includes(String(status).toLowerCase())) {
      return NextResponse.json({ ok: false, error: "Payload tidak valid" }, { status: 400 });
    }

    const { error } = await supabaseAdmin
      .from("orders")
      .update({ status: "paid", paid_at: new Date().toISOString() })
      .eq("id", orderId);

    if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ ok: false, error: e.message }, { status: 500 });
  }
}
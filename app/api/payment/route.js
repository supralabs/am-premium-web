import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/db";
import { getSession, getCurrentUser } from "@/lib/auth";

const PROMOS = {
  hidupjokowi: { type: "percent", value: 100 }, // diskon 100% (gratis)
};

async function getUniqueCode() {
  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const { data: active } = await supabaseAdmin
    .from("orders")
    .select("unique_code")
    .eq("status", "pending")
    .gte("created_at", since);

  const used = new Set((active || []).map((o) => o.unique_code));
  for (let i = 1; i <= 999; i++) {
    if (!used.has(i)) return i;
  }
  return (Date.now() % 900) + 100;
}

export async function POST(req) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ ok: false, error: "Harus login" }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const method = body.method || "qris";
    const type = body.type || "order";
    const promoCode = (body.promo || "").trim().toLowerCase();
    const topupAmount = Number(body.amount || 0);

    if (!["qris", "saldo"].includes(method)) {
      return NextResponse.json({ ok: false, error: "Metode tidak didukung" }, { status: 400 });
    }

    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ ok: false, error: "User tidak ditemukan" }, { status: 404 });
    }

    const baseAmount = Number(process.env.PRICE || 1000);

    // =============== TOP UP SALDO (QRIS, promo tidak berlaku) ===============
    if (type === "topup") {
      if (method !== "qris") {
        return NextResponse.json({ ok: false, error: "Top up hanya lewat QRIS" }, { status: 400 });
      }
      if (!topupAmount || topupAmount < 1000) {
        return NextResponse.json({ ok: false, error: "Minimal top up Rp 1.000" }, { status: 400 });
      }

      const uniqueCode = await getUniqueCode();
      const amount = topupAmount + uniqueCode;

      const { data: order, error } = await supabaseAdmin
        .from("orders")
        .insert({
          user_email: user.email,
          base_amount: topupAmount,
          unique_code: uniqueCode,
          amount,
          method: "qris",
          status: "pending",
          type: "topup",
          qris_url: process.env.QRIS_IMAGE_URL || "",
        })
        .select()
        .single();

      if (error) {
        return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
      }

      return NextResponse.json({
        ok: true,
        order,
        instruction: `Scan QRIS dan bayar tepat Rp ${amount.toLocaleString("id-ID")} (termasuk kode unik ${uniqueCode}).`,
      });
    }

    // =============== ORDER PREMIUM dengan diskon promo ===============
    let finalBase = baseAmount;
    let appliedPromo = "";
    let discount = 0;

    if (promoCode) {
      if (!PROMOS[promoCode]) {
        return NextResponse.json({ ok: false, error: "Kode promo tidak valid" }, { status: 400 });
      }
      const p = PROMOS[promoCode];
      if (p.type === "percent") {
        discount = Math.round((baseAmount * p.value) / 100);
        finalBase = baseAmount - discount;
      }
      appliedPromo = promoCode;
    }

    const isFree = finalBase <= 0;

    // ---------- Pembayaran via Saldo ----------
    if (method === "saldo") {
      if (!isFree && (user.saldo || 0) < finalBase) {
        return NextResponse.json(
          { ok: false, error: "Saldo tidak cukup. Silakan top up dulu." },
          { status: 400 }
        );
      }

      if (!isFree) {
        await supabaseAdmin
          .from("users")
          .update({ saldo: user.saldo - finalBase })
          .eq("email", user.email);
      }

      const { data: order, error } = await supabaseAdmin
        .from("orders")
        .insert({
          user_email: user.email,
          base_amount: finalBase,
          unique_code: 0,
          amount: finalBase,
          method: "saldo",
          status: "paid",
          type: "order",
          promo: appliedPromo || null,
          paid_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (error) {
        return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
      }

      return NextResponse.json({
        ok: true,
        order,
        instruction:
          (isFree
            ? "Promo gratis diterapkan. Order langsung lunas."
            : "Pembayaran saldo berhasil.") +
          (discount ? ` Diskon promo ${appliedPromo}: -Rp ${discount.toLocaleString("id-ID")}.` : ""),
      });
    }

    // ---------- Pembayaran via QRIS ----------
    // Jika gratis (promo 100%), langsung tandai paid tanpa QRIS
    if (isFree) {
      const { data: order, error } = await supabaseAdmin
        .from("orders")
        .insert({
          user_email: user.email,
          base_amount: finalBase,
          unique_code: 0,
          amount: 0,
          method,
          status: "paid",
          type: "order",
          promo: appliedPromo || null,
          qris_url: "",
          paid_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (error) {
        return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
      }

      return NextResponse.json({
        ok: true,
        order,
        instruction: `Promo gratis diterapkan. Order langsung lunas.`,
      });
    }

    // QRIS normal (berbayar)
    const uniqueCode = await getUniqueCode();
    const amount = finalBase + uniqueCode;

    const { data: order, error } = await supabaseAdmin
      .from("orders")
      .insert({
        user_email: user.email,
        base_amount: finalBase,
        unique_code: uniqueCode,
        amount,
        method: "qris",
        status: "pending",
        type: "order",
        promo: appliedPromo || null,
        qris_url: process.env.QRIS_IMAGE_URL || "",
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      ok: true,
      order,
      instruction:
        `Scan QRIS dan bayar tepat Rp ${amount.toLocaleString("id-ID")} (termasuk kode unik ${uniqueCode}).` +
        (discount ? ` Diskon promo ${appliedPromo}: -Rp ${discount.toLocaleString("id-ID")}.` : ""),
    });
  } catch (e) {
    return NextResponse.json({ ok: false, error: e.message }, { status: 500 });
  }
}
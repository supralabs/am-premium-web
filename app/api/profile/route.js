import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/db";
import { getSession, getCurrentUser, hashPassword } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false }, { status: 401 });

  const { count: totalOrders } = await supabaseAdmin
    .from("orders")
    .select("*", { count: "exact", head: true })
    .eq("user_email", user.email);

  const { count: paidOrders } = await supabaseAdmin
    .from("orders")
    .select("*", { count: "exact", head: true })
    .eq("user_email", user.email)
    .in("status", ["paid", "used"]);

  return NextResponse.json({
    ok: true,
    user: {
      email: user.email,
      name: user.name,
      avatar_url: user.avatar_url,
      role: user.role,
      saldo: user.saldo,
      created_at: user.created_at,
    },
    stats: { totalOrders: totalOrders || 0, paidOrders: paidOrders || 0 },
  });
}

export async function PUT(req) {
  const session = await getSession();
  if (!session) return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });

  const { name, oldPassword, newPassword } = await req.json();
  const update = {};
  if (typeof name === "string") update.name = name.trim();

  if (newPassword) {
    const { data: user } = await supabaseAdmin
      .from("users")
      .select("password")
      .eq("email", session.email)
      .maybeSingle();

    if (user?.password && user.password !== hashPassword(oldPassword || "")) {
      return NextResponse.json({ ok: false, error: "Password lama salah" }, { status: 400 });
    }
    update.password = hashPassword(newPassword);
  }

  if (Object.keys(update).length === 0) {
    return NextResponse.json({ ok: false, error: "Tidak ada perubahan" }, { status: 400 });
  }

  const { error } = await supabaseAdmin.from("users").update(update).eq("email", session.email);
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ ok: false }, { status: 401 });
  return NextResponse.json({
    ok: true,
    user: {
      email: user.email,
      name: user.name,
      avatar_url: user.avatar_url,
      role: user.role,
      saldo: user.saldo,
    },
  });
}
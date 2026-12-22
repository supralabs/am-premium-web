import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/db";
export const maxDuration = 30;

const KEY = process.env.FIREBASE_API_KEY || "AIzaSyDtG1AU22ErnQD60AzBAcaknySiz9_CEq0";
const IDT = "https://www.googleapis.com/identitytoolkit/v3/relyingparty";

const SPOOF = {
  "content-type": "application/json",
  "x-android-package": "com.alightcreative.motion",
  "x-android-cert": "ECA6BF91B8715A6F810ED0BBFC65B6CD578F52A8",
  "user-agent": "dalvik/2.1.0 (linux; u; android 15; 23127pn0cc build/bp1a.250505.005)",
  "accept-encoding": "gzip",
};

export async function POST(req) {
  const session = await getSession();
  if (!session) return NextResponse.json({ ok: false, error: "Harus login" }, { status: 401 });

  const { email } = await req.json();
  if (!email) return NextResponse.json({ ok: false, error: "Email kosong" }, { status: 400 });

  // Cek sudah bayar (ada order status 'paid' yang belum dipakai)
  const { data: paidOrders } = await supabaseAdmin
    .from("orders")
    .select("id")
    .eq("user_email", session.email)
    .eq("status", "paid")
    .limit(1);

  if (!paidOrders || paidOrders.length === 0) {
    return NextResponse.json({ ok: false, error: "Silakan selesaikan pembayaran Rp1.000 terlebih dahulu." }, { status: 402 });
  }

  const body = {
    email,
    requestType: "EMAIL_SIGNIN",
    androidInstallApp: true,
    canHandleCodeInApp: true,
    continueUrl: "https://alightcreative.com?ui_sid=0366624874&ui_sd=0",
    iosBundleId: "com.alightcreative.motion",
    androidPackageName: "com.alightcreative.motion",
    androidMinimumVersion: "585",
    clientType: "CLIENT_TYPE_ANDROID",
  };

  const r = await fetch(`${IDT}/getOobConfirmationCode?key=${KEY}`, {
    method: "POST",
    headers: SPOOF,
    body: JSON.stringify(body),
  });
  const data = await r.json();
  return NextResponse.json({ ok: r.ok, data });
}

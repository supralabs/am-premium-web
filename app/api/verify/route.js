import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/db";
export const maxDuration = 30;

const KEY = process.env.FIREBASE_API_KEY || "AIzaSyDtG1AU22ErnQD60AzBAcaknySiz9_CEq0";
const IDT = "https://www.googleapis.com/identitytoolkit/v3/relyingparty";
const VFY = "https://us-central1-alight-creative.cloudfunctions.net/verifyPurchase";

const SPOOF_AUTH = {
  "content-type": "application/json",
  "x-android-package": "com.alightcreative.motion",
  "x-android-cert": "ECA6BF91B8715A6F810ED0BBFC65B6CD578F52A8",
  "user-agent": "dalvik/2.1.0 (linux; u; android 15; 23127pn0cc build/bp1a.250505.005)",
  "accept-encoding": "gzip",
};

const SPOOF_VFY = {
  "content-type": "application/json; charset=utf-8",
  "x-android-package": "com.alightcreative.motion",
  "x-android-cert": "ECA6BF91B8715A6F810ED0BBFC65B6CD578F52A8",
  "user-agent": "okhttp/3.12.1",
};

const FIREBASE_INSTANCE_ID =
  "cSDnCyp3T-uwp07z3tL86T:APA91bFkmvvsHw5nnqa1SBFci-99DRsKClLiETdRrVcJjS5yBx1v_FbCb1d8WhBuea_zmwnYBktyTIzcRhN4b6uNOUur9wPc0gKXmJDoZic0LhNq5V2s0xI";

const PURCHASE_TOKEN =
  "mmgaobamlahbbeccfplmbkbb.AO-J1OzqG0or_GJJIx-ms8GrTm-jaglCRfhQSRPUZKpl2YspYS-oN7_94uv8RC5vQbvd_Ios2pPDStZ2n7F0hLE3FiOU7HS3R6Fquulv5xLXFECSv4ctElw";

function extractCode(input) {
  let text = (input || "").replace(/&amp;/g, "&").trim();
  try { text = decodeURIComponent(text); } catch {}
  try {
    const u = new URL(text);
    const q = u.searchParams.get("oobCode") || u.searchParams.get("oobcode");
    if (q) return q.trim();
  } catch {}
  const m1 = text.match(/oobCode(?:=|%3D)([a-zA-Z0-9_-]+)/i);
  if (m1) return m1[1];
  const cleaned = text.replace(/[^a-zA-Z0-9_-]/g, "");
  if (cleaned.length >= 10) return cleaned;
  return null;
}

function randomHex(n = 12) {
  const chars = "0123456789abcdef";
  let s = "";
  for (let i = 0; i < n; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return s;
}

function randomIp() {
  return Array.from({ length: 4 }, () => Math.floor(Math.random() * 254) + 1).join(".");
}

export async function POST(req) {
  const session = await getSession();
  if (!session) return NextResponse.json({ ok: false, error: "Harus login" }, { status: 401 });

  const { email, link } = await req.json();
  if (!email || !link) return NextResponse.json({ ok: false, error: "Email/link kosong" }, { status: 400 });

  const { data: paidOrder } = await supabaseAdmin
    .from("orders")
    .select("*")
    .eq("user_email", session.email)
    .eq("status", "paid")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!paidOrder) {
    return NextResponse.json({ ok: false, error: "Belum ada pembayaran lunas." }, { status: 402 });
  }

  const oobCode = extractCode(link);
  if (!oobCode) return NextResponse.json({ ok: false, error: "Code/Link tidak valid!" }, { status: 400 });

  const r1 = await fetch(`${IDT}/emailLinkSignin?key=${KEY}`, {
    method: "POST",
    headers: SPOOF_AUTH,
    body: JSON.stringify({ email: email.trim(), oobCode, clientType: "CLIENT_TYPE_ANDROID" }),
  });
  const d1 = await r1.json();
  if (!r1.ok || !d1.idToken) {
    return NextResponse.json({ ok: false, step: "emailLinkSignin", error: d1.error?.message || "Auth gagal", raw: d1 }, { status: 400 });
  }

  const idToken = d1.idToken;
  const uid = d1.localId;
  const orderId = "neo-" + randomHex(12);
  const ip = randomIp();

  const r2 = await fetch(VFY, {
    method: "POST",
    headers: {
      ...SPOOF_VFY,
      authorization: `Bearer ${idToken}`,
      "firebase-instance-id-token": FIREBASE_INSTANCE_ID,
      "x-forwarded-for": ip,
      "x-real-ip": ip,
      "client-ip": ip,
    },
    body: JSON.stringify({
      data: {
        productId: "am.full.sub.annual.19q4",
        token: PURCHASE_TOKEN,
        skuType: "subs",
        orderId,
      },
    }),
  });

  const d2 = await r2.json();
  if (!r2.ok) {
    return NextResponse.json({ ok: false, step: "verifyPurchase", error: d2.error?.message || "Gagal upgrade", raw: d2 }, { status: 400 });
  }

  // Tandai order sudah dipakai
  await supabaseAdmin
    .from("orders")
    .update({ status: "used", alight_email: email, uid, order_id: orderId })
    .eq("id", paidOrder.id);

  return NextResponse.json({ ok: true, uid, orderId, data: d2 });
}

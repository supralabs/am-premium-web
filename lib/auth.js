import crypto from "crypto";
import { cookies } from "next/headers";
import { supabaseAdmin } from "./db";

const SECRET = process.env.SESSION_SECRET || "secret";

export function hashPassword(pw) {
  return crypto.createHash("sha256").update(pw + SECRET).digest("hex");
}

export async function createSession(email) {
  const token = crypto.randomBytes(24).toString("hex");
  await supabaseAdmin.from("sessions").insert({ token, email });
  return token;
}

export async function getSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get("session")?.value;
  if (!token) return null;

  const { data } = await supabaseAdmin
    .from("sessions")
    .select("*")
    .eq("token", token)
    .maybeSingle();

  return data || null;
}

export async function destroySession(token) {
  if (!token) return;
  await supabaseAdmin.from("sessions").delete().eq("token", token);
}

export async function getCurrentUser() {
  const session = await getSession();
  if (!session) return null;

  const { data: user } = await supabaseAdmin
    .from("users")
    .select("*")
    .eq("email", session.email)
    .maybeSingle();

  return user || null;
}
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";

export default async function ProfileLayout({ children }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return <>{children}</>;
}
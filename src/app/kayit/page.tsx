import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { RegisterForm } from "@/components/forms/RegisterForm";

export const metadata = { title: "Üye ol" };

export default async function Page() {
  if (await getCurrentUser()) redirect("/");
  return <div className="wrap"><div className="auth wide box"><RegisterForm /></div></div>;
}

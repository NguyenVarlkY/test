import { RegisterContainer } from "@/containers/auth/RegisterContainer";
import { hasAdmin } from "@/lib/api/auth";
import { redirect } from "next/navigation";

export default async function RegisterPage() {
  const exists = await hasAdmin().catch(() => true);
  if (exists) {
    redirect("/login");
  }
  return <RegisterContainer />;
}
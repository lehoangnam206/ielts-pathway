import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth/session";
import { safeNext } from "@/lib/auth/next-url";
import { LoginForm } from "@/components/auth/login-form";

export const dynamic = "force-dynamic";
export const metadata = { title: "Đăng nhập" };

export default async function LoginPage({ searchParams }: { searchParams: { next?: string; reset?: string } }) {
  const next = safeNext(searchParams.next);
  if (await getSessionUser()) redirect(next);
  return <LoginForm next={next} />;
}

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, verifySessionToken } from "../lib/auth";
import { LoginForm } from "./login-form";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const token = cookies().get(SESSION_COOKIE)?.value;
  if (token && (await verifySessionToken(token))) {
    redirect("/");
  }

  return <LoginForm />;
}

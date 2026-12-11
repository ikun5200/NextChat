import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  SESSION_COOKIE,
  isAccessPasswordConfigured,
  verifySessionToken,
} from "./lib/auth";
import { Home } from "./components/home";

export const dynamic = "force-dynamic";

export default async function App() {
  if (!isAccessPasswordConfigured()) {
    redirect("/login?error=not-configured");
  }

  const token = cookies().get(SESSION_COOKIE)?.value;
  if (!token || !(await verifySessionToken(token))) {
    redirect("/login?from=/");
  }

  return <Home />;
}

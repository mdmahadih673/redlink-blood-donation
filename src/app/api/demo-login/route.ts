import { auth, ensureAuthDatabaseConnection } from "@/lib/auth";
import { demoAccounts } from "@/lib/demo-accounts.mjs";

export async function POST(request: Request) {
  if (process.env.NODE_ENV !== "development") {
    return new Response(null, { status: 404 });
  }

  const origin = request.headers.get("origin");
  const originUrl = origin ? URL.parse(origin) : null;
  if (!originUrl || !["http:", "https:"].includes(originUrl.protocol) || originUrl.host !== request.headers.get("host")) {
    return Response.json({ message: "Invalid origin" }, { status: 403 });
  }

  const body = await request.json().catch(() => null) as { role?: unknown } | null;
  const account = demoAccounts.find((item) => item.role === body?.role);
  if (!account) {
    return Response.json({ message: "Invalid demo account" }, { status: 400 });
  }

  await ensureAuthDatabaseConnection();
  const response = await auth.api.signInEmail({
    body: { email: account.email, password: account.password },
    headers: request.headers,
    asResponse: true,
  });
  if (!response.ok) {
    return Response.json({ message: "Demo login failed. Check that the demo accounts are seeded." }, { status: response.status });
  }

  const result = await response.json() as { user?: { role?: string; status?: string } };
  if (result.user?.role !== account.role || result.user.status !== "active") {
    return Response.json({ message: "Demo account configuration is invalid." }, { status: 403 });
  }

  const headers = new Headers();
  for (const cookie of response.headers.getSetCookie()) headers.append("Set-Cookie", cookie);
  return Response.json({ role: account.role }, { headers });
}

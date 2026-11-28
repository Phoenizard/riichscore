import { sessionCookie } from "@/lib/admin-session";
export async function POST(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin) return new Response("Forbidden", { status: 403 });
  return new Response(null, { status: 303, headers: { Location: "/login", "Set-Cookie": sessionCookie("", true), "Cache-Control": "no-store" } });
}

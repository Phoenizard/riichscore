// Server-only authorization: email is matched to the verified signed administrator session.
// Never infer ownership from first access or from a client-provided field.
export function isOrganizer(user: { userId: string; email: string } | null) {
  return !!user?.userId && user.email.trim().toLowerCase() === "phzdjxy@sas.upenn.edu";
}
export const privateJson = (value: unknown, status = 200) => Response.json(value, { status, headers: { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer", "X-Content-Type-Options": "nosniff" } });
export async function tokenHash(request: Request) {
  const token = request.headers.get("authorization")?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];
  if (!token) return null;
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2, "0")).join("");
}

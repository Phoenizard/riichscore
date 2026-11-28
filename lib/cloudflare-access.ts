// Verify the signed Access token rather than trusting visitor-supplied identity headers.
export type AccessIdentity = { sub: string; email: string; name?: string };
type SigningKey = JsonWebKey & { kid: string };
const keyCache = new Map<string, { expires: number; keys: SigningKey[] }>();

function decode(value: string): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(atob(value.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
}

export async function verifyAccessToken(
  token: string | null,
  teamDomain: string | undefined,
  audience: string | undefined,
  fetchKeys: typeof fetch = fetch,
): Promise<AccessIdentity | null> {
  if (!token || !teamDomain || !audience || token.length > 16000) return null;
  if (!/^[a-z0-9-]+\.cloudflareaccess\.com$/.test(teamDomain)) return null;
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const header = JSON.parse(new TextDecoder().decode(decode(parts[0])));
    const claims = JSON.parse(new TextDecoder().decode(decode(parts[1])));
    const now = Date.now() / 1000;
    if (header.alg !== "RS256" || typeof header.kid !== "string") return null;
    if (claims.iss !== `https://${teamDomain}` || !Array.isArray(claims.aud) || !claims.aud.includes(audience)) return null;
    if (typeof claims.exp !== "number" || claims.exp <= now || (typeof claims.nbf === "number" && claims.nbf > now)) return null;
    if (typeof claims.sub !== "string" || !claims.sub || typeof claims.email !== "string" || !claims.email) return null;
    let cached = keyCache.get(teamDomain);
    if (!cached || cached.expires <= Date.now() || !cached.keys.some(k => k.kid === header.kid)) {
      const response = await fetchKeys(`https://${teamDomain}/cdn-cgi/access/certs`, { signal: AbortSignal.timeout(5000) });
      if (!response.ok) return null;
      const document = await response.json() as { keys?: SigningKey[] };
      if (!Array.isArray(document.keys)) return null;
      cached = { expires: Date.now() + 3600000, keys: document.keys };
      keyCache.set(teamDomain, cached);
    }
    const jwk = cached.keys.find(k => k.kid === header.kid && k.kty === "RSA");
    if (!jwk) return null;
    const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
    const valid = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, decode(parts[2]), new TextEncoder().encode(`${parts[0]}.${parts[1]}`));
    if (!valid) return null;
    return { sub: claims.sub, email: claims.email, ...(typeof claims.name === "string" ? { name: claims.name } : {}) };
  } catch {
    return null;
  }
}

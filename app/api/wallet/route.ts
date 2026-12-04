import { get, run } from "@/lib/server/db.ts";
import { fail } from "@/lib/server/http.ts";

// The public half of a parent's passkey, so a wallet can be reopened before its first transaction
// (Altana can only look it up onchain after that). It cannot sign anything. Never overwritten.
export async function POST(req: Request) {
  try {
    const { id, publicKey } = await req.json();
    if (!/^[\w-]{10,1400}$/.test(String(id)) || !/^0x[0-9a-f]{128}$/i.test(String(publicKey))) return fail("Invalid passkey", 400);
    await run("INSERT OR IGNORE INTO passkeys (id, public_key) VALUES (?, ?)", id, publicKey);
    return Response.json({ ok: true });
  } catch (e) {
    return fail(e);
  }
}

export async function GET(req: Request) {
  try {
    const row = await get<{ public_key: string }>("SELECT public_key FROM passkeys WHERE id = ?", new URL(req.url).searchParams.get("id") ?? "");
    return row ? Response.json({ publicKey: row.public_key }) : fail("Unknown passkey", 404);
  } catch (e) {
    return fail(e);
  }
}

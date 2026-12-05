import { isHex } from "viem";
import type { Address } from "viem";
import { fxReady, quoteUsdtToCngn, reportSettlement, settlementCalls } from "@/lib/server/textile.ts";
import { bearerAgent, fail } from "@/lib/server/http.ts";

// Textile FX for the parent's own wallet: a firm USD₮ → cNGN quote, and the calls that settle it.
// The parent signs those calls with their passkey; the server never holds their keys.
export const maxDuration = 90;

export async function GET() {
  return Response.json({ ready: fxReady() });
}

export async function POST(req: Request) {
  try {
    const agent = await bearerAgent(req);
    if (!agent) return fail("Unknown agent", 401);
    const body = await req.json();
    const taker = agent.parent as Address;
    if (body.action === "quote") {
      const buy = BigInt(String(body.buyAmount ?? "0").replace(/\D/g, "") || "0");
      if (buy <= 0n) return fail("Enter an amount", 400);
      const q = await quoteUsdtToCngn(taker, buy);
      return Response.json({
        rfqId: q.rfqId, pays: q.takerPays, gets: q.buyAmount, expiresAt: q.expiresAt,
        calls: await settlementCalls(taker, q),
      });
    }
    if (body.action === "submit" && typeof body.rfqId === "string" && isHex(body.tx)) {
      await reportSettlement(body.rfqId, body.tx);
      return Response.json({ ok: true });
    }
    return fail("Unknown action", 400);
  } catch (e) {
    return fail(e);
  }
}

import { runDuePayments } from "@/lib/server/agent.ts";
import { fail } from "@/lib/server/http.ts";

// The hosted agent: a scheduler calls this every few minutes with the shared secret.
export const maxDuration = 60;

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return fail("Unauthorized", 401);
  try {
    return Response.json({ ok: true, at: new Date().toISOString(), results: await runDuePayments() });
  } catch (e) {
    return fail(e);
  }
}

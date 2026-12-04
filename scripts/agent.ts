// The always-on agent. Run next to the website: npm run agent
import { db } from "../lib/server/db.ts";
import type { AllowanceRow } from "../lib/server/db.ts";
import { payIfDue } from "../lib/server/agent.ts";

const EVERY_MS = 30_000;
const RETRY_MS = 10 * 60_000;
const retryAt = new Map<number, number>();
const stamp = () => new Date().toISOString();

console.log(stamp(), "Tendly agent running");
for (;;) {
  const rows = db().prepare("SELECT * FROM allowances WHERE status = 'active'").all() as AllowanceRow[];
  for (const row of rows) {
    if ((retryAt.get(row.rule_id) ?? 0) > Date.now()) continue;
    try {
      const result = await payIfDue(row);
      if (result === "failed") retryAt.set(row.rule_id, Date.now() + RETRY_MS);
      if (result !== "not-due" && result !== "waiting") console.log(stamp(), `rule ${row.rule_id}:`, result);
    } catch (e) {
      console.error(stamp(), `rule ${row.rule_id}:`, e instanceof Error ? e.message.split("\n")[0] : e);
    }
  }
  await new Promise((r) => setTimeout(r, EVERY_MS));
}

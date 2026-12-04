// The always-on agent for local runs: npm run agent. When hosted, /api/cron runs the same pass on a schedule.
import { runDuePayments } from "../lib/server/agent.ts";

const EVERY_MS = 30_000;
const stamp = () => new Date().toISOString();

console.log(stamp(), "Tendly agent running");
for (;;) {
  try {
    const results = await runDuePayments();
    for (const [rule, result] of Object.entries(results))
      if (result !== "not-due" && result !== "waiting") console.log(stamp(), `rule ${rule}:`, result);
  } catch (e) {
    console.error(stamp(), e instanceof Error ? e.message.split("\n")[0] : e);
  }
  await new Promise((r) => setTimeout(r, EVERY_MS));
}

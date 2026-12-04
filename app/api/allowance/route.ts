import { zeroAddress } from "viem";
import { generatePrivateKey } from "viem/accounts";
import { signerFromPrivateKey } from "@altananetwork/sdk";
import { getRule, tryToBreak } from "@/lib/server/agent.ts";
import { db, encrypt, logEvent } from "@/lib/server/db.ts";
import type { AllowanceRow } from "@/lib/server/db.ts";
import { bearerAgent, fail } from "@/lib/server/http.ts";

const find = (rule: unknown, agent: string) =>
  db().prepare("SELECT * FROM allowances WHERE rule_id = ? AND agent = ?").get(Number(rule), agent) as AllowanceRow | undefined;
const txOrNone = (t: unknown) => (/^0x[0-9a-f]{64}$/i.test(String(t)) ? String(t) : undefined);
const lastTry = new Map<number, number>();

export async function GET(req: Request) {
  try {
    const agent = bearerAgent(req);
    // Every allowance this parent's agent runs, with one shared history.
    if (agent && new URL(req.url).searchParams.has("all")) {
      const allowances = db().prepare("SELECT rule_id, label, status FROM allowances WHERE agent = ? ORDER BY rule_id DESC").all(agent.id);
      const events = db().prepare(
        "SELECT e.*, a.label FROM events e JOIN allowances a ON a.rule_id = e.rule_id WHERE a.agent = ? ORDER BY e.id DESC LIMIT 200",
      ).all(agent.id);
      return Response.json({ allowances, events });
    }
    const row = agent && find(new URL(req.url).searchParams.get("rule"), agent.id);
    if (!row) return fail("Allowance not found", 404);
    const events = db().prepare("SELECT * FROM events WHERE rule_id = ? ORDER BY id DESC LIMIT 50").all(row.rule_id);
    return Response.json({ label: row.label, events });
  } catch (e) {
    return fail(e);
  }
}

export async function POST(req: Request) {
  try {
    const agent = bearerAgent(req);
    if (!agent) return fail("Unknown agent", 401);
    const body = await req.json();

    // A fresh session key per allowance: Altana never lets a revoked key come back.
    if (body.action === "key") {
      const key = generatePrivateKey();
      const s = signerFromPrivateKey(key);
      db().prepare("INSERT INTO session_keys (public_key, agent, enc_key) VALUES (?, ?, ?)").run(s.publicKey, agent.id, encrypt(key));
      return Response.json({ address: s.address, publicKey: s.publicKey }); // the private key stays here
    }

    if (body.action === "save") {
      const id = Number(body.rule);
      const rule = await getRule(id);
      const session = body.session ?? {};
      const ours = db().prepare("SELECT 1 FROM session_keys WHERE public_key = ? AND agent = ?").get(String(session.publicKey), agent.id);
      if (
        !ours || !rule.active ||
        rule.parent.toLowerCase() !== agent.parent ||
        (rule.agent !== zeroAddress && rule.agent.toLowerCase() !== agent.address.toLowerCase()) ||
        String(session.walletAddress).toLowerCase() !== agent.parent
      ) return fail("This session does not match the onchain rule", 400);
      const label = String(body.label).slice(0, 40);
      const { changes } = db()
        .prepare("INSERT OR IGNORE INTO allowances (rule_id, agent, parent, label, session, status) VALUES (?, ?, ?, ?, ?, 'active')")
        .run(id, agent.id, agent.parent, label, JSON.stringify(session));
      if (!changes) return fail("This rule is already saved", 409);
      logEvent(id, "created", `Allowance for ${label} approved`, txOrNone(body.tx));
      return Response.json({ ok: true });
    }

    const row = find(body.rule, agent.id);
    if (!row) return fail("Allowance not found", 404);

    if (body.action === "stopped") {
      if ((await getRule(row.rule_id)).active) return fail("The rule is still active onchain", 409);
      db().prepare("UPDATE allowances SET status = 'stopped' WHERE rule_id = ?").run(row.rule_id);
      logEvent(row.rule_id, "revoked", "Stopped by parent", txOrNone(body.tx));
      return Response.json({ ok: true });
    }
    if (body.action === "try" && (body.kind === "stranger" || body.kind === "early")) {
      if (Date.now() - (lastTry.get(row.rule_id) ?? 0) < 5000) return fail("Wait a few seconds between tries", 429);
      lastTry.set(row.rule_id, Date.now());
      await tryToBreak(row, body.kind);
      return Response.json({ ok: true });
    }
    return fail("Unknown action", 400);
  } catch (e) {
    return fail(e);
  }
}

import { createClient, deserializeSession, signerFromPrivateKey } from "@altananetwork/sdk";
import type { Call } from "@altananetwork/sdk";
import { createPublicClient, encodeFunctionData, erc20Abi, formatUnits, http } from "viem";
import type { Address } from "viem";
import { tendlyAbi } from "../abi.ts";
import { APP_CODES, CHAIN, FEE_TOKENS, NETWORK, RPC_URL, TENDLY, TEXTILE, tokenByAddress } from "../config.ts";
import { fxReady, quoteUsdtToCngn, reportSettlement, settlementCalls } from "./textile.ts";
import { all, decrypt, get, logEvent, run } from "./db.ts";
import type { AllowanceRow, KeyRow } from "./db.ts";

export const publicClient = createPublicClient({ chain: CHAIN, transport: http(RPC_URL) });
const altana = createClient({ chains: [NETWORK], appCode: APP_CODES, agentIdentity: false });

export function contract() {
  if (!TENDLY) throw new Error("NEXT_PUBLIC_TENDLY_ADDRESS is not set. Run: npm run deploy:contract");
  return TENDLY;
}
export const getRule = (id: number) =>
  publicClient.readContract({ address: contract(), abi: tendlyAbi, functionName: "getRule", args: [BigInt(id)] });

async function loadSession(row: AllowanceRow) {
  const stored = JSON.parse(row.session);
  const key = await get<KeyRow>("SELECT * FROM session_keys WHERE public_key = ?", stored.publicKey);
  if (!key) throw new Error("Session key not found");
  return deserializeSession(stored, signerFromPrivateKey(decrypt(key.enc_key)));
}

/** Runs calls with the session key, in one transaction. The limits are onchain; nothing is pre-checked here. */
async function asAgent(row: AllowanceRow, call: Call | Call[]): Promise<{ ok: boolean; tx?: string; reason?: string }> {
  try {
    const r = await altana.execute({ session: await loadSession(row), calls: Array.isArray(call) ? call : [call], feeToken: FEE_TOKENS });
    return r.status === "CONFIRMED"
      ? { ok: true, tx: r.transactionHash }
      : { ok: false, tx: r.transactionHash, reason: `${r.status}${r.statusCode ? ` (code ${r.statusCode})` : ""}` };
  } catch (e) {
    return { ok: false, reason: (e instanceof Error ? e.message : String(e)).split("\n")[0].slice(0, 240) };
  }
}

const payCall = (id: number): Call => ({
  to: contract(),
  data: encodeFunctionData({ abi: tendlyAbi, functionName: "pay", args: [BigInt(id)] }),
});

const fmt = (v: bigint, token: ReturnType<typeof tokenByAddress>) =>
  token ? `${Number(formatUnits(v, token.decimals)).toLocaleString("en-US", { maximumFractionDigits: 2 })} ${token.symbol}` : String(v);

/**
 * Before spending a fee on a payment that cannot work, check the parent's wallet.
 * Says so once per payment date, in plain words, instead of logging an error every retry.
 */
async function shortfall(row: AllowanceRow, rule: Awaited<ReturnType<typeof getRule>>) {
  const read = (functionName: "balanceOf" | "allowance") =>
    publicClient.readContract({
      address: rule.token, abi: erc20Abi, functionName,
      args: (functionName === "balanceOf" ? [rule.parent] : [rule.parent, contract()]) as never,
    }) as Promise<bigint>;
  const [balance, approved] = await Promise.all([read("balanceOf"), read("allowance")]);
  const token = tokenByAddress(rule.token);
  const text =
    balance < rule.amount
      ? `Waiting for money: ${row.label}'s allowance needs ${fmt(rule.amount, token)}, your wallet has ${fmt(balance, token)}. Add ${fmt(rule.amount - balance, token)} and the agent pays straight away.`
      : approved < rule.amount
        ? `Waiting: Tendly's spending approval for ${token?.symbol ?? "this token"} has run out. Stop this allowance and set it up again.`
        : null;
  if (!text) return false;
  const last = await get<{ kind: string; at: number }>("SELECT kind, at FROM events WHERE rule_id = ? ORDER BY id DESC LIMIT 1", row.rule_id);
  if (!(last?.kind === "waiting" && Number(last.at) >= Number(rule.nextDue) * 1000)) await logEvent(row.rule_id, "waiting", text);
  return true;
}

/**
 * Stablecoin corridor: when a cNGN payment is due and the wallet is short of cNGN but holds USD₮,
 * convert exactly the missing cNGN on Textile FX first. The session key may only call Textile's
 * settlement contracts and approve USD₮, under a USD₮ cap set when the parent granted it.
 */
async function convertIfShort(row: AllowanceRow, rule: Awaited<ReturnType<typeof getRule>>) {
  if (!fxReady() || !TEXTILE || rule.token.toLowerCase() !== TEXTILE.cngn.toLowerCase()) return false;
  const bal = (token: Address) => publicClient.readContract({ address: token, abi: erc20Abi, functionName: "balanceOf", args: [rule.parent] });
  const [cngn, usdt] = await Promise.all([bal(TEXTILE.cngn), bal(TEXTILE.usdt)]);
  if (cngn >= rule.amount || usdt === 0n) return false;
  const q = await quoteUsdtToCngn(rule.parent, rule.amount - cngn);
  if (BigInt(q.takerPays) > usdt) return false; // not enough USD₮ either: the shortfall message explains
  const expires = Number(q.expiresAt);
  const expiresMs = Number.isFinite(expires) ? (expires < 1e12 ? expires * 1000 : expires) : Date.parse(String(q.expiresAt));
  if (expiresMs && Date.now() > expiresMs - 5_000) return false; // too late to accept; next pass asks again
  const r = await asAgent(row, await settlementCalls(rule.parent, q));
  const usdtToken = tokenByAddress(TEXTILE.usdt), cngnToken = tokenByAddress(TEXTILE.cngn);
  if (!r.ok) {
    await logEvent(row.rule_id, "failed", `Textile FX conversion did not go through: ${r.reason}`, r.tx);
    return false;
  }
  if (r.tx) await reportSettlement(q.rfqId, r.tx);
  await logEvent(row.rule_id, "converted",
    `Converted ${fmt(BigInt(q.takerPays), usdtToken)} to ${fmt(BigInt(q.buyAmount), cngnToken)} on Textile FX for ${row.label}'s allowance`, r.tx);
  return true;
}

/** Pays one allowance if it is due. The contract refuses a second payment in the same period. */
export async function payIfDue(row: AllowanceRow): Promise<"paid" | "not-due" | "stopped" | "failed" | "waiting"> {
  const rule = await getRule(row.rule_id);
  const now = BigInt(Math.floor(Date.now() / 1000));
  if (!rule.active || now >= rule.expiry) {
    await run("UPDATE allowances SET status = 'stopped' WHERE rule_id = ?", row.rule_id);
    return "stopped";
  }
  if (now < rule.nextDue) return "not-due";
  await convertIfShort(row, rule).catch(async (e) => {
    await logEvent(row.rule_id, "failed", `Textile FX conversion did not go through: ${e instanceof Error ? e.message.split("\n")[0] : e}`);
  });
  if (await shortfall(row, rule)) return "waiting";

  const r = await asAgent(row, payCall(row.rule_id));
  if (r.ok) {
    await logEvent(row.rule_id, "paid", `${fmt(rule.amount, tokenByAddress(rule.token))} sent to ${row.label}`, r.tx);
    return "paid";
  }
  await logEvent(row.rule_id, "failed", `Payment did not go through: ${r.reason}`, r.tx);
  return "failed";
}

/** Real attempts, made with the real session key, to step outside the parent's rule. */
export async function tryToBreak(row: AllowanceRow, kind: "stranger" | "early") {
  const rule = await getRule(row.rule_id);
  if (kind === "early" && BigInt(Math.floor(Date.now() / 1000)) >= rule.nextDue)
    throw new Error("A payment is due right now, so this would be a normal payment.");
  const call: Call =
    kind === "early"
      ? payCall(row.rule_id)
      : {
          to: rule.token,
          // smallest possible unit, so nothing meaningful moves even if a limit were wrong
          data: encodeFunctionData({ abi: erc20Abi, functionName: "transfer", args: ["0x000000000000000000000000000000000000dEaD", 1n] }),
        };
  const label = kind === "early" ? "Extra payment before the due date" : "Transfer to a stranger";
  const r = await asAgent(row, call);
  if (r.ok) {
    await logEvent(row.rule_id, "failed", `${label} WENT THROUGH. Stop this allowance.`, r.tx);
    return;
  }
  // An outage or an empty wallet is not proof that the limits work, so never report it as a block.
  const inconclusive = /^PENDING|fetch|network|time.?out|ECONN|HTTP|insufficient|balance|not found/i.test(r.reason ?? "");
  await logEvent(row.rule_id, inconclusive ? "failed" : "blocked", `${label}${inconclusive ? " could not be tested" : " refused"}: ${r.reason}`, r.tx);
}

const RETRY_MS = 10 * 60_000;

/** One pass of the agent over every active allowance. Used by the local loop and the hosted cron. */
export async function runDuePayments() {
  const rows = await all<AllowanceRow>("SELECT * FROM allowances WHERE status = 'active'");
  const results: Record<number, string> = {};
  for (const row of rows) {
    // After a failed payment, wait before spending another fee on it.
    const last = await get<{ kind: string; at: number }>("SELECT kind, at FROM events WHERE rule_id = ? ORDER BY id DESC LIMIT 1", row.rule_id);
    if (last?.kind === "failed" && Date.now() - Number(last.at) < RETRY_MS) { results[row.rule_id] = "retry-later"; continue; }
    try {
      results[row.rule_id] = await payIfDue(row);
    } catch (e) {
      results[row.rule_id] = "error: " + (e instanceof Error ? e.message.split("\n")[0] : String(e));
    }
  }
  return results;
}

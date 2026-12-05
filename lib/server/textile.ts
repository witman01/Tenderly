// Textile FX client (server side). Quotes are firm for about 60 seconds and settle in one transaction.
// A partner API key (TEXTILE_API_KEY) names the taker, so no taker signature is needed.
import { encodeFunctionData, erc20Abi } from "viem";
import type { Address, Hex } from "viem";
import type { Call } from "@altananetwork/sdk";
import { TEXTILE } from "../config.ts";
import { publicClient } from "./agent.ts";

type Tx = { to: Address; data: Hex; value: string };
export type FxQuote = {
  rfqId: string;
  sellAmount: string; // USD₮ paid, fee included (atomic units)
  buyAmount: string; // cNGN received (atomic units)
  takerPays: string;
  spender: Address;
  expiresAt: number | string;
  transactions: { approval?: Tx; swap: Tx };
};

export const fxReady = () => !!TEXTILE && !!process.env.TEXTILE_API_KEY;

async function api<T>(path: string, body?: object, timeoutMs = 75_000): Promise<T> {
  if (!TEXTILE) throw new Error("Textile FX runs on Celo mainnet only.");
  const key = process.env.TEXTILE_API_KEY;
  if (!key) throw new Error("TEXTILE_API_KEY is not set.");
  const r = await fetch(`${TEXTILE.api}${path}`, {
    method: body ? "POST" : "GET",
    headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs), // the firm RFQ waits for makers to answer
  });
  const json = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`Textile FX ${r.status}: ${json?.error?.message ?? json?.message ?? "request failed"}`);
  return json as T;
}

/** A firm quote to receive exactly `buyAmount` cNGN, paid in USD₮ by `taker`. */
export async function quoteUsdtToCngn(taker: Address, buyAmount: bigint): Promise<FxQuote> {
  if (!TEXTILE) throw new Error("Textile FX runs on Celo mainnet only.");
  type Res = { data: { rfqId: string; status: string; reason?: string; quote?: Omit<FxQuote, "rfqId" | "transactions">; transactions?: FxQuote["transactions"] } };
  const { data } = await api<Res>("/rfq/request", {
    chainId: 42220, sellToken: TEXTILE.usdt, buyToken: TEXTILE.cngn, buyAmount: buyAmount.toString(), taker,
  });
  if (data.status !== "quoted" || !data.quote || !data.transactions) throw new Error(`No Textile FX quote (${data.reason ?? data.status}).`);
  return { rfqId: data.rfqId, ...data.quote, transactions: data.transactions };
}

/**
 * The calls that settle a quote from `taker`'s wallet: an approval when needed (USD₮ refuses a
 * change from one non-zero allowance to another, so it is reset to 0 first), then the swap itself.
 */
export async function settlementCalls(taker: Address, q: FxQuote): Promise<Call[]> {
  if (!TEXTILE) throw new Error("Textile FX runs on Celo mainnet only.");
  const need = BigInt(q.takerPays);
  const current = await publicClient.readContract({ address: TEXTILE.usdt, abi: erc20Abi, functionName: "allowance", args: [taker, q.spender] });
  const approve = (v: bigint): Call => ({ to: TEXTILE!.usdt, data: encodeFunctionData({ abi: erc20Abi, functionName: "approve", args: [q.spender, v] }) });
  const calls: Call[] = [];
  if (current < need) {
    if (current > 0n) calls.push(approve(0n));
    calls.push(approve(need));
  }
  calls.push({ to: q.transactions.swap.to, data: q.transactions.swap.data });
  return calls;
}

/** Tells Textile which transaction settled the quote (settlement is also read from the chain). */
export const reportSettlement = (rfqId: string, txHash: string) =>
  api(`/rfq/${rfqId}/submit`, { txHash }, 15_000).catch(() => undefined);

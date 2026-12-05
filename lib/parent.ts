// Everything the parent's browser does onchain. The parent signs with a passkey; no key leaves the device.
import { createClient, serializeSession, signerFromPasskey } from "@altananetwork/sdk";
import type { Call, PasskeyCredential, SpendPermission } from "@altananetwork/sdk";
import { bytesToHex, createPublicClient, createWalletClient, custom, encodeFunctionData, erc20Abi, getAddress, http, parseEventLogs, parseUnits } from "viem";
import type { Address, Hex } from "viem";
import { FREQ, tendlyAbi } from "./abi.ts";
import { APP_CODES, CHAIN, FEE_TOKENS, NATIVE, NETWORK, RPC_URL, TENDLY, TEXTILE, TOKENS, USDC } from "./config.ts";
import type { Token } from "./config.ts";
import { PERIOD, nextRun } from "./parse.ts";
import type { AllowanceRule } from "./parse.ts";

const altana = createClient({ chains: [NETWORK], appCode: APP_CODES, agentIdentity: false });
export const chain = createPublicClient({ chain: CHAIN, transport: http(RPC_URL) });

export type Parent = { address: Address; credential: PasskeyCredential };
type SessionCalls = NonNullable<Parameters<typeof altana.grantSession>[0]["permissions"]["calls"]>;

export async function createParent(): Promise<Parent> {
  const w = await altana.createPasskeyWallet({ name: `Tendly ${new Date().toLocaleDateString("en-GB")}` });
  const { credential } = w.signer;
  if (credential.kind !== "webauthn") throw new Error("This browser did not create a passkey.");
  // Saved before the address is ever shown, so nobody funds a wallet they could not reopen.
  const r = await fetch("/api/wallet", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ id: credential.id, publicKey: credential.publicKey }),
  });
  if (!r.ok) throw new Error("The wallet could not be saved. Nothing was lost; please create it again.");
  return { address: w.address, credential };
}

export async function recoverParent(): Promise<Parent> {
  const picked = (await navigator.credentials.get({
    publicKey: { challenge: crypto.getRandomValues(new Uint8Array(32)), allowCredentials: [], userVerification: "preferred" },
  })) as PublicKeyCredential | null;
  const handle = (picked?.response as AuthenticatorAssertionResponse | undefined)?.userHandle;
  if (!picked || handle?.byteLength !== 20) throw new Error("That passkey doesn't belong to a Tendly wallet.");
  const r = await fetch(`/api/wallet?id=${encodeURIComponent(picked.id)}`);
  if (r.ok) {
    const { publicKey } = (await r.json()) as { publicKey: Hex };
    return { address: getAddress(bytesToHex(new Uint8Array(handle))), credential: { kind: "webauthn", id: picked.id, publicKey } };
  }
  // Our server doesn't know it: ask the chain (works once the wallet has made a transaction).
  const w = await altana.recoverFromPasskey();
  return { address: w.address, credential: w.signer.credential };
}

async function send(p: Parent, calls: Call[]) {
  const r = await altana.execute({ wallet: { address: p.address }, signer: signerFromPasskey(p.credential), calls, feeToken: FEE_TOKENS });
  if (r.status !== "CONFIRMED" || !r.transactionHash)
    throw new Error(`Transaction ${r.status.toLowerCase()}${r.statusCode ? ` (code ${r.statusCode})` : ""}. Check the wallet's balance and try again.`);
  return r.transactionHash;
}

export type Balance = { symbol: string; amount: bigint; decimals: number };
export async function balances(address: Address): Promise<Balance[]> {
  const read = (t: Token) => chain.readContract({ address: t.address, abi: erc20Abi, functionName: "balanceOf", args: [address] });
  const [celo, ...rest] = await Promise.all([chain.getBalance({ address }), ...TOKENS.map(read)]);
  return [
    { symbol: "CELO", amount: celo, decimals: 18 },
    ...TOKENS.map((t, i) => ({ symbol: t.symbol, amount: rest[i], decimals: t.decimals })),
  ];
}

function tendly() {
  if (!TENDLY) throw new Error("The Tendly contract is not deployed yet.");
  return TENDLY;
}

/** Step 1 of approval: writes child, amount and schedule onchain, and allows only as much as the rule can ever spend. */
export async function createRule(p: Parent, rule: AllowanceRule, child: Address, days: number, agent: Address) {
  const now = Math.floor(Date.now() / 1000);
  // Leave time to sign; a first payment under two minutes away moves to the next period.
  const firstDue = Math.floor(nextRun(rule, new Date(Date.now() + 120_000)).getTime() / 1000);
  const expiry = now + days * 86400;
  if (rule.frequency === "monthly" && new Date(firstDue * 1000).getUTCDate() > 28)
    throw new Error("That date and time falls after the 28th in UTC. Pick a later hour or another day.");
  const amount = parseUnits(rule.amount, rule.token.decimals);
  const payments = paymentsBetween(firstDue, expiry, FREQ[rule.frequency]);
  // Added on top of what the parent's other allowances already need, never in place of it.
  const current = await chain.readContract({ address: rule.token.address, abi: erc20Abi, functionName: "allowance", args: [p.address, tendly()] });
  const tx = await send(p, [
    { to: rule.token.address, data: encodeFunctionData({ abi: erc20Abi, functionName: "approve", args: [tendly(), current + amount * payments] }) },
    {
      to: tendly(),
      data: encodeFunctionData({
        abi: tendlyAbi, functionName: "createRule",
        args: [child, rule.token.address, amount, FREQ[rule.frequency], BigInt(firstDue), BigInt(expiry), agent],
      }),
    },
  ]);
  const { logs } = await chain.waitForTransactionReceipt({ hash: tx });
  const log = parseEventLogs({ abi: tendlyAbi, eventName: "RuleCreated", logs })
    .find((l) => l.address.toLowerCase() === tendly().toLowerCase() && l.args.parent.toLowerCase() === p.address.toLowerCase());
  if (!log) throw new Error("The rule was not created. Nothing will be paid.");
  return { id: Number(log.args.id), tx };
}

/** Step 2: the agent's key may call `pay` and nothing else. Small daily caps cover relay fees. */
export async function grantKey(p: Parent, rule: AllowanceRule, expiry: number, key: { address: Address; publicKey: Hex }) {
  const period = PERIOD[rule.frequency];
  const amount = parseUnits(rule.amount, rule.token.decimals);
  const oneUsdc = parseUnits("1", USDC.decimals);
  const paysInUsdc = rule.token.address === USDC.address;
  const spend: SpendPermission[] = [
    { token: rule.token.address, period, limit: paysInUsdc ? amount + oneUsdc : amount },
    ...(paysInUsdc ? [] : [{ token: USDC.address, period: "day", limit: oneUsdc } as const]),
    { token: NATIVE, period: "day", limit: parseUnits("1", 18) },
  ];
  const calls: { to: Address; signature?: string }[] = [{ to: tendly(), signature: "pay(uint256)" }];
  // Corridor (mainnet): a cNGN allowance may be topped up from USD₮ on Textile FX. The key may then call
  // Textile's settlement contracts and approve USD₮, capped per period at amount ÷ 1,000 USD₮ (cNGN and USD₮
  // both have 6 decimals; at ~1,500 naira to the dollar that leaves a margin of about half).
  if (TEXTILE && rule.token.address.toLowerCase() === TEXTILE.cngn.toLowerCase()) {
    calls.push({ to: TEXTILE.reactor }, { to: TEXTILE.vaultExecutor }, { to: TEXTILE.usdt, signature: "approve(address,uint256)" });
    spend.push({ token: TEXTILE.usdt, period, limit: amount / 1000n + 1n });
  }
  const s = await altana.grantSession({
    wallet: { address: p.address },
    signer: signerFromPasskey(p.credential),
    // Public half only: the private key was made on the agent's server and stays there.
    sessionSigner: { type: "privateKey", ...key, signDigest: async () => { throw new Error("The session key lives with the agent"); } },
    permissions: { calls: calls as SessionCalls, spend },
    expiry,
    register: false,
    feeToken: FEE_TOKENS,
  });
  return { session: serializeSession(s), tx: s.transactionHash };
}

/** One transaction stops every future payment and takes back this rule's share of the token approval. */
export async function stopRule(p: Parent, id: number, token: Address) {
  // The parent's other running allowances in the same token keep exactly what they still need.
  const others = (await listRules(p.address)).filter((r) => r.id !== id && isRunning(r.rule) && r.rule.token.toLowerCase() === token.toLowerCase());
  const keep = others.reduce((sum, r) => sum + stillNeeded(r.rule), 0n);
  return send(p, [
    { to: tendly(), data: encodeFunctionData({ abi: tendlyAbi, functionName: "cancelRule", args: [BigInt(id)] }) },
    { to: token, data: encodeFunctionData({ abi: erc20Abi, functionName: "approve", args: [tendly(), keep] }) },
  ]);
}
export async function revokeKey(p: Parent, publicKey: Hex) {
  await altana.revokeSession({ wallet: { address: p.address }, signer: signerFromPasskey(p.credential), session: publicKey, feeToken: FEE_TOKENS });
}

export const readRule = (id: number) =>
  chain.readContract({ address: tendly(), abi: tendlyAbi, functionName: "getRule", args: [BigInt(id)] });
export type OnchainRule = Awaited<ReturnType<typeof readRule>>;

export const isRunning = (r: OnchainRule) => r.active && Number(r.expiry) > Date.now() / 1000;

/** Payments a rule can still make, counted generously (a month as 28 days). */
function paymentsBetween(from: number, to: number, frequency: number) {
  if (from >= to) return 0n;
  const step = [1, 7, 28][frequency] * 86400;
  return BigInt(Math.floor((to - from) / step) + 1);
}
export const stillNeeded = (r: OnchainRule) =>
  r.amount * paymentsBetween(Math.max(Number(r.nextDue), Math.floor(Date.now() / 1000)), Number(r.expiry), r.frequency);

/** Every rule this parent ever made, newest first, read straight from the chain (works on any device). */
export async function listRules(parent: Address) {
  if (!TENDLY) return [];
  const count = Number(await chain.readContract({ address: TENDLY, abi: tendlyAbi, functionName: "ruleCount" }));
  const ids = Array.from({ length: count }, (_, i) => count - i);
  const found: { id: number; rule: OnchainRule }[] = [];
  for (let i = 0; i < ids.length; i += 50) {
    const batch = ids.slice(i, i + 50);
    const rules = await Promise.all(batch.map(readRule));
    rules.forEach((r, k) => { if (r.parent.toLowerCase() === parent.toLowerCase()) found.push({ id: batch[k], rule: r }); });
  }
  return found;
}

/** Sends tokens from a wallet the parent already has (MiniPay, Valora, MetaMask) to their Tendly wallet. */
export async function topUpFromBrowserWallet(to: Address, token: Token, amount: string) {
  const eth = (window as unknown as { ethereum?: EIP1193 }).ethereum;
  if (!eth) throw new Error("No wallet found in this browser. Open Tendly inside MiniPay or Valora, or install MetaMask.");
  const wallet = createWalletClient({ chain: CHAIN, transport: custom(eth) });
  const [from] = await wallet.requestAddresses();
  if ((await wallet.getChainId()) !== CHAIN.id) {
    try { await wallet.switchChain({ id: CHAIN.id }); }
    catch { await wallet.addChain({ chain: CHAIN }); await wallet.switchChain({ id: CHAIN.id }); }
  }
  const hash = await wallet.writeContract({
    account: from, address: token.address, abi: erc20Abi, functionName: "transfer", args: [to, parseUnits(amount, token.decimals)],
  });
  await chain.waitForTransactionReceipt({ hash });
  return hash;
}
type EIP1193 = Parameters<typeof custom>[0];

/** Textile FX (mainnet): converts the parent's USD₮ into exactly `cngn` cNGN, signed with their passkey. */
export async function convertUsdtToCngn(p: Parent, agentId: string, cngn: string) {
  if (!TEXTILE) throw new Error("Textile FX runs on Celo mainnet only.");
  const post = async <T>(body: object): Promise<T> => {
    const r = await fetch("/api/fx", { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${agentId}` }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error ?? `Request failed (${r.status})`);
    return j as T;
  };
  const q = await post<{ rfqId: string; pays: string; gets: string; calls: Call[] }>({ action: "quote", buyAmount: parseUnits(cngn, 6).toString() });
  const tx = await send(p, q.calls);
  await post({ action: "submit", rfqId: q.rfqId, tx }).catch(() => {});
  return { tx, pays: BigInt(q.pays), gets: BigInt(q.gets) };
}

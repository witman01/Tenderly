// Registers Tendly's agent on ERC-8004 from the agent's own wallet, with Tendly's attribution tag,
// and saves the agent id in .env.local. Run once per network: npm run register:agent
import { readFileSync, writeFileSync } from "node:fs";
import { toDataSuffix } from "@celo/attribution-tags";
import { createPublicClient, createWalletClient, formatEther, http, parseEventLogs } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { AGENT_ID, AGENT_REGISTRY, APP_CODES, CHAIN, EXPLORER, IS_MAINNET, RPC_URL, SITE_URL } from "../lib/config.ts";

const abi = [
  { type: "function", name: "register", stateMutability: "nonpayable", inputs: [{ name: "agentURI", type: "string" }], outputs: [{ name: "agentId", type: "uint256" }] },
  { type: "function", name: "balanceOf", stateMutability: "view", inputs: [{ name: "owner", type: "address" }], outputs: [{ type: "uint256" }] },
  { type: "event", name: "Registered", inputs: [{ name: "agentId", type: "uint256", indexed: true }, { name: "agentURI", type: "string", indexed: false }, { name: "owner", type: "address", indexed: true }] },
];

const OUT = process.argv[2] || ".env.local"; // where the agent id is saved
// A mainnet transaction without the hackathon's attribution code can never be credited later.
if (IS_MAINNET && !process.env.NEXT_PUBLIC_CELO_CODE) {
  console.error("Set NEXT_PUBLIC_CELO_CODE (your celo_... attribution code) before registering on mainnet.");
  process.exit(1);
}
const account = privateKeyToAccount(process.env.DEPLOYER_PRIVATE_KEY); // the agent's wallet
const pub = createPublicClient({ chain: CHAIN, transport: http(RPC_URL) });
const wallet = createWalletClient({ account, chain: CHAIN, transport: http(RPC_URL) });
const page = (id) => `https://8004scan.io/agents/${IS_MAINNET ? "celo" : "celo-sepolia"}/${id}`;

console.log(`${CHAIN.name} · agent wallet ${account.address} · ${formatEther(await pub.getBalance({ address: account.address }))} CELO`);
const owned = await pub.readContract({ address: AGENT_REGISTRY, abi, functionName: "balanceOf", args: [account.address] });
if (owned > 0n && AGENT_ID) {
  console.log(`Already registered as agent #${AGENT_ID}: ${page(AGENT_ID)}`);
  process.exit(0);
}

const agentURI = `${SITE_URL}/agent.json`;
const hash = await wallet.writeContract({
  address: AGENT_REGISTRY, abi, functionName: "register", args: [agentURI],
  dataSuffix: toDataSuffix(APP_CODES), // ERC-8021 attribution tag
});
const receipt = await pub.waitForTransactionReceipt({ hash });
if (receipt.status !== "success") throw new Error(`Registration reverted: ${hash}`);
const event = parseEventLogs({ abi, eventName: "Registered", logs: receipt.logs })
  .find((l) => l.address.toLowerCase() === AGENT_REGISTRY.toLowerCase() && l.args.owner.toLowerCase() === account.address.toLowerCase());
if (!event) throw new Error(`No Registered event in ${hash}`);
const id = event.args.agentId.toString();

let env = readFileSync(OUT, "utf8");
const set = (k, v) => { env = new RegExp(`^${k}=`, "m").test(env) ? env.replace(new RegExp(`^${k}=.*$`, "m"), `${k}=${v}`) : `${env.trimEnd()}\n${k}=${v}\n`; };
set("NEXT_PUBLIC_AGENT_ID", id);
set("NEXT_PUBLIC_AGENT_WALLET", account.address);
writeFileSync(OUT, env);
console.log(`Registered agent #${id}\n  tx:      ${EXPLORER}/tx/${hash}\n  8004scan: ${page(id)}\n  agentURI: ${agentURI}\nSaved NEXT_PUBLIC_AGENT_ID and NEXT_PUBLIC_AGENT_WALLET to ${OUT} (add both to Vercel too).`);

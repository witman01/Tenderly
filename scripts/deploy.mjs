// Deploys TendlyAllowance, wired to the real Self registry, and saves its address in .env.local.
import { readFileSync, writeFileSync } from "node:fs";
import { createPublicClient, createWalletClient, formatEther, http } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { CHAIN, EXPLORER, RPC_URL, SELF_REGISTRY } from "../lib/config.ts";

const { abi, bytecode } = JSON.parse(readFileSync("contracts/artifacts/src/TendlyAllowance.sol/TendlyAllowance.json", "utf8"));
const account = privateKeyToAccount(process.env.DEPLOYER_PRIVATE_KEY);
const pub = createPublicClient({ chain: CHAIN, transport: http(RPC_URL) });
const wallet = createWalletClient({ account, chain: CHAIN, transport: http(RPC_URL) });

const balance = await pub.getBalance({ address: account.address });
console.log(`${CHAIN.name} · deployer ${account.address} · ${formatEther(balance)} CELO`);
if (balance === 0n) {
  console.error("No CELO. Get some at https://faucet.celo.org/celo-sepolia and run this again.");
  process.exit(1);
}
const hash = await wallet.deployContract({ abi, bytecode, args: [SELF_REGISTRY] });
const { contractAddress, status } = await pub.waitForTransactionReceipt({ hash });
if (status !== "success") throw new Error(`Deploy reverted: ${hash}`);
const env = readFileSync(".env.local", "utf8");
writeFileSync(".env.local", env.replace(/^NEXT_PUBLIC_TENDLY_ADDRESS=.*$/m, `NEXT_PUBLIC_TENDLY_ADDRESS=${contractAddress}`));
console.log(`Deployed: ${EXPLORER}/address/${contractAddress}\nSaved to .env.local. Restart the website and the agent.`);
